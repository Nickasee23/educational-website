import { describe, it, expect } from 'vitest';
import app from '../src/index.js';

const env = { ALLOWED_ORIGINS: 'https://nickasee23.github.io,http://localhost:5173', DB: { prepare() { throw new Error('no db in test'); } }, KV: {} };
const req = (path, init) => app.fetch(new Request('https://api.test' + path, init), env, { waitUntil() {}, passThroughOnException() {} });

describe('защитные заголовки и CORS', () => {
  it('есть на обычном ответе и CORS для сайта работает', async () => {
    const r = await req('/api/health', { headers: { Origin: 'https://nickasee23.github.io' } });
    expect(r.status).toBe(200);
    expect(r.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(r.headers.get('X-Frame-Options')).toBe('DENY');
    expect(r.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(r.headers.get('Strict-Transport-Security')).toMatch(/max-age=\d+/);
    expect(r.headers.get('Content-Security-Policy')).toMatch(/default-src 'none'/);
    expect(r.headers.get('Permissions-Policy')).toMatch(/camera=\(\)/);
    expect(r.headers.get('X-Robots-Tag')).toBe('noindex, nofollow, noarchive');
    expect(await r.json()).toEqual({ ok: true }); // имя сервиса не раскрывается
    expect(r.headers.get('Access-Control-Allow-Origin')).toBe('https://nickasee23.github.io');
  });
  it('CORS-проверка (OPTIONS) проходит и тоже с заголовками', async () => {
    const r = await req('/api/auth/login', { method: 'OPTIONS', headers: { Origin: 'https://nickasee23.github.io', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' } });
    expect(r.status).toBe(204);
    expect(r.headers.get('Access-Control-Allow-Origin')).toBe('https://nickasee23.github.io');
    expect(r.headers.get('Access-Control-Allow-Headers')).toMatch(/Authorization/i);
    expect(r.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });
  it('корень воркера — пустой 404', async () => {
    const r = await req('/');
    expect(r.status).toBe(404);
    expect(await r.text()).toBe('');
    expect(r.headers.get('X-Robots-Tag')).toMatch(/noindex/);
  });
  it('чужой сайт не получает CORS', async () => {
    const r = await req('/api/health', { headers: { Origin: 'https://evil.example' } });
    expect(r.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });
  it('заголовки есть и на ответе с ошибкой 401/500', async () => {
    const r401 = await req('/api/auth/me');
    expect(r401.status).toBe(401);
    expect(r401.headers.get('X-Frame-Options')).toBe('DENY');
    const r404 = await req('/api/nope');
    expect(r404.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });
  it('для /api/media CSP мягче (не ломает просмотр PDF), но запрещает скрипты', async () => {
    const r = await req('/api/media/1/file');
    expect(r.headers.get('Content-Security-Policy')).toMatch(/script-src 'none'/);
    expect(r.headers.get('Content-Security-Policy')).not.toMatch(/default-src/);
  });
});

import { Hono } from 'hono';
import { securityHeaders } from '../src/security.js';
describe('защитные заголовки на ответе с неизменяемыми заголовками (как у проксированного fetch)', () => {
  it('добавляются и к таким ответам', async () => {
    const a = new Hono();
    a.use('*', securityHeaders);
    a.get('/api/x', () => Response.redirect('https://example.org/', 302));
    const r = await a.fetch(new Request('https://api.test/api/x'));
    expect(r.status).toBe(302);
    expect(r.headers.get('X-Frame-Options')).toBe('DENY');
    expect(r.headers.get('Location')).toBe('https://example.org/');
  });
});
