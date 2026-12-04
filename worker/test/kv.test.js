import { describe, it, expect, vi } from 'vitest';
import app from '../src/index.js';
import { kvPutSoft, kvDeleteSoft, kvGetSoft, isKvError, kvBlocked } from '../src/kvsafe.js';
import { bumpVersion } from '../src/cache.js';

const err429 = () => Object.assign(new Error('KV PUT failed: 429 Too Many Requests'), {});

describe('KV: ошибки лимита не дают 500', () => {
  it('isKvError узнаёт ошибки KV', () => {
    expect(isKvError(err429())).toBe(true);
    expect(isKvError(new Error('KV GET failed: 429 Too Many Requests'))).toBe(true);
    expect(isKvError(new Error('что-то другое'))).toBe(false);
  });
  it('мягкие обёртки не бросают ошибок и после 429 временно пропускают записи', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const put = vi.fn().mockRejectedValue(err429());
    const env = { KV: { put, delete: vi.fn().mockRejectedValue(err429()), get: vi.fn().mockRejectedValue(err429()) } };
    expect(await kvPutSoft(env, 'rl:x', '1')).toBe(false);
    expect(kvBlocked()).toBe(true);
    expect(await kvPutSoft(env, 'rl:y', '1')).toBe(false);
    expect(put).toHaveBeenCalledTimes(1); // второй вызов даже не дошёл до KV
    expect(await kvDeleteSoft(env, 'a')).toBe(false);
    expect(await kvGetSoft(env, 'a')).toBeNull();
  });
  it('API отвечает 503 (а не 500) с понятным текстом, когда KV отказал', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const env = { ALLOWED_ORIGINS: '*', DB: { prepare() { throw new Error('no db'); } }, KV: { get: () => Promise.reject(new Error('KV GET failed: 429 Too Many Requests')) } };
    const r = await app.fetch(new Request('https://api.test/api/auth/me', { headers: { Authorization: 'Bearer abc' } }), env, { waitUntil() {} });
    expect(r.status).toBe(503);
    expect((await r.json()).error).toMatch(/перегружен/);
    expect(r.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });
  it('другие ошибки по-прежнему 500', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const env = { ALLOWED_ORIGINS: '*', DB: { prepare() { throw new Error('no db'); } }, KV: { get: () => Promise.reject(new Error('boom')) } };
    const r = await app.fetch(new Request('https://api.test/api/auth/me', { headers: { Authorization: 'Bearer abc' } }), env, { waitUntil() {} });
    expect(r.status).toBe(500);
  });
});

describe('версия контента: серия правок = мало записей в KV', () => {
  it('первая запись сразу, остальные в пределах секунды сливаются в одну отложенную', async () => {
    vi.useFakeTimers();
    try {
      const put = vi.fn().mockResolvedValue();
      const env = { KV: { put } };
      const bg = [];
      const ctx = { waitUntil: (p) => bg.push(p) };
      vi.setSystemTime(new Date('2030-01-01T00:00:00Z'));
      await vi.advanceTimersByTimeAsync(5000); // «давно» ничего не писали
      await bumpVersion(env, ctx);
      expect(put).toHaveBeenCalledTimes(1);
      const last = await bumpVersion(env, ctx);
      await bumpVersion(env, ctx);
      const final = await bumpVersion(env, ctx);
      expect(put).toHaveBeenCalledTimes(1); // пока ждём
      await vi.advanceTimersByTimeAsync(1500);
      await Promise.all(bg);
      expect(put).toHaveBeenCalledTimes(2); // 4 изменения → 2 записи
      expect(put.mock.calls[1][1]).toBe(final); // записана самая новая версия
      expect(last).not.toBe(final);
    } finally { vi.useRealTimers(); }
  });
  it('ошибка 429 при записи версии не бросает исключение', async () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await vi.advanceTimersByTimeAsync(5000);
      const put = vi.fn().mockRejectedValue(err429());
      const bg = [];
      await expect(bumpVersion({ KV: { put } }, { waitUntil: (p) => bg.push(p) })).resolves.toBeTruthy();
      await vi.advanceTimersByTimeAsync(2000); await Promise.all(bg);
      expect(put).toHaveBeenCalledTimes(2); // одна попытка + один повтор
    } finally { vi.useRealTimers(); }
  });
});
