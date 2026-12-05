// Запуск: TPL_JSON=<выгрузка shift_templates из wrangler --json> node gen.mjs → layouts2026.sql
import fs from 'node:fs';
import { parseLayout, typeOfLabel, check } from './parse.mjs';
const SET = '2026', TO = '2026-12-31';
const q = (v) => (v == null ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`);
const tpls = JSON.parse((() => { const t = fs.readFileSync(process.env.TPL_JSON || 'tpl_now.json', 'utf8'); return t.slice(t.indexOf('[')); })())[0].results;
const LEG_WD = [['Ч', 'линейный пункт на станции «Чкаловская»'], ['Д', 'главный (административный) корпус «Электродепо Калиновское»'], ['1', 'первый главный путь на станции «Чкаловская»'], ['2', 'второй главный путь на станции «Чкаловская»'], ['1ПК', 'первый главный путь на станции «Проспект Космонавтов»'], ['2ПК', 'второй главный путь на станции «Проспект Космонавтов»'], ['1Б', 'первый главный путь на станции «Ботаническая»'], ['2Б', 'второй главный путь на станции «Ботаническая»'], ['ГД', 'горячий резерв в депо'], ['ПЗ', 'технические и практические занятия в депо'], ['РЛ', 'работа в резерве линейного пункта'], ['Л.П.', 'линейный пункт на станции «Чкаловская»'], ['РР', 'реверсивная рукоятка'], ['МБ', 'обороты маршрутов на станции «Ботаническая»'], ['МК', 'обороты маршрутов на станции «Проспект Космонавтов»'], ['Перерыв', 'перерыв для отдыха и питания'], ['ПРМО', 'медосмотр']];
const LEG_WE = [['1', 'первый главный путь на станции «Чкаловская»'], ['2', 'второй главный путь на станции «Чкаловская»'], ['Ч', 'станция «Чкаловская»'], ['Д', '«Электродепо Калиновское»'], ['ГД', 'работа в горячем резерве депо'], ['ЛП', 'линейный пункт на станции «Чкаловская»'], ['ПРМО', 'прохождение предрейсового и послерейсового медицинского осмотра'], ['ПЕРЕРЫВ', 'предоставляемый перерыв для отдыха и питания']];
const min = (hm) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
const fmtDur = (d) => `${Math.floor(d / 60)} ч${d % 60 ? ` ${d % 60} мин` : ''}`;
const nameOf = (code, we) => {
  const r = /^([123])_(\d+)$/.exec(code); const sfx = we ? ' (выходной)' : '';
  if (r) return `${{ 1: 'Утренняя', 2: 'Дневная', 3: 'Ночная' }[r[1]]} М${Number(r[2])}${sfx}`;
  if (/ГД$/.test(code)) return `Горячий резерв в депо ${code}${sfx}`;
  if (/П$/.test(code)) return `Подмена ${code}${sfx}`;
  if (/^31\d\d$/.test(code)) return `Ночная М${Number(code.slice(2))}${sfx}`;
  return code + sfx;
};
const catOf = (code, sh) => { const c = code[0]; if (c === '1') return 'split'; if (c === '2') return 'day'; const y = min(sh.rows[0].start); return y < 14 * 60 ? 'day' : 'night'; };
const out = { expl: [], tpl: [], tplUpd: [], issues: [] };
for (const [file, kind] of [['weekday.txt', 'wd'], ['weekend.txt', 'we']]) {
  const L = parseLayout('./' + file); const we = kind === 'we';
  const src = we ? 'Раскладки выходной (Яндекс Диск), фото IMG_4296–4305' : 'Раскладки будни (Яндекс Диск), фото IMG_4283–4295';
  for (const sh of L.shifts) {
    const y = sh.rows.find((r) => r.label === 'Явка'), s = sh.rows.find((r) => r.label === 'Сдача');
    const ops = sh.rows.filter((r) => r.end).map((r) => { const o = { type: typeOfLabel(r.label), label: r.label, start: r.start, end: r.end }; if (r.p1) o.path_in = r.p1; if (r.p2) o.path_out = r.p2; if (r.note) { if (r.note.startsWith('!')) o.unclear = r.note.slice(1).trim(); else o.note = r.note; } return o; });
    const dur = (min(s.start) - min(y.start) + 1440) % 1440;
    const iss = check(sh); if (iss.length) out.issues.push(`${kind} ${sh.code}: ${iss.join('; ')}`);
    const durIssue = iss.find((x) => x.startsWith('длительность'));
    const variant = (we ? 'Выходной день' : 'Будни (рабочий день)') + (sh.variant && !/^(Подмены|Горячий резерв в депо)$/.test(sh.variant) ? ` · ${sh.variant}` : '');
    const meta = { yavka: `${y.start} (${y.p1})`, printed_end: `${s.start} (${s.p1})`, printed_total: `/${sh.dur}/ и ${sh.tabel}`, source: `${L.header}. ${src}`, layout_set: SET, legend: we ? LEG_WE : LEG_WD };
    const notes = [...sh.notes]; if (durIssue) notes.push(`На листе итог /${sh.dur}/, а от явки до сдачи ${fmtDur(dur)} — сверить с оригиналом.`);
    if (sh.variant && /в (Пт|Сб)\./.test(sh.variant)) notes.push(`На листе: «${sh.variant}».`);
    if (notes.length) meta.notes = notes.join('\n');
    const title = `Явка ${y.start} (${y.p1}), сдача ${s.start} (${s.p1}) · ${fmtDur(dur)} · в табель ${sh.tabel.replace('.', ',')} ч`;
    const status = 'published';
    // шаблон справочника: существующий (будни) или новый
    const daysWanted = we ? 'weekend' : 'weekday';
    const ex = tpls.filter((t) => t.code === sh.code && JSON.parse(t.days).includes(daysWanted));
    const breaks = ops.filter((o) => ['special', 'tech', 'lunch'].includes(o.type)).map((o) => ({ start: o.start, end: o.end, type: o.type, paid: true, ...(o.type === 'lunch' ? { status: 'Обед' } : {}) }));
    const basis = `${we ? 'Разъяснения выходного дня (вар. 3)' : 'Разъяснения рабочего дня (вар. 7)'} — раскладки до 31.12.2026`;
    let tplRef;
    if (ex.length) {
      for (const t of ex) {
        const seg = JSON.parse(t.segments)[0];
        if (seg.start !== y.start || seg.end !== s.start) out.issues.push(`шаблон ${t.id} ${t.code}: в справочнике ${seg.start}–${seg.end}, в раскладке ${y.start}–${s.start}`);
        out.tplUpd.push(`UPDATE shift_templates SET tabel_hours=COALESCE(tabel_hours, ${q(sh.tabel)}), layout_set=COALESCE(layout_set, '${SET}') WHERE id=${t.id};`);
      }
      tplRef = String(ex[0].id);
    } else {
      const days = we ? ['weekend'] : ['weekday'];
      out.tpl.push(`INSERT INTO shift_templates (code, name, category, days, segments, breaks, extra, basis, status, tabel_hours, layout_set, note, updated_at) SELECT ${q(sh.code)}, ${q(nameOf(sh.code, we))}, ${q(catOf(sh.code, sh))}, ${q(JSON.stringify(days))}, ${q(JSON.stringify([{ start: y.start, end: s.start }]))}, ${q(JSON.stringify(breaks))}, '[]', ${q(basis)}, 'published', ${q(sh.tabel)}, '${SET}', ${q(notes.join(' ') || null)}, strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE NOT EXISTS (SELECT 1 FROM shift_templates WHERE code=${q(sh.code)} AND days=${q(JSON.stringify(days))});`);
      tplRef = `(SELECT id FROM shift_templates WHERE code=${q(sh.code)} AND days=${q(JSON.stringify(days))} ORDER BY id LIMIT 1)`;
    }
    out.expl.push(`INSERT OR IGNORE INTO shift_explanations (code, template_id, variant, valid_from, valid_to, title, ops, meta, status, is_sample, ext_key, layout_set, updated_at) VALUES (${q(sh.code)}, ${tplRef}, ${q(variant)}, NULL, '${TO}', ${q(title)}, ${q(JSON.stringify(ops))}, ${q(JSON.stringify(meta))}, '${status}', 0, ${q(`rask${SET}:${kind}:${sh.code}`)}, '${SET}', strftime('%Y-%m-%dT%H:%M:%fZ','now'));`);
  }
}
// переходы
const tr = [], pairs = []; let block = null, idx = 0;
const DAYS = { 'mon-thu': [['mon', 'tue', 'wed', 'thu'], ['tue', 'wed', 'thu', 'fri'], 'mon-fri'], fri: [['fri'], ['sat'], 'fri-sat'], sat: [['sat'], ['sun'], 'sat-sun'], sun: [['sun'], ['mon'], 'sun-mon'] };
for (const line of fs.readFileSync('./transitions.txt', 'utf8').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue;
  if (line.startsWith('==')) { const [k, , title] = line.slice(2).trim().split('|'); block = { k, title, d: DAYS[k] }; idx = 0; continue; }
  const [n, y1, p1, s1, h1, gap, m, y2, s2, p2, h2, tot] = line.split('|');
  const note = `${block.title}: ${n} ${y1}–${s1} (${h1} ч), разрыв ${gap} ч, ${m} ${y2}–${s2} (${h2} ч), всего ${tot} ч`;
  tr.push(`INSERT INTO shift_transitions (night_code, morning_code, days, next_days, valid_from, valid_to, status, source, note, layout_set, updated_at) SELECT ${q(n)}, ${q(m)}, ${q(JSON.stringify(block.d[0]))}, ${q(JSON.stringify(block.d[1]))}, NULL, '${TO}', 'approved', 'Раскладки 2026 (лист «${block.title}»)', ${q(note)}, '${SET}', strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE NOT EXISTS (SELECT 1 FROM shift_transitions WHERE night_code=${q(n)} AND morning_code=${q(m)} AND days=${q(JSON.stringify(block.d[0]))} AND layout_set='${SET}');`);
  pairs.push(`INSERT OR IGNORE INTO shift_pairs (days, code1, start1, end1, place1, hours1, gap, code2, start2, end2, place2, hours2, total, status, is_sample, ext_key) VALUES (${q(block.d[2])}, ${q(n)}, ${q(y1.padStart(5, '0'))}, ${q(s1.padStart(5, '0'))}, ${q(p1)}, ${q(h1)}, ${q(gap)}, ${q(m)}, ${q(y2.padStart(5, '0'))}, ${q(s2.padStart(5, '0'))}, ${q(p2)}, ${q(h2)}, ${q(tot)}, 'published', 0, ${q(`rask${SET}:${block.d[2]}:${idx++}`)});`);
}
const sql = ['-- Раскладки 2026 (действуют до 31.12.2026). Только добавление; существующие строки: заполняются лишь пустые tabel_hours/layout_set.', ...out.tpl, ...out.tplUpd, ...out.expl, ...tr, ...pairs].join('\n');
fs.writeFileSync('layouts2026.sql', sql + '\n');
console.log('tpl new', out.tpl.length, 'tpl upd', out.tplUpd.length, 'expl', out.expl.length, 'trans', tr.length, 'pairs', pairs.length, 'bytes', sql.length, 'max stmt', Math.max(...sql.split('\n').map((s) => Buffer.byteLength(s))));
console.log(out.issues.join('\n'));
