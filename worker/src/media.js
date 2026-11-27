import { Hono } from 'hono';
import { requireAuth, can } from './auth.js';
import { hmac, nowIso, randomToken, J } from './util.js';
import { activeAssignments, isFootballStaff } from './football.js';

const SIGN_TTL = 60 * 60 * 6; // подписанная ссылка живёт 6 часов (хватит на просмотр видео)
const secret = (env) => env.MEDIA_SIGNING_KEY || env.SESSION_SECRET || 'dev-only-secret';

const kindOf = (mime) => (mime.startsWith('image/') ? 'image' : mime.startsWith('video/') ? 'video' : mime === 'application/pdf' ? 'pdf' : 'file');
const canUpload = (u) => can(u, 'admin.media') || can(u, 'metro.edit') || can(u, 'football.edit') || can(u, 'admin.design');

export async function canAccessMedia(env, user, m) {
  if (!m) return false;
  if (m.visibility === 'public') return true;
  if (!user) return false;
  if (can(user, 'admin.media') || can(user, 'metro.edit') && m.section === 'metro' || can(user, 'football.edit') && m.section === 'football') return true;
  if (m.section === 'metro' || !m.section) {
    if (!user.sections.has('metro')) return false;
    const doc = await env.DB.prepare('SELECT id, status FROM documents WHERE original_media_id=?').bind(m.id).first();
    if (doc) return docAccessible(env, user, doc.id);
    return true;
  }
  if (m.section === 'football') {
    if (isFootballStaff(user)) return true;
    const asg = await activeAssignments(env, user.id);
    if (!asg.length) return false;
    const matchIds = asg.map((a) => a.match_id);
    const posKeys = new Set(asg.map((a) => `${a.match_id}:${a.position_id}`));
    // объявления: проверяем аудиторию (матч + позиция или «все позиции матча»)
    const { results: anns } = await env.DB.prepare(`SELECT a.id, a.match_id, a.all_positions, a.media_ids FROM announcements a WHERE a.status='published' AND a.media_ids LIKE ?`).bind(`%${m.id}%`).all()
      .then((r) => ({ results: r.results.filter((a) => J(a.media_ids, []).includes(m.id)) }));
    for (const a of anns) {
      if (!matchIds.includes(a.match_id)) continue;
      if (a.all_positions) return true;
      const { results: ps } = await env.DB.prepare('SELECT position_id FROM announcement_positions WHERE announcement_id=?').bind(a.id).all();
      if (ps.some((p) => posKeys.has(`${a.match_id}:${p.position_id}`))) return true;
    }
    if (anns.length) return false;
    // видео / фото матча / изображения вопросов — любому с активным назначением на соответствующий матч
    const v = await env.DB.prepare('SELECT match_id FROM videos WHERE media_id=?').bind(m.id).first();
    if (v) return v.match_id == null || matchIds.includes(v.match_id);
    const mt = await env.DB.prepare('SELECT id FROM matches WHERE hero_media_id=?').bind(m.id).first();
    if (mt) return matchIds.includes(mt.id);
    return true;
  }
  return user.sections.has(m.section);
}

export async function docAccessible(env, user, docId) {
  if (can(user, 'metro.edit')) return true;
  const { results } = await env.DB.prepare('SELECT role_id FROM doc_role_access WHERE document_id=?').bind(docId).all();
  if (!results.length) return user.sections.has('metro');
  const mine = new Set(user.roles.map((r) => r.id));
  return results.some((r) => mine.has(r.role_id));
}

export async function signedUrl(c, mediaId) {
  const exp = Math.floor(Date.now() / 1000) + SIGN_TTL;
  const sig = await hmac(secret(c.env), `${mediaId}.${exp}`);
  const base = new URL(c.req.url).origin;
  return `${base}/api/media/${mediaId}/raw?exp=${exp}&sig=${sig}`;
}

export const mediaRoutes = new Hono();

// Отдача файла с поддержкой Range (перемотка видео). Публичные — без подписи, закрытые — по подписанной ссылке.
mediaRoutes.on(['GET', 'HEAD'], '/:id/raw', async (c) => {
  const id = Number(c.req.param('id'));
  const m = await c.env.DB.prepare('SELECT * FROM media WHERE id=?').bind(id).first();
  if (!m) return c.text('Не найдено', 404);
  if (m.visibility !== 'public') {
    const exp = Number(c.req.query('exp')), sig = c.req.query('sig');
    if (!exp || !sig || exp < Date.now() / 1000 || (await hmac(secret(c.env), `${id}.${exp}`)) !== sig) return c.text('Доступ запрещён', 403);
  }
  const range = parseRange(c.req.header('Range'), m.size);
  const obj = c.req.method === 'HEAD' ? await c.env.R2.head(m.r2_key) : await c.env.R2.get(m.r2_key, range ? { range } : undefined);
  if (!obj) return c.text('Файл отсутствует в хранилище', 404);
  const h = new Headers();
  h.set('Content-Type', m.mime);
  h.set('Accept-Ranges', 'bytes');
  h.set('Cache-Control', m.visibility === 'public' ? 'public, max-age=3600' : 'private, max-age=3600');
  h.set('Content-Disposition', `${c.req.query('download') ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(m.filename)}`);
  if (range) {
    const end = range.offset + range.length - 1;
    h.set('Content-Range', `bytes ${range.offset}-${end}/${obj.size}`);
    h.set('Content-Length', String(range.length));
    return new Response(c.req.method === 'HEAD' ? null : obj.body, { status: 206, headers: h });
  }
  h.set('Content-Length', String(obj.size));
  return new Response(c.req.method === 'HEAD' ? null : obj.body, { status: 200, headers: h });
});

