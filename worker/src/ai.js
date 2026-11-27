import { Hono } from 'hono';
import { requireAuth, requirePerm } from './auth.js';
import { saveQuestion } from './questions.js';
import { nowIso } from './util.js';

// ИИ-помощник: только черновики. Публикация — вручную после сверки с оригиналом.
export const aiRoutes = new Hono();
aiRoutes.use('*', requireAuth(), requirePerm('ai.use'));

const PROMPTS = {
  lecture: 'Составь подробную учебную лекцию на русском языке по тексту нормативного документа ниже. Структура: заголовки (##), списки. После каждого утверждения в скобках укажи пункт документа, из которого оно взято. Ничего не придумывай: если в тексте нет данных — не пиши. Ответ в Markdown.',
  summary: 'Составь краткий конспект (до 1 страницы) на русском по тексту документа ниже: ключевые требования, числа, порядок действий. Каждый пункт со ссылкой на пункт документа в скобках. Не придумывай. Ответ в Markdown.',
  questions: 'Составь тестовые вопросы на русском по тексту документа ниже. Верни ТОЛЬКО JSON-массив объектов вида {"text":"...","options":["...","...","...","..."],"correct":0,"source_ref":"пункт документа","difficulty":"easy|medium|hard"}. Ровно один правильный вариант, варианты правдоподобные, всё строго по тексту.',
};

aiRoutes.post('/draft', async (c) => {
  if (!c.env.AI) return c.json({ error: 'Workers AI не подключён (binding AI)' }, 501);
  const { kind, document_id, source_text, count = 10 } = await c.req.json();
  if (!PROMPTS[kind]) return c.json({ error: 'kind = lecture | summary | questions' }, 400);
  if (!String(source_text || '').trim()) return c.json({ error: 'Вставьте текст документа (или его раздела)' }, 400);
  const text = String(source_text).slice(0, 24000);
  const prompt = kind === 'questions' ? PROMPTS.questions.replace('Составь', `Составь ${Math.min(Number(count) || 10, 30)}`) : PROMPTS[kind];
  const model = c.env.AI_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
  const r = await c.env.AI.run(model, { messages: [{ role: 'system', content: 'Ты методист учебного центра метрополитена. Пишешь точно по источнику.' }, { role: 'user', content: `${prompt}\n\n---\n${text}` }], max_tokens: 4096 });
  const out = r.response ?? r.result?.response ?? '';
  if (kind === 'questions') {
    const m = String(typeof out === 'string' ? out : JSON.stringify(out)).match(/\[[\s\S]*\]/);
    let arr = [];
    try { arr = Array.isArray(out) ? out : JSON.parse(m ? m[0] : '[]'); } catch { return c.json({ error: 'ИИ вернул неразборчивый ответ, попробуйте ещё раз', raw: out }, 502); }
    const created = [];
    for (const q of arr) {
      const res = await saveQuestion(c.env, { section: 'metro', document_id: document_id || null, type: 'single', difficulty: q.difficulty || 'medium', max_points: 1, source_ref: q.source_ref, body: { text: q.text, options: q.options, correct: Number(q.correct) }, status: 'draft', ai_generated: true });
      created.push(res.id);
    }
    return c.json({ kind, created, note: 'Вопросы сохранены как черновики. Сверьте с оригиналом и опубликуйте вручную.' });
  }
  if (document_id) {
    await c.env.DB.prepare(`INSERT INTO doc_materials (document_id, kind, content, status, ai_generated, updated_at) VALUES (?,?,?,'draft',1,?)
      ON CONFLICT(document_id, kind) DO UPDATE SET content=excluded.content, status='draft', ai_generated=1, updated_at=excluded.updated_at`).bind(document_id, kind, out, nowIso()).run();
  }
  return c.json({ kind, content: out, saved_as_draft: !!document_id });
});
