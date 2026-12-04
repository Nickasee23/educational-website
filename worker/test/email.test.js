import { describe, it, expect, vi, afterEach } from 'vitest';
import { sendEmail } from '../src/email.js';

const msg = { to: 'user@school.test', subject: 'Тема', text: 'Текст' };
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('sendEmail', () => {
  it('по умолчанию (console) ничего не отправляет', async () => {
    const f = vi.fn(); vi.stubGlobal('fetch', f); vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(await sendEmail({}, msg)).toEqual({ ok: true, provider: 'console' });
    expect(f).not.toHaveBeenCalled();
  });
  it('resend без ключа — безопасно откатывается на console', async () => {
    const f = vi.fn(); vi.stubGlobal('fetch', f); vi.spyOn(console, 'log').mockImplementation(() => {});
    expect((await sendEmail({ EMAIL_PROVIDER: 'resend', EMAIL_FROM: 'A <a@school.test>' }, msg)).provider).toBe('console');
    expect(f).not.toHaveBeenCalled();
  });
  it('resend: запрос к REST API с ключом RESEND_API_KEY', async () => {
    const f = vi.fn().mockResolvedValue(new Response('{"id":"1"}', { status: 200 })); vi.stubGlobal('fetch', f);
    const r = await sendEmail({ EMAIL_PROVIDER: 'Resend', RESEND_API_KEY: 're_test', EMAIL_FROM: 'Центр <no-reply@school.test>' }, msg);
    expect(r).toEqual({ ok: true, provider: 'resend' });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails');
    expect(init.headers.Authorization).toBe('Bearer re_test');
    expect(JSON.parse(init.body)).toMatchObject({ from: 'Центр <no-reply@school.test>', to: ['user@school.test'], subject: 'Тема', text: 'Текст' });
  });
  it('resend: прежний секрет EMAIL_API_KEY тоже работает', async () => {
    const f = vi.fn().mockResolvedValue(new Response('{}', { status: 200 })); vi.stubGlobal('fetch', f);
    await sendEmail({ EMAIL_PROVIDER: 'resend', EMAIL_API_KEY: 'old', EMAIL_FROM: 'a@school.test' }, msg);
    expect(f.mock.calls[0][1].headers.Authorization).toBe('Bearer old');
  });
  it('заглушка example.com в EMAIL_FROM: реальная отправка отключена', async () => {
    const f = vi.fn(); vi.stubGlobal('fetch', f); vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await sendEmail({ EMAIL_PROVIDER: 'resend', RESEND_API_KEY: 're_test' }, msg);
    expect(r.ok).toBe(false); expect(f).not.toHaveBeenCalled();
  });
  it('ошибка сети или ответ 4xx не бросают исключение', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network')));
    expect((await sendEmail({ EMAIL_PROVIDER: 'resend', RESEND_API_KEY: 'k', EMAIL_FROM: 'a@school.test' }, msg)).ok).toBe(false);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('bad', { status: 422 })));
    expect((await sendEmail({ EMAIL_PROVIDER: 'resend', RESEND_API_KEY: 'k', EMAIL_FROM: 'a@school.test' }, msg)).ok).toBe(false);
  });
  it('brevo по-прежнему поддерживается', async () => {
    const f = vi.fn().mockResolvedValue(new Response('{}', { status: 201 })); vi.stubGlobal('fetch', f);
    expect((await sendEmail({ EMAIL_PROVIDER: 'brevo', EMAIL_API_KEY: 'k', EMAIL_FROM: 'Центр <a@school.test>' }, msg)).ok).toBe(true);
    expect(f.mock.calls[0][0]).toBe('https://api.brevo.com/v3/smtp/email');
  });
});
