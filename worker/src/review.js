// «Повторение дня» (или недели): одна небольшая тема на период по Екатеринбургу + добровольный мини-тест из 5 вопросов.
// Личная история хранится в review_log (отдельно от экзаменационных попыток attempts).
// Запись в D1: одна строка review_log на пользователя и период (+ отметки просмотра/теста в той же строке).
import { requirePerm, can } from './auth.js';
import { cached } from './cache.js';
import { docAccessibleCached } from './content.js';
import { mediaHref } from './media.js';
import { grade, publicBody, AUTO_TYPES, attemptDeadline, isEmptyAnswer, shuffle } from './grading.js';
import { nowIso, J } from './util.js';

export const REVIEW_DEFAULTS = { period: 'day', role_codes: ['driver', 'instructor'], questions: 5 };
const EKB_MS = 5 * 3600e3;

/** Ключ периода: день 'D2026-11-28' или неделя 'W<понедельник>' по времени Екатеринбурга */
export function periodKey(mode, now = Date.now()) {
  const d = new Date(now + EKB_MS);
  if (mode === 'week') {
    const dow = (d.getUTCDay() + 6) % 7;
    return 'W' + new Date(d.getTime() - dow * 86400e3).toISOString().slice(0, 10);
  }
  return 'D' + d.toISOString().slice(0, 10);
}

/** Выбор темы: из ещё не показанных; после исчерпания — новый круг, но не с прошлой темы; по возможности другой документ и формат. */
export function pickCard(cards, history, rnd = Math.random) {
  if (!cards.length) return null;
  const last = history[0] ? cards.find((c) => c.id === history[0]) || { id: history[0] } : null;
  // текущий круг: идём от старых показов к новым, круг закрывается, когда показаны все доступные темы
  const ids = new Set(cards.map((c) => c.id));
  let cur = new Set();
  for (let i = history.length - 1; i >= 0; i--) { if (!ids.has(history[i])) continue; cur.add(history[i]); if (cur.size === ids.size) cur = new Set(); }
  let pool = cards.filter((c) => !cur.has(c.id));
  if (!cur.size && last && cards.length > 1) pool = pool.filter((c) => c.id !== last.id); // новый круг — не с той же темы
  if (last) {
    const both = pool.filter((c) => (c.doc_id || 0) !== (last.doc_id || 0) && c.format !== last.format);
    const doc = pool.filter((c) => (c.doc_id || 0) !== (last.doc_id || 0));
    pool = both.length ? both : doc.length ? doc : pool;
  }
  return pool[Math.floor(rnd() * pool.length)];
}

export const reviewSettings = (c) => cached(c, 'review:settings', async () => {
  const r = await c.env.DB.prepare("SELECT value FROM settings WHERE key='review'").first();
  return { ...REVIEW_DEFAULTS, ...J(r?.value, {}) };
});

/** Все опубликованные карточки с признаками готовности (общие для всех — в кэше) */
const cardsPublished = (c) => cached(c, 'review:cards', async () => (await c.env.DB.prepare(`
  SELECT rc.id, rc.title, rc.topic, rc.format, rc.read_min, rc.roles, rc.doc_id, rc.doc_edition, rc.source_kind, rc.source_id,
    d.status doc_status, d.edition cur_edition,
    (SELECT COUNT(*) FROM review_card_questions rq JOIN questions q ON q.id=rq.question_id WHERE rq.card_id=rc.id AND q.status='published') nq,
    CASE rc.source_kind WHEN 'memo' THEN (SELECT status FROM memos WHERE id=rc.source_id)
      WHEN 'video' THEN (SELECT status FROM videos WHERE id=rc.source_id) ELSE 'published' END src_status
  FROM review_cards rc LEFT JOIN documents d ON d.id=rc.doc_id WHERE rc.status='published'`).all()).results);

const isEditor = (u) => can(u, 'metro.edit');
/** Карточка доступна человеку: роль (карточки или общая настройка), опубликованный и актуальный источник, права на документ */
async function usable(c, u, card, s) {
  if (card.nq < (s.questions || 5)) return false;
  if (card.src_status !== 'published') return false;
  if (card.doc_id && card.doc_status !== 'published') return false;
  if (card.doc_id && card.doc_edition && card.cur_edition && card.doc_edition !== card.cur_edition) return false;
  const roles = J(card.roles, []);
  const allowed = roles.length ? roles : s.role_codes || [];
  if (!isEditor(u) && !u.roles.some((r) => allowed.includes(r.code))) return false;
  if (card.doc_id && !(await docAccessibleCached(c, u, card.doc_id))) return false;
  return true;
}

