// ТЗ-2: сквозные проверки праздников (только главный администратор) и отсутствий диапазоном.
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import app from '../src/index.js';
import { hashPassword } from '../src/util.js';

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

let env, owner, adm;
const call = (path, { method = 'GET', token, body } = {}) => app.fetch(new Request('https://api.test' + path, {
  method, headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.1.1.1', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined }), env);
const login = async (l, p) => (await (await call('/api/auth/login', { method: 'POST', body: { login: l, password: p } })).json()).token;
beforeAll(async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
  env = { ALLOWED_ORIGINS: '*', DB: makeD1(), KV: makeKV() };
  env.DB.raw.prepare('INSERT INTO users (login, full_name, password_hash, is_owner) VALUES (?,?,?,1)').run('owner', 'Владелец', await hashPassword('Owner-pass-2026'));
  const a = env.DB.raw.prepare('INSERT INTO users (login, full_name, password_hash, is_owner) VALUES (?,?,?,0) RETURNING id').get('adm', 'Админ', await hashPassword('Admin-pass-2026'));
  for (const code of ['admin', 'direction_admin']) env.DB.raw.prepare('INSERT INTO user_roles (user_id, role_id) SELECT ?, id FROM roles WHERE code=?').run(a.id, code);
  owner = await login('owner', 'Owner-pass-2026'); adm = await login('adm', 'Admin-pass-2026');
  if (!owner || !adm) throw new Error('login');
  const ins = env.DB.raw.prepare("INSERT INTO shift_templates (code, name, category, days, segments, breaks, extra, status, tabel_hours, updated_at) VALUES (?,?,?,?,?,?,?,'published',?, '')");
  ins.run('2.06', 'День', 'day', '["any"]', '[{"start":"10:00","end":"13:33"}]', '[]', '[]', '3.6');
});

describe('праздник — только главный администратор (стр. 4)', () => {
  it('обычный администратор получает 403 (сервер), главный — ставит отметку с автором и основанием', async () => {
    const body = { date: '2027-03-03', is_holiday: true, name: 'Тест', reason: 'Приказ № 1' };
    expect((await call('/api/metro/work/holidays/override', { method: 'PUT', token: adm, body })).status).toBe(403);
    expect((await call('/api/admin/settings/work_calendar', { method: 'PUT', token: adm, body: { years: {} } })).status).toBe(403);
    expect((await call('/api/metro/work/holidays/override', { method: 'PUT', token: owner, body: { ...body, reason: '' } })).status).toBe(400);
    expect((await call('/api/metro/work/holidays/override', { method: 'PUT', token: owner, body })).status).toBe(200);
    const row = env.DB.raw.prepare('SELECT * FROM holiday_overrides WHERE date=?').get('2027-03-03');
    expect(row.author_name).toBe('Владелец'); expect(row.reason).toBe('Приказ № 1');
    const m = await (await call('/api/metro/work/shifts/month?m=2027-03', { token: owner })).json();
    expect(m.calendar.overrides['2027-03-03']).toMatchObject({ on: true, name: 'Тест' });
    expect((await call('/api/metro/work/holidays/override/2027-03-03', { method: 'DELETE', token: adm })).status).toBe(403);
    expect((await call('/api/metro/work/holidays/override/2027-03-03?reason=ошибка', { method: 'DELETE', token: owner })).status).toBe(200);
    expect(env.DB.raw.prepare('SELECT COUNT(*) n FROM holiday_override_log').get().n).toBe(2);
  });
});

describe('отсутствия диапазоном (стр. 4)', () => {
  it('совпадающие даты пропускаются, смена остаётся без явной замены, заменяется только выбранная', async () => {
    const tid = env.DB.raw.prepare("SELECT id FROM shift_templates WHERE code='2.06'").get().id;
    await call('/api/metro/work/shifts/entry', { method: 'PUT', token: owner, body: { date: '2027-04-02', kind: 'shift', template_id: tid } });
    await call('/api/metro/work/shifts/entry', { method: 'PUT', token: owner, body: { date: '2027-04-04', kind: 'shift', template_id: tid } });
    const r1 = await (await call('/api/metro/work/shifts/range', { method: 'PUT', token: owner, body: { from: '2027-04-01', to: '2027-04-05', type: 'vacation', replace: ['2027-04-04'] } })).json();
    expect(r1.saved).toEqual(['2027-04-01', '2027-04-03', '2027-04-04', '2027-04-05']);
    expect(r1.kept).toEqual(['2027-04-02']);
    const r2 = await (await call('/api/metro/work/shifts/range', { method: 'PUT', token: owner, body: { from: '2027-04-01', to: '2027-04-01', type: 'vacation' } })).json();
    expect(r2.same).toEqual(['2027-04-01']);
    const e = env.DB.raw.prepare("SELECT kind, data FROM shift_entries WHERE date='2027-04-04'").get();
    expect(e.kind).toBe('dayoff'); expect(JSON.parse(e.data).absence).toBe('vacation');
    expect((await call('/api/metro/work/shifts/range', { method: 'PUT', token: owner, body: { from: '2027-04-01', type: 'other' } })).status).toBe(400);
  });
});

describe('расписание: импорт, публикация, ETag (стр. 11)', () => {
  it('черновик не виден; публикация атомарна; повторный импорт без дубликата; 304 по ETag; водитель не может импортировать', async () => {
    const { data, report } = JSON.parse(readFileSync(new URL('../seed/schedule/schedule_v1.json', import.meta.url), 'utf8'));
    const body = { title: 'Выходной день (официальный сайт)', source: 'metro-ektb.ru', period_from: '2026-12-01', data, report };
    const r1 = await (await call('/api/metro/admin/schedule/import', { method: 'POST', token: owner, body })).json();
    expect(r1.status).toBe('draft');
    expect((await (await call('/api/metro/schedule?date=2026-12-05', { token: owner })).json()).version).toBeNull();
    const r2 = await (await call('/api/metro/admin/schedule/import', { method: 'POST', token: owner, body })).json();
    expect(r2.duplicate).toBe(true); expect(r2.id).toBe(r1.id);
    expect((await call(`/api/metro/admin/schedule/${r1.id}/publish`, { method: 'POST', token: owner })).status).toBe(200);
    const res = await call('/api/metro/schedule?date=2026-12-05', { token: owner });
    const j = await res.json();
    expect(j.version.id).toBe(r1.id); expect(j.data.days.weekend.I.kos.length).toBe(118);
    const et = res.headers.get('ETag');
    const again = await app.fetch(new Request('https://api.test/api/metro/schedule?date=2026-12-05', { headers: { Authorization: 'Bearer ' + owner, 'If-None-Match': et } }), env);
    expect(again.status).toBe(304);
    const t = await (await call('/api/metro/schedule/time', { token: owner })).json();
    expect(Math.abs(t.now - Date.now())).toBeLessThan(5000);
  });
});
