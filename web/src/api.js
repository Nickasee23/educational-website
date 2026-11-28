// Клиент API. Токен хранится в localStorage, передаётся заголовком Authorization.
export const API_BASE = String(window.APP_CONFIG?.apiBase || import.meta.env.VITE_API_BASE || 'http://localhost:8787').replace(/\/$/, '');
let token = localStorage.getItem('uc_token');
export const setToken = (t) => { token = t; t ? localStorage.setItem('uc_token', t) : localStorage.removeItem('uc_token'); };
export const getToken = () => token;
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => (onUnauthorized = fn);

export async function api(path, { method = 'GET', body, raw, headers = {} } = {}) {
  const h = { ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  if (body !== undefined && !raw) h['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(API_BASE + path, { method, headers: h, body: raw ? body : body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.');
  }
  if (res.status === 401 && token) { onUnauthorized(); }
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('json') ? await res.json() : await res.blob();
  if (!res.ok) throw Object.assign(new Error(data?.error || `Ошибка ${res.status}`), { status: res.status, data });
  return data;
}

const KV_MAX = 24 * 1024 * 1024; // файлы из админки хранятся в Workers KV (лимит значения 25 МиБ)

/** Сжатие фото в браузере перед загрузкой: до 2560 px по длинной стороне, WebP (или JPEG), ~0.85 */
export async function compressImage(file, { max = 2560, quality = 0.85 } = {}) {
  if (!/^image\/(jpeg|png|webp|heic|heif|bmp)$/i.test(file.type)) return file; // SVG/GIF — как есть
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { return file; }
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  const toBlob = (type) => new Promise((res) => cv.toBlob(res, type, quality));
  let blob = await toBlob('image/webp');
  if (!blob || blob.type !== 'image/webp') blob = await toBlob('image/jpeg');
  if (!blob || (blob.size >= file.size && k === 1)) return file;
  const ext = blob.type === 'image/webp' ? '.webp' : '.jpg';
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + ext, { type: blob.type });
}

/** Загрузка файла в медиатеку (KV). Фото сжимаются в браузере; видео и файлы больше 24 МБ — ссылкой на Яндекс Диск */
export async function uploadFile(file, { section = null, visibility = 'private', onProgress } = {}) {
  onProgress?.(0.05);
  if (file.type.startsWith('image/')) file = await compressImage(file);
  if (file.size > KV_MAX) throw new Error(`Файл ${(file.size / 2 ** 20).toFixed(0)} МБ — больше 24 МБ. Выложите его на Яндекс Диск и добавьте публичной ссылкой.`);
  const mime = file.type || 'application/octet-stream';
  onProgress?.(0.2);
  const qs = new URLSearchParams({ filename: file.name, visibility, ...(section ? { section } : {}) });
  const r = await api(`/api/media?${qs}`, { method: 'POST', raw: true, body: file, headers: { 'Content-Type': mime } });
  onProgress?.(1);
  return r.media;
}

/** Видео с публичного Яндекс Диска: ссылка на файл (/i/…) или на файл внутри папки (/d/<id>/папка/файл.mp4) */
export async function registerYadisk(link, { section = null, title } = {}) {
  const u = new URL(String(link).trim());
  const m = /^\/([di])\/([\w-]+)(\/.*)?$/.exec(u.pathname);
  if (!/^disk\.yandex\./.test(u.hostname) || !m) throw new Error('Нужна публичная ссылка вида https://disk.yandex.ru/i/… или https://disk.yandex.ru/d/…/файл.mp4');
  const key = `https://${u.hostname}/${m[1]}/${m[2]}`;
  const path = m[3] && m[3] !== '/' ? decodeURIComponent(m[3]) : '';
  const filename = (path.split('/').pop() || title || 'video.mp4');
  const r = await api('/api/media/register', { method: 'POST', body: { storage_key: `yadisk:${key}#${path}`, filename, mime: 'video/mp4', section, title: title || filename } });
  return r.media;
}

const urlCache = new Map();
/** Ссылка на файл: публичный — напрямую, закрытый — подписанная (кэшируется на 5 часов) */
export async function mediaUrl(id) {
  if (!id) return null;
  const c = urlCache.get(id);
  if (c && c.t > Date.now()) return c.url;
  const r = await api(`/api/media/${id}/url`);
  urlCache.set(id, { url: r.url, t: Date.now() + 5 * 3600 * 1000 });
  return r.url;
}

export async function downloadBlob(path, filename) {
  const blob = await api(path);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
