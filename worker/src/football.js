import { Hono } from 'hono';
import { requireAuth, requirePerm, can } from './auth.js';
import { crud } from './crud.js';
import { J, nowIso, normPhone } from './util.js';
import { testWindow } from './grading.js';

export const isFootballStaff = (u) => can(u, 'football.edit') || can(u, 'football.results') || can(u, 'football.assign');

/** Назначения, действующие сейчас (до начала материалы закрыты, после окончания — тоже). */
export async function activeAssignments(env, userId, at = nowIso()) {
  const { results } = await env.DB.prepare('SELECT * FROM assignments WHERE user_id=? AND starts_at<=? AND ends_at>?').bind(userId, at, at).all();
  return results;
}

/** Видно ли объявление/схему этому назначению. */
export async function announcementVisible(env, ann, asg) {
  if (ann.status !== 'published' || ann.match_id !== asg.match_id) return false;
  if (ann.all_positions) return true;
  const r = await env.DB.prepare('SELECT 1 FROM announcement_positions WHERE announcement_id=? AND position_id=?').bind(ann.id, asg.position_id).first();
  return !!r;
}

export const footballRoutes = new Hono();
footballRoutes.use('*', requireAuth());

// Мои назначения
footballRoutes.get('/my', async (c) => {
  const u = c.get('user');
  const now = nowIso();
  const { results } = await c.env.DB.prepare(
    `SELECT a.*, m.title match_title, m.teams, m.starts_at match_starts_at, m.venue, m.is_sample, m.hero_media_id, p.title position_title
     FROM assignments a JOIN matches m ON m.id=a.match_id JOIN positions p ON p.id=a.position_id WHERE a.user_id=? ORDER BY m.starts_at DESC`).bind(u.id).all();
  for (const a of results) a.state = a.starts_at > now ? 'upcoming' : a.ends_at <= now ? 'finished' : 'active';
  let matches = [];
  if (isFootballStaff(u)) matches = (await c.env.DB.prepare('SELECT * FROM matches ORDER BY starts_at DESC').all()).results;
  return c.json({ assignments: results, staff_matches: matches, staff: isFootballStaff(u) });
});

/** Контекст доступа к матчу: назначение (активное) или сотрудник. */
async function matchContext(c, matchId, positionId) {
  const u = c.get('user');
  const match = await c.env.DB.prepare('SELECT * FROM matches WHERE id=?').bind(matchId).first();
  if (!match) return { error: 'Матч не найден', status: 404 };
  if (isFootballStaff(u)) return { match, staff: true, asg: positionId ? { match_id: matchId, position_id: positionId, role: 'admin' } : null };
  const now = nowIso();
  const { results } = await c.env.DB.prepare('SELECT * FROM assignments WHERE user_id=? AND match_id=?').bind(u.id, matchId).all();
  const asg = results.find((a) => !positionId || a.position_id === positionId) || results[0];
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
  // всё одним пакетом: 1 обращение к D1 вместо 6+ и без запроса на каждое объявление
  const [posR, annR, lesR, vidR, faqR, tstR, apR] = await c.env.DB.batch([
    c.env.DB.prepare('SELECT * FROM positions WHERE id=?').bind(asg?.position_id ?? null),
    c.env.DB.prepare("SELECT * FROM announcements WHERE match_id=? AND status='published' ORDER BY id DESC").bind(matchId),
    c.env.DB.prepare("SELECT * FROM lessons WHERE (match_id=? OR match_id IS NULL) AND status='published' ORDER BY id").bind(matchId),
    c.env.DB.prepare("SELECT * FROM videos WHERE section='football' AND (match_id=? OR match_id IS NULL) AND status='published' ORDER BY id").bind(matchId),
    c.env.DB.prepare('SELECT * FROM faq WHERE match_id=? OR match_id IS NULL ORDER BY sort, id').bind(matchId),
    c.env.DB.prepare("SELECT * FROM tests WHERE section='football' AND status IN ('published','closed') ORDER BY id DESC"),
    c.env.DB.prepare('SELECT announcement_id FROM announcement_positions WHERE position_id=? AND announcement_id IN (SELECT id FROM announcements WHERE match_id=?)').bind(asg?.position_id ?? null, matchId),
  ]);
  const position = asg ? posR.results[0] || null : null;
  const forMe = new Set(apR.results.map((r) => r.announcement_id));
  const visible = [];
  for (const a of annR.results) if ((staff && !asg) || (asg && a.match_id === asg.match_id && (a.all_positions || forMe.has(a.id)))) visible.push({ ...a, media_ids: J(a.media_ids, []), links: J(a.links, []) });
  const lessons = lesR.results, videos = vidR.results, faq = faqR.results, tests = tstR.results;
  const myTests = tests.map((t) => ({ ...t, config: J(t.config, {}) }))
    .filter((t) => t.config.match_id === matchId && (!asg || staff || (t.config.position_ids || []).includes(asg.position_id)))
    .map((t) => ({ id: t.id, title: t.title, status: t.status, is_sample: t.is_sample, level: t.config.level, pass_pct: t.config.pass_pct, window: t.status === 'closed' ? { open: false, reason: 'Тест закрыт' } : testWindow(t.config), opens_at: t.config.opens_at, closes_at: t.config.closes_at, manual: !!t.config.manual }));
  const supervisor = staff || asg?.role === 'supervisor' || asg?.role === 'manager';
  return c.json({ match, assignment: asg, position, announcements: visible, lessons, videos, faq, tests: myTests, supervisor, staff });
});