/** Видит ли человек раздел «Повторение» вообще (роль метро из настройки; только футбол — нет) */
export const reviewEligible = (u, s) => u.sections.has('metro') && (isEditor(u) || u.roles.some((r) => (s.role_codes || []).includes(r.code)));

async function cardFull(c, id) {
  const r = await c.env.DB.prepare(`SELECT rc.*, d.code doc_code, d.title doc_title, v.title video_title, v.media_id video_media_id, v.external_url video_url
    FROM review_cards rc LEFT JOIN documents d ON d.id=rc.doc_id LEFT JOIN videos v ON v.id=rc.video_id WHERE rc.id=?`).bind(id).first();
  if (!r) return null;
  let image = r.image_url || null;
  if (r.media_id) { const m = await c.env.DB.prepare('SELECT id, storage_key, visibility FROM media WHERE id=?').bind(r.media_id).first(); if (m) image = await mediaHref(c, m); }
  return {
    id: r.id, title: r.title, topic: r.topic, format: r.format, read_min: r.read_min, body: r.body, conditions: r.conditions, caption: r.caption, image,
    video: r.video_id ? { id: r.video_id, title: r.video_title, duration_sec: r.duration_sec, media_id: r.video_media_id, external_url: r.video_url } : null,
    source: { doc_id: r.doc_id, code: r.doc_code, title: r.doc_title, edition: r.doc_edition, ref: r.source_ref }, link: r.link,
  };
}

const FORMAT = { text: 'Прочитай правило', photo: 'Узнай узел по фотографии', video: 'Посмотри короткое видео' };

