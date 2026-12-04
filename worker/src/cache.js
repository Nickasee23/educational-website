// Серверный кэш справочного (одинакового для всех) содержимого + версия контента + ETag.
//
//  • Версия контента `cv` лежит в KV и меняется (bumpVersion) при ЛЮБОМ изменении из админки или импорте.
//    Ключ кэша включает версию — инвалидация мгновенная: старые записи просто перестают запрашиваться.
//  • Уровни: L1 — память изолята (0 запросов, 0 записей в KV); L2 — Cache API колокации (бесплатно, без лимита записей;
//    на домене workers.dev Cache API не работает — тогда остаётся L1 + D1, записей в KV кэш не делает вообще,
//    чтобы не тратить дневной лимит 1000 записей); L3 — D1 (один пакетный запрос на ключ).
//  • Персональные данные (попытки, пользователи, прогресс, подписанные ссылки) сюда не попадают: кэшируется только
//    общий контент, а права доступа пользователя применяются поверх кэша при каждом запросе.
import { J } from './util.js';

const L1 = new Map();            // ключ -> { v, exp, size }
let l1Size = 0;
const L1_MAX = 24_000_000;       // символов JSON в памяти изолята (лимит памяти воркера 128 МБ)
const VER_MEMO_MS = 2000;
let ver = { v: null, t: 0 };

export async function contentVersion(env) {
  const now = Date.now();
  if (ver.v && now - ver.t < VER_MEMO_MS) return ver.v;
  const v = (await env.KV.get('cv')) || '0';
  ver = { v, t: now };
  return v;
}

/** Любое изменение контента/прав: новая версия → весь кэш мгновенно устаревает. Одна запись в KV. */
// T25: KV разрешает не больше 1 записи в секунду в один ключ. Подряд идущие изменения (удаление нескольких
// учётных записей, импорт) получали 429 от KV уже ПОСЛЕ записи в D1 → ответ 500, хотя действие выполнено.
// Теперь ошибка версии не роняет запрос: повтор через ~1.1 с в фоне.
// T-sec: версия пишется в KV не чаще раза в ~1,1 с (лимит KV: 1 запись/с в ключ) и без лишних записей в серии правок:
// первое изменение пишет сразу, все следующие в пределах секунды сливаются в ОДНУ отложенную запись (побеждает последняя версия).
// В памяти этого изолята новая версия действует мгновенно; другие изоляты увидят её с задержкой в пару секунд (как и раньше).
const BUMP_GAP_MS = 1100;
let lastPut = 0, pendingV = null, pendingTimer = false;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function putCv(env, v) {
  lastPut = Date.now();
  try { await env.KV.put('cv', v); return true; } catch (e) { console.error('cv bump', String(e?.message || e)); return false; }
}
export async function bumpVersion(env, ctx) {
  const v = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  ver = { v, t: Date.now() };
  const wait = lastPut + BUMP_GAP_MS - Date.now();
  if (wait > 0) {
    if (ctx?.waitUntil) { // слить с уже запланированной записью или запланировать одну
      pendingV = v;
      if (!pendingTimer) {
        pendingTimer = true;
        ctx.waitUntil(sleep(wait).then(async () => { pendingTimer = false; const x = pendingV; pendingV = null; if (x && !(await putCv(env, x))) { await sleep(BUMP_GAP_MS); await putCv(env, x); } }));
      }
      return v;
    }
    await sleep(wait); // нет фонового контекста (вызов без ctx) — подождать до допустимого момента
  }
  if (!(await putCv(env, v))) { // ошибка (например, 429 по лимиту) не роняет запрос: один повтор в фоне
    const retry = sleep(BUMP_GAP_MS).then(() => putCv(env, v));
    if (ctx?.waitUntil) ctx.waitUntil(retry); else await retry;
  }
  return v;
}

function l1Put(key, value, ttlMs) {
  const size = JSON.stringify(value).length;
  if (size > L1_MAX / 4) return;
  while (l1Size + size > L1_MAX && L1.size) { const k = L1.keys().next().value; l1Size -= L1.get(k).size; L1.delete(k); }
  if (L1.has(key)) l1Size -= L1.get(key).size;
  L1.set(key, { v: value, exp: Date.now() + ttlMs, size });
  l1Size += size;
}

/**
 * Достаёт значение из кэша или считает (producer) и кладёт в кэш.
 * name — логический ключ (например 'docs:pub'); версия контента добавляется автоматически.
 * Значение должно быть JSON-сериализуемым и не зависеть от пользователя.
 */