// ===== Администрирование футбола =====
const E = 'football.edit';
crud(footballRoutes, '/admin/matches', 'matches', ['title', 'teams', 'starts_at', 'venue', 'hero_media_id', 'is_sample'], { perm: [E, 'football.assign'], order: 'starts_at DESC', search: ['title', 'teams'], lite: 'title, starts_at' });
crud(footballRoutes, '/admin/positions', 'positions', ['title', 'sort'], { perm: [E, 'football.assign'], order: 'sort, title', search: ['title'] });
crud(footballRoutes, '/admin/lessons', 'lessons', ['match_id', 'title', 'goal', 'body', 'video_id', 'status', 'is_sample'], { perm: E, search: ['title'] });
crud(footballRoutes, '/admin/faq', 'faq', ['match_id', 'question', 'answer', 'sort', 'is_sample'], { perm: E, order: 'sort, id', search: ['question'] });
crud(footballRoutes, '/admin/videos', 'videos', ['section', 'title', 'topic', 'media_id', 'external_url', 'match_id', 'status', 'is_sample'], { perm: E, where: "section='football'", defaults: { section: 'football' }, order: 'title', search: ['title'] });
crud(footballRoutes, '/admin/announcements', 'announcements', ['match_id', 'title', 'body', 'all_positions', 'media_ids', 'links', 'status', 'is_sample'], {
  perm: E, jsonFields: ['media_ids', 'links'],
  enrich: async (env, items) => {
    const { results } = await env.DB.prepare('SELECT * FROM announcement_positions WHERE announcement_id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(items.map((i) => i.id))).all();
    for (const it of items) { it.position_ids = results.filter((r) => r.announcement_id === it.id).map((r) => r.position_id); it.links_text = (it.links || []).map((l) => l.url || l).join('\n'); }
  },
  after: async (c, r, b) => {
    if (Array.isArray(b.position_ids)) {
      await c.env.DB.prepare('DELETE FROM announcement_positions WHERE announcement_id=?').bind(r.id).run();
      for (const p of b.position_ids) await c.env.DB.prepare('INSERT INTO announcement_positions VALUES (?,?)').bind(r.id, p).run();
    }
    // Без матча или аудитории — только черновик
    const n = await c.env.DB.prepare('SELECT COUNT(*) n FROM announcement_positions WHERE announcement_id=?').bind(r.id).first();
    if (r.status === 'published' && (!r.match_id || (!r.all_positions && !n.n))) await c.env.DB.prepare("UPDATE announcements SET status='draft' WHERE id=?").bind(r.id).run();
    // Файлы объявлений — закрытые
    for (const id of J(r.media_ids, [])) await c.env.DB.prepare("UPDATE media SET section='football', visibility='private' WHERE id=?").bind(id).run();
  },
});
footballRoutes.get('/admin/announcements/:id/positions', requirePerm(E), async (c) => {
  const { results } = await c.env.DB.prepare('SELECT position_id FROM announcement_positions WHERE announcement_id=?').bind(Number(c.req.param('id'))).all();
  return c.json({ position_ids: results.map((r) => r.position_id) });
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

// Тесты футбола: config {match_id, position_ids, level, pass_pct, count=20, manual, manual_open, opens_at, closes_at, difficulty}
footballRoutes.get('/admin/tests', requirePerm(E, 'football.results'), async (c) => {
  const { results } = await c.env.DB.prepare("SELECT * FROM tests WHERE section='football' ORDER BY id DESC").all();
  for (const t of results) {
    t.config = J(t.config, {});
    const pool = await footballPool(c.env, t.config);
    t.pool_size = pool.length;
  }
  return c.json({ items: results });
});
footballRoutes.post('/admin/tests', requirePerm(E), async (c) => {
  const b = await c.req.json();
  const r = await c.env.DB.prepare("INSERT INTO tests (section, kind, title, config, status, is_sample) VALUES ('football','football',?,?,?,?) RETURNING *")
    .bind(b.title, JSON.stringify({ count: 20, pass_pct: 70, ...b.config }), b.status || 'draft', b.is_sample ? 1 : 0).first();
  return c.json({ item: r });
});
footballRoutes.put('/admin/tests/:id', requirePerm(E), async (c) => {
  const b = await c.req.json();
  const id = Number(c.req.param('id'));
  if (b.status === 'published') {
    const pool = await footballPool(c.env, b.config || {});
    if (pool.length < 20) return c.json({ error: `В банке ${pool.length} подходящих вопросов, не хватает ${20 - pool.length} до 20. Тест не может быть открыт.` }, 400);
  }
  await c.env.DB.prepare('UPDATE tests SET title=?, config=?, status=? WHERE id=?').bind(b.title, JSON.stringify(b.config || {}), b.status || 'draft', id).run();
  return c.json({ ok: true });
});
footballRoutes.post('/admin/tests/:id/manual', requirePerm(E), async (c) => {
  const { action, closes_at } = await c.req.json(); // open | close
  const id = Number(c.req.param('id'));
  const t = await c.env.DB.prepare('SELECT * FROM tests WHERE id=?').bind(id).first();
  const cfg = J(t.config, {});
  if (action === 'open') {
    const pool = await footballPool(c.env, cfg);
    if (pool.length < 20) return c.json({ error: `Не хватает ${20 - pool.length} вопросов до 20` }, 400);
    Object.assign(cfg, { manual: true, manual_open: true, closes_at: closes_at || cfg.closes_at });
    await c.env.DB.prepare("UPDATE tests SET config=?, status='published' WHERE id=?").bind(JSON.stringify(cfg), id).run();
  } else {
    Object.assign(cfg, { manual_open: false, closes_at: nowIso() });
    await c.env.DB.prepare("UPDATE tests SET config=?, status='closed' WHERE id=?").bind(JSON.stringify(cfg), id).run();
  }
  return c.json({ ok: true, config: cfg });
});

/** Банк вопросов теста: опубликованные футбольные вопросы нужного уровня (topic=позиция или пусто). */
export async function footballPool(env, cfg) {
  const w = ["q.section='football'", "q.status='published'"], b = [];
  if (cfg.difficulty || cfg.level) { w.push('q.difficulty=?'); b.push(cfg.difficulty || cfg.level); }
  const { results } = await env.DB.prepare(`SELECT q.id FROM questions q WHERE ${w.join(' AND ')}`).bind(...b).all();
  return results.map((r) => r.id);
}

/** 'YYYY-MM-DDTHH:MM' по Екатеринбургу (UTC+5, без перехода на летнее время) → ISO UTC */
export function ekbToUtc(local) {
  return new Date(Date.parse(local + ':00+05:00')).toISOString();
}

export { normPhone };