export function mountReview(routes) {
  // Карточка периода (повторный вход в тот же период, в т. ч. с другого устройства, — та же тема и результат)
  routes.get('/review', async (c) => {
    const u = c.get('user'), s = await reviewSettings(c);
    if (!reviewEligible(u, s)) return c.json({ available: false });
    const period = periodKey(s.period);
    const label = s.period === 'week' ? 'Повторение недели' : 'Повторение дня';
    const all = await cardsPublished(c);
    const ok = [];
    for (const card of all) if (await usable(c, u, card, s)) ok.push(card);
    let row = await c.env.DB.prepare('SELECT * FROM review_log WHERE user_id=? AND period=?').bind(u.id, period).first();
    let replaced = false;
    if (row && !ok.some((x) => x.id === row.card_id)) {
      // источник снят с публикации, права отозваны или вышла новая редакция — тему заменяем доступной
      const hist = (await c.env.DB.prepare('SELECT card_id FROM review_log WHERE user_id=? ORDER BY period DESC LIMIT 200').bind(u.id).all()).results.map((r) => r.card_id);
      const next = pickCard(ok.filter((x) => x.id !== row.card_id), hist);
      if (next) {
        await c.env.DB.prepare('UPDATE review_log SET card_id=?, viewed_at=NULL, question_ids=NULL, started_at=NULL, deadline_at=NULL, answers=NULL, score=NULL, max_score=NULL, finished_at=NULL, assigned_at=? WHERE user_id=? AND period=?')
          .bind(next.id, nowIso(), u.id, period).run();
        row = { ...row, card_id: next.id, viewed_at: null, question_ids: null, started_at: null, finished_at: null, score: null, max_score: null };
        replaced = true;
      } else row = null;
    }
    if (!row) {
      if (!ok.length) {
        const out = { available: true, empty: true, label, message: 'Новые материалы готовятся' };
        if (isEditor(u)) {
          const n = await c.env.DB.prepare("SELECT status, COUNT(*) n FROM review_cards GROUP BY status").all();
          const by = Object.fromEntries(n.results.map((r) => [r.status, r.n]));
          out.owner_reason = all.length
            ? `Опубликовано карточек: ${all.length}, но ни одна не подходит: у карточки должно быть не меньше ${s.questions} опубликованных вопросов, опубликованный источник актуальной редакции и роль, совпадающая с ролями из настройки.`
            : `Нет опубликованных карточек (черновиков: ${by.draft || 0}, на сверке: ${by.review || 0}).`;
          out.editor_link = '/admin/metro/repeat';
        }
        return c.json(out);
      }
      const hist = (await c.env.DB.prepare('SELECT card_id FROM review_log WHERE user_id=? ORDER BY period DESC LIMIT 200').bind(u.id).all()).results.map((r) => r.card_id);
      const card = pickCard(ok, hist);
      // первый вход закрепляет карточку за человеком и периодом (OR IGNORE — если второе устройство успело раньше)
      await c.env.DB.prepare('INSERT OR IGNORE INTO review_log (user_id, period, card_id) VALUES (?,?,?)').bind(u.id, period, card.id).run();
      row = await c.env.DB.prepare('SELECT * FROM review_log WHERE user_id=? AND period=?').bind(u.id, period).first();
    }
    const card = await cardFull(c, row.card_id);
    return c.json({
      available: true, label, period, replaced, format_label: FORMAT[card.format], card,
      progress: { viewed: !!row.viewed_at, started: !!row.started_at, finished: !!row.finished_at, score: row.score, max_score: row.max_score, deadline_at: row.finished_at ? null : row.deadline_at },
      questions: s.questions,
    });
  });

  routes.post('/review/viewed', async (c) => {
    const u = c.get('user'), s = await reviewSettings(c);
    await c.env.DB.prepare('UPDATE review_log SET viewed_at=? WHERE user_id=? AND period=? AND viewed_at IS NULL').bind(nowIso(), u.id, periodKey(s.period)).run();
    return c.json({ ok: true });
  });

  // Мини-тест: 5 разных вопросов карточки, состав фиксируется на попытку; 5 вопросов = 5 минут, таймер — со старта теста
  routes.post('/review/start', async (c) => {
    const u = c.get('user'), s = await reviewSettings(c), period = periodKey(s.period);
    const row = await c.env.DB.prepare('SELECT * FROM review_log WHERE user_id=? AND period=?').bind(u.id, period).first();
    if (!row) return c.json({ error: 'Сначала откройте карточку повторения' }, 400);
    if (row.finished_at) return c.json({ finished: true, ...(await resultOf(c, row)) });
    let ids = J(row.question_ids, null), deadline = row.deadline_at;
    if (!ids) {
      const { results } = await c.env.DB.prepare(`SELECT q.id, q.current_version_id vid, v.type FROM review_card_questions rq JOIN questions q ON q.id=rq.question_id
        JOIN question_versions v ON v.id=q.current_version_id WHERE rq.card_id=? AND q.status='published'`).bind(row.card_id).all();
      const pool = results.filter((r) => AUTO_TYPES.has(r.type));
      if (pool.length < s.questions) return c.json({ error: 'Вопросы к этой карточке ещё готовятся' }, 409);
      ids = shuffle(pool.slice()).slice(0, s.questions).map((r) => [r.id, r.vid]);
      deadline = attemptDeadline(ids.length);
      const r = await c.env.DB.prepare('UPDATE review_log SET question_ids=?, started_at=?, deadline_at=? WHERE user_id=? AND period=? AND question_ids IS NULL')
        .bind(JSON.stringify(ids), nowIso(), deadline, u.id, period).run();
      if (!r.meta?.changes) { const again = await c.env.DB.prepare('SELECT question_ids, deadline_at FROM review_log WHERE user_id=? AND period=?').bind(u.id, period).first(); ids = J(again.question_ids, []); deadline = again.deadline_at; }
    }
    const vs = await versions(c, ids);
    return c.json({ deadline_at: deadline, now: nowIso(), questions: ids.map(([, vid], i) => { const v = vs.get(vid); return { idx: i, type: v.type, body: publicBody(v.type, J(v.body, {}), u.id * 31 + i) }; }) });
  });

  routes.post('/review/submit', async (c) => {
    const u = c.get('user'), s = await reviewSettings(c), period = periodKey(s.period);
    const row = await c.env.DB.prepare('SELECT * FROM review_log WHERE user_id=? AND period=?').bind(u.id, period).first();
    if (!row?.question_ids) return c.json({ error: 'Тест не начат' }, 400);
    if (row.finished_at) return c.json(await resultOf(c, row));
    const { answers = {} } = await c.req.json().catch(() => ({}));
    // ответы после окончания времени (с запасом 30 с на сеть) не засчитываются
    const late = Date.now() > Date.parse(row.deadline_at) + 30_000;
    const ids = J(row.question_ids, []), vs = await versions(c, ids);
    let score = 0, max = 0;
    const ans = {};
    ids.forEach(([, vid], i) => { const v = vs.get(vid); const a = late ? null : answers[i] ?? null; ans[i] = a; max += Number(v.max_points) || 1; if (!isEmptyAnswer(v.type, a)) score += grade(v.type, J(v.body, {}), a, Number(v.max_points) || 1).auto || 0; });
    const done = { ...row, answers: JSON.stringify(ans), score, max_score: max, finished_at: nowIso() };
    await c.env.DB.prepare('UPDATE review_log SET answers=?, score=?, max_score=?, finished_at=? WHERE user_id=? AND period=? AND finished_at IS NULL')
      .bind(done.answers, score, max, done.finished_at, u.id, period).run();
    return c.json({ ...(await resultOf(c, done)), late });
  });

  // Личная история повторения (не экзамен)
  routes.get('/review/history', async (c) => {
    const { results } = await c.env.DB.prepare(`SELECT l.period, l.viewed_at, l.score, l.max_score, l.finished_at, rc.title, rc.topic FROM review_log l
      LEFT JOIN review_cards rc ON rc.id=l.card_id WHERE l.user_id=? ORDER BY l.period DESC LIMIT 60`).bind(c.get('user').id).all();
    return c.json({ items: results });
  });
}

