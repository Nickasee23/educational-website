// KV на бесплатном тарифе: 1 000 записей/сутки (put и delete), 100 000 чтений/сутки, не больше 1 записи в секунду в один ключ.
// При превышении KV отвечает ошибкой (429 / «KV PUT failed»). Раньше это превращалось в «500 Внутренняя ошибка».
// Здесь — безопасные обёртки: необязательные записи (счётчики, кэши, уборка) никогда не роняют запрос,
// а после ошибки лимита на минуту пропускаются совсем (не долбим KV), обязательные — дают понятный ответ 503.
export const isKvError = (e) => /KV (GET|PUT|DELETE|LIST) failed|\b429\b|Too Many Requests|KV .*limit|rate limit/i.test(String(e?.message || e));

let blockedUntil = 0;
export const kvBlocked = () => Date.now() < blockedUntil;
const note = (what, e) => { console.error('kv', what, String(e?.message || e)); if (isKvError(e)) blockedUntil = Date.now() + 60_000; };

/** Необязательная запись (кэш, счётчик). Возвращает true/false, не бросает ошибок. */
export async function kvPutSoft(env, key, value, opts) {
  if (kvBlocked()) return false;
  try { await env.KV.put(key, value, opts); return true; } catch (e) { note('put ' + key.split(':')[0], e); return false; }
}
/** Необязательное удаление (уборка старых файлов, выход из системы). */
export async function kvDeleteSoft(env, key) {
  if (kvBlocked()) return false;
  try { await env.KV.delete(key); return true; } catch (e) { note('delete ' + key.split(':')[0], e); return false; }
}
/** Необязательное чтение: при ошибке — null. */
export async function kvGetSoft(env, key, type) {
  try { return await env.KV.get(key, type); } catch (e) { note('get ' + key.split(':')[0], e); return null; }
}

export const KV_BUSY_MESSAGE = 'Сервис временно перегружен (достигнут суточный лимит хранилища). Попробуйте через несколько минут или завтра.';
