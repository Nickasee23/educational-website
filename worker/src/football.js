import { Hono } from 'hono';
import { requireAuth, requirePerm, can } from './auth.js';
import { crud } from './crud.js';
import { J, nowIso, normPhone } from './util.js';
import { testWindow, AUTO_TYPES, grade } from './grading.js';

export const isFootballStaff = (u) => can(u, 'football.edit') || can(u, 'football.results') || can(u, 'football.assign');

/** Назначения, действующие сейчас (до начала материалы закрыты, после окончания — тоже). */
export async function activeAssignments(env, userId, at = nowIso()) {
  const { results } = await env.DB.prepare('SELECT * FROM assignments WHERE user_id=? AND starts_at<=? AND ends_at>?').bind(userId, at, at).all();
  return results;
}

// ===== Аудитория публикаций: пары «матч × позиция» (position_id = 0 — все позиции матча) =====
// Материал виден, только если матч и позиция совпадают с одним активным назначением человека.
export const AUD_KINDS = ['announcement', 'lesson', 'video'];
/** SQL-условие «элемент виден назначению (match, position)» */
const audSql = (kind, alias) => `EXISTS (SELECT 1 FROM fb_audience f WHERE f.kind='${kind}' AND f.item_id=${alias}.id AND f.match_id=?1 AND (f.position_id=0 OR f.position_id=?2))`;

export const footballRoutes = new Hono();
footballRoutes.use('*', requireAuth());

// Мои назначения
footballRoutes.get('/my', async (c) => {
  const u = c.get('user');
  const now = nowIso();
  const staff = isFootballStaff(u);
  const [ar, mr] = await c.env.DB.batch([
    c.env.DB.prepare(
      `SELECT a.id, a.match_id, a.position_id, a.role, a.starts_at, a.ends_at, m.title match_title, m.teams, m.starts_at match_starts_at, m.venue, m.is_sample, m.hero_media_id, p.title position_title
       FROM assignments a JOIN matches m ON m.id=a.match_id JOIN positions p ON p.id=a.position_id WHERE a.user_id=? ORDER BY m.starts_at DESC`).bind(u.id),
    c.env.DB.prepare(staff ? 'SELECT id, title, teams, starts_at, venue, hero_media_id, is_sample FROM matches ORDER BY starts_at DESC' : 'SELECT 1 WHERE 0'),
  ]);
  for (const a of ar.results) a.state = a.starts_at > now ? 'upcoming' : a.ends_at <= now ? 'finished' : 'active';
  return c.json({ assignments: ar.results, staff_matches: staff ? mr.results : [], staff });
});

/** Контекст доступа к матчу: назначение (активное) или сотрудник. */
async function matchContext(c, matchId, positionId) {
  const u = c.get('user');
  const staff = isFootballStaff(u);
  const [mr, ar] = await c.env.DB.batch([
    c.env.DB.prepare('SELECT id, title, teams, starts_at, venue, hero_media_id, is_sample, status, meta FROM matches WHERE id=?').bind(matchId),
    c.env.DB.prepare('SELECT id, match_id, position_id, role, starts_at, ends_at FROM assignments WHERE user_id=? AND match_id=?').bind(u.id, matchId),
  ]);
  const match = mr.results[0];
  if (!match) return { error: 'Матч не найден', status: 404 };
  match.meta = J(match.meta, {});
  if (staff) return { match, staff: true, asg: positionId ? { match_id: matchId, position_id: positionId, role: 'admin' } : null };
  const now = nowIso();
  const list = ar.results;
  const asg = list.find((a) => (!positionId || a.position_id === positionId) && a.starts_at <= now && a.ends_at > now) || list.find((a) => !positionId || a.position_id === positionId) || list[0];
  if (!asg) return { error: 'Вы не назначены на этот матч', status: 403 };
  if (asg.starts_at > now) return { error: `Материалы откроются ${asg.starts_at}`, opens_at: asg.starts_at, status: 403 };
  if (asg.ends_at <= now) return { error: 'Назначение завершено. Ваши результаты сохранены в профиле.', status: 403, finished: true };
  return { match, asg, staff: false };
}