async function versions(c, ids) {
  const { results } = await c.env.DB.prepare('SELECT id, type, body, max_points, source_ref FROM question_versions WHERE id IN (SELECT value FROM json_each(?))')
    .bind(JSON.stringify(ids.map((x) => x[1]))).all();
  return new Map(results.map((r) => [r.id, r]));
}

/** Итог «4 из 5» + разбор: ключ, объяснение и переход к пункту источника */
async function resultOf(c, row) {
  const ids = J(row.question_ids, []), vs = await versions(c, ids), ans = J(row.answers, {});
  const card = await c.env.DB.prepare('SELECT link, source_ref, doc_id FROM review_cards WHERE id=?').bind(row.card_id).first();
  const items = ids.map(([, vid], i) => {
    const v = vs.get(vid), body = J(v.body, {}), a = ans[i] ?? null;
    const pts = isEmptyAnswer(v.type, a) ? 0 : grade(v.type, body, a, Number(v.max_points) || 1).auto || 0;
    return { idx: i, type: v.type, body, answer: a, ok: pts >= (Number(v.max_points) || 1), points: pts, explanation: body.explanation || null, source_ref: v.source_ref || card?.source_ref || null, link: body.link || card?.link || null };
  });
  return { finished: true, score: row.score, max_score: row.max_score, correct: items.filter((x) => x.ok).length, total: items.length, items };
}

// ===== Редактор (Администрирование → Метрополитен → Повторение) =====
const CARD_FIELDS = ['title', 'topic', 'format', 'body', 'conditions', 'media_id', 'image_url', 'caption', 'video_id', 'duration_sec', 'read_min', 'source_kind', 'source_id', 'doc_id', 'doc_edition', 'source_ref', 'link', 'roles', 'status', 'review_note'];

