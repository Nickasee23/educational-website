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
const openRequests = () => env.DB.raw.prepare("SELECT * FROM password_reset_requests WHERE status='open'").all();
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
  it('ответ одинаковый для существующего и несуществующего логина, учётка не раскрывается', async () => {
    const a = await call('/api/auth/forgot', { method: 'POST', body: { login: 'alice' }, ip: '2.2.2.2' });
    const b = await call('/api/auth/forgot', { method: 'POST', body: { login: 'no-such-user' }, ip: '2.2.2.3' });
    expect(a.status).toBe(200); expect(b.status).toBe(200);
    expect(await a.json()).toEqual(await b.json());
    expect((await openRequests()).map((r) => r.login)).toEqual(['alice']);
  });
  it('по телефону находит ту же учётную запись; вторая открытая заявка не создаётся', async () => {
    await call('/api/auth/forgot', { method: 'POST', body: { login: '8 900 111 22 33' }, ip: '2.2.2.4' });
    await call('/api/auth/forgot', { method: 'POST', body: { login: 'ALICE' }, ip: '2.2.2.5' });
    expect((await openRequests()).length).toBe(1);
  });
  it('для главного администратора заявка не создаётся, ответ тот же', async () => {
    const r = await call('/api/auth/forgot', { method: 'POST', body: { login: 'owner' }, ip: '2.2.2.6' });
    expect(r.status).toBe(200);
    expect((await openRequests()).some((x) => x.login === 'owner')).toBe(false);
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
    expect(j.open.map((x) => x.login)).toEqual(['alice']);
    expect((await (await call('/api/admin/password-requests/count', { token: owner })).json()).open).toBe(1);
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
    expect(env.DB.raw.prepare('SELECT status, resolved_by FROM password_reset_requests WHERE id=?').get(id)).toMatchObject({ status: 'done' });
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
    expect(hist.recent.map((x) => x.status).sort()).toEqual(['dismissed', 'done', 'done']);
  });

  it('сброс пароля обычным способом из «Пользователи» тоже аннулирует сессии', async () => {
    const t = (await login('bob', 'BobPassw0rd12')).token;
    await new Promise((r) => setTimeout(r, 15));
    const r = await call(`/api/admin/users/${env.ids.bob}/reset-password`, { method: 'POST', token: owner });
    expect(r.status).toBe(200);
    expect((await call('/api/auth/me', { token: t })).status).toBe(401);
  });

  it('удаление учётной записи удаляет и её заявки (нет «висящих» строк)', async () => {
    const ghost = await mkUser('ghost', 'Призрак', 'Ghost-Passw0rd1');
    await call('/api/auth/forgot', { method: 'POST', body: { login: 'ghost' }, ip: '5.5.5.5' });
    expect((await openRequests()).length).toBe(1);
    expect((await call(`/api/admin/users/${ghost}`, { method: 'DELETE', token: owner })).status).toBe(200);
    expect((await openRequests()).length).toBe(0);
  });
});