footballRoutes.get('/matches/:id', async (c) => {
  const matchId = Number(c.req.param('id'));
  const ctx = await matchContext(c, matchId, Number(c.req.query('position_id')) || null);
  if (ctx.error) return c.json({ error: ctx.error, opens_at: ctx.opens_at }, ctx.status);
  const { match, asg, staff } = ctx;
  const all = staff && !asg; // сотрудник без выбранной позиции видит всё по матчу
  const pos = asg?.position_id ?? 0;
  const anyAud = (kind, a) => `EXISTS (SELECT 1 FROM fb_audience f WHERE f.kind='${kind}' AND f.item_id=${a}.id AND f.match_id=?1 AND ?2=?2)`;
  const cond = (kind, a) => (all ? anyAud(kind, a) : audSql(kind, a));
  // всё одним пакетом (1 обращение к D1); тела уроков не передаются — урок открывается своей страницей
  const [posR, annR, lesR, vidR, faqR, tstR] = await c.env.DB.batch([
    c.env.DB.prepare('SELECT id, title FROM positions WHERE id=?').bind(pos),
    c.env.DB.prepare(`SELECT a.id, a.title, a.body, a.media_ids, a.links, a.created_at, IFNULL(a.updated_at, a.created_at) updated_at FROM announcements a
      WHERE a.status='published' AND ${cond('announcement', 'a')} ORDER BY IFNULL(a.updated_at, a.created_at) DESC`).bind(matchId, pos),
    c.env.DB.prepare(`SELECT l.id, l.title, l.goal, l.video_id, l.updated_at FROM lessons l WHERE l.status='published' AND ${cond('lesson', 'l')} ORDER BY l.id`).bind(matchId, pos),
    c.env.DB.prepare(`SELECT v.id, v.title, v.topic, v.subtopic, v.cover_media_id, v.description FROM videos v WHERE v.section='football' AND v.status='published' AND ${cond('video', 'v')} ORDER BY v.topic, v.title`).bind(matchId, pos),
    c.env.DB.prepare('SELECT id, question, answer FROM faq WHERE match_id=?1 OR match_id IS NULL ORDER BY sort, id').bind(matchId),
    c.env.DB.prepare("SELECT id, title, status, is_sample, config, version FROM tests WHERE section='football' AND status IN ('published','closed') AND json_extract(config,'$.match_id')=? ORDER BY id DESC").bind(matchId),
  ]);
  const position = asg ? posR.results[0] || null : null;
  const announcements = annR.results.map((a) => ({ ...a, media_ids: J(a.media_ids, []), links: J(a.links, []) }));
  const tests = tstR.results.map((t) => ({ ...t, config: J(t.config, {}) }))
    .filter((t) => !asg || staff || (t.config.position_ids || []).includes(asg.position_id))
    .map((t) => ({ id: t.id, title: t.title, status: t.status, is_sample: t.is_sample, version: t.version, level: t.config.difficulty || t.config.level, count: testCount(t.config), minutes: testCount(t.config), pass_pct: t.config.pass_pct, theme: t.config.theme || null, window: t.status === 'closed' ? { open: false, reason: 'Тест закрыт' } : testWindow(t.config), opens_at: t.config.opens_at, closes_at: t.config.closes_at, manual: !!t.config.manual }));
  const supervisor = staff || asg?.role === 'supervisor' || asg?.role === 'manager';
  return c.json({ match, assignment: asg, position, announcements, lessons: lesR.results, videos: vidR.results, faq: faqR.results, tests, supervisor, staff });
});

