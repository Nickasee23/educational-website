import fs from 'node:fs';
const T = (s) => { const m = /^(\d{1,2})[.:](\d{2})$/.exec(s.trim()); if (!m) throw new Error('bad time ' + s); return `${m[1].padStart(2, '0')}:${m[2]}`; };
const min = (hm) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
export function parseLayout(file) {
  const out = []; let cur = null, header = '';
  for (const raw of fs.readFileSync(file, 'utf8').split('\n')) {
    const line = raw.trim(); if (!line) continue;
    if (line.startsWith('===')) { header = line.slice(3).trim(); continue; }
    if (line.startsWith('@')) { const [code, variant, dur, tabel] = line.slice(1).split('|').map((s) => s.trim()); cur = { code, variant, dur, tabel, rows: [], notes: [] }; out.push(cur); continue; }
    if (line.startsWith('#')) { cur.notes.push(line.slice(1).trim()); continue; }
    const [label, spec, note] = line.split('|').map((s) => s.trim());
    const m = /^(\d{1,2}[.:]\d{2})(?:\s*\(([^)]+)\))?(?:\s*-\s*(\d{1,2}[.:]\d{2})(?:\s*\(([^)]+)\))?)?$/.exec(spec);
    if (!m) throw new Error(`${cur.code}: bad spec ${spec}`);
    cur.rows.push({ label, start: T(m[1]), p1: m[2] || null, end: m[3] ? T(m[3]) : null, p2: m[4] || null, note: note || null });
  }
  return { header, shifts: out };
}
export const typeOfLabel = (l) => /^ПРМО/.test(l) ? 'medical' : /Специальн/.test(l) ? 'special' : /Технологич/.test(l) ? 'tech' : /^Перерыв/.test(l) ? 'lunch' : /\(ПЗ\)/.test(l) ? 'pz' : /Обороты/.test(l) ? 'turn' : /Пассажиром|Взять РР/.test(l) ? 'move' : /ГД/.test(l) ? 'gd' : /^Подмена/.test(l) ? 'sub' : /^(Работа|Приёмка|Приемка)/.test(l) ? 'work' : 'other';
export function check(sh) {
  const issues = []; const y = sh.rows.find((r) => r.label === 'Явка'), s = sh.rows.find((r) => r.label === 'Сдача');
  if (!y || !s) issues.push('нет явки/сдачи');
  const ops = sh.rows.filter((r) => r.end);
  let prev = y ? min(y.start) : null;
  for (const o of ops) {
    let a = min(o.start), b = min(o.end);
    if (prev != null && Math.abs(((a - prev + 1440 + 720) % 1440) - 720) > 0) issues.push(`разрыв/наложение перед «${o.label}» ${o.start} (пред. ${prev})`);
    prev = b;
  }
  if (s && prev != null && min(s.start) !== prev) issues.push(`сдача ${s.start} ≠ конец ${prev}`);
  if (y && s && sh.dur) { const d = (min(s.start) - min(y.start) + 1440) % 1440; const [h, m] = sh.dur.split('.').map(Number); if (d !== h * 60 + m) issues.push(`длительность ${Math.floor(d / 60)}.${String(d % 60).padStart(2, '0')} ≠ напечатано ${sh.dur}`); }
  return issues;
}
if (process.argv[2]) { const L = parseLayout(process.argv[2]); console.log(L.header, L.shifts.length); for (const sh of L.shifts) { const i = check(sh); if (i.length) console.log(sh.code, i.join('; ')); } }