export async function cached(c, name, producer, { ttl = 600 } = {}) {
  const env = c.env;
  const key = `${await contentVersion(env)}:${name}`;
  const hit = L1.get(key);
  if (hit && hit.exp > Date.now()) { c.set?.('cache', 'mem'); return hit.v; }
  let value;
  const l2 = typeof caches !== 'undefined' ? caches.default : null;
  const l2Req = new Request(`https://cache.invalid/${encodeURIComponent(key)}`);
  if (l2) { try { const r = await l2.match(l2Req); if (r) { value = await r.json(); c.set?.('cache', 'l2'); } } catch {} }
  if (value === undefined) {
    value = await producer();
    c.set?.('cache', 'miss');
    if (l2) { const p = l2.put(l2Req, new Response(JSON.stringify(value), { headers: { 'Cache-Control': `max-age=${ttl}`, 'Content-Type': 'application/json' } })).catch(() => {}); try { c.executionCtx.waitUntil(p); } catch {} }
  }
  l1Put(key, value, ttl * 1000);
  return value;
}

// ---------- ETag / 304 ----------
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
async function etagOf(text) {
  return `W/"${hex(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text))).slice(0, 20)}"`;
}

/**
 * JSON-ответ с ETag: If-None-Match совпал → 304 без тела. Cache-Control: private, max-age небольшой + must-revalidate,
 * Vary: Authorization (браузер не отдаст ответ одного пользователя другому на том же компьютере).
 */
export async function jsonEtag(c, data, { maxAge = 15 } = {}) {
  const text = JSON.stringify(data);
  const etag = await etagOf(text);
  const cs = c.get?.('cache');
  const h = { ...(cs ? { 'X-Cache': cs } : {}), ETag: etag, 'Cache-Control': `private, max-age=${maxAge}, must-revalidate`, Vary: 'Authorization, Origin' };
  const inm = c.req.header('If-None-Match');
  if (inm && inm.split(',').map((s) => s.trim()).includes(etag)) return new Response(null, { status: 304, headers: h });
  return new Response(text, { status: 200, headers: { ...h, 'Content-Type': 'application/json; charset=UTF-8' } });
}

/** Middleware: после любого успешного изменяющего запроса к админке/импорту/вопросам/медиатеке поднимает версию контента. */
const BUMP_PATH = /^\/api\/(admin|metro\/admin|football\/admin|questions|media)(\/|$)/;
// Эти запросы ничего не меняют в общем содержимом (или сами поднимают версию) — лишняя запись в KV не нужна
const NO_BUMP_PATH = /^\/api\/(admin\/cache\/bump|questions\/check-key|admin\/password-requests\/(generate|\d+\/dismiss))\/?$/;
export async function bumpOnWrite(c, next) {
  await next();
  const m = c.req.method;
  if (m === 'GET' || m === 'HEAD' || m === 'OPTIONS') return;
  if (c.res.status >= 400) return;
  const path = new URL(c.req.url).pathname;
  if (!BUMP_PATH.test(path) || NO_BUMP_PATH.test(path)) return;
  if (c.req.query('nobump')) return; // пакетный импорт: скрипт сам вызывает /api/admin/cache/bump в конце
  let ctx = null; try { ctx = c.executionCtx; } catch {}
  await bumpVersion(c.env, ctx);
}

/** Middleware: ETag для любых GET-ответов JSON без собственного ETag. Повторный запрос с If-None-Match → 304 без тела.
 *  Ответ остаётся приватным и всегда перепроверяется (no-cache): данные пользователя не кэшируются чужими. */
export async function etagAll(c, next) {
  await next();
  if (c.req.method !== 'GET' || c.res.status !== 200 || c.res.headers.get('ETag')) return;
  if (!String(c.res.headers.get('Content-Type') || '').includes('application/json')) return;
  const text = await c.res.clone().text();
  if (text.length < 200) return;
  const etag = await etagOf(text);
  const h = new Headers(c.res.headers);
  h.set('ETag', etag); h.set('Cache-Control', 'private, no-cache'); h.set('Vary', 'Authorization, Origin');
  const inm = c.req.header('If-None-Match');
  if (inm && inm.split(',').map((s) => s.trim()).includes(etag)) { h.delete('Content-Type'); h.delete('Content-Length'); c.res = new Response(null, { status: 304, headers: h }); return; }
  c.res = new Response(text, { status: 200, headers: h });
}

export { J };
