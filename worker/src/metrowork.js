// Метро: справочник смен, личный календарь машиниста, расчёт зарплаты и сверка с листком, разъяснения смен,
// пары разделённого дня (тестовые данные «Пример»), изменения инструкций.
// Записи — только при изменении (guarded UPDATE / UPSERT … WHERE IS NOT). Расчёт выполняется общим модулем (сайт и тесты).
import { Hono } from 'hono';
import { requireAuth, requirePerm, can } from './auth.js';
import { cached } from './cache.js';
import { J, nowIso } from './util.js';
import { saveSetting } from './admin.js';
import { mediaHref } from './media.js';
import { documentsBase, docAccessibleFor } from './content.js';
import { DEFAULT_PAY } from '../../web/src/lib/pay-core.js';
import { WORKCAL_DEFAULT } from '../../web/src/lib/workcal.js';

const tplOut = (t) => ({ ...t, days: J(t.days, ['any']), segments: J(t.segments, []), breaks: J(t.breaks, []), extra: J(t.extra, []) });
const setting = (c, key, def) => cached(c, 'set:' + key, async () => J((await c.env.DB.prepare('SELECT value FROM settings WHERE key=?').bind(key).first())?.value, def));
export const templatesAll = (c) => cached(c, 'shift:tpl', async () => (await c.env.DB.prepare('SELECT * FROM shift_templates ORDER BY code, valid_from, id').all()).results.map(tplOut));
const ymOk = (m) => /^\d{4}-\d{2}$/.test(m || '');
const dateOk = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '');
// Чьи данные: свои — машинисту (направление «Метрополитен»); чужие — только с правом pay.view. Футбольным ролям — нет.
function targetUser(c) {
  const u = c.get('user'), q = Number(c.req.query('user_id') || 0);
  if (q && q !== u.id) return can(u, 'pay.view') ? q : null;
  return u.sections.has('metro') ? u.id : null;
}
const deny = (c) => c.json({ error: 'Личный график и расчёт доступны машинисту и явно уполномоченным ролям' }, 403);