// Страница урока и страница видео — с той же проверкой аудитории
async function audienceItem(c, kind, table, cols) {
  const matchId = Number(c.req.param('id')), itemId = Number(c.req.param('item'));
  const ctx = await matchContext(c, matchId, Number(c.req.query('position_id')) || null);
  if (ctx.error) return { err: c.json({ error: ctx.error }, ctx.status) };
  const pos = ctx.asg?.position_id ?? 0;
  const all = ctx.staff && !ctx.asg;
  const r = await c.env.DB.prepare(`SELECT ${cols} FROM ${table} t WHERE t.id=?3 AND t.status='published' AND ${all ? `EXISTS (SELECT 1 FROM fb_audience f WHERE f.kind='${kind}' AND f.item_id=t.id AND f.match_id=?1 AND ?2=?2)` : audSql(kind, 't')}`).bind(matchId, pos, itemId).first();
  if (!r) return { err: c.json({ error: 'Материал недоступен для вашего назначения' }, 404) };
  return { item: r, ctx };
}
footballRoutes.get('/matches/:id/lessons/:item', async (c) => {
  const { item, err } = await audienceItem(c, 'lesson', 'lessons', 't.id, t.title, t.goal, t.body, t.video_id, t.media_ids, t.updated_at');
  if (err) return err;
  let video = null;
  if (item.video_id) video = await c.env.DB.prepare("SELECT id, title, media_id, external_url, cover_media_id, description FROM videos WHERE id=? AND status='published'").bind(item.video_id).first();
  return c.json({ lesson: { ...item, media_ids: J(item.media_ids, []) }, video });
});
footballRoutes.get('/matches/:id/videos/:item', async (c) => {
  const { item, err } = await audienceItem(c, 'video', 'videos', 't.id, t.title, t.topic, t.subtopic, t.media_id, t.external_url, t.cover_media_id, t.description');
  if (err) return err;
  return c.json({ video: item });
});

// ===== Администрирование футбола =====
const E = 'football.edit';
crud(footballRoutes, '/admin/matches', 'matches', ['title', 'teams', 'starts_at', 'venue', 'hero_media_id', 'is_sample', 'status', 'meta'], { jsonFields: ['meta'], perm: [E, 'football.assign'], order: 'starts_at DESC', search: ['title', 'teams'], lite: 'title, starts_at' });
crud(footballRoutes, '/admin/positions', 'positions', ['title', 'sort'], { perm: [E, 'football.assign'], order: 'sort, title', search: ['title'] });
crud(footballRoutes, '/admin/faq', 'faq', ['match_id', 'question', 'answer', 'sort', 'is_sample'], { perm: E, order: 'sort, id', search: ['question'] });

