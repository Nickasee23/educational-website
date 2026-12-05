import { useState, useRef, useEffect } from 'preact/hooks';
import { api, setToken } from '../api.js';
import { useApp } from '../app.jsx';
import { navigate, Btn, Field, Icon } from '../ui.jsx';
import { wallFor, VideoWall } from '../lib/look.jsx';
import { bgSrc } from '../lib/bgsrc.js';

/** Фон входа: по умолчанию — сплошной цвет (без фото). Владелец может выбрать изображение 4K или короткое видео без звука;
 *  у видео есть кнопка паузы, до загрузки показывается сплошной фон. */
export function LoginBackdrop({ site = {}, urls = {}, preview = false }) {
  const mode = site.login_bg_mode || 'color';
  const color = site.login_bg_color || '#0b1f3a';
  const [paused, setPaused] = useState(false), [ready, setReady] = useState(false);
  const ref = useRef();
  const reduce = (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches) || localStorage.getItem('uc_reduce_motion') === '1';
  useEffect(() => { if (reduce && ref.current) { ref.current.pause(); setPaused(true); } }, [ready]);
  return (
    <div class={`login-bg ${preview ? 'is-preview' : ''}`} style={{ background: color }}>
      {mode === 'image' && urls.login_bg && <img class="login-bg-media" src={urls.login_bg} {...bgSrc(urls.login_bg)} alt="" decoding="async" />}
      {mode === 'video' && urls.login_video && <>
        <video ref={ref} class={`login-bg-media ${ready ? 'ready' : ''}`} src={urls.login_video} autoPlay={!reduce} muted loop playsInline preload="metadata" onCanPlay={() => setReady(true)} />
        {!preview && <button class="bg-pause" onClick={() => { const v = ref.current; if (!v) return; if (v.paused) { v.play(); setPaused(false); } else { v.pause(); setPaused(true); } }} aria-label={paused ? 'Воспроизвести фон' : 'Пауза фона'}>
          <Icon name={paused ? 'play' : 'pause'} size={18} /><span>{paused ? 'Фон' : 'Пауза'}</span></button>}
      </>}
      {mode !== 'color' && <div class="login-bg-dim" />}
    </div>
  );
}

export const ABOUT_DEFAULT = { title: 'Что это за сайт?', button: 'Что это за сайт?', pos: 'bottom', text: 'Личный кабинет помогает сотрудникам и волонтёрам готовиться к работе. Здесь можно изучать материалы своего направления, повторять пройденное и проверять знания. После входа вы увидите разделы, к которым вам открыл доступ администратор.' };

function Shell({ children }) {
  const { settings } = useApp();
  const site = settings.site || {};
  const about = { ...ABOUT_DEFAULT, ...(settings.home?.about || {}) };
  const [open, setOpen] = useState(false);
  const wall = wallFor(settings, 'login');
  const btn = about.enabled !== false && <button type="button" class="about-btn" onClick={() => setOpen(true)}><Icon name="info" size={16} /> {about.button || ABOUT_DEFAULT.button}</button>;
  // Надписи «Арена» и «Метрополитен» до входа не показываются (ТЗ 29.11, стр. 2): только название, форма и восстановление пароля
  return (
    <div class="login">
      {wall ? <VideoWall wall={wall} /> : <LoginBackdrop site={site} urls={settings.image_urls || {}} />}
      <div class="login-bar"><div class="login-title">{site.title || 'Личный кабинет'}</div></div>
      <div class="login-center"><div class="login-card">{about.pos === 'top' && <div class="about-wrap">{btn}</div>}{children}{about.pos !== 'top' && <div class="about-wrap">{btn}</div>}</div></div>
      <div class="login-author">{site.author_caption || AUTHOR_DEFAULT}</div>
      {open && <div class="about-pop" role="dialog" aria-modal="true" aria-label={about.title} onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
        <div class="about-box"><div class="row"><h3 style="margin:0">{about.title}</h3><div class="grow" /><button class="icon-btn" aria-label="Закрыть" onClick={() => setOpen(false)}>✕</button></div>
          <p style="white-space:pre-line">{about.text}</p><Btn onClick={() => setOpen(false)} style="width:100%">Понятно, продолжить вход</Btn></div>
      </div>}
    </div>
  );
}

export const AUTHOR_DEFAULT = 'Автор личного кабинета — Никита Зиновьев';