export const metroWork = new Hono();
metroWork.use('*', requireAuth());
metroWork.get('/shifts/templates', async (c) => {
  if (!targetUser(c)) return deny(c);
  const all = await templatesAll(c);
  return c.json({ items: all.filter((t) => t.status !== 'draft' && (!t.is_sample || c.req.query('samples'))) });
});
metroWork.get('/shifts/month', async (c) => {
  const uid = targetUser(c); if (!uid) return deny(c);
  const m = c.req.query('m'); if (!ymOk(m)) return c.json({ error: 'Месяц в формате ГГГГ-ММ' }, 400);
  const [y, mo] = m.split('-').map(Number);
  const prev = new Date(Date.UTC(y, mo - 1, 0)).toISOString().slice(0, 10); // последний день прошлого месяца (переходящая смена)
  const last = new Date(Date.UTC(y, mo, 0)).toISOString().slice(0, 10);
  const [rows, cal, pay] = await Promise.all([
    c.env.DB.prepare('SELECT date, kind, template_id, data, updated_at FROM shift_entries WHERE user_id=? AND date BETWEEN ? AND ? ORDER BY date').bind(uid, prev, last).all(),
    setting(c, 'work_calendar', WORKCAL_DEFAULT), setting(c, 'pay', DEFAULT_PAY),
  ]);
  return c.json({ month: m, user_id: uid, entries: rows.results.map((r) => ({ ...r, data: J(r.data, {}) })), calendar: cal, night: pay.night || DEFAULT_PAY.night, evening: pay.evening || null, code_map: pay.code_map || [] });
});
metroWork.put('/shifts/entry', async (c) => {
  const uid = targetUser(c); if (!uid) return deny(c);
  const b = await c.req.json();
  if (!dateOk(b.date)) return c.json({ error: 'Дата' }, 400);
  if (b.kind === 'clear') { await c.env.DB.prepare('DELETE FROM shift_entries WHERE user_id=? AND date=?').bind(uid, b.date).run(); return c.json({ ok: true }); }
  let data = {}, tid = null;
  if (b.kind === 'shift') {
    const t = (await templatesAll(c)).find((x) => x.id === Number(b.template_id));
    if (!t || t.is_sample) return c.json({ error: 'Смена не найдена в справочнике (демонстрационные примеры в календарь не вносятся)' }, 400);
    tid = t.id;
    // копия интервалов на момент ввода: последующие редакции справочника не меняют прошлые смены
    data = { code: t.code, name: t.name, category: t.category, version: t.version, basis: t.basis, segments: t.segments, breaks: t.breaks, extra: t.extra, norm_paid_min: t.norm_paid_min, tpl_segments: t.segments, tpl_breaks: t.breaks };
    if (b.changed && typeof b.changed === 'object') { // фактически изменённое начало/окончание/перерыв — исходный шаблон сохраняется
      if (Array.isArray(b.changed.segments)) data.segments = b.changed.segments;
      if (Array.isArray(b.changed.breaks)) data.breaks = b.changed.breaks;
      data.changed = true; data.change_note = String(b.changed.note || '').slice(0, 300);
    }
  } else if (b.kind !== 'dayoff') return c.json({ error: 'kind' }, 400);
  const kind = b.kind, d = JSON.stringify(data);
  await c.env.DB.prepare(`INSERT INTO shift_entries (user_id, date, kind, template_id, data, updated_at) VALUES (?,?,?,?,?,?)
    ON CONFLICT(user_id, date) DO UPDATE SET kind=excluded.kind, template_id=excluded.template_id, data=excluded.data, updated_at=excluded.updated_at
    WHERE shift_entries.kind IS NOT excluded.kind OR shift_entries.template_id IS NOT excluded.template_id OR shift_entries.data IS NOT excluded.data`).bind(uid, b.date, kind, tid, d, nowIso()).run();
  return c.json({ ok: true });
});
// Зарплата: правила (без личных данных других людей), личные исходные данные и введённый листок
metroWork.get('/pay/month', async (c) => {
  const uid = targetUser(c); if (!uid) return deny(c);
  const m = c.req.query('m'); if (!ymOk(m)) return c.json({ error: 'Месяц' }, 400);
  const [rules, prof, slip] = await Promise.all([
    setting(c, 'pay', DEFAULT_PAY),
    c.env.DB.prepare('SELECT data FROM pay_profiles WHERE user_id=?').bind(uid).first(),
    c.env.DB.prepare('SELECT lines FROM payslips WHERE user_id=? AND month=?').bind(uid, m).first(),
  ]);
  return c.json({ rules: { ...DEFAULT_PAY, ...rules }, profile: J(prof?.data, {}), slip: J(slip?.lines, {}) });
});
metroWork.put('/pay/profile', async (c) => {
  const uid = targetUser(c); if (!uid) return deny(c);
  const b = await c.req.json();
  const allowed = ['salary', 'rate_hour', 'norm_hours', 'rate_method', 'seniority_start', 'periods', 'class_pct', 'seniority_base', 'harm_pct', 'bonus_pct', 'evening_pct', 'split_pct', 'night_pct', 'note'];
  const data = JSON.stringify(Object.fromEntries(allowed.filter((k) => k in b).map((k) => [k, b[k]])));
  await c.env.DB.prepare('INSERT INTO pay_profiles (user_id, data) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data WHERE pay_profiles.data IS NOT excluded.data').bind(uid, data).run();
  return c.json({ ok: true });
});
metroWork.put('/pay/slip', async (c) => {
  const uid = targetUser(c); if (!uid) return deny(c);
  const b = await c.req.json();
  if (!ymOk(b.month)) return c.json({ error: 'Месяц' }, 400);
  const lines = {}; for (const [k, v] of Object.entries(b.lines || {})) if (v !== '' && v != null && Number.isFinite(Number(v))) lines[k] = Number(v); // пусто — «Не введено»
  const s = JSON.stringify(lines);
  await c.env.DB.prepare('INSERT INTO payslips (user_id, month, lines) VALUES (?,?,?) ON CONFLICT(user_id, month) DO UPDATE SET lines=excluded.lines WHERE payslips.lines IS NOT excluded.lines').bind(uid, b.month, s).run();
  return c.json({ ok: true });
});
// Разъяснения смен (каталог машиниста): опубликованные + демонстрационные «Пример»
const explAll = (c) => cached(c, 'shift:expl', async () => (await c.env.DB.prepare('SELECT * FROM shift_explanations ORDER BY code, valid_from, id').all()).results.map((e) => ({ ...e, ops: J(e.ops, []), meta: J(e.meta, {}) })));
metroWork.get('/explanations', async (c) => {
  const u = c.get('user'); if (!u.sections.has('metro')) return deny(c);
  const edit = can(u, 'metro.edit');
  const items = (await explAll(c)).filter((e) => edit || e.status === 'published' || (e.is_sample && e.status !== 'unpublished')).map(({ text, ...e }) => ({ ...e, ops_count: e.ops.length, start: e.ops.find((o) => o.start)?.start, end: [...e.ops].reverse().find((o) => o.end)?.end }));
  for (const e of items) delete e.ops;
  return c.json({ items });
});
metroWork.get('/explanations/:id', async (c) => {
  const u = c.get('user'); if (!u.sections.has('metro')) return deny(c);
  const e = (await explAll(c)).find((x) => x.id === Number(c.req.param('id')));
  if (!e || !(can(u, 'metro.edit') || e.status === 'published' || e.is_sample)) return c.json({ error: 'Не найдено' }, 404);
  let photo = null;
  if (e.photo_media_id) { const m = await c.env.DB.prepare('SELECT id, storage_key, visibility FROM media WHERE id=?').bind(e.photo_media_id).first(); if (m) photo = await mediaHref(c, m); }
  const tpl = e.template_id ? (await templatesAll(c)).find((t) => t.id === e.template_id) : null;
  return c.json({ ...e, photo_url: photo, template: tpl });
});
metroWork.get('/pairs', async (c) => {
  const u = c.get('user'); if (!u.sections.has('metro')) return deny(c);
  const rows = await cached(c, 'shift:pairs', async () => (await c.env.DB.prepare('SELECT * FROM shift_pairs ORDER BY days, id').all()).results);
  return c.json({ items: rows });
});
// Что изменилось в инструкциях — права на исходные документы распространяются на сравнение
metroWork.get('/changes', async (c) => {
  const u = c.get('user'); if (!u.sections.has('metro')) return deny(c);
  const [rows, base] = await Promise.all([
    cached(c, 'doc:changes', async () => (await c.env.DB.prepare("SELECT ch.*, d.code doc_code, d.title doc_title FROM doc_changes ch JOIN documents d ON d.id=ch.doc_id ORDER BY ch.effective_date DESC, ch.id DESC").all()).results),
    documentsBase(c, 'pub'),
  ]);
  const edit = can(u, 'metro.edit');
  const lim = Math.min(Number(c.req.query('limit')) || 100, 200);
  const items = rows.filter((r) => (edit || r.status === 'published') && docAccessibleFor(u, base.roleMap, r.doc_id)).slice(0, lim);
  return c.json({ items });
});