/** Аудитория элементов списка — одной выборкой */
async function enrichAudience(env, kind, items) {
  if (!items.length) return;
  const { results } = await env.DB.prepare(`SELECT f.item_id, f.match_id, f.position_id, m.title match_title, m.starts_at, p.title position_title FROM fb_audience f
    JOIN matches m ON m.id=f.match_id LEFT JOIN positions p ON p.id=f.position_id WHERE f.kind=? AND f.item_id IN (SELECT value FROM json_each(?)) ORDER BY m.starts_at, p.sort`)
    .bind(kind, JSON.stringify(items.map((i) => i.id))).all();
  for (const it of items) it.audience = results.filter((r) => r.item_id === it.id).map(({ item_id, ...r }) => ({ ...r, position_title: r.position_id ? r.position_title : 'Все позиции' }));
}
/** Записать аудиторию (если передана) и не оставлять опубликованным без адресатов. Всё одним пакетом. */
async function saveAudience(c, kind, table, r, b) {
  const stmts = [];
  if (Array.isArray(b.audience)) {
    const rows = [...new Map(b.audience.filter((a) => Number(a.match_id)).map((a) => [`${Number(a.match_id)}:${Number(a.position_id) || 0}`, a])).values()];
    stmts.push(c.env.DB.prepare('DELETE FROM fb_audience WHERE kind=? AND item_id=?').bind(kind, r.id));
    if (rows.length) stmts.push(c.env.DB.prepare(`INSERT OR IGNORE INTO fb_audience (kind, item_id, match_id, position_id)
      SELECT ?, ?, json_extract(value,'$.m'), json_extract(value,'$.p') FROM json_each(?)`).bind(kind, r.id, JSON.stringify(rows.map((a) => ({ m: Number(a.match_id), p: Number(a.position_id) || 0 })))));
  }
  stmts.push(c.env.DB.prepare(`UPDATE ${table} SET status='draft' WHERE id=? AND status='published' AND NOT EXISTS (SELECT 1 FROM fb_audience WHERE kind=? AND item_id=?)`).bind(r.id, kind, r.id));
  const media = [...J(r.media_ids, []), r.cover_media_id, r.media_id].filter(Boolean);
  if (media.length) stmts.push(c.env.DB.prepare("UPDATE media SET section='football', visibility='private' WHERE id IN (SELECT value FROM json_each(?)) AND IFNULL(section,'')<>'design'").bind(JSON.stringify(media)));
  await c.env.DB.batch(stmts);
}
const audOpts = (kind, table, extra = {}) => ({
  perm: E, ...extra,
  enrich: (env, items) => enrichAudience(env, kind, items),
  enrichOne: (env, item) => enrichAudience(env, kind, [item]),
  after: (c, r, b) => saveAudience(c, kind, table, r, b),
  touch: table !== 'videos',
});
crud(footballRoutes, '/admin/lessons', 'lessons', ['title', 'goal', 'body', 'video_id', 'media_ids', 'status', 'is_sample'], audOpts('lesson', 'lessons', { search: ['title'], jsonFields: ['media_ids'], listCols: 'id, title, goal, video_id, status, is_sample, updated_at' }));
crud(footballRoutes, '/admin/videos', 'videos', ['section', 'title', 'topic', 'subtopic', 'description', 'cover_media_id', 'media_id', 'external_url', 'status', 'is_sample'], audOpts('video', 'videos', { where: "section='football'", defaults: { section: 'football' }, order: 'title', search: ['title', 'topic'] }));
crud(footballRoutes, '/admin/announcements', 'announcements', ['title', 'body', 'media_ids', 'links', 'status', 'is_sample'], audOpts('announcement', 'announcements', { jsonFields: ['media_ids', 'links'], search: ['title'] }));

// Все адресаты элемента и удаление одной строки адресации
footballRoutes.get('/admin/audience/:kind/:id', requirePerm(E), async (c) => {
  const it = { id: Number(c.req.param('id')) };
  if (!AUD_KINDS.includes(c.req.param('kind'))) return c.json({ error: 'kind' }, 400);
  await enrichAudience(c.env, c.req.param('kind'), [it]);
  return c.json({ audience: it.audience });
});
footballRoutes.delete('/admin/audience/:kind/:id', requirePerm(E), async (c) => {
  const kind = c.req.param('kind'), id = Number(c.req.param('id'));
  const m = Number(c.req.query('match_id')), p = Number(c.req.query('position_id')) || 0;
  const table = { announcement: 'announcements', lesson: 'lessons', video: 'videos' }[kind];
  if (!table) return c.json({ error: 'kind' }, 400);
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM fb_audience WHERE kind=? AND item_id=? AND match_id=? AND position_id=?').bind(kind, id, m, p),
    c.env.DB.prepare(`UPDATE ${table} SET status='draft' WHERE id=? AND status='published' AND NOT EXISTS (SELECT 1 FROM fb_audience WHERE kind=? AND item_id=?)`).bind(id, kind, id),
  ]);
  return c.json({ ok: true });
});

