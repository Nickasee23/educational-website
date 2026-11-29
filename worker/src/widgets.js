// Внешние данные для виджетов (погода, новости, футбольная статистика).
// Кэш — память изолята + KV с TTL (записи только при обновлении источника). При сбое источника отдаём прежние данные с пометкой давности.
// Вход и разделы сайта от этих запросов не зависят: клиент запрашивает виджеты отдельно и при ошибке просто скрывает блок.
import { Hono } from 'hono';
import { requireAuth } from './auth.js';
import { cached } from './cache.js';
import { J } from './util.js';

export const EKB = { lat: 56.8389, lon: 60.6057 };
const UA = { 'User-Agent': 'UchebnyCentr/1.0 (+https://nickasee23.github.io/educational-website/)' };

const MEM = new Map(); // L1: память изолята
/**
 * Внешние данные с кэшем: L1 память изолята → KV (одна запись на обновление, TTL ×12 как резервная копия).
 * На workers.dev Cache API не сохраняет данные, поэтому общим уровнем служит KV: погода ~48 записей/сутки,
 * новости ~4, футбольная статистика ~10 — далеко от лимита 1 000 записей KV в сутки.
 */
/** Сброс кэша внешнего источника (память + KV) — для «Обновить с сайта» */
export async function forgetEdge(c, key) { MEM.delete(key); try { await c.env.KV.delete('ext:' + key); } catch {} }
export async function edgeJson(c, key, ttl, producer) {
  const now = Date.now();
  const m = MEM.get(key);
  if (m && now - m.t < ttl * 1000) return { data: m.data, fetched_at: new Date(m.t).toISOString(), cache: 'mem' };
  // источник недавно отказал — не долбим его повторно 5 минут (ответ без данных, с причиной)
  if (m?.err && now - m.errAt < 300e3) return { data: m.data ?? null, error: m.err, stale: true, cache: 'neg' };
  let kv = null;
  try { kv = await c.env.KV.get('ext:' + key, 'json'); } catch {}
  if (kv && now - Date.parse(kv.fetched_at) < ttl * 1000) { MEM.set(key, { data: kv.data, t: Date.parse(kv.fetched_at) }); return { ...kv, cache: 'kv' }; }
  try {
    const data = await producer();
    const rec = { data, fetched_at: new Date().toISOString() };
    MEM.set(key, { data, t: now });
    if (MEM.size > 200) MEM.delete(MEM.keys().next().value);
    const p = c.env.KV.put('ext:' + key, JSON.stringify(rec), { expirationTtl: Math.max(120, ttl * 12) }).catch(() => {});
    try { c.executionCtx.waitUntil(p); } catch { await p; }
    return { ...rec, cache: 'miss' };
  } catch (e) {
    MEM.set(key, { ...(m || { data: null, t: 0 }), err: String(e.message || e), errAt: now });
    const old = kv || (m && m.t && { data: m.data, fetched_at: new Date(m.t).toISOString() });
    if (old) return { ...old, stale: true, error: String(e.message || e) };
    return { data: null, error: String(e.message || e), stale: true };
  }
}

const WMO = { 0: 'Ясно', 1: 'Преимущественно ясно', 2: 'Переменная облачность', 3: 'Пасмурно', 45: 'Туман', 48: 'Изморозь', 51: 'Морось', 53: 'Морось', 55: 'Сильная морось',
  56: 'Ледяная морось', 57: 'Ледяная морось', 61: 'Небольшой дождь', 63: 'Дождь', 65: 'Сильный дождь', 66: 'Ледяной дождь', 67: 'Ледяной дождь', 71: 'Небольшой снег', 73: 'Снег',
  75: 'Сильный снег', 77: 'Снежные зёрна', 80: 'Ливень', 81: 'Ливень', 82: 'Сильный ливень', 85: 'Снегопад', 86: 'Сильный снегопад', 95: 'Гроза', 96: 'Гроза с градом', 99: 'Гроза с градом' };
export const wmoText = (c) => WMO[c] || '—';

async function getJson(url) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 6000);
  try { const r = await fetch(url, { headers: UA, signal: ctrl.signal }); if (!r.ok) throw new Error(`Источник ответил ${r.status}`); return await r.json(); }
  finally { clearTimeout(t); }
}
const coord = (v, d) => { const n = Number(v); return Number.isFinite(n) && Math.abs(n) <= 180 ? Math.round(n * 100) / 100 : d; };

