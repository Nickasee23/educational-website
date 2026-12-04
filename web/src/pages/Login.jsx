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

export const ABOUT_DEFAULT = { title: 'Что это за сайт?', button: 'Что это за сайт?', pos: 'bottom', text: 'Учебный центр помогает сотрудникам и волонтёрам готовиться к работе. Здесь можно изучать материалы своего направления, повторять пройденное и проверять знания. После входа вы увидите разделы, к которым вам открыл доступ администратор.' };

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
      <div class="login-bar"><div class="login-title">{site.title || 'Учебный центр'}</div></div>
      <div class="login-center"><div class="login-card">{about.pos === 'top' && <div class="about-wrap">{btn}</div>}{children}{about.pos !== 'top' && <div class="about-wrap">{btn}</div>}</div></div>
      <div class="login-author">{site.author_caption || 'Автор учебного центра — Никита Зиновьев'}</div>
      {open && <div class="about-pop" role="dialog" aria-modal="true" aria-label={about.title} onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
        <div class="about-box"><div class="row"><h3 style="margin:0">{about.title}</h3><div class="grow" /><button class="icon-btn" aria-label="Закрыть" onClick={() => setOpen(false)}>✕</button></div>
          <p style="white-space:pre-line">{about.text}</p><Btn onClick={() => setOpen(false)} style="width:100%">Понятно, продолжить вход</Btn></div>
      </div>}
    </div>
  );
}

export function Login({ preview } = {}) {
  const { setUser } = useApp();
  const [f, set] = useState({ login: '', password: '' });
  const [err, setErr] = useState(null), [busy, setBusy] = useState(false);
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
        <a class="login-link" href="#/forgot">Забыли пароль? Оставьте запрос главному администратору</a>
      </form>
    </Shell>
  );
}

export function Forgot() {
  const [login, setLogin] = useState(''), [msg, setMsg] = useState(null), [err, setErr] = useState(null), [busy, setBusy] = useState(false);
  return (
    <Shell>
      <form onSubmit={async (e) => { e.preventDefault(); setErr(null); setBusy(true); try { setMsg((await api('/api/auth/forgot', { method: 'POST', body: { login } })).message); } catch (x) { setErr(x.message); } finally { setBusy(false); } }}>
        <h2 class="c">Не помню пароль</h2>
        <p class="muted">Обратитесь к главному администратору: оставьте запрос. Он задаст вам временный пароль и передаст его лично (письма на почту не отправляются). При входе с временным паролем сайт попросит придумать свой.</p>
        <Field label="Ваш логин или телефон"><input value={login} onInput={(e) => setLogin(e.target.value)} required /></Field>
        {msg && <div class="ok">{msg}</div>}{err && <div class="error">{err}</div>}
        <Btn type="submit" disabled={busy || !!msg} style="width:100%">{msg ? 'Запрос отправлен' : 'Оставить запрос'}</Btn>
        <a class="login-link" href="#/login">← Ко входу</a>
      </form>
    </Shell>
  );
}

// Старые ссылки из писем больше не работают: письма не отправляются
export function Reset() {
  return (
    <Shell>
      <div>
        <h2 class="c">Ссылка больше не работает</h2>
        <p class="muted">Восстановление по почте отключено. Оставьте запрос на странице входа — главный администратор задаст вам временный пароль.</p>
        <a class="btn btn-primary" href="#/forgot" style="width:100%">Оставить запрос</a>
        <a class="login-link" href="#/login">← Ко входу</a>
      </div>
    </Shell>
  );
}
