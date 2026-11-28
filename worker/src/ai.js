import { Hono } from 'hono';
import { requireAuth, requirePerm } from './auth.js';
import { saveQuestion } from './questions.js';
import { nowIso, J } from './util.js';

// ИИ-помощник (замечания 28.11, стр. 11). Порядок: документ → редакция → глава → задача.
// Помощник выдаёт ЧЕРНОВИК со ссылками на пункты. Черновик редактируется на странице; «Сгенерировать заново» создаёт новый
// вариант рядом и не трогает ручные правки; «Применить» — отдельное действие, сохраняет только как черновик материала (не публикует).
// Если Workers AI недоступен (нет привязки или исчерпан дневной бесплатный лимит) — ручной режим: заготовка из текста главы.
export const aiRoutes = new Hono();
aiRoutes.use('*', requireAuth(), requirePerm('ai.use'));

const MODEL = (env) => env.AI_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const TASKS = {
  summary: 'Составь конспект главы на русском. Структура: «Назначение» (1–2 предложения), смысловые разделы (##) со списками, «Главное запомнить» (3–7 пунктов). После каждого утверждения в скобках укажи пункт документа. Ничего не придумывай. Markdown.',
  lecture: 'Составь учебную лекцию по главе на русском: заголовки (##), пояснения простыми словами, списки действий. После каждого утверждения — пункт документа в скобках. Ничего не придумывай. Markdown.',
  questions: 'Составь {count} самостоятельных тестовых вопросов на русском по главе, уровень сложности: {difficulty}. Вопрос должен быть понятен без текста документа (не «какое число указано в пункте», не «что сказано в тексте»). Проверяй понимание: ситуация → действие, порог → значение, порядок шагов. Верни ТОЛЬКО JSON-массив: [{"type":"single","text":"...","options":["...","...","...","..."],"correct":0,"source_ref":"пункт","difficulty":"easy|medium|hard","explanation":"почему"}].',
  memos: 'Составь памятки-ситуации по главе: для каждой нештатной ситуации — карточка. Верни ТОЛЬКО JSON-массив: [{"title":"Ситуация: ...","sign":"признак","conditions":"условия","steps":["шаг 1","шаг 2"],"source_ref":"пункт"}]. Шаги строго по тексту.',
  ticket_ref: 'По главе составь эталонный ответ на экзаменационный вопрос билета (вопрос ниже в разделе ВОПРОС). Укажи документ, редакцию и пункты. Если в тексте нет ответа — так и напиши. Markdown.',
  review_card: 'Составь карточку «Повторение дня» по фрагменту: одна небольшая тема (один термин, одно правило с условиями или один узел), чтение 1–3 минуты. Сохрани условия, без которых меняется смысл. Верни ТОЛЬКО JSON-объект: {"title":"…","topic":"…","body":"3–6 предложений","conditions":"условия применения или пусто","source_ref":"пункт/страница","questions":[{"type":"single","text":"…","options":["…","…","…"],"correct":0,"explanation":"почему верно, со ссылкой на пункт"}]} — ровно 6 вопросов, каждый проверяет факт, термин, назначение или условие из этого фрагмента.',
  links: 'Предложи связи главы с другими материалами: перечисли ключевые темы, оборудование и термины главы (по одному в строке, без пояснений). Это будет использовано для поиска связанных материалов.',
};

aiRoutes.get('/status', (c) => c.json({
  connected: !!c.env.AI, model: MODEL(c.env), tasks: Object.keys(TASKS),
  how: [
    'Выберите документ, редакцию и главу — помощник видит только текст выбранной главы (до 24 000 символов).',
    'Выберите задачу: конспект, лекция, вопросы по сложности, памятки-ситуации, эталон к билету, подсказки для связей.',
    'Результат — черновик со ссылками на пункты. Отредактируйте его на странице.',
    '«Сгенерировать заново» создаёт новый вариант рядом — ваши правки в текущем черновике не теряются.',
    '«Применить» сохраняет черновик в материалы (конспект/лекция — черновиком документа, вопросы и памятки — черновиками). Публикация — вручную после сверки с оригиналом.',
    'Если ИИ недоступен (не подключён или исчерпан бесплатный дневной лимит Workers AI ≈ 10 000 нейронов), работает ручной режим: заготовка структуры с цитатами из главы.',
  ],
}));