/** Погода сейчас (главная) */
export async function weatherNow(c, lat = EKB.lat, lon = EKB.lon) {
  return edgeJson(c, `wnow:${lat}:${lon}`, 1800, async () => {
    const j = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_gusts_10m&wind_speed_unit=ms&timezone=Asia%2FYekaterinburg`);
    const x = j.current || {};
    return { t: x.temperature_2m, feels: x.apparent_temperature, wind: x.wind_speed_10m, gusts: x.wind_gusts_10m, precip: x.precipitation, code: x.weather_code, text: wmoText(x.weather_code), time: x.time, source: 'Open-Meteo', source_url: 'https://open-meteo.com/' };
  });
}

/** Погода к заданному моменту (матч, сбор): почасовой прогноз, горизонт 16 суток */
export async function weatherAt(c, lat, lon, iso) {
  const at = Date.parse(iso);
  if (!Number.isFinite(at)) return { data: null, error: 'Не задано время' };
  const days = (at - Date.now()) / 86400e3;
  if (days > 15.5) return { data: { beyond: true }, fetched_at: new Date().toISOString() };
  if (at < Date.now() - 3 * 3600e3) return { data: { past: true }, fetched_at: new Date().toISOString() };
  const r = await edgeJson(c, `whour:${lat}:${lon}`, 3600, async () => {
    const j = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m&wind_speed_unit=ms&forecast_days=16&timezone=GMT`);
    return j.hourly;
  });
  const h = r.data;
  if (!h?.time) return { ...r, data: null };
  const target = new Date(Math.round(at / 3600e3) * 3600e3).toISOString().slice(0, 13);
  const i = h.time.findIndex((t) => t.slice(0, 13) === target);
  if (i < 0) return { ...r, data: { beyond: true } };
  return { ...r, data: { at: h.time[i] + ':00Z', t: h.temperature_2m[i], feels: h.apparent_temperature[i], wind: h.wind_speed_10m[i], pop: h.precipitation_probability?.[i], precip: h.precipitation[i], code: h.weather_code[i], text: wmoText(h.weather_code[i]), source: 'Open-Meteo', source_url: 'https://open-meteo.com/' } };
}

/** Новости: RSS/Atom выбранной владельцем ленты, обновление раз в 6 часов */
const decode = (s) => String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').trim();
export function parseFeed(xml, limit = 6) {
  const items = [];
  const re = /<(item|entry)\b[\s\S]*?<\/\1>/g; let m;
  while ((m = re.exec(xml)) && items.length < limit) {
    const b = m[0];
    const tag = (n) => (b.match(new RegExp(`<${n}[^>]*>([\\s\\S]*?)<\\/${n}>`)) || [])[1];
    const link = tag('link') || (b.match(/<link[^>]*href="([^"]+)"/) || [])[1];
    const date = tag('pubDate') || tag('updated') || tag('published') || tag('dc:date');
    const title = decode(tag('title'));
    if (title) items.push({ title, link: decode(link), date: date ? new Date(decode(date)).toISOString() : null });
  }
  return items;
}
export async function newsFeed(c, url) {
  if (!/^https:\/\//.test(url || '')) return { data: null, error: 'Лента не задана' };
  return edgeJson(c, `news:${url}`, 6 * 3600, async () => {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 6000);
    try {
      const r = await fetch(url, { headers: UA, signal: ctrl.signal });
      if (!r.ok) throw new Error(`Лента ответила ${r.status}`);
      const items = parseFeed(await r.text());
      if (!items.length) throw new Error('В ленте не найдено новостей (нужен RSS или Atom)');
      return { items, source: new URL(url).hostname };
    } finally { clearTimeout(t); }
  });
}

export const widgetRoutes = new Hono();
widgetRoutes.use('*', requireAuth());
widgetRoutes.get('/weather', async (c) => c.json(await weatherNow(c, coord(c.req.query('lat'), EKB.lat), coord(c.req.query('lon'), EKB.lon))));
widgetRoutes.get('/weather/at', async (c) => c.json(await weatherAt(c, coord(c.req.query('lat'), EKB.lat), coord(c.req.query('lon'), EKB.lon), c.req.query('at'))));
widgetRoutes.get('/news', async (c) => {
  const s = await cached(c, 'settings:home', async () => J((await c.env.DB.prepare("SELECT value FROM settings WHERE key='home'").first())?.value, {}));
  const w = (s.widgets?.items || []).find((x) => x.id === 'news');
  return c.json(await newsFeed(c, w?.url));
});
// проверка ленты из редактора (владелец вставил ссылку и нажал «Проверить»)
widgetRoutes.get('/news/check', async (c) => c.json(await newsFeed(c, c.req.query('url'))));
