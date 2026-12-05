// Сквозные тесты восстановления пароля без почты: настоящее приложение + настоящая схема SQLite (все миграции) вместо D1.
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import app from '../src/index.js';
import { hashPassword, passwordProblem, generateStrongPassword } from '../src/util.js';

// --- мини-адаптер D1 поверх node:sqlite ---
function makeD1() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  for (const f of readdirSync(new URL('../migrations', import.meta.url)).sort()) db.exec(readFileSync(new URL('../migrations/' + f, import.meta.url), 'utf8'));
  const exec = (sql, args) => {
    const st = db.prepare(sql);
    if (/^\s*(SELECT|WITH)\b|\bRETURNING\b/i.test(sql)) return { results: st.all(...args), meta: { changes: 0 } };
    const r = st.run(...args);
    return { results: [], meta: { changes: Number(r.changes) } };
  };
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    first: async () => exec(sql, args).results[0] ?? null,
    all: async () => exec(sql, args),
    run: async () => exec(sql, args),
  });
  return { raw: db, prepare: (sql) => stmt(sql), batch: async (list) => { db.exec('BEGIN'); try { const out = list.map((s) => exec(s.sql, s.args)); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
}
const makeKV = () => { const m = new Map(); return { get: async (k, t) => { const v = m.get(k); if (v === undefined) return null; return t === 'json' ? JSON.parse(v) : v; }, put: async (k, v) => { m.set(k, String(v)); }, delete: async (k) => { m.delete(k); } }; };

let env;
const call = (path, { method = 'GET', token, body, ip = '1.1.1.1' } = {}) => app.fetch(new Request('https://api.test' + path, {
  method, headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip, ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined }), env);
const login = async (l, p) => { const r = await call('/api/auth/login', { method: 'POST', body: { login: l, password: p }, ip: '9.9.9.' + Math.floor(Math.random() * 200) }); return { status: r.status, ...(await r.json()) }; };
const openRequests = () => env.DB.raw.prepare("SELECT * FROM access_requests WHERE status='open' ORDER BY id").all();
const openFor = (uid) => env.DB.raw.prepare("SELECT * FROM access_requests WHERE status='open' AND user_id=? ORDER BY id").all(uid);
const mkUser = async (login, name, pass, extra = {}) => {
  const r = env.DB.raw.prepare('INSERT INTO users (login, phone, full_name, password_hash, is_owner) VALUES (?,?,?,?,?) RETURNING id').get(login, extra.phone || null, name, await hashPassword(pass), extra.owner ? 1 : 0);
  return r.id;
};

beforeAll(async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
  env = { ALLOWED_ORIGINS: '*', DB: makeD1(), KV: makeKV() };
  await mkUser('owner', 'Владелец', 'Owner-pass-2026', { owner: true });
  const alice = await mkUser('alice', 'Алиса Метро', 'OldPassw0rd1', { phone: '+79001112233' });
  const bob = await mkUser('bob', 'Боб Админ', 'BobPassw0rd12');
  const adminRole = env.DB.raw.prepare("SELECT id FROM roles WHERE section='admin' AND code='admin'").get().id;
  env.DB.raw.prepare('INSERT INTO user_roles (user_id, role_id) VALUES (?,?)').run(bob, adminRole);
  env.ids = { alice, bob };
});

describe('запрос сброса: публичная часть', () => {
  it('ответ одинаковый («Запрос принят») для существующего и несуществующего логина; обе заявки видны, совпадение — только у найденной', async () => {
    const a = await call('/api/auth/forgot', { method: 'POST', body: { identifier: 'alice' }, ip: '2.2.2.2' });
    const b = await call('/api/auth/forgot', { method: 'POST', body: { identifier: 'no-such-user' }, ip: '2.2.2.3' });
    expect(a.status).toBe(200); expect(b.status).toBe(200);
    const ja = await a.json();
    expect(ja).toEqual(await b.json());
    expect(ja.message).toBe('Запрос принят');
    expect((await openRequests()).map((r) => [r.identifier, r.user_id])).toEqual([['alice', env.ids.alice], ['no-such-user', null]]);
  });
  it('пустое поле — ошибка 400; телефон — отдельная заявка с той же учётной записью; повтор того же идентификатора не создаёт вторую', async () => {
    expect((await call('/api/auth/forgot', { method: 'POST', body: { identifier: '  ' }, ip: '2.2.2.7' })).status).toBe(400);
    await call('/api/auth/forgot', { method: 'POST', body: { identifier: '8 900 111 22 33' }, ip: '2.2.2.4' });
    await call('/api/auth/forgot', { method: 'POST', body: { identifier: 'ALICE' }, ip: '2.2.2.5' });
    await call('/api/auth/forgot', { method: 'POST', body: { login: '+7 (900) 111-22-33' }, ip: '2.2.2.8' }); // старое имя поля тоже принимается
    const mine = await openFor(env.ids.alice);
    expect(mine.map((r) => [r.kind, r.ident_norm])).toEqual([['login', 'alice'], ['phone', '+79001112233']]);
  });
  it('заявка с логином главного администратора видна, но пароль так не задаётся', async () => {
    const r = await call('/api/auth/forgot', { method: 'POST', body: { identifier: 'owner' }, ip: '2.2.2.6' });
    expect(r.status).toBe(200);
    expect((await openRequests()).some((x) => x.identifier === 'owner')).toBe(true);
  });
  it('ограничение частоты: с одного адреса не больше 5 в час (и для известных, и для неизвестных логинов)', async () => {
    const codes = [];
    for (let i = 0; i < 7; i++) codes.push((await call('/api/auth/forgot', { method: 'POST', body: { login: i % 2 ? 'alice' : 'ghost' + i }, ip: '3.3.3.3' })).status);
    expect(codes).toEqual([200, 200, 200, 200, 200, 429, 429]);
  });
  it('письма не отправляются, ссылка из письма отключена (410)', async () => {
    const r = await call('/api/auth/reset', { method: 'POST', body: { token: 'x', new_password: 'Abcdefgh123', confirm: 'Abcdefgh123' } });
    expect(r.status).toBe(410);
    expect(console.log.mock.calls.some((c) => String(c[0]).includes('[email:'))).toBe(false);
  });
});

describe('кабинет главного администратора', () => {
  let owner, alice, bob;
  beforeAll(async () => { owner = (await login('owner', 'Owner-pass-2026')).token; alice = (await login('alice', 'OldPassw0rd1')).token; bob = (await login('bob', 'BobPassw0rd12')).token; });

  it('без входа — 401, обычный пользователь и обычный администратор — 403, владелец — 200', async () => {
    for (const [method, path] of [['GET', '/api/admin/password-requests'], ['GET', '/api/admin/password-requests/count'], ['POST', '/api/admin/password-requests/generate'], ['POST', '/api/admin/password-requests/1/resolve'], ['POST', '/api/admin/password-requests/1/dismiss']]) {
      expect((await call(path, { method })).status).toBe(401);
      expect((await call(path, { method, token: alice })).status).toBe(403);
      expect((await call(path, { method, token: bob })).status).toBe(403);
    }
    const r = await call('/api/admin/password-requests', { token: owner });
    expect(r.status).toBe(200);
    const j = await r.json();
    expect(j.open.map((x) => x.identifier)).toEqual(['alice', 'no-such-user', '8 900 111 22 33', 'owner', ...j.open.slice(4).map((x) => x.identifier)]);
    expect(j.open.find((x) => x.identifier === 'no-such-user').full_name).toBeNull();
    expect(j.open.find((x) => x.identifier === 'alice').full_name).toBe('Алиса Метро');
    expect((await (await call('/api/admin/password-requests/count', { token: owner })).json()).open).toBe(j.open.length);
    // заявку без совпадения нельзя «восстановить» без выбора учётной записи; владельцу так пароль не задаётся
    const none = j.open.find((x) => x.identifier === 'no-such-user'), own = j.open.find((x) => x.identifier === 'owner');
    expect((await call(`/api/admin/password-requests/${none.id}/resolve`, { method: 'POST', token: owner })).status).toBe(400);
    expect((await call(`/api/admin/password-requests/${own.id}/resolve`, { method: 'POST', token: owner })).status).toBe(400);
    for (const x of j.open.filter((q) => q.user_id !== env.ids.alice)) expect((await call(`/api/admin/password-requests/${x.id}/dismiss`, { method: 'POST', token: owner })).status).toBe(200);
    expect((await call(`/api/admin/password-requests/${(await openFor(env.ids.alice))[1].id}/dismiss`, { method: 'POST', token: owner })).status).toBe(200); // телефонная заявка закрыта
  });

  it('слабый пароль отклоняется и заявка остаётся открытой', async () => {
    const id = (await openRequests())[0].id;
    const r = await call(`/api/admin/password-requests/${id}/resolve`, { method: 'POST', token: owner, body: { password: '12345678' } });
    expect(r.status).toBe(400);
    expect((await openRequests()).length).toBe(1);
  });

  it('генератор предлагает пароль, проходящий правило', async () => {
    const j = await (await call('/api/admin/password-requests/generate', { method: 'POST', token: owner })).json();
    expect(passwordProblem(j.password)).toBeNull();
    for (let i = 0; i < 30; i++) expect(passwordProblem(generateStrongPassword())).toBeNull();
  });

  it('временный пароль: заявка закрыта, старые сессии и старый пароль недействительны, новый вход требует смены пароля', async () => {
    expect((await call('/api/auth/me', { token: alice })).status).toBe(200);
    await new Promise((r) => setTimeout(r, 15));
    const id = (await openRequests())[0].id;
    const r = await call(`/api/admin/password-requests/${id}/resolve`, { method: 'POST', token: owner, body: { password: 'Temp-Passw0rd-77' } });
    expect(r.status).toBe(200);
    expect((await r.json()).initial_password).toBe('Temp-Passw0rd-77');
    expect((await openRequests()).length).toBe(0);
    expect(env.DB.raw.prepare('SELECT status, resolved_by FROM access_requests WHERE id=?').get(id)).toMatchObject({ status: 'done' });
    expect((await call('/api/auth/me', { token: alice })).status).toBe(401);          // старая сессия аннулирована
    expect((await login('alice', 'OldPassw0rd1')).status).toBe(401);                  // старый пароль не подходит
    const n = await login('alice', 'Temp-Passw0rd-77');
    expect(n.status).toBe(200);
    expect(n.user.must_change_password).toBe(true);                                    // придётся сменить
    expect((await call('/api/auth/me', { token: n.token })).status).toBe(200);        // новая сессия работает
    expect((await call('/api/auth/me', { token: owner })).status).toBe(200);          // сессии других людей не затронуты
    expect((await call(`/api/admin/password-requests/${id}/resolve`, { method: 'POST', token: owner })).status).toBe(404); // повторно нельзя
  });

  it('после обработки можно оставить новый запрос; «Отклонить» закрывает его без смены пароля; без пароля в запросе генерируется надёжный', async () => {
    await call('/api/auth/forgot', { method: 'POST', body: { login: 'alice' }, ip: '4.4.4.4' });
    let id = (await openRequests())[0].id;
    expect((await call(`/api/admin/password-requests/${id}/dismiss`, { method: 'POST', token: owner })).status).toBe(200);
    expect((await login('alice', 'Temp-Passw0rd-77')).status).toBe(200);              // пароль не менялся
    expect((await call(`/api/admin/password-requests/${id}/dismiss`, { method: 'POST', token: owner })).status).toBe(404);
    await call('/api/auth/forgot', { method: 'POST', body: { login: 'alice' }, ip: '4.4.4.5' });
    id = (await openRequests())[0].id;
    const j = await (await call(`/api/admin/password-requests/${id}/resolve`, { method: 'POST', token: owner })).json();
    expect(passwordProblem(j.initial_password)).toBeNull();
    expect((await login('alice', j.initial_password)).status).toBe(200);
    const hist = await (await call('/api/admin/password-requests', { token: owner })).json();
    expect(hist.recent.filter((x) => x.user_id === env.ids.alice).map((x) => x.status).sort()).toEqual(['dismissed', 'dismissed', 'done', 'done']);
  });

  it('сброс пароля обычным способом из «Пользователи» тоже аннулирует сессии', async () => {
    const t = (await login('bob', 'BobPassw0rd12')).token;
    await new Promise((r) => setTimeout(r, 15));
    const r = await call(`/api/admin/users/${env.ids.bob}/reset-password`, { method: 'POST', token: owner });
    expect(r.status).toBe(200);
    expect((await call('/api/auth/me', { token: t })).status).toBe(401);
  });

  it('удаление учётной записи: заявка остаётся видна, но без совпавшей учётной записи', async () => {
    const ghost = await mkUser('ghost', 'Призрак', 'Ghost-Passw0rd1');
    await call('/api/auth/forgot', { method: 'POST', body: { identifier: 'ghost' }, ip: '5.5.5.5' });
    expect((await openFor(ghost)).length).toBe(1);
    expect((await call(`/api/admin/users/${ghost}`, { method: 'DELETE', token: owner })).status).toBe(200);
    expect((await openRequests()).find((x) => x.identifier === 'ghost').user_id).toBeNull();
  });
  it('прежние заявки (до обновления) тоже видны и обрабатываются', async () => {
    const r = env.DB.raw.prepare("INSERT INTO password_reset_requests (user_id, login) VALUES (?, 'alice') RETURNING id").get(env.ids.alice);
    const j = await (await call('/api/admin/password-requests', { token: owner })).json();
    expect(j.open.some((x) => x.id === 'p' + r.id)).toBe(true);
    expect((await call(`/api/admin/password-requests/p${r.id}/dismiss`, { method: 'POST', token: owner })).status).toBe(200);
  });
});
