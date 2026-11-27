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

/** Загрузка файла в медиатеку; большие файлы — частями по 50 МБ */
export async function uploadFile(file, { section = null, visibility = 'private', onProgress } = {}) {
  const mime = file.type || 'application/octet-stream';
  const CH = 50 * 1024 * 1024;
  if (file.size <= 90 * 1024 * 1024) {
    onProgress?.(0.1);
    const qs = new URLSearchParams({ filename: file.name, visibility, ...(section ? { section } : {}) });
    const r = await api(`/api/media?${qs}`, { method: 'POST', raw: true, body: file, headers: { 'Content-Type': mime } });
    onProgress?.(1);
    return r.media;
  }
  const init = await api('/api/media/multipart/create', { method: 'POST', body: { filename: file.name, mime, section, visibility } });
  const parts = [];
  const n = Math.ceil(file.size / CH);
  for (let i = 0; i < n; i++) {
    const qs = new URLSearchParams({ key: init.key, uploadId: init.uploadId, part: String(i + 1) });
    parts.push(await api(`/api/media/multipart/part?${qs}`, { method: 'PUT', raw: true, body: file.slice(i * CH, (i + 1) * CH) }));
    onProgress?.((i + 1) / n);
  }
  const r = await api('/api/media/multipart/complete', { method: 'POST', body: { ...init, parts } });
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
