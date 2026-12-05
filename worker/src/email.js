// Отправка писем через подключаемого провайдера.
// EMAIL_PROVIDER: console (по умолчанию — только пишет в лог, ничего не отправляет) | resend | brevo
// Ключ — секрет: для Resend RESEND_API_KEY (для совместимости подходит и прежний EMAIL_API_KEY), для Brevo EMAIL_API_KEY.
// EMAIL_FROM — адрес отправителя на ПОДТВЕРЖДЁННОМ в сервисе домене (в репозитории стоит заглушка example.com — с ней реальная отправка отключена).
// Если провайдер не выбран, ключа нет или отправитель — заглушка, поведение безопасное: письмо пишется в лог (console).
// Ошибка отправки никогда не роняет запрос (ответ «ссылка отправлена» одинаков для любого логина).
const PLACEHOLDER_FROM = /@example\.(com|org|net)\b/i;

export async function sendEmail(env, { to, subject, text }) {
  const provider = (env.EMAIL_PROVIDER || 'console').toLowerCase();
  const from = env.EMAIL_FROM || 'Личный кабинет <no-reply@example.com>';
  const key = provider === 'resend' ? (env.RESEND_API_KEY || env.EMAIL_API_KEY) : env.EMAIL_API_KEY;
  if (provider === 'console' || !key) {
    console.log(`[email:console] to=${to} subject=${subject}\n${text}`);
    return { ok: true, provider: 'console' };
  }
  if (provider !== 'resend' && provider !== 'brevo') throw new Error('Неизвестный EMAIL_PROVIDER: ' + provider);
  if (PLACEHOLDER_FROM.test(from)) {
    console.error(`[email] ${provider}: EMAIL_FROM — заглушка (${from}); задайте адрес на подтверждённом домене. Письмо не отправлено.`);
    return { ok: false, provider, reason: 'placeholder-from' };
  }
  try {
    let res;
    if (provider === 'resend') {
      res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to: [to], subject, text }),
        signal: AbortSignal.timeout(10000),
      });
    } else {
      const m = from.match(/^(.*)<(.+)>$/);
      res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender: { name: m ? m[1].trim() : 'Личный кабинет', email: m ? m[2] : from }, to: [{ email: to }], subject, textContent: text }),
        signal: AbortSignal.timeout(10000),
      });
    }
    if (!res.ok) console.error('email send failed', provider, res.status, await res.text().catch(() => ''));
    return { ok: res.ok, provider };
  } catch (e) {
    console.error('email send error', provider, String(e?.message || e));
    return { ok: false, provider };
  }
}
