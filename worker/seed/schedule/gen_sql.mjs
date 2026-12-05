// node gen_sql.mjs > schedule_v2.sql — версия v2 (будни по ГПД + выходные v1), публикация и архивирование v1 одним пакетом
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const j = JSON.parse(execFileSync('node', [new URL('./build.mjs', import.meta.url).pathname], { maxBuffer: 1 << 26 }).toString());
const from = '2026-12-01';
const text = JSON.stringify(j.data);
const checksum = createHash('sha256').update(text + '|' + from + '|').digest('hex').slice(0, 24);
const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
const title = 'Будни (ГПД № 6 + таблица станции) и выходные (официальные таблицы) · v2';
const source = 'https://metro-ektb.ru/podrobnye-grafiki-po-stanciyam/ (выходные, 05.12.2026); ГПД рабочего дня вариант № 6 от 05.12.2026 и таблица станции Проспект Космонавтов → Ботаническая (фото)';
const now = new Date().toISOString();
console.log(`INSERT OR IGNORE INTO schedule_versions (title, source, period_from, period_to, status, data, report, checksum, created_at, checked_at, published_at) VALUES (${q(title)}, ${q(source)}, ${q(from)}, NULL, 'published', ${q(text)}, ${q(JSON.stringify(j.report))}, ${q(checksum)}, ${q(now)}, ${q(now)}, ${q(now)});`);
console.log(`UPDATE schedule_versions SET status='archived' WHERE checksum='e7067bab9c667a71a26823f5' AND EXISTS (SELECT 1 FROM schedule_versions WHERE checksum=${q(checksum)});`);
console.error('checksum', checksum, 'bytes', text.length);
