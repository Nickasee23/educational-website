import fs from 'node:fs';
const b = JSON.parse(fs.readFileSync('built.json', 'utf8'));
const q = (s) => s == null ? 'NULL' : "'" + String(s).replace(/'/g, "''") + "'";
const clean = (rows) => rows.map((r) => ({ route: r.route, time: r.time, plan: r.plan, actual: r.actual, note: r.note || '', ...(r.layout_ok === false ? { conflict: true, note: [r.note, 'не совпадает с раскладкой — требует сверки'].filter(Boolean).join('; ') } : {}) }));
const wd2 = [
  { route: 'М5', time: '7.53', plan: '20П', actual: '', note: 'в ведомости «7.37(20П)»' },
  { route: 'М4', time: '8.25', plan: '1_07', actual: '', note: 'дописано ручкой «(6.06)» — явка 6.06 = 1_07' },
  { route: 'М5', time: '8.38', plan: '21П', actual: '', note: 'в ведомости «8.13(21П)»' },
];
const sets = [
  { title: 'Чкаловская · 1 путь · будни (рабочий день)', day: 'weekday', track: '1', rows: clean(b.wd1.rows), note: 'Ведомость IMG_4311 «Ст. ЧКАЛОВСКАЯ 1 путь (РАБОЧИЙ)». Третья колонка — время явки; смена определена по раскладке будней 2026 (явка → код). В скобках — фактическая явка (баранка снята). Сверено с раскладкой: 162 из 164 строк совпали. Действует до 31.12.2026.' },
  { title: 'Чкаловская · 2 путь · будни (рабочий день)', day: 'weekday', track: '2', rows: wd2, note: 'Ведомость IMG_4312 «Ст. ЧКАЛОВСКАЯ 2 путь (РАБОЧИЙ)»: заполнены только 3 строки (остальные рейсы без смены явки). Действует до 31.12.2026.' },
  { title: 'Чкаловская · 1 путь · выходной', day: 'weekend', track: '1', rows: clean(b.we1.rows), note: 'Ведомость IMG_4309 «Ст. ЧКАЛОВСКАЯ 1 путь (ВЫХОДНОЙ №6)». В скобках — кто едет фактически. 21П/22П/23П — субботние названия 36П/37П/38П. Рукописная пометка внизу: «2_03 9.08 9.33(1) – 11.52(1) 3 бар, подменные заберите по возможности». Сверено с раскладкой: 110 из 112 строк совпали. Действует до 31.12.2026.' },
];
let sql = '-- Ведомости путей ст. Чкаловская (раскладки 2026). Повторный запуск не создаёт копий.\n';
for (const s of sets) sql += `INSERT INTO shift_sheets (title, doc_type, day_type, track, station, period_from, period_to, media_ids, rows, status, version, note, published_at) SELECT ${q(s.title)}, 'track_sheet', ${q(s.day)}, ${q(s.track)}, 'Чкаловская', '2026-01-01', '2026-12-31', '[]', ${q(JSON.stringify(s.rows))}, 'published', 1, ${q(s.note)}, strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE NOT EXISTS (SELECT 1 FROM shift_sheets WHERE title=${q(s.title)});\n`;
fs.writeFileSync('sheets2026.sql', sql);
console.log(sets.map((s) => s.title + ' ' + s.rows.length + ' / baranki ' + s.rows.filter((r) => r.actual && r.actual !== r.plan).length).join('\n'), sql.length);