// ===== Управление (под /api/metro/admin — версия кэша поднимается) =====
export const metroWorkAdmin = new Hono();
metroWorkAdmin.use('*', requireAuth());
const editor = requirePerm('metro.edit');
const TPL_FIELDS = ['code', 'name', 'category', 'days', 'segments', 'breaks', 'extra', 'norm_paid_min', 'valid_from', 'valid_to', 'basis', 'status', 'note'];
const tplNorm = (b) => Object.fromEntries(TPL_FIELDS.filter((k) => k in b).map((k) => [k, ['days', 'segments', 'breaks', 'extra'].includes(k) ? JSON.stringify(Array.isArray(b[k]) ? b[k] : []) : k === 'norm_paid_min' ? (b[k] === '' || b[k] == null ? null : Number(b[k])) : k === 'code' ? String(b[k] ?? '') : b[k] ?? null]));
metroWorkAdmin.get('/shifts', editor, async (c) => {
  const [tpls, used] = await Promise.all([templatesAll(c), c.env.DB.prepare('SELECT template_id, COUNT(*) n FROM shift_entries WHERE template_id IS NOT NULL GROUP BY template_id').all()]);
  const u = Object.fromEntries(used.results.map((r) => [r.template_id, r.n]));
  return c.json({ items: tpls.map((t) => ({ ...t, used: u[t.id] || 0 })) });
});
metroWorkAdmin.post('/shifts', editor, async (c) => {
  const b = tplNorm(await c.req.json());
  if (!b.code || !b.code.trim()) return c.json({ error: 'Код смены' }, 400);
  const k = Object.keys(b);
  const r = await c.env.DB.prepare(`INSERT INTO shift_templates (${k.join(',')}, updated_at) VALUES (${k.map(() => '?').join(',')}, ?) RETURNING id`).bind(...k.map((x) => b[x]), nowIso()).first();
  return c.json({ id: r.id });
});
metroWorkAdmin.put('/shifts/:id', editor, async (c) => {
  const id = Number(c.req.param('id')), b = tplNorm(await c.req.json());
  const used = (await c.env.DB.prepare('SELECT COUNT(*) n FROM shift_entries WHERE template_id=?').bind(id).first()).n;
  const timing = ['segments', 'breaks', 'extra', 'norm_paid_min', 'days', 'code'].filter((k) => k in b);
  if (used && timing.length) {
    // использованный шаблон: прежняя редакция завершается, создаётся новая (ранее введённые смены сохраняют свои интервалы)
    const old = await c.env.DB.prepare('SELECT * FROM shift_templates WHERE id=?').bind(id).first();
    const from = b.valid_from || new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
    const prevEnd = new Date(Date.parse(from + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10);
    const merged = { ...old, ...b, valid_from: from, version: (old.version || 1) + 1, prev_id: id, status: b.status || 'published' }; delete merged.id; delete merged.updated_at;
    const k = Object.keys(merged);
    const [, ins] = await c.env.DB.batch([
      c.env.DB.prepare("UPDATE shift_templates SET valid_to=?, status='ended', updated_at=? WHERE id=?").bind(prevEnd, nowIso(), id),
      c.env.DB.prepare(`INSERT INTO shift_templates (${k.join(',')}, updated_at) VALUES (${k.map(() => '?').join(',')}, ?) RETURNING id`).bind(...k.map((x) => merged[x]), nowIso()),
    ]);
    return c.json({ ok: true, new_version_id: ins.results[0].id, message: `Шаблон уже использован в ${used} сменах: прежняя редакция действует до ${prevEnd}, новая — с ${from}` });
  }
  const k = Object.keys(b); if (!k.length) return c.json({ ok: true });
  await c.env.DB.prepare(`UPDATE shift_templates SET ${k.map((x) => `${x}=?`).join(',')}, updated_at=? WHERE id=? AND (${k.map((x) => `${x} IS NOT ?`).join(' OR ')})`).bind(...k.map((x) => b[x]), nowIso(), id, ...k.map((x) => b[x])).run();
  return c.json({ ok: true });
});
metroWorkAdmin.post('/shifts/:id/copy', editor, async (c) => {
  const t = await c.env.DB.prepare('SELECT * FROM shift_templates WHERE id=?').bind(Number(c.req.param('id'))).first();
  if (!t) return c.json({ error: 'Не найден' }, 404);
  const r = await c.env.DB.prepare("INSERT INTO shift_templates (code, name, category, days, segments, breaks, extra, norm_paid_min, valid_from, valid_to, basis, status, note, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,'draft',?,?) RETURNING id")
    .bind(t.code + ' (копия)', t.name, t.category, t.days, t.segments, t.breaks, t.extra, t.norm_paid_min, t.valid_from, t.valid_to, t.basis, t.note, nowIso()).first();
  return c.json({ id: r.id });
});
metroWorkAdmin.delete('/shifts/:id', editor, async (c) => {
  const id = Number(c.req.param('id'));
  const used = (await c.env.DB.prepare('SELECT COUNT(*) n FROM shift_entries WHERE template_id=?').bind(id).first()).n;
  if (used) return c.json({ error: `Шаблон использован в ${used} сменах: удалить нельзя, завершите срок действия` }, 400);
  await c.env.DB.prepare('DELETE FROM shift_templates WHERE id=?').bind(id).run();
  return c.json({ ok: true });
});
// Сознательный пересчёт прошлого периода: сначала список изменяемых дат, затем применение
metroWorkAdmin.post('/shifts/:id/recalc', editor, async (c) => {
  const id = Number(c.req.param('id')), b = await c.req.json().catch(() => ({}));
  const t = (await templatesAll(c)).find((x) => x.id === id);
  if (!t) return c.json({ error: 'Не найден' }, 404);
  const rows = (await c.env.DB.prepare('SELECT user_id, date, data FROM shift_entries WHERE template_id=? AND date BETWEEN ? AND ? ORDER BY date').bind(id, b.from || '0000', b.to || '9999').all()).results;
  const changes = rows.map((r) => ({ ...r, data: J(r.data, {}) })).filter((r) => !r.data.changed && (JSON.stringify(r.data.segments) !== JSON.stringify(t.segments) || JSON.stringify(r.data.breaks) !== JSON.stringify(t.breaks) || JSON.stringify(r.data.extra || []) !== JSON.stringify(t.extra || [])))
    .map((r) => ({ user_id: r.user_id, date: r.date, old: { segments: r.data.segments, breaks: r.data.breaks, extra: r.data.extra }, new: { segments: t.segments, breaks: t.breaks, extra: t.extra } }));
  if (!b.apply) return c.json({ preview: true, count: changes.length, changes: changes.slice(0, 500) });
  await c.env.DB.batch(changes.map((x) => c.env.DB.prepare("UPDATE shift_entries SET data=json_set(data, '$.segments', json(?), '$.breaks', json(?), '$.extra', json(?), '$.version', ?), updated_at=? WHERE user_id=? AND date=? AND template_id=?").bind(JSON.stringify(t.segments), JSON.stringify(t.breaks), JSON.stringify(t.extra || []), t.version, nowIso(), x.user_id, x.date, id)));
  return c.json({ ok: true, count: changes.length });
});
// Разъяснения
const EX_FIELDS = ['code', 'template_id', 'variant', 'valid_from', 'valid_to', 'title', 'text', 'ops', 'meta', 'photo_media_id', 'status'];
const exNorm = (b) => Object.fromEntries(EX_FIELDS.filter((k) => k in b).map((k) => [k, ['ops', 'meta'].includes(k) ? JSON.stringify(b[k] ?? (k === 'ops' ? [] : {})) : k === 'code' ? String(b[k] ?? '') : b[k] ?? null]));
metroWorkAdmin.get('/explanations', editor, async (c) => c.json({ items: await explAll(c) }));
metroWorkAdmin.post('/explanations', editor, async (c) => {
  const b = exNorm(await c.req.json()); if (!b.code) return c.json({ error: 'Код смены' }, 400);
  const k = Object.keys(b);
  const r = await c.env.DB.prepare(`INSERT INTO shift_explanations (${k.join(',')}, updated_at) VALUES (${k.map(() => '?').join(',')}, ?) RETURNING id`).bind(...k.map((x) => b[x]), nowIso()).first();
  return c.json({ id: r.id });
});
metroWorkAdmin.put('/explanations/:id', editor, async (c) => {
  const id = Number(c.req.param('id')), b = exNorm(await c.req.json()), k = Object.keys(b);
  if (!k.length) return c.json({ ok: true });
  await c.env.DB.prepare(`UPDATE shift_explanations SET ${k.map((x) => `${x}=?`).join(',')}, updated_at=? WHERE id=? AND (${k.map((x) => `${x} IS NOT ?`).join(' OR ')})`).bind(...k.map((x) => b[x]), nowIso(), id, ...k.map((x) => b[x])).run();
  return c.json({ ok: true });
});
metroWorkAdmin.delete('/explanations/:id', editor, async (c) => { await c.env.DB.prepare('DELETE FROM shift_explanations WHERE id=?').bind(Number(c.req.param('id'))).run(); return c.json({ ok: true }); });
// Правила зарплаты и календарь — редактор с правом pay.view или metro.edit (история версий — settings_history)
metroWorkAdmin.get('/pay', requirePerm('pay.view', 'metro.edit'), async (c) => c.json({ pay: { ...DEFAULT_PAY, ...(await setting(c, 'pay', DEFAULT_PAY)) }, calendar: await setting(c, 'work_calendar', WORKCAL_DEFAULT), shift_types: await setting(c, 'shift_types', {}) }));
metroWorkAdmin.put('/pay', requirePerm('pay.view', 'metro.edit'), async (c) => { const b = await c.req.json(); if (b.pay) await saveSetting(c, 'pay', b.pay); if (b.calendar) await saveSetting(c, 'work_calendar', b.calendar); if (b.shift_types) await saveSetting(c, 'shift_types', b.shift_types); return c.json({ ok: true }); });
// Машинисты для просмотра уполномоченными ролями
metroWorkAdmin.get('/pay/users', requirePerm('pay.view'), async (c) => c.json({ items: (await c.env.DB.prepare("SELECT DISTINCT u.id, u.full_name FROM users u JOIN user_roles ur ON ur.user_id=u.id JOIN roles r ON r.id=ur.role_id WHERE r.section='metro' AND u.status='active' ORDER BY u.full_name").all()).results }));
// Изменения инструкций
const CH_FIELDS = ['doc_id', 'edition', 'clause', 'old_text', 'new_text', 'effective_date', 'old_page', 'new_page', 'link', 'question_id', 'status'];
metroWorkAdmin.get('/changes', editor, async (c) => c.json({ items: (await c.env.DB.prepare('SELECT ch.*, d.code doc_code FROM doc_changes ch JOIN documents d ON d.id=ch.doc_id ORDER BY ch.id DESC').all()).results }));
metroWorkAdmin.post('/changes', editor, async (c) => {
  const b = await c.req.json(); if (!b.doc_id || !b.new_text) return c.json({ error: 'Документ и новая формулировка обязательны' }, 400);
  const k = CH_FIELDS.filter((x) => x in b);
  const r = await c.env.DB.prepare(`INSERT INTO doc_changes (${k.join(',')}, created_by) VALUES (${k.map(() => '?').join(',')}, ?) RETURNING id`).bind(...k.map((x) => b[x] ?? null), c.get('user').id).first();
  return c.json({ id: r.id });
});
metroWorkAdmin.put('/changes/:id', editor, async (c) => {
  const b = await c.req.json(), k = CH_FIELDS.filter((x) => x in b); if (!k.length) return c.json({ ok: true });
  await c.env.DB.prepare(`UPDATE doc_changes SET ${k.map((x) => `${x}=?`).join(',')} WHERE id=? AND (${k.map((x) => `${x} IS NOT ?`).join(' OR ')})`).bind(...k.map((x) => b[x] ?? null), Number(c.req.param('id')), ...k.map((x) => b[x] ?? null)).run();
  return c.json({ ok: true });
});
metroWorkAdmin.delete('/changes/:id', editor, async (c) => { await c.env.DB.prepare('DELETE FROM doc_changes WHERE id=?').bind(Number(c.req.param('id'))).run(); return c.json({ ok: true }); });
