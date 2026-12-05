// Сквозные тесты обновления «Личный кабинет»: часы в табель, переходы ночь→утро, нормы календаря: настоящее приложение + настоящая схема SQLite (все миграции) вместо D1.
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import app from '../src/index.js';
import { hashPassword } from '../src/util.js';

// --- мини-адаптер D1 поверх node:sqlite ---
function makeD1() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  for (const f of readdirSync(new URL('../migrations', import.meta.url)).sort()) db.exec(readFileSync(new URL('../migrations/' + f, import.meta.url), 'utf8'));
  const exec = (sql, args) => {
    const st = db.prepare(sql);
    if (/^\s*(SELECT|WITH)\b|\bRETURNING\b/i.test(sql)) return { results: st.all(...args), meta: { changes: 0 } };
    const r = st.run(...args);
    return { results: [], meta: { changes: Number(r.changes) } };
  };
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    first: async () => exec(sql, args).results[0] ?? null,
    all: async () => exec(sql, args),
    run: async () => exec(sql, args),
  });
  return { raw: db, prepare: (sql) => stmt(sql), batch: async (list) => { db.exec('BEGIN'); try { const out = list.map((s) => exec(s.sql, s.args)); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
}
const makeKV = () => { const m = new Map(); return { get: async (k, t) => { const v = m.get(k); if (v === undefined) return null; return t === 'json' ? JSON.parse(v) : v; }, put: async (k, v) => { m.set(k, String(v)); }, delete: async (k) => { m.delete(k); } }; };


let env;
const call = (path, { method = 'GET', token, body, ip = '1.1.1.1' } = {}) => app.fetch(new Request('https://api.test' + path, {
  method, headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip, ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined }), env);
const j = async (r) => ({ ...(await r.json()), http: r.status });
let tok;
const XML2026 = { year: 2026, months: [
  { month: 1, days: '1,2,3,4,5,6,7,8,9+,10,11,17,18,24,25,31' }, { month: 2, days: '1,7,8,14,15,21,22,23,28' }, { month: 3, days: '1,7,8,9+,14,15,21,22,28,29' },
  { month: 4, days: '4,5,11,12,18,19,25,26,30*' }, { month: 5, days: '1,2,3,8*,9,10,11+,16,17,23,24,30,31' }, { month: 6, days: '6,7,11*,12,13,14,20,21,27,28' },
  { month: 7, days: '4,5,11,12,18,19,25,26' }, { month: 8, days: '1,2,8,9,15,16,22,23,29,30' }, { month: 9, days: '5,6,12,13,19,20,26,27' },
  { month: 10, days: '3,4,10,11,17,18,24,25,31' }, { month: 11, days: '1,3*,4,7,8,14,15,21,22,28,29' }, { month: 12, days: '5,6,12,13,19,20,26,27,31+' } ] };

beforeAll(async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
  env = { ALLOWED_ORIGINS: '*', DB: makeD1(), KV: makeKV() };
  env.DB.raw.prepare('INSERT INTO users (login, full_name, password_hash, is_owner) VALUES (?,?,?,1)').run('owner', 'Владелец', await hashPassword('Owner-pass-2026'));
  const ins = env.DB.raw.prepare("INSERT INTO shift_templates (code, name, category, days, segments, breaks, extra, status, tabel_hours, updated_at) VALUES (?,?,?,?,?,?,?,'published',?, '')");
  ins.run('3.08', 'Ночная', 'night', '["any"]', '[{"start":"21:10","end":"01:40"}]', '[]', '[]', '4.5');
  ins.run('1.02', 'Утро', 'split', '["any"]', '[{"start":"05:20","end":"08:53"}]', '[]', '[]', '3.6');
  ins.run('2.06', 'День', 'day', '["any"]', '[{"start":"10:00","end":"13:33"}]', '[]', '[]', null);
  const r = await j(await call('/api/auth/login', { method: 'POST', body: { login: 'owner', password: 'Owner-pass-2026' } }));
  tok = r.token;
  if (!tok) throw new Error('login ' + JSON.stringify(r));
});
const tplId = (code) => env.DB.raw.prepare('SELECT id FROM shift_templates WHERE code=?').get(code).id;
const entry = (date) => { const r = env.DB.raw.prepare('SELECT * FROM shift_entries WHERE date=?').get(date); return r ? { ...r, data: JSON.parse(r.data) } : null; };

describe('часы в табель', () => {
  it('редактор задаёт «3,6» → хранится 3.6; неверное значение — 400', async () => {
    const id = tplId('2.06');
    expect((await call(`/api/metro/admin/work/shifts/${id}`, { method: 'PUT', token: tok, body: { tabel_hours: 'abc' } })).status).toBe(400);
    expect((await call(`/api/metro/admin/work/shifts/${id}`, { method: 'PUT', token: tok, body: { tabel_hours: '3,6' } })).status).toBe(200);
    expect(env.DB.raw.prepare('SELECT tabel_hours FROM shift_templates WHERE id=?').get(id).tabel_hours).toBe('3.6');
  });
  it('запись календаря копирует значение справочника; ручное уточнение на дату хранится отдельно', async () => {
    await call('/api/metro/work/shifts/entry', { method: 'PUT', token: tok, body: { date: '2026-12-01', kind: 'shift', template_id: tplId('2.06'), tabel_manual: '3,7' } });
    const e = entry('2026-12-01');
    expect(e.data.tabel_hours).toBe('3.6'); expect(e.data.tabel_manual).toBe('3.7');
  });
});

describe('переход ночь → утро', () => {
  it('ночная и утренняя сохраняются одной операцией; повтор не удваивает', async () => {
    const body = { date: '2026-12-04', kind: 'shift', template_id: tplId('3.08'), with_morning: { template_id: tplId('1.02') } };
    for (let i = 0; i < 2; i++) expect((await call('/api/metro/work/shifts/entry', { method: 'PUT', token: tok, body })).status).toBe(200);
    const m = entry('2026-12-05');
    expect(m.data.code).toBe('1.02'); expect(m.data.origin).toMatchObject({ type: 'transition', night_date: '2026-12-04' });
    expect(env.DB.raw.prepare("SELECT COUNT(*) n FROM shift_entries WHERE date='2026-12-05'").get().n).toBe(1);
  });
  it('занятый следующий день не перезаписывается без явного выбора', async () => {
    await call('/api/metro/work/shifts/entry', { method: 'PUT', token: tok, body: { date: '2026-12-08', kind: 'shift', template_id: tplId('2.06') } });
    const r = await call('/api/metro/work/shifts/entry', { method: 'PUT', token: tok, body: { date: '2026-12-07', kind: 'shift', template_id: tplId('3.08'), with_morning: { template_id: tplId('1.02') } } });
    expect(r.status).toBe(409);
    expect(entry('2026-12-07')).toBeNull(); // ночная тоже не записана — операция целиком
    expect(entry('2026-12-08').data.code).toBe('2.06');
    expect((await call('/api/metro/work/shifts/entry', { method: 'PUT', token: tok, body: { date: '2026-12-07', kind: 'shift', template_id: tplId('3.08'), with_morning: { template_id: tplId('1.02'), replace: true } } })).status).toBe(200);
    expect(entry('2026-12-08').data.code).toBe('1.02');
  });
  it('очистка ночной с «снять утреннюю» удаляет только автодобавленное утро', async () => {
    await call('/api/metro/work/shifts/entry', { method: 'PUT', token: tok, body: { date: '2026-12-04', kind: 'clear', morning_action: 'remove' } });
    expect(entry('2026-12-04')).toBeNull(); expect(entry('2026-12-05')).toBeNull();
    await call('/api/metro/work/shifts/entry', { method: 'PUT', token: tok, body: { date: '2026-12-01', kind: 'clear', morning_action: 'remove' } });
    expect(entry('2026-12-02')).toBeNull();
  });
  it('таблица переходов: редактор добавляет, машинист видит только утверждённые', async () => {
    await call('/api/metro/admin/work/transitions', { method: 'POST', token: tok, body: { night_code: '3.08', morning_code: '1.02', status: 'approved', source: 'тест' } });
    await call('/api/metro/admin/work/transitions', { method: 'POST', token: tok, body: { night_code: '3.09', morning_code: '1.03', status: 'draft' } });
    const r = await j(await call('/api/metro/work/shifts/transitions', { token: tok }));
    expect(r.items.map((x) => [x.night_code, x.morning_code])).toEqual([['3.08', '1.02']]);
  });
});

describe('нормы по производственному календарю', () => {
  it('сбой источника без сохранённой версии — «норма ещё не получена»', async () => {
    const f = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('down'));
    const r = await j(await call('/api/metro/work/calendar/2026', { token: tok }));
    expect(r.http).toBe(200); expect(r.message).toBe('Официальная норма за выбранный год ещё не получена');
    f.mockRestore();
  });
  it('2026: 440/493/528/511, год 1972; кэш в D1 — второй запрос без обращения к источнику; сбой при обновлении — прежняя версия', async () => {
    let f = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(XML2026), { status: 200 }));
    const r = await j(await call('/api/metro/work/calendar/2026', { token: tok }));
    expect(r.quarters).toEqual([440, 493, 528, 511]); expect(r.year_total).toBe(1972); expect(r.status).toBe('confirmed');
    expect(r.months.map((m) => m.norm)).toEqual([120, 152, 168, 175, 151, 167, 184, 168, 176, 176, 159, 176]);
    await call('/api/metro/work/calendar/2026', { token: tok });
    expect(f).toHaveBeenCalledTimes(1);
    f.mockRestore();
    f = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('down'));
    const r2 = await j(await call('/api/metro/work/calendar/2026?refresh=1', { token: tok }));
    expect(r2.year_total).toBe(1972); expect(r2.refresh_error).toBeTruthy();
    f.mockRestore();
  });
  it('расхождение с опубликованными итогами — версия черновая, расчёт остаётся на подтверждённой', async () => {
    const bad = { ...XML2026, months: XML2026.months.map((m) => (m.month === 7 ? { month: 7, days: '4,5,11,12,18,19,25,26,31' } : m)) };
    const f = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(bad), { status: 200 }));
    const r = await j(await call('/api/metro/work/calendar/2026?refresh=1', { token: tok }));
    expect(r.year_total).toBe(1972); expect(r.draft_newer).toBe(true);
    f.mockRestore();
  });
});