// Импорт календаря: строки «Название; Команды; ДД.ММ.ГГГГ; ЧЧ:ММ; Место» (время по Екатеринбургу). dry_run=true — предпросмотр.
footballRoutes.post('/admin/matches/import', requirePerm(E), async (c) => {
  const { text, dry_run } = await c.req.json();
  const { results: existing } = await c.env.DB.prepare('SELECT title, starts_at FROM matches').all();
  const seen = new Set(existing.map((m) => `${m.title}|${m.starts_at}`));
  const rows = [];
  for (const [i, line] of String(text || '').split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    const [title, teams, date, time, venue] = line.split(/[;\t]/).map((s) => s?.trim());
    const dm = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(date || ''), tm = /^(\d{1,2}):(\d{2})$/.exec(time || '');
    if (!title || !dm || !tm) { rows.push({ line: i + 1, raw: line, error: 'Ожидается: Название; Команды; ДД.ММ.ГГГГ; ЧЧ:ММ; Место' }); continue; }
    const starts_at = ekbToUtc(`${dm[3]}-${dm[2].padStart(2, '0')}-${dm[1].padStart(2, '0')}T${tm[1].padStart(2, '0')}:${tm[2]}`);
    const key = `${title}|${starts_at}`;
    rows.push({ line: i + 1, title, teams, starts_at, venue, duplicate: seen.has(key) });
    seen.add(key);
  }
  if (!dry_run) for (const r of rows) if (!r.error && !r.duplicate) await c.env.DB.prepare('INSERT INTO matches (title, teams, starts_at, venue) VALUES (?,?,?,?)').bind(r.title, r.teams || null, r.starts_at, r.venue || null).run();
  return c.json({ rows, imported: dry_run ? 0 : rows.filter((r) => !r.error && !r.duplicate).length });
});

// Назначения
footballRoutes.get('/admin/assignments', requirePerm(E, 'football.assign'), async (c) => {
  const matchId = c.req.query('match_id');
  const { results } = await c.env.DB.prepare(
    `SELECT a.*, u.full_name, u.login, u.phone, m.title match_title, p.title position_title FROM assignments a
     JOIN users u ON u.id=a.user_id JOIN matches m ON m.id=a.match_id JOIN positions p ON p.id=a.position_id
     ${matchId ? 'WHERE a.match_id=?' : ''} ORDER BY m.starts_at DESC, p.sort, u.full_name`).bind(...(matchId ? [Number(matchId)] : [])).all();
  return c.json({ items: results });
});
footballRoutes.post('/admin/assignments', requirePerm('football.assign'), async (c) => {
  const b = await c.req.json();
  if (!b.user_id || !b.match_id || !b.position_id || !b.starts_at || !b.ends_at) return c.json({ error: 'Нужны пользователь, матч, позиция, начало и конец' }, 400);
  let ends = b.ends_at;
  let note = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(ends)) { ends = ekbToUtc(`${ends}T23:59`); note = `Окончание без времени: доступ закроется ${ends.replace('T', ' ').slice(0, 16)} UTC (23:59 по Екатеринбургу).`; }
  if (Date.parse(ends) <= Date.parse(b.starts_at)) return c.json({ error: 'Окончание должно быть позже начала' }, 400);
  const r = await c.env.DB.prepare(`INSERT INTO assignments (user_id, match_id, position_id, role, starts_at, ends_at) VALUES (?,?,?,?,?,?)
    ON CONFLICT(user_id, match_id, position_id) DO UPDATE SET role=excluded.role, starts_at=excluded.starts_at, ends_at=excluded.ends_at RETURNING *`)
    .bind(b.user_id, b.match_id, b.position_id, b.role || 'volunteer', b.starts_at, ends).first();
  return c.json({ item: r, note });
});
footballRoutes.delete('/admin/assignments/:id', requirePerm('football.assign'), async (c) => {
  await c.env.DB.prepare('DELETE FROM assignments WHERE id=?').bind(Number(c.req.param('id'))).run();
  return c.json({ ok: true });
});