/** Окно «Восстановление пароля»: одно поле «Логин или телефон». Ответ сервера одинаков для любого идентификатора.
 *  При ошибке связи ввод сохраняется и можно повторить; во время отправки повторное нажатие заблокировано. */
export function ForgotModal({ onClose, initial = '' }) {
  const [v, setV] = useState(initial), [state, setState] = useState('idle'), [err, setErr] = useState(null), [touched, setTouched] = useState(false);
  const empty = !v.trim();
  const send = async (e) => {
    e?.preventDefault(); setTouched(true); if (empty || state === 'busy') return;
    setState('busy'); setErr(null);
    try { await api('/api/auth/forgot', { method: 'POST', body: { identifier: v.trim() } }); setState('done'); }
    catch (x) { setErr(x.status ? x.message : 'Нет связи с сервером. Введённые данные сохранены — нажмите «Повторить».'); setState('idle'); }
  };
  return (
    <div class="about-pop" role="dialog" aria-modal="true" aria-label="Восстановление пароля" onClick={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <form class="about-box" onSubmit={send} noValidate>
        <div class="row"><h3 style="margin:0">Восстановление пароля</h3><div class="grow" /><button type="button" class="icon-btn" aria-label="Закрыть" onClick={onClose}>✕</button></div>
        {state === 'done' ? <><div class="ok" role="status">Запрос принят</div><Btn type="button" onClick={onClose} style="width:100%">Закрыть</Btn></> : <>
          <p>Введите логин или номер телефона, указанный в профиле. Главный администратор получит запрос и проверит данные для восстановления доступа.</p>
          <Field label="Логин или телефон"><input autoFocus autoComplete="username" class={touched && empty ? 'invalid' : ''} aria-invalid={touched && empty ? 'true' : undefined} value={v} onInput={(e) => setV(e.target.value)} /></Field>
          {touched && empty && <div class="error">Заполните поле «Логин или телефон»</div>}
          {err && <div class="error">{err}</div>}
          <Btn type="submit" disabled={state === 'busy'} style="width:100%">{state === 'busy' ? 'Отправка…' : err ? 'Повторить' : 'Отправить запрос'}</Btn>
        </>}
      </form>
    </div>
  );
}

export function Login({ preview } = {}) {
  const { setUser } = useApp();
  const [f, set] = useState({ login: '', password: '' });
  const [err, setErr] = useState(null), [busy, setBusy] = useState(false), [forgot, setForgot] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); if (preview) return; setBusy(true); setErr(null);
    try {
      const r = await api('/api/auth/login', { method: 'POST', body: f });
      setToken(r.token); setUser(r.user);
      const s = r.user.sections;
      navigate(s.length === 1 ? `/${s[0]}` : '/');
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <Shell>
      <form onSubmit={submit}>
        <h2 class="c">Вход</h2>
        <Field label="Логин или телефон"><input autoComplete="username" value={f.login} onInput={(e) => set({ ...f, login: e.target.value })} required /></Field>
        <Field label="Пароль"><input type="password" autoComplete="current-password" value={f.password} onInput={(e) => set({ ...f, password: e.target.value })} required /></Field>
        {err && <div class="error">{err}</div>}
        <Btn type="submit" disabled={busy} style="width:100%">{busy ? 'Вход…' : 'Войти'}</Btn>
        <a class="login-link" href="#/forgot" onClick={(e) => { e.preventDefault(); if (!preview) setForgot(true); }}>Забыли пароль?</a>
      </form>
      {forgot && <ForgotModal initial={f.login} onClose={() => setForgot(false)} />}
    </Shell>
  );
}

// Старая ссылка #/forgot: та же форма входа с открытым окном восстановления
export function Forgot() {
  return (<><Login />{<ForgotModal onClose={() => navigate('/login')} />}</>);
}

// Старые ссылки из писем больше не работают: письма не отправляются
export function Reset() {
  return (
    <Shell>
      <div>
        <h2 class="c">Ссылка больше не работает</h2>
        <p class="muted">Восстановление по почте отключено. Оставьте запрос на странице входа — главный администратор задаст вам временный пароль.</p>
        <a class="btn btn-primary" href="#/forgot" style="width:100%">Забыли пароль?</a>
        <a class="login-link" href="#/login">← Ко входу</a>
      </div>
    </Shell>
  );
}