describe('Найти инструкцию', () => {
  it('индекс строится по расписанию; опечатки, формы слов и синонимы; ссылка на пункт', async () => {
    const { cronDocIndex } = await import('../src/docsearch.js');
    const d = env.DB.raw.prepare("INSERT INTO documents (code, title, status, edition) VALUES ('Э2Е21Т', 'Инструкция по неисправностям', 'published', 'утв. 30.12.2021') RETURNING id").get().id;
    const md = '# 5. Неисправности управления дверьми\n\n## 5.2. Не закрываются двери.\n\n5.2.1. Не закрываются двери на всем поезде. Проверить положение выключателя.\n\n## 6. Тормоза\n\nПри неисправности тормозов вагона действовать по пункту 6.1.\n\n## 6.1 Неисправности управления или контроля дверей\n\n6.1.3. А-21 отключается (не восстанавливается) при отключенном ВУД. Восстановить А-21, закрыть двери.\n\n6.1.4. А-21 отключился при включенном ВУД (К.З. в 16 проводе). Перейти на управление от КРУ.';
    env.DB.raw.prepare("INSERT INTO doc_materials (document_id, kind, content, status, updated_at) VALUES (?, 'lecture', ?, 'published', '2026-12-05T00:00:00Z')").run(d, md);
    const hidden = env.DB.raw.prepare("INSERT INTO documents (code, title, status) VALUES ('Черновик', 'Черновик', 'draft') RETURNING id").get().id;
    env.DB.raw.prepare("INSERT INTO doc_materials (document_id, kind, content, status) VALUES (?, 'lecture', '# Двери не закрываются', 'published')").run(hidden);
    expect(await cronDocIndex(env)).toBe(1);
    const s = async (q) => j(await call('/api/metro/instr/search?q=' + encodeURIComponent(q), { token: tok }));
    const a = await s('не закрываются двери');
    expect(a.items[0]).toMatchObject({ doc_id: d, clause: '5.2', anchor: 'h-5-2-не-закрываются-двери', edition: 'утв. 30.12.2021' });
    expect(a.items.every((x) => x.doc_id === d)).toBe(true); // черновик в выдачу не попадает
    expect((await s('поломались двери')).items.length).toBeGreaterThan(0);
    expect((await s('неисправность тормозов')).items[0].section).toContain('Тормоза');
    const typo = await s('двери не закрываютя');
    expect(typo.items[0].clause).toBe('5.2');
    const typo2 = await s('тармоза');
    expect(typo2.items[0].section).toContain('Тормоза');
    expect(typo2.terms.some((t) => (t.fixed || []).includes('тормоз'))).toBe(true);
    expect((await s('пантограф')).items).toEqual([]);
    expect((await s('выбивает автомат А21')).items[0].excerpt).toMatch(/А-21 отключа/i);
    expect(await cronDocIndex(env)).toBe(0); // повторный запуск ничего не делает
  });
  it('поиск в шапке сразу показывает пункт инструкции (неисправность и что делать)', async () => {
    const s = async (q, extra = '') => j(await call('/api/home/search?q=' + encodeURIComponent(q) + extra, { token: tok }));
    for (const q of ['выбивает автомат А21', 'выбивает автомат A21', 'A21']) {
      const r = await s(q);
      const hit = r.items.find((x) => x.k === 'instr');
      expect(hit, q).toBeTruthy();
      expect(hit.g).toBe('Неисправности и инструкции');
      expect(hit.t).toMatch(/Э2Е21Т/);
      expect(hit.x).toMatch(/А-21 отключа/i);
      expect(hit.h).toMatch(/#\/metro\/doc\/\d+\?h=/);
    }
    const typo = await s('тармоза');
    expect(typo.items.some((x) => x.k === 'instr' && /Тормоз/i.test(x.t + x.x))).toBe(true);
    expect((typo.terms || []).some((t) => (t.fixed || []).includes('тормоз'))).toBe(true);
    const fb = await s('выбивает автомат А21', '&section=football');
    expect(fb.items.every((x) => x.k !== 'instr')).toBe(true);
  });
});

describe('ведомости путей и «баранки»', () => {
  it('проверка строк: пропуск времени, сомнительное время, два исполнителя на рейс', async () => {
    const { checkRows, baranki } = await import('../../web/src/lib/sheets-core.js');
    const iss = checkRows([{ route: '20П', time: '7:37', plan: '2.03' }, { route: '20П', time: '7:37', plan: '2.03', actual: '2.05' }, { route: '21П', time: '25:10', plan: '1.04' }, { route: '22П', plan: '1.05' }]);
    expect(iss.map((x) => x.i)).toEqual([1, 2, 3]);
    const b = baranki([{ id: 1, title: 'Чкаловская 2 путь', day_type: 'weekday', track: '2', rows: [{ route: '20П', time: '7:37', plan: '2.03', actual: '2.09' }, { route: '21П', time: '8:13', plan: '2.03' }] }], '2_03', 'weekday');
    expect(b.removed).toHaveLength(1); expect(b.removed[0]).toMatchObject({ by: '2.09', route: '20П' });
    expect(baranki([{ id: 1, day_type: 'weekday', rows: [{ route: '20П', time: '7:37', plan: '2.03', actual: '2.09' }] }], '2.09', 'weekday').added).toHaveLength(1);
    expect(baranki([{ id: 1, day_type: 'weekend', rows: [{ route: '20П', time: '7:37', plan: '2.03', actual: '2.09' }] }], '2.03', 'weekday').removed).toHaveLength(0);
  });
  it('публикация: повтор того же комплекта не создаёт копию; новая версия архивирует прежнюю; откат', async () => {
    const mk = async (body) => (await j(await call('/api/metro/admin/work/sheets', { method: 'POST', token: tok, body }))).id;
    const body = { title: 'Чкаловская 1 путь', doc_type: 'track_sheet', day_type: 'weekday', track: '1', rows: [{ route: '20П', time: '7:37', plan: '2.03', actual: '2.09' }] };
    const a = await mk(body);
    expect((await call(`/api/metro/admin/work/sheets/${a}/publish`, { method: 'POST', token: tok })).status).toBe(200);
    const dup = await mk(body);
    expect((await call(`/api/metro/admin/work/sheets/${dup}/publish`, { method: 'POST', token: tok })).status).toBe(409);
    expect((await call(`/api/metro/admin/work/sheets/${a}`, { method: 'PUT', token: tok, body: { note: 'x' } })).status).toBe(400);
    const v2 = (await j(await call(`/api/metro/admin/work/sheets/${a}/version`, { method: 'POST', token: tok }))).id;
    await call(`/api/metro/admin/work/sheets/${v2}`, { method: 'PUT', token: tok, body: { rows: [{ route: '20П', time: '7:37', plan: '2.03', actual: '2.07' }] } });
    expect((await call(`/api/metro/admin/work/sheets/${v2}/publish`, { method: 'POST', token: tok })).status).toBe(200);
    const st = (id) => env.DB.raw.prepare('SELECT status FROM shift_sheets WHERE id=?').get(id).status;
    expect([st(a), st(v2)]).toEqual(['archived', 'published']);
    const pub = await j(await call('/api/metro/work/sheets', { token: tok }));
    expect(pub.items.map((x) => x.rows[0].actual)).toEqual(['2.07']);
    await call(`/api/metro/admin/work/sheets/${a}/restore`, { method: 'POST', token: tok });
    expect([st(a), st(v2)]).toEqual(['published', 'archived']);
  }, 30000);
});

describe('список машинистов для расчёта', () => {
  it('GET /pay/users отвечает 200 (фильтр по u.active, а не несуществующему status)', async () => {
    const r = await call('/api/metro/admin/work/pay/users', { token: tok });
    expect(r.status).toBe(200);
    const body = await r.json();
    expect(Array.isArray(body.items)).toBe(true);
  });
});
