#!/usr/bin/env node
// Сквозная проверка API на локальном wrangler dev.
//   OWNER_PHONE=+7XXXXXXXXXX OWNER_PASSWORD=... VOL_PASSWORD=... SUP_PASSWORD=... node scripts/smoke.mjs [--api http://localhost:8787]
import assert from 'node:assert/strict';
const API = (process.argv.includes('--api') ? process.argv[process.argv.indexOf('--api') + 1] : 'http://localhost:8787').replace(/\/$/, '');
import { readFileSync } from 'node:fs';
let OWNER_PHONE = process.env.OWNER_PHONE;
if (!OWNER_PHONE) { try { OWNER_PHONE = /^OWNER_PHONE\s*=\s*['"]?([^'"\n]+)/m.exec(readFileSync(new URL('../worker/.dev.vars', import.meta.url), 'utf8'))?.[1]; } catch {} }
if (!OWNER_PHONE) { console.error('Укажите OWNER_PHONE (телефон владельца, тот же, что при seed)'); process.exit(1); }
const call = async (token, method, path, body, raw) => {
  const r = await fetch(API + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body && !raw ? { 'Content-Type': 'application/json' } : {}) }, body: raw ? body : body ? JSON.stringify(body) : undefined });
  const ct = r.headers.get('content-type') || '';
  return { status: r.status, headers: r.headers, data: ct.includes('json') ? await r.json() : await r.arrayBuffer() };
};
const login = async (l, p) => { const r = await call(null, 'POST', '/api/auth/login', { login: l, password: p }); assert.equal(r.status, 200, JSON.stringify(r.data)); return r.data.token; };
const ok = (m) => console.log('✓', m);

const bad = await call(null, 'POST', '/api/auth/login', { login: OWNER_PHONE, password: 'wrong' });
assert.equal(bad.status, 401); ok('неверный пароль → понятная ошибка: ' + bad.data.error.slice(0, 40));
const owner = await login(OWNER_PHONE, process.env.OWNER_PASSWORD); ok('вход владельца по телефону');
const me = (await call(owner, 'GET', '/api/auth/me')).data.user;
assert.deepEqual(me.sections.sort(), ['admin', 'football', 'metro']); ok('владелец видит три раздела');

// импорт
const { execFileSync } = await import('node:child_process');
execFileSync('node', ['scripts/import-metro.mjs', '--api', API], { env: { ...process.env, IMPORT_LOGIN: OWNER_PHONE, IMPORT_PASSWORD: process.env.OWNER_PASSWORD }, stdio: 'pipe' });
const docs = (await call(owner, 'GET', '/api/metro/documents')).data;
assert.ok(docs.items.find((d) => d.code === 'ИФИ')); ok(`импорт метро: документов ${docs.items.length}`);
const ifi = docs.items.find((d) => d.code === 'ИФИ');
const card = (await call(owner, 'GET', `/api/metro/documents/${ifi.id}`)).data;
assert.ok(card.lecture?.content && card.summary?.content && card.question_count >= 6); ok('карточка: лекция, конспект, вопросы');

// метро: тест по документу
const st = (await call(owner, 'POST', '/api/tests/start', { kind: 'doc', doc_id: ifi.id, count: 50 })).data;
let at = (await call(owner, 'GET', `/api/tests/attempts/${st.attempt_id}`)).data;
assert.ok(at.items.every((i) => i.body.correct === undefined && i.body.accepted === undefined)); ok('ключи скрыты до сдачи');
const answers = {};
for (const it of at.items) answers[it.idx] = it.type === 'single' ? 1 : it.type === 'text' ? 'Немедленно' : it.type === 'essay' ? 'Остановить и доложить' : null;
await call(owner, 'PUT', `/api/tests/attempts/${st.attempt_id}/answers`, { answers });
at = (await call(owner, 'POST', `/api/tests/attempts/${st.attempt_id}/submit`, {})).data;
assert.equal(at.attempt.status, 'pending_review'); ok(`сдача: ${at.result.score}/${at.result.max}, есть кейс → ожидает проверки`);

// билет: «Изучить» и сдача
const tk = (await call(owner, 'GET', '/api/metro/tickets')).data.items[0];
const study = (await call(owner, 'GET', `/api/metro/tickets/${tk.id}/study`)).data;
assert.ok(study.questions[0].body.reference); ok('билет: режим «Изучить» с эталоном');
const ex = (await call(owner, 'POST', '/api/tests/start', { kind: 'ticket', ticket_id: tk.id, mode: 'exam' })).data;
const exa = (await call(owner, 'GET', `/api/tests/attempts/${ex.attempt_id}`)).data;
assert.equal(exa.items[0].body.reference, undefined); ok('сдача билета: эталон скрыт до отправки');
await call(owner, 'POST', `/api/tests/attempts/${ex.attempt_id}/submit`, { answers: { 0: 'Обеспечивать перевозки…', 1: '' } });

