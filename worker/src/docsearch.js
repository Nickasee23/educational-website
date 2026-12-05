// «Найти инструкцию» (ТЗ стр. 8): поиск по пунктам действующих (опубликованных) инструкций.
// Индекс — таблица doc_passages (строится из лекций; обновляется по расписанию, если материал изменился).
// Права проверяются ДО выдачи: закрытые документы не попадают в ответ даже названием.
import { Hono } from 'hono';
import { requireAuth, can } from './auth.js';
import { cached } from './cache.js';
import { docRoleMap, docAccessibleFor } from './content.js';
import { J, nowIso } from './util.js';
import { saveSetting } from './admin.js';
import { splitPassages, vocabOf, normText, queryTerms, scorePassage, excerpt, likeOf, requiredCount, DEFAULT_INSTR_SYN } from '../../web/src/lib/docsearch.js';

export const instrRoutes = new Hono();
instrRoutes.use('*', requireAuth());

// словарь основ в памяти изолята: без JSON.stringify на каждый запрос (L1 кэша). Сбрасывается при переиндексации.
let vocabMemo = { list: null, t: 0 };
const vocabAll = async (env) => {
  if (vocabMemo.list && Date.now() - vocabMemo.t < 30 * 60e3) return { list: vocabMemo.list, cold: false };
  const r = await env.DB.prepare("SELECT vocab FROM doc_index_meta WHERE kind='lecture'").all();
  const set = new Set(); for (const x of r.results) for (const w of String(x.vocab || '').split(' ')) if (w) set.add(w);
  vocabMemo = { list: [...set], t: Date.now() };
  return { list: vocabMemo.list, cold: true };
};
const dropVocabMemo = () => { vocabMemo = { list: null, t: 0 }; };
const synAll = (c) => cached(c, 'instr:syn', async () => {
  const v = J((await c.env.DB.prepare("SELECT value FROM settings WHERE key='search'").first())?.value, {});
  return [...DEFAULT_INSTR_SYN, ...(Array.isArray(v.instr_synonyms) ? v.instr_synonyms : [])];
});
const docsMeta = (c) => cached(c, 'instr:docs', async () => (await c.env.DB.prepare("SELECT id, code, title, edition, topic FROM documents WHERE status='published'").all()).results);
const esc = (s) => s.replace(/[%_\\]/g, (ch) => '\\' + ch);