/** Главы документа: заголовки лекции (## / ### / «N. …»). Текст главы — до следующего заголовка того же или более высокого уровня. */
export function splitChapters(md) {
  const lines = String(md || '').split('\n');
  const heads = [];
  lines.forEach((l, i) => { const m = /^(#{1,3})\s+(.+)/.exec(l); if (m) heads.push({ i, level: m[1].length, title: m[2].replace(/[*_`]/g, '').trim() }); });
  return heads.map((h, k) => {
    let end = lines.length;
    for (let j = k + 1; j < heads.length; j++) if (heads[j].level <= h.level) { end = heads[j].i; break; }
    const text = lines.slice(h.i, end).join('\n');
    return { idx: k, level: h.level, title: h.title, chars: text.length, text };
  });
}

aiRoutes.get('/chapters', async (c) => {
  const id = Number(c.req.query('document_id'));
  const [dr, mr] = await c.env.DB.batch([
    c.env.DB.prepare('SELECT id, code, title, edition FROM documents WHERE id=?').bind(id),
    c.env.DB.prepare("SELECT content FROM doc_materials WHERE document_id=? AND kind='lecture'").bind(id),
  ]);
  const doc = dr.results[0];
  if (!doc) return c.json({ error: 'Документ не найден' }, 404);
  return c.json({ document: doc, chapters: splitChapters(mr.results[0]?.content).map(({ text, ...h }) => h) });
});

async function chapterText(env, documentId, idx) {
  const [dr, mr] = await env.DB.batch([
    env.DB.prepare('SELECT id, code, title, edition FROM documents WHERE id=?').bind(documentId),
    env.DB.prepare("SELECT content FROM doc_materials WHERE document_id=? AND kind='lecture'").bind(documentId),
  ]);
  const doc = dr.results[0];
  const chapters = splitChapters(mr.results[0]?.content);
  const ch = idx === '' || idx == null ? { title: 'Весь документ', text: mr.results[0]?.content || '' } : chapters[Number(idx)];
  return { doc, ch };
}

/** Ручной режим без ИИ: заготовка из текста главы (структура + цитаты с номерами пунктов) */
function manualDraft(task, doc, ch) {
  const paras = ch.text.split(/\n{2,}/).map((p) => p.trim()).filter((p) => p && !p.startsWith('#'));
  const numbered = paras.filter((p) => /^(\d+(\.\d+)*[.)]|[-•*]\s)/.test(p)).slice(0, 12);
  const pick = (numbered.length ? numbered : paras).slice(0, 12);
  const src = `${doc.code}${doc.edition ? `, ред. ${doc.edition}` : ''}, «${ch.title}»`;
  if (task === 'questions') return { items: pick.slice(0, 5).map((p) => ({ type: 'single', text: `[Сформулируйте вопрос по фрагменту] ${p.slice(0, 160)}`, options: ['', '', '', ''], correct: 0, source_ref: src, difficulty: 'medium' })) };
  if (task === 'review_card') return { card: { title: ch.title, topic: '', body: pick.slice(0, 3).join('\n\n').slice(0, 900), conditions: '', source_ref: src, questions: [] } };
  if (task === 'memos') return { items: [{ title: `Ситуация: ${ch.title}`, sign: '', conditions: '', steps: pick.slice(0, 6).map((p) => p.replace(/^[-•*]\s*/, '').slice(0, 200)), source_ref: src }] };
  return { content: `# ${ch.title}\n\n**Источник:** ${src}\n\n## Назначение\n\n_Опишите, зачем нужна глава._\n\n## Основные требования\n\n${pick.map((p) => `- ${p.replace(/^[-•*]\s*/, '').slice(0, 300)}`).join('\n')}\n\n## Главное запомнить\n\n- \n` };
}

aiRoutes.post('/draft', async (c) => {
  const b = await c.req.json();
  const task = b.task || b.kind;
  if (!TASKS[task]) return c.json({ error: `Задача: ${Object.keys(TASKS).join(' | ')}` }, 400);
  let doc = null, ch;
  if (b.document_id) ({ doc, ch } = await chapterText(c.env, Number(b.document_id), b.chapter));
  if (!ch || !String(ch.text || '').trim()) {
    if (!String(b.source_text || '').trim()) return c.json({ error: 'У документа нет текста лекции — вставьте текст главы вручную' }, 400);
    ch = { title: b.chapter_title || 'Фрагмент', text: String(b.source_text) };
  }
  doc ||= { code: b.doc_code || '—', title: '', edition: b.edition || '' };
  const text = ch.text.slice(0, 24000);
  const manual = () => c.json({ mode: 'manual', task, chapter: ch.title, ...manualDraft(task, doc, ch), note: 'ИИ недоступен — подготовлена заготовка из текста главы. Заполните её вручную.' });
  if (!c.env.AI || b.manual) return manual();
  const prompt = TASKS[task].replace('{count}', String(Math.min(Number(b.count) || 8, 20))).replace('{difficulty}', ({ easy: 'лёгкий', medium: 'средний', hard: 'сложный' })[b.difficulty] || 'смешанный');
  let out;
  try {
    const r = await c.env.AI.run(MODEL(c.env), { messages: [
      { role: 'system', content: `Ты методист учебного центра метрополитена. Пишешь точно по источнику: ${doc.code} ${doc.title}${doc.edition ? `, редакция ${doc.edition}` : ''}, глава «${ch.title}».` },
      { role: 'user', content: `${prompt}${b.question ? `\n\nВОПРОС: ${b.question}` : ''}\n\n---\n${text}` },
    ], max_tokens: 3000 });
    out = r.response ?? r.result?.response ?? '';
  } catch (e) {
    console.log('[ai] недоступен:', String(e?.message || e).slice(0, 200));
    return manual();
  }
  if (task === 'review_card') {
    const m = String(typeof out === 'string' ? out : JSON.stringify(out)).match(/\{[\s\S]*\}/);
    let card = null;
    try { card = typeof out === 'object' && out ? out : JSON.parse(m ? m[0] : 'null'); } catch {}
    if (!card) return c.json({ error: 'ИИ вернул неразборчивый ответ — нажмите «Сгенерировать заново»' }, 502);
    return c.json({ mode: 'ai', task, chapter: ch.title, card, generated_at: nowIso() });
  }
  if (task === 'questions' || task === 'memos') {
    const m = String(typeof out === 'string' ? out : JSON.stringify(out)).match(/\[[\s\S]*\]/);
    let items = [];
    try { items = Array.isArray(out) ? out : JSON.parse(m ? m[0] : '[]'); } catch { return c.json({ error: 'ИИ вернул неразборчивый ответ — нажмите «Сгенерировать заново» или используйте ручной режим', raw: String(out).slice(0, 4000) }, 502); }
    return c.json({ mode: 'ai', task, chapter: ch.title, items, generated_at: nowIso() });
  }
  return c.json({ mode: 'ai', task, chapter: ch.title, content: String(out), generated_at: nowIso() });
});

// «Применить»: сохранить отредактированный черновик. Ничего не публикует.
aiRoutes.post('/apply', async (c) => {
  const b = await c.req.json();
  const docId = Number(b.document_id) || null;
  if (b.task === 'summary' || b.task === 'lecture') {
    if (!docId) return c.json({ error: 'Выберите документ' }, 400);
    // текущий опубликованный материал не трогаем: если он опубликован — сохраняем черновик в отдельное поле (draft_kind), иначе в сам материал
    const cur = await c.env.DB.prepare('SELECT status FROM doc_materials WHERE document_id=? AND kind=?').bind(docId, b.task).first();
    if (cur?.status === 'published' && !b.replace_published) return c.json({ error: 'Материал уже опубликован. Отметьте «Заменить опубликованный черновиком» или скопируйте текст в редактор материала.' }, 409);
    await c.env.DB.prepare(`INSERT INTO doc_materials (document_id, kind, content, status, ai_generated, updated_at) VALUES (?,?,?,'draft',1,?)
      ON CONFLICT(document_id, kind) DO UPDATE SET content=excluded.content, status='draft', ai_generated=1, updated_at=excluded.updated_at`).bind(docId, b.task, String(b.content || ''), nowIso()).run();
    return c.json({ ok: true, note: 'Сохранено черновиком документа. Опубликуйте после сверки.' });
  }
  if (b.task === 'questions') {
    const ids = [];
    for (const q of b.items || []) {
      const { source_ref, difficulty, type = 'single', ...body } = q;
      const r = await saveQuestion(c.env, { section: 'metro', document_id: docId, type, difficulty: difficulty || 'medium', max_points: 1, source_ref, body, status: 'draft', ai_generated: true });
      ids.push(r.id);
    }
    return c.json({ ok: true, created: ids, note: 'Вопросы сохранены черновиками. Сверьте и опубликуйте вручную.' });
  }
  if (b.task === 'memos') {
    const stmts = (b.items || []).map((m, i) => c.env.DB.prepare("INSERT INTO memos (title, text, doc_id, source_ref, sign, edition, chapter, sort, status, updated_at) VALUES (?,?,?,?,?,?,?,?,'draft',?)")
      .bind(m.title || 'Памятка', memoText(m), docId, m.source_ref || null, m.sign || null, b.edition || null, b.chapter_title || null, i, nowIso()));
    if (stmts.length) await c.env.DB.batch(stmts);
    return c.json({ ok: true, created: stmts.length, note: 'Памятки сохранены черновиками.' });
  }
  return c.json({ error: 'Эту задачу применять не нужно — скопируйте результат' }, 400);
});

const memoText = (m) => [m.sign && `**Признак:** ${m.sign}`, m.conditions && `**Условия:** ${m.conditions}`, '', '**Действия:**', ...(m.steps || []).map((s, i) => `${i + 1}. ${s}`), '', m.source_ref && `_Источник: ${m.source_ref}_`].filter((x) => x !== null && x !== undefined && x !== false).join('\n');
export { J };