// Тесты футбола: config {match_id, position_ids, difficulty, count (по умолчанию 20), pass_pct, weights {easy,medium,hard},
//   manual, manual_open, opens_at, closes_at, theme}. Любое изменение настроек увеличивает версию теста (она пишется в попытку и в отчёт).
export const testCount = (cfg) => Math.min(Math.max(Number(cfg?.count) || 20, 1), 100);
footballRoutes.get('/admin/tests', requirePerm(E, 'football.results'), async (c) => {
  // банк по уровням — одним запросом (раньше — запрос на каждый тест)
  const [tr, pr] = await c.env.DB.batch([
    c.env.DB.prepare("SELECT id, section, kind, title, config, status, is_sample, version, created_at FROM tests WHERE section='football' ORDER BY id DESC"),
    poolCountStmt(c.env),
  ]);
  const by = Object.fromEntries(pr.results.map((r) => [r.difficulty, r.n]));
  const total = pr.results.reduce((s, r) => s + r.n, 0);
  const items = tr.results.map((t) => { const config = J(t.config, {}); const d = config.difficulty || config.level; return { ...t, config, pool_size: d ? by[d] || 0 : total }; });
  return c.json({ items, pool: { ...by, total } });
});
const poolCountStmt = (env) => env.DB.prepare(`SELECT q.difficulty, COUNT(*) n FROM questions q JOIN question_versions v ON v.id=q.current_version_id
  WHERE q.section='football' AND q.status='published' AND v.type IN (SELECT value FROM json_each(?)) GROUP BY q.difficulty`).bind(JSON.stringify([...AUTO_TYPES]));
function cleanCfg(cfg = {}) {
  const out = { ...cfg, count: testCount(cfg), pass_pct: Math.min(Math.max(Number(cfg.pass_pct) || 70, 1), 100) };
  if (cfg.weights) out.weights = Object.fromEntries(['easy', 'medium', 'hard'].filter((k) => Number(cfg.weights[k]) > 0).map((k) => [k, Number(cfg.weights[k])]));
  return out;
}
footballRoutes.post('/admin/tests', requirePerm(E), async (c) => {
  const b = await c.req.json();
  const r = await c.env.DB.prepare("INSERT INTO tests (section, kind, title, config, status, is_sample) VALUES ('football','football',?,?,?,?) RETURNING *")
    .bind(b.title, JSON.stringify(cleanCfg(b.config)), 'draft', b.is_sample ? 1 : 0).first();
  return c.json({ item: r });
});
footballRoutes.put('/admin/tests/:id', requirePerm(E), async (c) => {
  const b = await c.req.json();
  const id = Number(c.req.param('id'));
  const cfg = cleanCfg(b.config || {});
  if (b.status === 'published') {
    const pool = await footballPool(c.env, cfg);
    const issues = await keyIssues(c.env, cfg);
    if (issues.errors.length) return c.json({ error: `Проверка автоключей не пройдена: ${issues.errors.slice(0, 5).join('; ')}`, issues }, 400);
    if (pool.length < cfg.count) return c.json({ error: `В банке ${pool.length} подходящих автопроверяемых вопросов, не хватает ${cfg.count - pool.length} до ${cfg.count}. Тест не может быть открыт.` }, 400);
  }
  await c.env.DB.prepare('UPDATE tests SET title=?1, config=?2, status=?3, version=version+(CASE WHEN config<>?2 THEN 1 ELSE 0 END) WHERE id=?4')
    .bind(b.title, JSON.stringify(cfg), b.status || 'draft', id).run();
  return c.json({ ok: true });
});
footballRoutes.post('/admin/tests/:id/manual', requirePerm(E), async (c) => {
  const { action, closes_at } = await c.req.json(); // open | close
  const id = Number(c.req.param('id'));
  const t = await c.env.DB.prepare('SELECT id, config FROM tests WHERE id=?').bind(id).first();
  if (!t) return c.json({ error: 'Тест не найден' }, 404);
  const cfg = J(t.config, {});
  if (action === 'open') {
    const pool = await footballPool(c.env, cfg);
    if (pool.length < testCount(cfg)) return c.json({ error: `Не хватает ${testCount(cfg) - pool.length} автопроверяемых вопросов до ${testCount(cfg)}` }, 400);
    Object.assign(cfg, { manual: true, manual_open: true, closes_at: closes_at || cfg.closes_at });
    await c.env.DB.prepare("UPDATE tests SET config=?, status='published' WHERE id=?").bind(JSON.stringify(cfg), id).run();
  } else {
    Object.assign(cfg, { manual_open: false, closes_at: nowIso() });
    await c.env.DB.prepare("UPDATE tests SET config=?, status='closed' WHERE id=?").bind(JSON.stringify(cfg), id).run();
  }
  return c.json({ ok: true, config: cfg });
});

