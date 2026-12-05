// Версия 2 ведомостей Чкаловской (ответы владельца 05.12.2026): рукописные пометки уточнены, «N бар» — число баранок.
// Новая версия публикуется, прежняя уходит в архив (откат: кнопка «Восстановить» в админке). Повторный запуск ничего не меняет.
import fs from 'node:fs';
import crypto from 'node:crypto';
const b = JSON.parse(fs.readFileSync('built.json', 'utf8'));
const q = (s) => (s == null ? 'NULL' : "'" + String(s).replace(/'/g, "''") + "'");
const clean = (rows, extra = {}) => rows.map((r) => {
  const o = { route: r.route, time: r.time, plan: r.plan, actual: r.actual, note: r.note || '' };
  if (r.layout_ok === false) { o.conflict = true; o.note = [o.note, 'не совпадает с раскладкой — требует сверки'].filter(Boolean).join('; '); }
  const k = extra[`${r.route}|${r.time}`]; if (k) Object.assign(o, k);
  return o;
});
const wd2 = [
  { route: 'М5', time: '7.53', plan: '20П', actual: '', note: 'в ведомости «7.37(20П)»' },
  { route: 'М4', time: '8.25', plan: '1_07', actual: '', note: 'дописано ручкой «(6.06)» — явка 6.06 = 1_07 (едет со 2 пути; подтверждено владельцем)' },
  { route: 'М5', time: '8.38', plan: '21П', actual: '', note: 'в ведомости «8.13(21П)»' },
];
const BAR = { 'М3|9.33': { baranki: 3 }, 'М1|7.33': { baranki: 2 }, 'М6|7.52': { baranki: 2 } };
const sets = [
  { title: 'Чкаловская · 1 путь · будни (рабочий день)', day: 'weekday', track: '1', rows: clean(b.wd1.rows), note: 'Ведомость IMG_4311 «Ст. ЧКАЛОВСКАЯ 1 путь (РАБОЧИЙ)». Третья колонка — время явки; смена определена по раскладке будней 2026 (явка → код). В скобках — фактическая явка (баранка снята). Рукописные пометки по М4 8.17, М10 8.26, М10 12.21 уточнены владельцем. Сверено с раскладкой: 162 из 164 строк совпали, 2 — «требует сверки». Действует до 31.12.2026.' },
  { title: 'Чкаловская · 2 путь · будни (рабочий день)', day: 'weekday', track: '2', rows: wd2, note: 'Ведомость IMG_4312 «Ст. ЧКАЛОВСКАЯ 2 путь (РАБОЧИЙ)»: заполнены только 3 строки (остальные рейсы без смены явки). Действует до 31.12.2026.' },
  { title: 'Чкаловская · 1 путь · выходной', day: 'weekend', track: '1', rows: clean(b.we1.rows, BAR), note: 'Ведомость IMG_4309 «Ст. ЧКАЛОВСКАЯ 1 путь (ВЫХОДНОЙ №6)». В скобках — кто едет фактически. Названия смен — как напечатано в ведомости (21П/22П/23П = 36П/37П/38П в раскладке выходного дня). Рукописная пометка внизу: «2_03 9.08 9.33(1) – 11.52(1) 3 бар, подменные заберите по возможности» (3 баранки на М3 9.33; «2 бар» — на М1 7.33 и М6 7.52). Сверено с раскладкой: 110 из 112 строк совпали, 2 — «требует сверки». Действует до 31.12.2026.' },
];
let sql = '-- Ведомости Чкаловской, версия 2 (ответы владельца). Новая версия публикуется, прежняя — в архив.\n';
for (const s of sets) {
  const rows = JSON.stringify(s.rows);
  const sum = crypto.createHash('sha256').update(rows + '|' + s.day + '|' + s.track + '|track_sheet').digest('hex').slice(0, 24);
  sql += `INSERT INTO shift_sheets (title, doc_type, day_type, track, station, period_from, period_to, media_ids, rows, status, version, prev_id, checksum, note, published_at) SELECT ${q(s.title)}, 'track_sheet', ${q(s.day)}, ${q(s.track)}, 'Чкаловская', '2026-01-01', '2026-12-31', '[]', ${q(rows)}, 'published', 2, (SELECT id FROM shift_sheets WHERE title=${q(s.title)} AND version=1 AND status='published' LIMIT 1), ${q(sum)}, ${q(s.note)}, strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE EXISTS (SELECT 1 FROM shift_sheets WHERE title=${q(s.title)} AND version=1 AND status='published') AND NOT EXISTS (SELECT 1 FROM shift_sheets WHERE title=${q(s.title)} AND version=2);\n`;
  sql += `UPDATE shift_sheets SET status='archived', updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE title=${q(s.title)} AND version=1 AND status='published' AND EXISTS (SELECT 1 FROM shift_sheets WHERE title=${q(s.title)} AND version=2 AND status='published');\n`;
}
fs.writeFileSync('sheets2026_v2.sql', sql);
console.log(sets.map((s) => `${s.title}: ${s.rows.length} rows, conflicts ${s.rows.filter((r) => r.conflict).length}, baranki ${s.rows.filter((r) => r.baranki).length}`).join('\n'), sql.length);
