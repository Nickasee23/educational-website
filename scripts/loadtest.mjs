#!/usr/bin/env node
// Лёгкий нагрузочный тест: N пользователей (lt_user_1..N, роль «Машинист»), C одновременных запросов к «горячим» страницам.
//   IMPORT_LOGIN=... IMPORT_PASSWORD=... node scripts/loadtest.mjs --api https://... [--users 15] [--conc 50] [--rounds 3] [--keep]
// Пользователи создаются через API и в конце отключаются (active=false); физически удалите: DELETE FROM users WHERE login LIKE 'lt_user_%'.
// Сценарии с записью в D1 (старт/сдача тестов: ~20–40 строк попыток на вызов + индексы + каскадное удаление) включаются ТОЛЬКО флагом --writes.
// Без флага — только чтение. На проде (бесплатный тариф: 100 000 записанных строк в сутки) запуск с --writes съедает квоту: 15×3×2 сценария ≈ 4–6 тыс. строк.
// Печатает по каждой странице: p50 / p95 / max (мс), ошибки, число запросов к D1 на вызов (заголовок X-D1-Queries).
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') ? [...a, [x.slice(2), arr[i + 1]?.startsWith('--') || arr[i + 1] === undefined ? true : arr[i + 1]]] : a), []));
const API = String(args.api || 'http://localhost:8787').replace(/\/$/, '');
const N = Number(args.users || 15), C = Number(args.conc || 50), ROUNDS = Number(args.rounds || 3);
const PW = 'LoadTest-2026-xx';
const WRITES = !!args.writes;
if (WRITES && !/localhost|127\.0\.0\.1/.test(API) && !args.yes) { console.error('--writes против удалённого API расходует квоту записей D1. Добавьте --yes, если это осознанно.'); process.exit(2); }
const call = async (path, { token, method = 'GET', body, etag } = {}) => {
  const t0 = performance.now();
  const r = await fetch(API + path, { method, headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}), ...(etag ? { 'If-None-Match': etag } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let j = null; try { j = JSON.parse(text); } catch {}
  if (r.status >= 500 && (globalThis.__e = (globalThis.__e || 0) + 1) <= 3) console.log('ERR', path.slice(0, 40), r.status, text.slice(0, 200).replace(/\s+/g, ' '));
  return { status: r.status, ms: performance.now() - t0, q: Number(r.headers.get('x-d1-queries') ?? NaN), trips: Number(r.headers.get('x-d1-trips') ?? NaN), j, etag: r.headers.get('etag'), bytes: text.length };
};
// OWNER_TOKEN — готовый токен владельца (локально), иначе вход по IMPORT_LOGIN/IMPORT_PASSWORD
const owner = process.env.OWNER_TOKEN ? { j: { token: process.env.OWNER_TOKEN } } : await call('/api/auth/login', { method: 'POST', body: { login: process.env.IMPORT_LOGIN, password: process.env.IMPORT_PASSWORD } });
if (!owner.j?.token) { console.error('Вход владельца не удался'); process.exit(1); }
const ot = owner.j.token;
const roles = (await call('/api/admin/roles', { token: ot })).j.roles;
const driver = roles.find((r) => r.code === 'driver').id;
for (const x of ((await call('/api/admin/users?q=lt_user_&limit=100', { token: ot })).j.users || []).filter((x) => x.login.startsWith('lt_user_') && !x.active)) await call(`/api/admin/users/${x.id}`, { token: ot, method: 'PUT', body: { ...x, active: true, roles: x.roles.map((r) => ({ role_id: r.role_id })) } });
const users = []; let loginErrors = 0;
for (let i = 1; i <= N; i++) {
  const login = `lt_user_${i}`;
  await call('/api/admin/users', { token: ot, method: 'POST', body: { login, full_name: `Нагрузка ${i}`, password: PW, roles: [{ role_id: driver }] } }); // повтор — 400 «заняты», это нормально
  let l; for (let k = 0; k < 4; k++) { l = await call('/api/auth/login', { method: 'POST', body: { login, password: PW } }); if (l.j?.token) break; loginErrors++; }
  if (!l.j?.token) { console.error('Вход не удался', login, l.status, l.j?.error); process.exit(1); }
  users.push({ login, token: l.j.token });
}
console.log(`повторов входа из-за ошибок: ${loginErrors}`);
console.log(`пользователей: ${users.length}, одновременных запросов: ${C}`);
const docs = (await call('/api/metro/documents', { token: users[0].token })).j.items;
const pubDocs = docs.filter((d) => d.question_count > 0);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const stats = {};
const rec = (name, r) => { (stats[name] ||= []).push(r); };
const scenarios = [
  ['GET /settings', (u) => call('/api/settings')],
  ['GET /auth/me', (u) => call('/api/auth/me', u)],
  ['GET /metro/documents', (u) => call('/api/metro/documents', u)],
  ['GET /metro/documents/:id', (u) => call(`/api/metro/documents/${pick(pubDocs).id}`, u)],
  ['GET /metro/memos', (u) => call('/api/metro/memos', u)],
  ['GET /metro/videos', (u) => call('/api/metro/videos', u)],
  ['GET /metro/tickets', (u) => call('/api/metro/tickets', u)],
  ['GET /metro/groups', (u) => call('/api/metro/groups', u)],
  ['GET /tests/my', (u) => call('/api/tests/my', u)],
  // t22
  ['GET /home/search', (u) => call(`/api/home/search?q=${encodeURIComponent(pick(['35П', 'пожар', 'давление', 'где сбор', 'тормоз']))}`, u)],
  ['GET /home/action', (u) => call('/api/home/action', u)],
  ['GET /metro/tests (каталог)', (u) => call('/api/metro/tests', u)],
  ['GET /tests/mistakes', (u) => call('/api/tests/mistakes', u)],
  ['GET /feedback/mine', (u) => call('/api/feedback/mine', u)],
  ['POST /tests/start+submit (20 вопр.)', async (u) => {
    const s = await call('/api/tests/start', { ...u, method: 'POST', body: { kind: 'doc', doc_id: pick(pubDocs).id, count: 20 } });
    rec('  └ POST /tests/start', s);
    if (!s.j?.attempt_id) return s;
    const g = await call(`/api/tests/attempts/${s.j.attempt_id}`, u); rec('  └ GET /tests/attempts/:id', g);
    const sub = await call(`/api/tests/attempts/${s.j.attempt_id}/submit`, { ...u, method: 'POST', body: { answers: {} } }); rec('  └ POST /tests/attempts/:id/submit', sub);
    return sub;
  }],
  ['POST /tests/start (все документы, 40)', async (u) => { const s = await call('/api/tests/start', { ...u, method: 'POST', body: { kind: 'all', count: 40 } }); if (s.j?.attempt_id) await call(`/api/tests/attempts/${s.j.attempt_id}/submit`, { ...u, method: 'POST', body: { answers: {} } }); return s; }],
];
const active = WRITES ? scenarios : scenarios.filter(([n]) => !n.startsWith('POST'));
if (!WRITES) console.log('режим только чтения (сценарии с записью — флаг --writes)');
const jobs = [];
for (let r = 0; r < ROUNDS; r++) for (const u of users) for (const sc of active) jobs.push([sc, u]);
for (let i = jobs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [jobs[i], jobs[j]] = [jobs[j], jobs[i]]; }
globalThis.__e = 0;
const t0 = performance.now();
let next = 0;
await Promise.all(Array.from({ length: C }, async () => { while (next < jobs.length) { const [sc, u] = jobs[next++]; try { rec(sc[0], await sc[1](u)); } catch (e) { rec(sc[0], { status: 0, ms: 0, q: NaN, err: e.message }); } } }));
const total = performance.now() - t0;
const pct = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))];
const rows = Object.entries(stats).map(([name, rs]) => { const ms = rs.map((r) => r.ms).sort((a, b) => a - b); const qs = rs.map((r) => r.q).filter((x) => !Number.isNaN(x)); const bad = rs.filter((r) => r.status === 0 || r.status >= 400).length;
  return { name, n: rs.length, p50: Math.round(pct(ms, 0.5)), p95: Math.round(pct(ms, 0.95)), max: Math.round(ms[ms.length - 1]), err: bad, codes: Object.entries(rs.reduce((a, r) => ((a[r.status] = (a[r.status] || 0) + 1), a), {})).filter(([k]) => k >= 400 || k == 0).map(([k, v]) => `${k}×${v}`).join(' '), d1: qs.length ? (qs.reduce((a, b) => a + b, 0) / qs.length).toFixed(1) : '—', kb: (rs.reduce((a, r) => a + (r.bytes || 0), 0) / rs.length / 1024).toFixed(1) }; });
console.log('\n| Страница | n | p50 мс | p95 мс | max мс | ошибок | коды | D1 запросов | КБ |\n|---|---|---|---|---|---|---|---|---|');
for (const r of rows) console.log(`| ${r.name} | ${r.n} | ${r.p50} | ${r.p95} | ${r.max} | ${r.err} | ${r.codes} | ${r.d1} | ${r.kb} |`);
const all = Object.values(stats).flat();
console.log(`\nвсего запросов: ${all.length}, за ${(total / 1000).toFixed(1)} с (${(all.length / (total / 1000)).toFixed(1)} запр/с), ошибок: ${all.filter((r) => r.status === 0 || r.status >= 400).length}`);
if (!args.keep) { const list = (await call('/api/admin/users?q=lt_user_&limit=100', { token: ot })).j.users || []; let del = 0; for (const x of list.filter((x) => x.login.startsWith('lt_user_'))) { const r = await call(`/api/admin/users/${x.id}`, { token: ot, method: 'DELETE' }); if (r.status === 200) del++; } console.log(`временных пользователей удалено: ${del}`); }