/** A49: проверка ключей открытых ответов при публикации. Каждый допустимый ответ должен засчитываться полностью;
 *  длинный эталон — совет разбить кейс на несколько коротких вопросов (результат участнику нужен сразу). */
export async function keyIssues(env, cfg) {
  const { results } = await env.DB.prepare(`SELECT q.id, v.type, v.body FROM questions q JOIN question_versions v ON v.id=q.current_version_id
    WHERE q.section='football' AND q.status='published' AND v.type IN ('text','fragment','blanks') ${cfg.difficulty ? 'AND q.difficulty=?' : ''}`).bind(...(cfg.difficulty ? [cfg.difficulty] : [])).all();
  const errors = [], advice = [];
  for (const r of results) {
    const b = J(r.body, {});
    if (r.type === 'blanks') { (b.blanks || []).forEach((alts, i) => { if (!(alts || []).length) errors.push(`вопрос ${r.id}: пустой ключ пропуска ${i + 1}`); }); continue; }
    const acc = b.accepted || [];
    if (!acc.length) { errors.push(`вопрос ${r.id}: нет автоключей`); continue; }
    for (const a of acc) if (grade(r.type, b, a, 1).auto < 1) errors.push(`вопрос ${r.id}: ключ «${String(a).slice(0, 30)}» не засчитывается`);
    if (acc.some((a) => String(a).split(/\s+/).length > 6)) advice.push(`вопрос ${r.id}: длинный ключ — разбейте кейс на короткие вопросы`);
  }
  return { errors, advice, checked: results.length };
}
footballRoutes.get('/admin/tests/:id/keycheck', requirePerm(E), async (c) => {
  const t = await c.env.DB.prepare('SELECT config FROM tests WHERE id=?').bind(Number(c.req.param('id'))).first();
  return c.json(await keyIssues(c.env, J(t?.config, {})));
});

/** Банк вопросов теста: опубликованные футбольные вопросы нужного уровня, только автопроверяемые типы
 *  (кейсы с ручной проверкой в футбольный тест не попадают: результат должен быть доступен сразу). */
export async function footballPool(env, cfg) {
  const w = ["q.section='football'", "q.status='published'", 'v.type IN (SELECT value FROM json_each(?))'], b = [JSON.stringify([...AUTO_TYPES])];
  if (cfg.difficulty || cfg.level) { w.push('q.difficulty=?'); b.push(cfg.difficulty || cfg.level); }
  const { results } = await env.DB.prepare(`SELECT q.id FROM questions q JOIN question_versions v ON v.id=q.current_version_id WHERE ${w.join(' AND ')}`).bind(...b).all();
  return results.map((r) => r.id);
}

/** 'YYYY-MM-DDTHH:MM' по Екатеринбургу (UTC+5, без перехода на летнее время) → ISO UTC */
export function ekbToUtc(local) {
  return new Date(Date.parse(local + ':00+05:00')).toISOString();
}

export { normPhone };