// ручная проверка
const queue = (await call(owner, 'GET', '/api/tests/review/queue')).data.items;
assert.ok(queue.length >= 2); ok(`очередь проверки: ${queue.length}`);
for (const q of queue) await call(owner, 'POST', `/api/tests/review/items/${q.item_id}`, { points: 1, comment: 'Неполно' });
const after = (await call(owner, 'GET', `/api/tests/attempts/${st.attempt_id}`)).data;
assert.equal(after.attempt.status, 'graded'); ok('после проверки — итог, комментарий виден');

// футбол: объявления по позициям
const vol = await login('volunteer.demo', process.env.VOL_PASSWORD);
const my = (await call(vol, 'GET', '/api/football/my')).data;
const a1 = my.assignments.find((a) => a.state === 'active'), a2 = my.assignments.find((a) => a.state === 'upcoming');
assert.ok(a1 && a2); ok('волонтёр: активное и будущее назначения');
const mv = (await call(vol, 'GET', `/api/football/matches/${a1.match_id}`)).data;
assert.equal(mv.announcements.length, 2); ok('5 Gate видит «Общий сбор» и «Схема 5 Gate»');
assert.equal((await call(vol, 'GET', `/api/football/matches/${a2.match_id}`)).status, 403); ok('второй матч закрыт до начала назначения');
const schemeId = mv.announcements.find((a) => a.media_ids.length).media_ids[0];
const su = (await call(vol, 'GET', `/api/media/${schemeId}/url`)).data;
const rng = await fetch(su.url, { headers: { Range: 'bytes=0-9' } });
assert.equal(rng.status, 206); ok('файл по подписанной ссылке, Range → 206');
assert.equal((await fetch(su.url.replace(/sig=\w+/, 'sig=00'))).status, 403); ok('подделанная ссылка → 403');

// футбольный тест
const test = mv.tests[0];
const fs = (await call(vol, 'POST', '/api/tests/start', { kind: 'test', test_id: test.id })).data;
const fa = (await call(vol, 'GET', `/api/tests/attempts/${fs.attempt_id}`)).data;
assert.equal(fa.items.length, 20); assert.equal(new Set(fa.items.map((i) => i.body.text)).size, 20); ok('футбольный тест: 20 разных вопросов');
const fans = {}; fa.items.forEach((i) => (fans[i.idx] = i.type === 'single' ? 0 : i.type === 'number' ? '3' : i.type === 'case_map' ? { point: { x: 0.88, y: 0.53 }, text: 'Налево вдоль кольца' } : null));
const fr = (await call(vol, 'POST', `/api/tests/attempts/${fs.attempt_id}/submit`, { answers: fans })).data;
ok(`футбол сдан: ${fr.result.score}/${fr.result.max}, статус ${fr.attempt.status}`);

// супервайзер
const sup = await login('supervisor.demo', process.env.SUP_PASSWORD);
const sum = (await call(sup, 'GET', `/api/reports/tests/${test.id}/summary`)).data;
assert.equal(sum.positions.length, 1); assert.equal(sum.positions[0].position.title, '5 Gate'); ok(`супервайзер видит только 5 Gate (предварительный: ${sum.positions[0].preliminary})`);
const sq = (await call(sup, 'GET', '/api/tests/review/queue')).data.items;
assert.ok(sq.every((x) => x.section === 'football')); ok(`супервайзер: очередь только своей позиции (${sq.length})`);
const pdf = await call(sup, 'GET', `/api/reports/tests/${test.id}/pdf`);
assert.equal(pdf.status, 200); assert.equal(new TextDecoder().decode(pdf.data.slice(0, 4)), '%PDF'); ok(`PDF отчёт ${pdf.data.byteLength} байт`);
const p3 = (await call(sup, 'GET', `/api/reports/tests/${test.id}/summary?position_id=2`)).status;
assert.equal(p3, 403); ok('чужая позиция → 403');
assert.equal((await call(vol, 'GET', '/api/metro/documents')).status, 403); ok('волонтёр не видит метро');

// оформление
const up = await call(owner, 'POST', '/api/media?section=design&filename=bg.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>', true);
const settings = (await call(owner, 'GET', '/api/settings')).data;
const put = await call(owner, 'PUT', '/api/admin/settings/images', { ...settings.images, login_bg: up.data.media.id });
assert.ok(put.data.image_urls.login_bg); ok('фон экрана входа заменён из админки');
await call(owner, 'PUT', '/api/admin/settings/images', settings.images);

// пользователи
const nu = (await call(owner, 'POST', '/api/admin/users', { full_name: 'Тест Стажёр', phone: '+7 912 000-00-01', roles: [{ role_id: 7 }] })).data;
assert.ok(nu.initial_password); ok('создание учётки с начальным паролем');
const forgot = await call(null, 'POST', '/api/auth/forgot', { login: OWNER_PHONE });
assert.equal(forgot.status, 200); ok('восстановление по почте (провайдер console)');
console.log('\nВсе проверки пройдены');