/** Поиск по пунктам инструкций. limit — сколько пунктов вернуть (в шапке меньше, чем на странице «Найти инструкцию»). */
export async function searchInstr(c, q, { docF = null, limit = 15 } = {}) {
  const t0 = Date.now();
  const u = c.get('user');
  if (!u.sections.has('metro') && !can(u, 'metro.edit')) return { items: [], terms: [], forbidden: true };
  q = String(q || '').slice(0, 120);
  if (normText(q).length < 2) return { items: [], terms: [] };
  const [vocabPack, syn, roleMap, docs] = await Promise.all([vocabAll(c.env), synAll(c), docRoleMap(c), docsMeta(c)]);
  const vocab = vocabPack.list, cold = vocabPack.cold;
  const allowed = docs.filter((d) => docAccessibleFor(u, roleMap, d.id) && (!docF || d.id === docF));
  if (!allowed.length) return { items: [], terms: [], message: 'Нет доступных инструкций' };
  const tTerms = Date.now();
  const terms = queryTerms(q, syn, vocab);
  const typoMs = Date.now() - tTerms;
  if (!terms.length) return { items: [], terms: [] };
  const byId = Object.fromEntries(allowed.map((d) => [d.id, d]));
  const allowedSet = new Set(allowed.map((d) => d.id));
  // D1: не больше 100 параметров в запросе — варианты слов ограничиваются, фильтр по правам — после выборки
  const run = async (mode) => {
    const groups = [], args = [];
    // каждому обязательному слову — своя доля параметров (большие группы синонимов не вытесняют остальные слова)
    const req = terms.filter((t) => !t.optional), per = Math.max(2, Math.floor(90 / Math.max(1, req.length)));
    for (const t of req) { const ors = [], mine = []; for (const a of t.alts) for (const pat of likeOf(esc(a))) { if (mine.length >= per) break; mine.push(pat); } for (const pat of mine) { ors.push("norm LIKE ? ESCAPE '\\'"); args.push(pat); } if (ors.length) groups.push('(' + ors.join(' OR ') + ')'); }
    const sql = `SELECT id, doc_id, anchor, heading, path, clause, body, norm, hn FROM doc_passages WHERE kind='lecture'${docF ? ' AND doc_id=?' : ''} AND (${groups.join(mode === 'all' ? ' AND ' : ' OR ')}) LIMIT 400`;
    return (await c.env.DB.prepare(sql).bind(...(docF ? [docF] : []), ...args).all()).results.filter((r) => allowedSet.has(r.doc_id));
  };
  let rows = await run('all'), partial = false;
  const reqN = requiredCount(terms);
  if (!rows.length && reqN > 1) { rows = await run('any'); partial = true; }
  const need = partial ? Math.max(1, Math.ceil(reqN / 2)) : reqN;
  const scored = rows.map((p) => ({ p, ...scorePassage(p, terms) })).filter((x) => x.hit >= need).sort((a, b) => b.hit - a.hit || b.sc - a.sc);
  const seen = new Set(), items = [];
  for (const { p, sc, hit } of scored) {
    const key = p.doc_id + '|' + p.anchor; if (seen.has(key)) continue; seen.add(key);
    const d = byId[p.doc_id];
    items.push({ doc_id: p.doc_id, doc_code: d.code, doc_title: d.title, edition: d.edition, section: p.path || p.heading || d.title, clause: p.clause || null, anchor: p.anchor || null, excerpt: excerpt(p.body, terms), score: Math.round(sc * 10) / 10, full: hit === reqN });
    if (items.length >= limit) break;
  }
  const docsHit = [...new Set(items.map((x) => x.doc_id))].map((id) => ({ id, code: byId[id].code, title: byId[id].title }));
  const ms = Date.now() - t0;
  console.log('instr_search', JSON.stringify({ q: q.slice(0, 40), n: items.length, ms, typo_ms: typoMs, cold, vocab: vocab.length }));
  return { items, partial, docs: docsHit, terms: terms.map((t) => ({ word: t.word, fixed: t.fixed })), need_clarify: docsHit.length > 1, ms, typo_ms: typoMs, cold };
}
instrRoutes.get('/search', async (c) => {
  const u = c.get('user');
  if (!u.sections.has('metro') && !can(u, 'metro.edit')) return c.json({ error: 'Нет доступа к разделу «Метрополитен»' }, 403);
  const q = String(c.req.query('q') || ''), docF = Number(c.req.query('doc') || 0) || null;
  return c.json(await searchInstr(c, q, { docF, limit: 15 }));
});

