// Отправка писем через подключаемого провайдера.
// EMAIL_PROVIDER: console (по умолчанию — пишет в лог) | resend | brevo
// Секрет EMAIL_API_KEY, переменная EMAIL_FROM. У Resend и Brevo есть бесплатные тарифы.
export async function sendEmail(env, { to, subject, text }) {
  const provider = (env.EMAIL_PROVIDER || 'console').toLowerCase();
  const from = env.EMAIL_FROM || 'Учебный центр <no-reply@example.com>';
  if (provider === 'console' || !env.EMAIL_API_KEY) {
    console.log(`[email:console] to=${to} subject=${subject}\n${text}`);
    return { ok: true, provider: 'console' };
  }
  let res;
  if (provider === 'resend') {
    res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.EMAIL_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject, text }),
    });
  } else if (provider === 'brevo') {
    const m = from.match(/^(.*)<(.+)>$/);
    res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': env.EMAIL_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ sender: { name: m ? m[1].trim() : 'Учебный центр', email: m ? m[2] : from }, to: [{ email: to }], subject, textContent: text }),
    });
  } else {
    throw new Error('Неизвестный EMAIL_PROVIDER: ' + provider);
  }
  if (!res.ok) console.error('email send failed', provider, res.status, await res.text());
  return { ok: res.ok, provider };
}
