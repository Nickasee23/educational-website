import fs from 'node:fs';
import { parseLayout } from './parse.mjs';
const T = (t) => { const [h, m] = t.split('.'); return `${Number(h)}.${m}`; };
const min = (t) => { let [h, m] = t.split(/[.:]/).map(Number); if (h < 3) h += 24; return h * 60 + m; };
function load(day) {
  const L = parseLayout(day === 'weekday' ? './weekday.txt' : './weekend.txt');
  const byY = {}, segs = {};
  for (const s of L.shifts) {
    const y = s.rows.find((r) => r.label === 'Явка'); (byY[T(y.start.replace(':', '.'))] ||= []).push(s.code);
    for (const r of s.rows) { const m = /М\s?(\d+)/.exec(r.label); if (m && r.end) (segs[s.code] ||= []).push({ route: 'М' + m[1], t: min(r.start), e: min(r.end) < min(r.start) ? min(r.end) + 1440 : min(r.end), p: r.p1, label: r.label }); }
  }
  // «в Сб. – 21/22/23П»: 36П/37П/38П по субботам называются 21П/22П/23П (в Пт. 31П/32П/33П → 23П/24П/25П)
  const alias = day === 'weekend' ? { '21П': '36П', '22П': '37П', '23П': '38П' } : { '23П': '31П', '24П': '32П', '25П': '33П' };
  return { byY, segs, alias };
}
function build(file, day, track, byYavka) {
  const { byY, segs, alias } = load(day);
  const rows = [], issues = [];
  for (const raw of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!raw.trim() || raw.startsWith('#')) continue;
    const [route, time, val = '', note0 = ''] = raw.split('|').map((s) => s.trim());
    let plan = '', actual = '', note = note0;
    const m = /^([^()]*?)\s*(?:\(([^)]+)\))?$/.exec(val);
    const toCode = (v) => { v = v.trim(); if (!v) return ''; const cm = /(\d+П|\d_\d\d|\d{4}|\dГД)$/i.exec(v); if (cm) return cm[1].toUpperCase(); if (byYavka) { const c = byY[T(v)]; if (c && c.length === 1) return c[0]; } return ''; };
    if (val) {
      plan = toCode(m[1]); if (m[2]) { const a = toCode(m[2]); if (a) actual = a; else note = [note, `в скобках «${m[2]}»`].filter(Boolean).join('; '); }
      if (byYavka) note = [`явка ${val}`, note].filter(Boolean).join('; ');
      if (!plan) issues.push(`${route} ${time}: не определена смена по «${val}»`);
    }
    // сверка с раскладкой: кто по раскладке принимает этот маршрут в это время на этом пути
    const who = actual || plan; let ok = null;
    if (who) { const c = segs[who] ? who : alias[who]; const list = segs[c] || []; ok = list.some((s) => s.route === route && min(time) >= s.t - 2 && min(time) <= s.e + 2); }
    rows.push({ route, time, plan, actual: actual || '', note, layout_ok: ok });
  }
  const chk = rows.filter((r) => r.layout_ok === false);
  return { rows, issues, mism: chk.map((r) => `${r.route} ${r.time} ${r.plan}${r.actual ? '→' + r.actual : ''}`) };
}
const res = { wd1: build('wd1.txt', 'weekday', '1', true), we1: build('we1.txt', 'weekend', '1', false) };
for (const [k, v] of Object.entries(res)) { const n = v.rows.filter((r) => r.plan).length; console.log(k, 'rows', v.rows.length, 'with code', n, 'layout ok', v.rows.filter((r) => r.layout_ok).length, 'mismatch', v.mism.length); console.log(' issues', v.issues); console.log(' mism', v.mism.join(', ')); }
fs.writeFileSync('built.json', JSON.stringify(res, null, 1));