// Перестроение индекса одного документа (лекция): удалить пункты и записать заново одной пачкой
export async function reindexDoc(env, docId, content, srcUpdated) {
  const ps = splitPassages(content);
  const stmts = [env.DB.prepare("DELETE FROM doc_passages WHERE doc_id=? AND kind='lecture'").bind(docId)];
  for (const p of ps) stmts.push(env.DB.prepare("INSERT INTO doc_passages (doc_id, kind, anchor, heading, path, clause, part, body, norm, hn) VALUES (?, 'lecture', ?,?,?,?,?,?,?,?)").bind(docId, p.anchor, p.heading, p.path, p.clause, p.part, p.body, normText(p.path) + ' ' + normText(p.body), normText(p.path)));
  const vocab = vocabOf(ps.map((p) => p.heading + ' ' + p.body)).join(' ');
  stmts.push(env.DB.prepare("INSERT INTO doc_index_meta (doc_id, kind, src_updated_at, indexed_at, passages, vocab) VALUES (?, 'lecture', ?, ?, ?, ?) ON CONFLICT(doc_id, kind) DO UPDATE SET src_updated_at=excluded.src_updated_at, indexed_at=excluded.indexed_at, passages=excluded.passages, vocab=excluded.vocab").bind(docId, srcUpdated, nowIso(), ps.length, vocab));
  for (let i = 0; i < stmts.length; i += 400) await env.DB.batch(stmts.slice(i, i + 400));
  dropVocabMemo();
  return ps.length;
}
/** Плановое обслуживание индекса: изменённые/новые опубликованные лекции (не больше 2 за запуск), снятые с публикации — убрать */
export async function cronDocIndex(env) {
  const stale = (await env.DB.prepare(`SELECT m.document_id id, m.updated_at FROM doc_materials m JOIN documents d ON d.id=m.document_id
    LEFT JOIN doc_index_meta x ON x.doc_id=m.document_id AND x.kind='lecture'
    WHERE m.kind='lecture' AND m.status='published' AND d.status='published' AND (x.src_updated_at IS NULL OR x.src_updated_at <> m.updated_at)
      AND (x.attempted_at IS NULL OR x.attempted_at < ?) LIMIT 2`).bind(new Date(Date.now() - 6 * 3600e3).toISOString()).all()).results;
  for (const s of stale) {
    // отметка попытки до тяжёлой работы: если документ слишком велик для одного запуска, повтор не чаще раза в 6 часов
    await env.DB.prepare("INSERT INTO doc_index_meta (doc_id, kind, attempted_at) VALUES (?, 'lecture', ?) ON CONFLICT(doc_id, kind) DO UPDATE SET attempted_at=excluded.attempted_at").bind(s.id, nowIso()).run();
    const m = await env.DB.prepare("SELECT content FROM doc_materials WHERE document_id=? AND kind='lecture'").bind(s.id).first();
    await reindexDoc(env, s.id, m?.content || '', s.updated_at);
  }
  await env.DB.prepare(`DELETE FROM doc_passages WHERE doc_id IN (SELECT x.doc_id FROM doc_index_meta x JOIN documents d ON d.id=x.doc_id LEFT JOIN doc_materials m ON m.document_id=x.doc_id AND m.kind='lecture'
    WHERE d.status<>'published' OR m.status IS NULL OR m.status<>'published')`).run();
  return stale.length;
}

// Утверждённый список синонимов поиска инструкций (ведёт редактор метро). Формат: [["поломка","неисправность",...], ...]
instrRoutes.get('/synonyms', async (c) => {
  if (!can(c.get('user'), 'metro.edit')) return c.json({ error: 'Нет прав' }, 403);
  const v = J((await c.env.DB.prepare("SELECT value FROM settings WHERE key='search'").first())?.value, {});
  return c.json({ defaults: DEFAULT_INSTR_SYN, items: Array.isArray(v.instr_synonyms) ? v.instr_synonyms : [] });
});
instrRoutes.put('/synonyms', async (c) => {
  if (!can(c.get('user'), 'metro.edit')) return c.json({ error: 'Нет прав' }, 403);
  const b = await c.req.json();
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 300).map((row) => (Array.isArray(row) ? row : String(row).split(',')).map((x) => String(x).trim().slice(0, 60)).filter(Boolean)).filter((r) => r.length >= 2);
  const cur = J((await c.env.DB.prepare("SELECT value FROM settings WHERE key='search'").first())?.value, {});
  await saveSetting(c, 'search', { ...cur, instr_synonyms: items });
  return c.json({ ok: true, items });
});
// Состояние индекса (для редактора): сколько документов и пунктов проиндексировано, что ждёт обновления
instrRoutes.get('/status', async (c) => {
  if (!can(c.get('user'), 'metro.edit')) return c.json({ error: 'Нет прав' }, 403);
  const r = await c.env.DB.prepare(`SELECT COUNT(*) docs, SUM(passages) passages, MAX(indexed_at) last FROM doc_index_meta WHERE kind='lecture' AND indexed_at IS NOT NULL`).first();
  const stale = await c.env.DB.prepare(`SELECT COUNT(*) n FROM doc_materials m JOIN documents d ON d.id=m.document_id LEFT JOIN doc_index_meta x ON x.doc_id=m.document_id AND x.kind='lecture'
    WHERE m.kind='lecture' AND m.status='published' AND d.status='published' AND (x.src_updated_at IS NULL OR x.src_updated_at <> m.updated_at)`).first();
  return c.json({ ...r, stale: stale.n });
});
