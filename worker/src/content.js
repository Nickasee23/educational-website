// Общие (не зависящие от пользователя) выборки справочного содержимого метро: кэшируются в cache.js,
// а права конкретного пользователя применяются поверх уже в памяти (docAccessibleFor).
import { cached } from './cache.js';
import { can } from './auth.js';
import { J } from './util.js';

const ctxOf = (c) => (c && c.env ? c : { env: c });

/** Карта доступа к документам: id документа → список id ролей (пусто = всем с разделом «Метрополитен»). */
export const docRoleMap = (c) => cached(ctxOf(c), 'docroles', async () => {
  const { results } = await ctxOf(c).env.DB.prepare('SELECT document_id, role_id FROM doc_role_access').all();
  const m = {};
  for (const r of results) (m[r.document_id] ||= []).push(r.role_id);
  return m;
});

export function docAccessibleFor(user, roleMap, docId) {
  if (can(user, 'metro.edit')) return true;
  const r = roleMap[docId];
  if (!r || !r.length) return user.sections.has('metro');
  return user.roles.some((x) => r.includes(x.id));
}

export const docAccessibleCached = async (c, user, docId) => docAccessibleFor(user, await docRoleMap(c), docId);

const STATUSES = { all: "IN ('draft','published','unpublished')", pub: "= 'published'" };

/** Список документов с числом вопросов и перечнем материалов (+ карта доступа). mode: 'pub' | 'all'. */
export const documentsBase = (c, mode) => cached(c, `docs:${mode}`, async () => {
  const env = c.env;
  const [dr, qr, mr, rr] = await env.DB.batch([
    env.DB.prepare(`SELECT id, code, title, topic, edition, status, original_media_id, sort FROM documents WHERE status ${STATUSES[mode]} ORDER BY sort, code`),
    env.DB.prepare("SELECT document_id, COUNT(*) n FROM questions WHERE ticket_id IS NULL AND status='published' AND document_id IS NOT NULL GROUP BY document_id"),
    env.DB.prepare("SELECT document_id, GROUP_CONCAT(kind) kinds FROM doc_materials WHERE status='published' GROUP BY document_id"),
    env.DB.prepare('SELECT document_id, role_id FROM doc_role_access'),
  ]);
  const qn = Object.fromEntries(qr.results.map((r) => [r.document_id, r.n]));
  const mk = Object.fromEntries(mr.results.map((r) => [r.document_id, r.kinds]));
  const roleMap = {};
  for (const r of rr.results) (roleMap[r.document_id] ||= []).push(r.role_id);
  return { items: dr.results.map((d) => ({ ...d, question_count: qn[d.id] || 0, materials: mk[d.id] || null })), roleMap };
});

/** Страница документа: карточка, лекция, конспект, связанные видео/памятки/группы — одним пакетом. */
export const documentPage = (c, id, edit) => cached(c, `doc:${id}:${edit ? 'all' : 'pub'}`, async () => {
  const env = c.env;
  const [dr, mr, vr, memr, gr, qr, rr] = await env.DB.batch([
    env.DB.prepare('SELECT * FROM documents WHERE id=?').bind(id),
    env.DB.prepare(`SELECT * FROM doc_materials WHERE document_id=? ${edit ? '' : "AND status='published'"}`).bind(id),
    env.DB.prepare("SELECT id, title, topic, doc_ids FROM videos WHERE section='metro' AND status='published' AND EXISTS (SELECT 1 FROM json_each(videos.doc_ids) WHERE value=?) ORDER BY topic, title").bind(id),
    env.DB.prepare("SELECT id, title, equipment FROM memos WHERE doc_id=? AND status='published'").bind(id),
    env.DB.prepare('SELECT * FROM doc_groups WHERE EXISTS (SELECT 1 FROM json_each(doc_groups.doc_ids) WHERE value=?)').bind(id),
    env.DB.prepare("SELECT COUNT(*) n FROM questions WHERE document_id=? AND ticket_id IS NULL AND status='published'").bind(id),
    env.DB.prepare('SELECT role_id FROM doc_role_access WHERE document_id=?').bind(id),
  ]);
  const d = dr.results[0];
  if (!d) return null;
  return {
    document: d,
    lecture: mr.results.find((m) => m.kind === 'lecture') || null,
    summary: mr.results.find((m) => m.kind === 'summary') || null,
    videos: vr.results,
    memos: memr.results,
    groups: gr.results,
    question_count: qr.results[0].n,
    role_ids: rr.results.map((r) => r.role_id),
  };
});

export const groupsAll = (c) => cached(c, 'groups', async () => {
  const { results } = await c.env.DB.prepare('SELECT * FROM doc_groups ORDER BY title').all();
  return results.map((g) => ({ ...g, doc_ids: J(g.doc_ids, []) }));
});
export { STATUSES };
