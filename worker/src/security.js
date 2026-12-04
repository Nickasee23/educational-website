// Защитные заголовки для КАЖДОГО ответа воркера (API, ошибки, 304, ответы на CORS-проверку).
// Не трогает CORS: заголовки Access-Control-* ставит отдельный middleware в index.js.
//
// Файлы медиатеки (/api/media/...) открываются в новой вкладке (PDF, картинки, видео), поэтому для них CSP мягче:
// запрещены только скрипты и встраивание в чужие страницы. Строгий default-src 'none' мог бы сломать встроенный просмотр PDF.
const COMMON = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Robots-Tag': 'noindex, nofollow, noarchive', // поисковикам — не индексировать
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
};
export const CSP_API = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
export const CSP_MEDIA = "script-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

export async function securityHeaders(c, next) {
  try { await next(); } finally {
    const res = c.res;
    if (res) {
      const media = /^\/api\/media(\/|$)/.test(new URL(c.req.url).pathname);
      const set = (h) => { for (const [k, v] of Object.entries(h)) c.res.headers.set(k, v); };
      try { set({ ...COMMON, 'Content-Security-Policy': media ? CSP_MEDIA : CSP_API }); }
      catch { // у проксированного ответа заголовки могут быть неизменяемыми — копируем ответ
        const copy = new Response(res.body, res);
        c.res = copy; set({ ...COMMON, 'Content-Security-Policy': media ? CSP_MEDIA : CSP_API });
      }
    }
  }
}