/** Проверка готовности: неполный комплект остаётся черновиком */
export async function readiness(env, id, min = 5) {
  const card = await env.DB.prepare('SELECT * FROM review_cards WHERE id=?').bind(id).first();
  const issues = [];
  if (!card) return ['Карточка не найдена'];
  if (!card.title) issues.push('нет заголовка');
  if (!card.body && !card.media_id && !card.image_url && !card.video_id) issues.push('нет текста или медиа');
  if (!card.doc_id && !card.source_id) issues.push('не указан исходный материал');
  if (!card.source_ref) issues.push('не указан пункт или страница источника');
  if (card.format === 'photo' && !card.media_id && !card.image_url) issues.push('формат «фото», но фото не выбрано');
  if (card.format === 'photo' && !card.caption) issues.push('у фото нет подписи');
  if (card.format === 'video' && (!card.video_id || !card.duration_sec)) issues.push('для видео нужны ролик и длительность');
  if (card.media_id) {
    const m = await env.DB.prepare('SELECT visibility, section FROM media WHERE id=?').bind(card.media_id).first();
    if (!m || (m.visibility !== 'public' && !['metro', null, ''].includes(m.section))) issues.push('фото карточки недоступно машинисту (раздел файла не «метро»)');
  }
  const { results: qs } = await env.DB.prepare(`SELECT q.id, q.status, v.type, v.body FROM review_card_questions rq JOIN questions q ON q.id=rq.question_id
    JOIN question_versions v ON v.id=q.current_version_id WHERE rq.card_id=?`).bind(id).all();
  const good = qs.filter((q) => q.status === 'published' && AUTO_TYPES.has(q.type) && String(J(q.body, {}).explanation || '').trim());
  if (good.length < min) issues.push(`готовых вопросов ${good.length} из ${min} (нужны опубликованные, с автоматическим ключом и объяснением)`);
  const imgIds = qs.map((q) => Number(J(q.body, {}).image_media_id || J(q.body, {}).media_id)).filter(Boolean);
  if (imgIds.length) {
    const { results: ms } = await env.DB.prepare('SELECT id, visibility, section FROM media WHERE id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(imgIds)).all();
    if (ms.some((m) => m.visibility !== 'public' && !['metro', null, ''].includes(m.section))) issues.push('картинка одного из вопросов недоступна машинисту');
  }
  return issues;
}

export function mountReviewAdmin(routes, perm) {
  routes.get('/admin/review/cards', requirePerm(perm), async (c) => {
    const { results } = await c.env.DB.prepare(`SELECT rc.id, rc.title, rc.topic, rc.format, rc.status, rc.review_note, rc.doc_id, rc.doc_edition, rc.updated_at, d.code doc_code, d.edition cur_edition, d.status doc_status,
      (SELECT COUNT(*) FROM review_card_questions rq WHERE rq.card_id=rc.id) nq FROM review_cards rc LEFT JOIN documents d ON d.id=rc.doc_id ORDER BY rc.status, rc.id`).all();
    const s = await reviewSettings(c);
    return c.json({ items: results, settings: s });
  });
  routes.get('/admin/review/cards/:id', requirePerm(perm), async (c) => {
    const id = Number(c.req.param('id'));
    const card = await c.env.DB.prepare('SELECT rc.*, d.code doc_code, d.title doc_title, d.edition cur_edition FROM review_cards rc LEFT JOIN documents d ON d.id=rc.doc_id WHERE rc.id=?').bind(id).first();
    if (!card) return c.json({ error: 'Не найдено' }, 404);
    const { results: qs } = await c.env.DB.prepare(`SELECT q.id, q.status, q.topic, q.difficulty, v.type, v.body, v.source_ref, v.max_points, rq.sort FROM review_card_questions rq
      JOIN questions q ON q.id=rq.question_id JOIN question_versions v ON v.id=q.current_version_id WHERE rq.card_id=? ORDER BY rq.sort, q.id`).bind(id).all();
    let image = card.image_url;
    if (card.media_id) { const m = await c.env.DB.prepare('SELECT id, storage_key, visibility FROM media WHERE id=?').bind(card.media_id).first(); if (m) image = await mediaHref(c, m); }
    return c.json({ card: { ...card, roles: J(card.roles, []), image }, questions: qs.map((q) => ({ ...q, body: J(q.body, {}) })), issues: await readiness(c.env, id) });
  });
  const save = async (c, id) => {
    const b = await c.req.json();
    const d = {};
    for (const k of CARD_FIELDS) if (k in b) d[k] = k === 'roles' ? JSON.stringify(Array.isArray(b.roles) ? b.roles : []) : b[k] === '' ? null : b[k];
    d.updated_at = nowIso();
    const wantPublish = d.status === 'published';
    if (wantPublish) d.status = 'draft'; // публикуем только после проверки готовности (ниже)
    if (!id) {
      const keys = Object.keys(d);
      id = (await c.env.DB.prepare(`INSERT INTO review_cards (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')}) RETURNING id`).bind(...Object.values(d)).first()).id;
    } else {
      const keys = Object.keys(d);
      await c.env.DB.prepare(`UPDATE review_cards SET ${keys.map((k) => `${k}=?`).join(',')} WHERE id=?`).bind(...Object.values(d), id).run();
    }
    if (Array.isArray(b.question_ids)) {
      const js = JSON.stringify(b.question_ids.map(Number));
      await c.env.DB.batch([
        c.env.DB.prepare('DELETE FROM review_card_questions WHERE card_id=? AND question_id NOT IN (SELECT value FROM json_each(?))').bind(id, js),
        c.env.DB.prepare(`INSERT INTO review_card_questions (card_id, question_id, sort) SELECT ?, value, key FROM json_each(?) WHERE true
          ON CONFLICT(card_id, question_id) DO UPDATE SET sort=excluded.sort WHERE review_card_questions.sort IS NOT excluded.sort`).bind(id, js),
      ]);
    }
    const issues = await readiness(c.env, id);
    if (wantPublish && !issues.length) await c.env.DB.prepare("UPDATE review_cards SET status='published', review_note=NULL WHERE id=?").bind(id).run();
    return c.json({ id, published: wantPublish && !issues.length, issues });
  };
  routes.post('/admin/review/cards', requirePerm(perm), (c) => save(c, null));
  routes.put('/admin/review/cards/:id', requirePerm(perm), (c) => save(c, Number(c.req.param('id'))));
  routes.delete('/admin/review/cards/:id', requirePerm(perm), async (c) => {
    await c.env.DB.prepare('DELETE FROM review_cards WHERE id=?').bind(Number(c.req.param('id'))).run();
    return c.json({ ok: true });
  });
  // Источник для карточки: документ / лекция (главы и иллюстрации) / памятка / ролик
  routes.get('/admin/review/source', requirePerm(perm), async (c) => {
    const kind = c.req.query('kind'), id = Number(c.req.query('id'));
    if (kind === 'document' || kind === 'lecture') {
      const d = await c.env.DB.prepare('SELECT id, code, title, edition FROM documents WHERE id=?').bind(id).first();
      const m = await c.env.DB.prepare("SELECT content FROM doc_materials WHERE document_id=? AND kind='lecture'").bind(id).first();
      const text = m?.content || '';
      const headings = [...text.matchAll(/^#{1,4}\s+(.+)$/gm)].map((x) => x[1].trim()).slice(0, 300);
      const images = [...text.matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)].map((x) => ({ alt: x[1], url: x[2] })).slice(0, 200);
      return c.json({ doc: d, headings, images, excerpt: text.slice(0, 4000) });
    }
    if (kind === 'memo') return c.json({ memo: await c.env.DB.prepare('SELECT id, title, text, doc_id, source_ref, edition FROM memos WHERE id=?').bind(id).first() });
    if (kind === 'video') return c.json({ video: await c.env.DB.prepare('SELECT id, title, topic, subtopic, description, doc_ids FROM videos WHERE id=?').bind(id).first() });
    return c.json({ error: 'kind?' }, 400);
  });
  // Лекция одного раздела (для «Подобрать фрагмент»): текст от заголовка до следующего такого же уровня
  routes.get('/admin/review/fragment', requirePerm(perm), async (c) => {
    const id = Number(c.req.query('doc_id')), h = String(c.req.query('heading') || '');
    const m = await c.env.DB.prepare("SELECT content FROM doc_materials WHERE document_id=? AND kind='lecture'").bind(id).first();
    const lines = String(m?.content || '').split('\n');
    const i = lines.findIndex((l) => /^#{1,4}\s/.test(l) && l.replace(/^#+\s+/, '').trim() === h);
    if (i < 0) return c.json({ text: '' });
    const lvl = lines[i].match(/^#+/)[0].length;
    let j = i + 1; while (j < lines.length && !(lines[j].match(/^#+\s/) && lines[j].match(/^#+/)[0].length <= lvl)) j++;
    // якорь заголовка — той же функцией, что и оглавление сайта (одинаковые заголовки получают суффикс)
    const used = new Map(); let anchor = '';
    for (const l of lines.slice(0, i + 1)) { const m = /^(#{1,4})\s+(.*)/.exec(l); if (m) anchor = slug(m[2], used); }
    return c.json({ text: lines.slice(i + 1, j).join('\n').trim().slice(0, 6000), link: `/metro/doc/${id}?tab=lecture&h=h-${anchor}` });
  });
}

function slug(t, used) {
  let b = String(t).toLowerCase().replace(/[*_`]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'h';
  if (used) { const n = used.get(b) || 0; used.set(b, n + 1); if (n) b = `${b}-${n}`; }
  return b;
}
