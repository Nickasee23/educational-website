// Конфиг расписания: число поездов в депо и стоянка на станции (только администратор), чтение — вошедшим.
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
  owner = await login('owner', 'Owner-pass-2026');
});
describe('конфиг расписания', () => {
  it('по умолчанию: депо 11, стоянка 30 с', async () => {
    const r = await (await call('/api/metro/schedule', { token: owner })).json();
    expect(r.config).toEqual({ depot_start: 11, dwell: 30 });
  });
  it('стоянку и депо можно менять раздельно; значения проверяются', async () => {
    expect((await call('/api/metro/admin/schedule/config', { method: 'PUT', token: owner, body: { dwell: 45 } })).status).toBe(200);
    expect((await call('/api/metro/admin/schedule/config', { method: 'PUT', token: owner, body: { depot_start: 14 } })).status).toBe(200);
    expect((await call('/api/metro/admin/schedule/config', { method: 'PUT', token: owner, body: { dwell: 5 } })).status).toBe(400);
    expect((await call('/api/metro/admin/schedule/config', { method: 'PUT', token: owner, body: { depot_start: 500 } })).status).toBe(400);
    const r = await (await call('/api/metro/schedule', { token: owner })).json();
    expect(r.config).toEqual({ depot_start: 14, dwell: 45 });
  });
});
