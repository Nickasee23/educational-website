// Пересчёт таблиц переходов по раскладкам (раскладки — главный источник): явка/сдача/длительности берутся из разъяснений смен.
// Ночь Пн–Пт → раскладка будней; ночь Сб, Вс → раскладка выходного; утро Вт–Пт и Пн → будни, утро Сб, Вс → выходной.
import fs from 'node:fs';
import { parseLayout } from './parse.mjs';
const SET = '2026';
const q = (v) => (v == null ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`);
const min = (hm) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
const clk = (m) => `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`;
const dec = (m) => (Math.round((m / 60) * 10) / 10).toFixed(1).replace('.', ',');
const L = { weekday: parseLayout('./weekday.txt'), weekend: parseLayout('./weekend.txt') };
const info = (kind, code) => {
  const cands = L[kind].shifts.filter((s) => s.code === code);
  const sh = cands[0]; if (!sh) return null;
  const y = sh.rows.find((r) => r.label === 'Явка'), s = sh.rows.find((r) => r.label === 'Сдача');
  const a = min(y.start); let b = min(s.start); if (b < a) b += 1440;
  return { y: a, s: b, dur: b - a, place: (y.p1 || '').replace('Ч', 'ЧК'), splace: (s.p1 || '').replace('Ч', 'ЧК'), n: cands.length };
};
const BLOCK = { 'mon-thu': ['weekday', 'weekday', 'mon-fri'], fri: ['weekday', 'weekend', 'fri-sat'], sat: ['weekend', 'weekend', 'sat-sun'], sun: ['weekend', 'weekday', 'sun-mon'] };
const DAYS = { 'mon-thu': [['mon', 'tue', 'wed', 'thu'], ['tue', 'wed', 'thu', 'fri']], fri: [['fri'], ['sat']], sat: [['sat'], ['sun']], sun: [['sun'], ['mon']] };
let block = null, idx = 0; const sql = [], diffs = [], missing = [], out = [];
for (const line of fs.readFileSync('./transitions.txt', 'utf8').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue;
  if (line.startsWith('==')) { const [k] = line.slice(2).trim().split('|'); block = k; idx = 0; continue; }
  const [n, y1, p1, s1, h1, gap, m, y2, s2, p2, h2, tot] = line.split('|');
  const [kn, km, key] = BLOCK[block]; const a = info(kn, n), b = info(km, m); const ext = `rask${SET}:${key}:${idx++}`;
  if (!a || !b) { missing.push(`${block} ${n}→${m}: ${!a ? 'ночь' : 'утро'} не найдена в раскладке`); out.push(line); continue; }
  const gp = (b.y + 1440 - (a.s % 1440)) % 1440, total = a.dur + b.dur;
  const row = [n, clk(a.y).padStart(5, '0').replace(/^(\d):/, '$1:'), a.place || p1, clk(a.s), dec(a.dur), dec(gp), m, clk(b.y), clk(b.s), b.splace || p2, dec(b.dur), dec(total)];
  const old = [n, y1, p1, s1, h1, gap, m, y2, s2, p2, h2, tot];
  const ch = row.map((v, i) => (String(v) !== String(old[i]) ? `${['', 'явка', 'место', 'сдача', 'ч', 'разрыв', '', 'явка у', 'сдача у', 'место у', 'ч у', 'всего'][i]} ${old[i]}→${v}` : null)).filter(Boolean);
  if (ch.length) diffs.push(`${block} ${n}→${m}: ${ch.join('; ')}`);
  out.push(row.join('|'));
  if (!ch.length) continue; // совпадает с раскладкой — строку не трогаем
  const notes = `${({ 'mon-thu': 'ПЕРЕХОД С ПОНЕДЕЛЬНИКА ПО ПЯТНИЦУ', fri: 'ПЕРЕХОД С ПЯТНИЦЫ НА СУББОТУ', sat: 'ПЕРЕХОД С СУББОТЫ НА ВОСКРЕСЕНЬЕ', sun: 'ПЕРЕХОД С ВОСКРЕСЕНЬЯ НА ПОНЕДЕЛЬНИК' })[block]}: ${n} ${row[1]}–${row[3]} (${row[4]} ч), разрыв ${row[5]} ч, ${m} ${row[7]}–${row[8]} (${row[10]} ч), всего ${row[11]} ч`;
  const pad = (t) => t.padStart(5, '0');
  sql.push(`UPDATE shift_pairs SET start1=${q(pad(row[1]))}, end1=${q(pad(row[3]))}, place1=${q(row[2])}, hours1=${q(row[4])}, gap=${q(row[5])}, start2=${q(pad(row[7]))}, end2=${q(pad(row[8]))}, place2=${q(row[9])}, hours2=${q(row[10])}, total=${q(row[11])} WHERE ext_key=${q(ext)} AND code1=${q(n)} AND code2=${q(m)};`);
  sql.push(`UPDATE shift_transitions SET note=${q(notes + ' (время и часы — по раскладке)')}, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE layout_set='${SET}' AND night_code=${q(n)} AND morning_code=${q(m)} AND days=${q(JSON.stringify(DAYS[block][0]))};`);
}
fs.writeFileSync('transitions_fixed.txt', out.join('\n') + '\n');
fs.writeFileSync('transitions_fix.sql', '-- Таблицы переходов приведены к раскладкам 2026 (раскладки — источник истины)\n' + sql.join('\n') + '\n');
console.log('rows', out.length, 'changed', diffs.length); console.log(diffs.join('\n')); console.log('MISSING', missing);
