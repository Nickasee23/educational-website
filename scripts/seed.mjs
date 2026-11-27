#!/usr/bin/env node
// Начальное наполнение БД: главный администратор + примерные данные футбола (с пометкой «Пример»).
//   node scripts/seed.mjs --local            (локальная D1 для wrangler dev)
//   node scripts/seed.mjs --remote           (боевая D1; запускать один раз после миграций)
//   --no-samples       без примеров футбола
//   --owner-email x@y  почта главного администратора (для восстановления пароля)
//   --reset-owner      сгенерировать новый пароль владельцу, если он уже есть
// Пароли генерируются при запуске, печатаются ОДИН раз в консоль и нигде не сохраняются.
import { writeFile, rm, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { hashPassword, generatePassword } from '../worker/src/util.js';

const argv = process.argv.slice(2);
const remote = argv.includes('--remote');
const samples = !argv.includes('--no-samples');
const ownerEmail = argv.includes('--owner-email') ? argv[argv.indexOf('--owner-email') + 1] : null;
const resetOwner = argv.includes('--reset-owner');
const workerDir = join(dirname(fileURLToPath(import.meta.url)), '../worker');
const q = (s) => (s === null || s === undefined ? 'NULL' : `'${String(s).replace(/'/g, "''")}'`);
const wr = (args, opts = {}) => execFileSync('npx', ['wrangler', ...args], { cwd: workerDir, stdio: opts.capture ? 'pipe' : 'inherit', encoding: 'utf8' });
const target = remote ? '--remote' : '--local';

const OWNER = { full_name: 'Никита', phone: '+7XXXXXXXXXX', login: '+7XXXXXXXXXX' };
const printed = [];
const sql = [];

const ownerPass = generatePassword(14);
const ownerHash = await hashPassword(ownerPass);
sql.push(`INSERT INTO users (login, phone, email, full_name, password_hash, is_owner, must_change_password) VALUES (${q(OWNER.login)}, ${q(OWNER.phone)}, ${q(ownerEmail)}, ${q(OWNER.full_name)}, ${q(ownerHash)}, 1, 0)
  ON CONFLICT(login) DO UPDATE SET is_owner=1${resetOwner ? ', password_hash=excluded.password_hash' : ''}${ownerEmail ? ', email=excluded.email' : ''};`);
sql.push(`INSERT OR IGNORE INTO user_roles (user_id, role_id) SELECT u.id, r.id FROM users u, roles r WHERE u.login=${q(OWNER.login)} AND r.section='admin' AND r.code='owner';`);
printed.push(['Главный администратор', OWNER.full_name, OWNER.phone, ownerPass, resetOwner ? '(новый пароль, если учётка уже была)' : '(если учётка уже была — пароль НЕ изменён, используйте --reset-owner)']);

if (samples) {
  // Схема арены (SVG) для практического кейса — кладём в R2
  const dir = await mkdtemp(join(tmpdir(), 'seed-'));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><rect width="800" height="500" fill="#eef3f8"/><text x="400" y="30" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#c0392b">ПРИМЕР схемы — замените на утверждённую</text><ellipse cx="400" cy="270" rx="300" ry="190" fill="#cfd8e3" stroke="#56677a" stroke-width="4"/><rect x="250" y="190" width="300" height="160" fill="#4caf50" stroke="#fff" stroke-width="3"/><text x="400" y="278" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#fff">Поле</text><g font-family="sans-serif" font-size="16" fill="#0b1f3a"><text x="70" y="275">1 Gate</text><text x="370" y="470">3 Gate</text><text x="670" y="275">5 Gate</text><text x="380" y="110">Трибуна А</text><text x="380" y="435">Трибуна С</text></g><rect x="660" y="245" width="90" height="45" fill="none" stroke="#0a5bd8" stroke-width="3" stroke-dasharray="6 4"/></svg>`;
  const svgPath = join(dir, 'map.svg');
  await writeFile(svgPath, svg);
  const key = 'football/sample-arena-map.svg';
  wr(['r2', 'object', 'put', `uchebny-centr-media/${key}`, '--file', svgPath, '--content-type', 'image/svg+xml', target]);
  await rm(dir, { recursive: true, force: true });
  sql.push(`INSERT OR IGNORE INTO media (r2_key, filename, mime, size, kind, visibility, section, title) VALUES (${q(key)}, 'sample-arena-map.svg', 'image/svg+xml', ${svg.length}, 'image', 'private', 'football', 'Пример: схема арены');`);

  const day = 86400000, now = Date.now();
  const iso = (t) => new Date(t).toISOString();
  const m1 = iso(now + 3 * day), m2 = iso(now + 10 * day);
  sql.push(`INSERT INTO matches (title, teams, starts_at, venue, is_sample) VALUES ('Пример: матч 1', 'Урал — Команда А (пример)', ${q(m1)}, 'Екатеринбург Арена', 1), ('Пример: матч 2', 'Урал — Команда Б (пример)', ${q(m2)}, 'Екатеринбург Арена', 1);`);

  const users = [
    { full_name: 'Пример: Волонтёр Иван', login: 'volunteer.demo' },
    { full_name: 'Пример: Супервайзер Ольга', login: 'supervisor.demo' },
  ];
  for (const u of users) {
    const p = generatePassword(10);
    u.pass = p;
    sql.push(`INSERT INTO users (login, full_name, password_hash, must_change_password) VALUES (${q(u.login)}, ${q(u.full_name)}, ${q(await hashPassword(p))}, 0) ON CONFLICT(login) DO UPDATE SET password_hash=excluded.password_hash;`);
    printed.push(['Пример', u.full_name, u.login, p, '']);
  }
  const M = (n) => `(SELECT id FROM matches WHERE title='Пример: матч ${n}' ORDER BY id DESC LIMIT 1)`;
  const P = (t) => `(SELECT id FROM positions WHERE title=${q(t)})`;
  const U = (l) => `(SELECT id FROM users WHERE login=${q(l)})`;
  const open = iso(now - day);
  sql.push(`INSERT OR IGNORE INTO user_roles (user_id, role_id) SELECT ${U('volunteer.demo')}, id FROM roles WHERE section='football' AND code='volunteer';`);
  sql.push(`INSERT OR IGNORE INTO user_roles (user_id, role_id) SELECT ${U('supervisor.demo')}, id FROM roles WHERE section='football' AND code='supervisor';`);
  sql.push(`INSERT OR IGNORE INTO assignments (user_id, match_id, position_id, role, starts_at, ends_at) VALUES
    (${U('volunteer.demo')}, ${M(1)}, ${P('5 Gate')}, 'volunteer', ${q(open)}, ${q(iso(now + 4 * day))}),
    (${U('volunteer.demo')}, ${M(2)}, ${P('3 Gate')}, 'volunteer', ${q(iso(now + 8 * day))}, ${q(iso(now + 11 * day))}),
    (${U('supervisor.demo')}, ${M(1)}, ${P('5 Gate')}, 'supervisor', ${q(open)}, ${q(iso(now + 4 * day))});`);
  sql.push(`INSERT INTO announcements (match_id, title, body, all_positions, status, is_sample) VALUES
    (${M(1)}, 'Пример: Общий сбор', 'ПРИМЕР. Сбор всех волонтёров за 3 часа до матча у входа 1 Gate. Возьмите паспорт и аккредитацию.', 1, 'published', 1),
    (${M(1)}, 'Пример: Схема входа 5 Gate', 'ПРИМЕР. Видна только позиции 5 Gate этого матча. Схема — во вложении.', 0, 'published', 1);`);
  sql.push(`INSERT INTO announcement_positions (announcement_id, position_id) SELECT a.id, ${P('5 Gate')} FROM announcements a WHERE a.title='Пример: Схема входа 5 Gate';`);
  sql.push(`UPDATE announcements SET media_ids='[' || (SELECT id FROM media WHERE r2_key=${q(key)}) || ']' WHERE title='Пример: Схема входа 5 Gate';`);
  sql.push(`INSERT INTO videos (section, title, topic, external_url, status, is_sample) VALUES ('football', 'Пример: инструктаж волонтёра (внешняя ссылка)', 'Инструктаж', 'https://disk.yandex.ru/', 'published', 1);`);
  sql.push(`INSERT INTO lessons (title, goal, body, status, is_sample) VALUES ('Пример: работа на входной группе', 'ПРИМЕР. Понять порядок встречи зрителей', '## Пример урока\\n\\n1. Поприветствуйте зрителя.\\n2. Проверьте билет.\\n3. Подскажите путь к сектору.', 'published', 1);`);
  sql.push(`INSERT INTO faq (question, answer, sort, is_sample) VALUES ('Пример: где получить форму?', 'ПРИМЕР. В штабе волонтёров, за 3 часа до матча.', 1, 1), ('Пример: что делать, если зритель потерял билет?', 'ПРИМЕР. Направить к кассам / в штаб.', 2, 1);`);

  // 22 примерных вопроса (банк ≥ 20) — все помечены «Пример»
  const qs = [];
  for (let i = 1; i <= 20; i++) qs.push({ type: 'single', body: { text: `Пример вопроса №${i}: к кому обратиться при конфликтной ситуации со зрителем?`, options: ['К супервайзеру позиции', 'Решить самому силой', 'Игнорировать'], correct: 0 } });
  qs.push({ type: 'number', body: { text: 'Пример: за сколько часов до матча общий сбор?', value: 3, tolerance: 0, unit: 'ч' } });
  qs.push({ type: 'case_map', max: 4, body: { text: 'Пример кейса: покажите на схеме свою позицию 5 Gate и объясните зрителю путь к Трибуне А.', image_media_id: '__MAP__', zone: { x: 0.82, y: 0.48, w: 0.13, h: 0.11 }, point_points: 2, criteria: '2 балла за понятное и вежливое объяснение пути', reference: 'От 5 Gate вдоль внешнего кольца по часовой стрелке к Трибуне А.' } });
  for (const [i, x] of qs.entries()) {
    sql.push(`INSERT INTO questions (section, topic, difficulty, status, is_sample, ext_key) VALUES ('football', 'Пример', 'easy', 'published', 1, 'sample-football-${i + 1}') ON CONFLICT(ext_key) DO NOTHING;`);
    const body = `REPLACE(${q(JSON.stringify(x.body))}, '"__MAP__"', (SELECT CAST(id AS TEXT) FROM media WHERE r2_key=${q(key)}))`;
    sql.push(`INSERT OR IGNORE INTO question_versions (question_id, version, type, body, max_points, source_ref) SELECT id, 1, ${q(x.type)}, ${body}, ${x.max || 1}, 'Пример' FROM questions WHERE ext_key='sample-football-${i + 1}';`);
    sql.push(`UPDATE questions SET current_version_id=(SELECT v.id FROM question_versions v WHERE v.question_id=questions.id AND v.version=1) WHERE ext_key='sample-football-${i + 1}';`);
  }
  const cfg = (n) => `json_object('match_id', ${M(n)}, 'position_ids', json_array(${P('5 Gate')}, ${P('3 Gate')}), 'level', 'easy', 'difficulty', 'easy', 'pass_pct', 70, 'count', 20, 'opens_at', ${q(open)}, 'closes_at', ${q(iso(now + 4 * day))})`;
  sql.push(`INSERT INTO tests (section, kind, title, config, status, is_sample) VALUES ('football', 'football', 'Пример: тест волонтёра (20 вопросов)', ${cfg(1)}, 'published', 1);`);
}

const dir = await mkdtemp(join(tmpdir(), 'seed-sql-'));
const file = join(dir, 'seed.sql');
await writeFile(file, sql.join('\n'));
try {
  wr(['d1', 'execute', 'DB', target, '--file', file, '-y'], { capture: true });
} catch (e) {
  console.error('Ошибка выполнения SQL:', e.stdout || '', e.stderr || e.message);
  process.exit(1);
} finally {
  await rm(dir, { recursive: true, force: true });
}
console.log('\n=== Учётные записи (пароли показываются один раз, сохраните в надёжном месте) ===');
for (const [kind, name, login, pass, note] of printed) console.log(`${kind}: ${name}\n  логин: ${login}\n  пароль: ${pass} ${note}`);
console.log('');