mediaRoutes.use('*', requireAuth());

mediaRoutes.get('/:id/url', async (c) => {
  const id = Number(c.req.param('id'));
  const m = await c.env.DB.prepare('SELECT * FROM media WHERE id=?').bind(id).first();
  if (!(await canAccessMedia(c.env, c.get('user'), m))) return c.json({ error: 'Нет доступа к файлу' }, 403);
  return c.json({ url: m.visibility === 'public' ? `${new URL(c.req.url).origin}/api/media/${id}/raw` : await signedUrl(c, id), mime: m.mime, filename: m.filename });
});

mediaRoutes.get('/', async (c) => {
  const u = c.get('user');
  if (!canUpload(u)) return c.json({ error: 'Недостаточно прав' }, 403);
  const kind = c.req.query('kind');
  const q = kind ? 'SELECT * FROM media WHERE kind=? ORDER BY id DESC LIMIT 500' : 'SELECT * FROM media ORDER BY id DESC LIMIT 500';
  const { results } = await (kind ? c.env.DB.prepare(q).bind(kind) : c.env.DB.prepare(q)).all();
  return c.json({ items: results });
});

// Простая загрузка (до ~95 МБ): тело запроса — файл.
mediaRoutes.post('/', async (c) => {
  const u = c.get('user');
  if (!canUpload(u)) return c.json({ error: 'Недостаточно прав' }, 403);
  const filename = c.req.query('filename') || 'file';
  const mime = c.req.header('Content-Type') || 'application/octet-stream';
  const section = c.req.query('section') || null;
  const visibility = c.req.query('visibility') === 'public' || section === 'design' ? 'public' : 'private';
  const key = `${section || 'misc'}/${Date.now()}-${randomToken(6)}-${safeName(filename)}`;
  const obj = await c.env.R2.put(key, c.req.raw.body, { httpMetadata: { contentType: mime } });
  const r = await c.env.DB.prepare('INSERT INTO media (r2_key, filename, mime, size, kind, visibility, section, title, created_by) VALUES (?,?,?,?,?,?,?,?,?) RETURNING *')
    .bind(key, filename, mime, obj.size, kindOf(mime), visibility, section, c.req.query('title') || filename, u.id).first();
  return c.json({ media: r });
});

// Загрузка больших видео частями (R2 multipart): create → part (≥5 МБ, кроме последней) → complete
mediaRoutes.post('/multipart/create', async (c) => {
  const u = c.get('user');
  if (!canUpload(u)) return c.json({ error: 'Недостаточно прав' }, 403);
  const { filename, mime, section, visibility } = await c.req.json();
  const key = `${section || 'misc'}/${Date.now()}-${randomToken(6)}-${safeName(filename)}`;
  const up = await c.env.R2.createMultipartUpload(key, { httpMetadata: { contentType: mime } });
  return c.json({ key, uploadId: up.uploadId, filename, mime, section, visibility });
});
mediaRoutes.put('/multipart/part', async (c) => {
  if (!canUpload(c.get('user'))) return c.json({ error: 'Недостаточно прав' }, 403);
  const key = c.req.query('key'), uploadId = c.req.query('uploadId'), n = Number(c.req.query('part'));
  const up = c.env.R2.resumeMultipartUpload(key, uploadId);
  const part = await up.uploadPart(n, c.req.raw.body);
  return c.json(part);
});
mediaRoutes.post('/multipart/complete', async (c) => {
  const u = c.get('user');
  if (!canUpload(u)) return c.json({ error: 'Недостаточно прав' }, 403);
  const { key, uploadId, parts, filename, mime, section, visibility, title } = await c.req.json();
  const up = c.env.R2.resumeMultipartUpload(key, uploadId);
  const obj = await up.complete(parts);
  const vis = visibility === 'public' || section === 'design' ? 'public' : 'private';
  const r = await c.env.DB.prepare('INSERT INTO media (r2_key, filename, mime, size, kind, visibility, section, title, created_by) VALUES (?,?,?,?,?,?,?,?,?) RETURNING *')
    .bind(key, filename, mime, obj.size, kindOf(mime), vis, section || null, title || filename, u.id).first();
  return c.json({ media: r });
});

mediaRoutes.delete('/:id', async (c) => {
  const u = c.get('user');
  if (!can(u, 'admin.media')) return c.json({ error: 'Недостаточно прав' }, 403);
  const m = await c.env.DB.prepare('SELECT * FROM media WHERE id=?').bind(Number(c.req.param('id'))).first();
  if (!m) return c.json({ ok: true });
  await c.env.R2.delete(m.r2_key);
  await c.env.DB.prepare('DELETE FROM media WHERE id=?').bind(m.id).run();
  await c.env.DB.prepare('INSERT INTO audit_log (user_id, action, details) VALUES (?,?,?)').bind(u.id, 'media.delete', JSON.stringify({ id: m.id, filename: m.filename, at: nowIso() })).run();
  return c.json({ ok: true });
});

function safeName(n) { return String(n).replace(/[^\p{L}\p{N}._-]+/gu, '_').slice(-120); }

export function parseRange(h, size) {
  if (!h || !size) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(h.trim());
  if (!m) return null;
  let start, end;
  if (m[1] === '') { const n = Number(m[2]); if (!n) return null; start = Math.max(0, size - n); end = size - 1; }
  else { start = Number(m[1]); end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
  if (start > end || start >= size) return null;
  return { offset: start, length: end - start + 1 };
}
