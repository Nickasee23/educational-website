// Криптография, время, вспомогательные функции
const enc = new TextEncoder();
export const PBKDF2_ITER = 100000; // максимум, поддерживаемый Workers

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

export async function hashPassword(password, iterations = PBKDF2_ITER) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  return `pbkdf2$${iterations}$${b64(salt)}$${b64(bits)}`;
}

export async function verifyPassword(password, stored) {
  const [alg, it, saltB64, hashB64] = String(stored).split('$');
  if (alg !== 'pbkdf2') return false;
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(saltB64), iterations: Number(it) }, key, 256);
  const a = new Uint8Array(bits), b = unb64(hashB64);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export const randomToken = (bytes = 32) => hex(crypto.getRandomValues(new Uint8Array(bytes)));
export const sha256 = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));

export async function hmac(secret, data) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}

export function generatePassword(len = 12) {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const r = crypto.getRandomValues(new Uint8Array(len));
  return [...r].map((x) => abc[x % abc.length]).join('');
}

/** Временный пароль, который гарантированно проходит правило для новых паролей (буквы + цифры, 14 знаков). */
export function generateStrongPassword(len = 14) {
  for (let i = 0; i < 50; i++) { const p = generatePassword(len); if (!passwordProblem(p)) return p; }
  return generatePassword(len - 2) + 'k7';
}

/** Телефон → +7XXXXXXXXXX (или null, если это не телефон) */
export function normPhone(s) {
  const d = String(s ?? '').replace(/\D/g, '');
  if (d.length === 11 && (d[0] === '7' || d[0] === '8')) return '+7' + d.slice(1);
  if (d.length === 10 && d[0] === '9') return '+7' + d;
  return null;
}

export const nowIso = () => new Date().toISOString();
export const TZ = 'Asia/Yekaterinburg';
export const fmtEkb = (iso) =>
  iso ? new Intl.DateTimeFormat('ru-RU', { timeZone: TZ, dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso)) : '—';

export const J = (s, d = null) => { try { return s == null ? d : JSON.parse(s); } catch { return d; } };

// Правило для НОВЫХ паролей (создание, смена, сброс по ссылке). Вход со старыми паролями не проверяется этим правилом.
export const PASSWORD_MIN = 10;
const COMMON_PASSWORDS = new Set([
  '12345678', '123456789', '1234567890', '0123456789', '1111111111', '0000000000', '1234512345', '123123123', '123123123123',
  'password', 'password1', 'password123', 'passw0rd', 'qwerty123', 'qwertyuiop', 'qwerty12345', 'qwertyuiop1', 'qwerty1234',
  '1q2w3e4r5t', '1qaz2wsx', 'iloveyou1', 'admin12345', 'welcome123', 'letmein123', 'abc1234567', 'abcd123456',
  'йцукен123', 'пароль123', 'пароль1234', 'qazwsxedc123',
]);
/** Возвращает текст ошибки (по-русски) или null, если пароль подходит. */
export function passwordProblem(p) {
  const s = String(p ?? '');
  if (s.length < PASSWORD_MIN) return `Пароль должен быть не короче ${PASSWORD_MIN} символов`;
  if (s.length > 200) return 'Пароль слишком длинный (не больше 200 символов)';
  if (!/\p{L}/u.test(s) || !/\d/.test(s)) return 'В пароле должны быть и буквы, и цифры';
  const low = s.toLowerCase();
  if (COMMON_PASSWORDS.has(low) || /^(.)\1+$/u.test(s)) return 'Этот пароль слишком простой, придумайте другой';
  return null;
}
