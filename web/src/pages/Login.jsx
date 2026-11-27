import { useState } from 'preact/hooks';
import { api, setToken } from '../api.js';
import { useApp } from '../app.jsx';
import { navigate, Btn, Field } from '../ui.jsx';

function Shell({ children }) {
  const { settings } = useApp();
  const bg = settings.image_urls?.login_bg;
  return (
    <div class="login" style={bg ? { backgroundImage: `url(${bg})` } : null}>
      <div class="login-bar">{settings.site?.title || 'Учебный центр'}</div>
      <div class="login-center"><div class="login-card">{children}</div></div>
    </div>
  );
}

export function Login() {
  const { setUser } = useApp();
  const [f, set] = useState({ login: '', password: '' });
  const [err, setErr] = useState(null), [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr(null);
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
        <h2>Вход</h2>
        <Field label="Логин или телефон"><input autoComplete="username" value={f.login} onInput={(e) => set({ ...f, login: e.target.value })} required /></Field>
        <Field label="Пароль"><input type="password" autoComplete="current-password" value={f.password} onInput={(e) => set({ ...f, password: e.target.value })} required /></Field>
        {err && <div class="error">{err}</div>}
        <Btn type="submit" disabled={busy} style="width:100%">{busy ? 'Вход…' : 'Войти'}</Btn>
        <a class="login-link" href="#/forgot">Забыли пароль?</a>
      </form>
    </Shell>
  );
}

export function Forgot() {
  const [login, setLogin] = useState(''), [msg, setMsg] = useState(null), [err, setErr] = useState(null);
  return (
    <Shell>
      <form onSubmit={async (e) => { e.preventDefault(); setErr(null); try { setMsg((await api('/api/auth/forgot', { method: 'POST', body: { login } })).message); } catch (x) { setErr(x.message); } }}>
        <h2>Восстановление пароля</h2>
        <p class="muted">Укажите логин, телефон или почту. Ссылка придёт на почту, привязанную к учётной записи.</p>
        <Field label="Логин, телефон или e-mail"><input value={login} onInput={(e) => setLogin(e.target.value)} required /></Field>
        {msg && <div class="ok">{msg}</div>}{err && <div class="error">{err}</div>}
        <Btn type="submit" style="width:100%">Отправить ссылку</Btn>
        <a class="login-link" href="#/login">← Ко входу</a>
      </form>
    </Shell>
  );
}

export function Reset({ token }) {
  const [f, set] = useState({ new_password: '', confirm: '' }), [err, setErr] = useState(null), [done, setDone] = useState(false);
  return (
    <Shell>
      <form onSubmit={async (e) => { e.preventDefault(); setErr(null); try { await api('/api/auth/reset', { method: 'POST', body: { token, ...f } }); setDone(true); } catch (x) { setErr(x.message); } }}>
        <h2>Новый пароль</h2>
        {done ? <><div class="ok">Пароль изменён. Теперь можно войти.</div><a class="btn btn-primary" href="#/login">Войти</a></> : <>
          <Field label="Новый пароль" hint="Не короче 8 символов"><input type="password" autoComplete="new-password" value={f.new_password} onInput={(e) => set({ ...f, new_password: e.target.value })} required /></Field>
          <Field label="Повторите пароль"><input type="password" autoComplete="new-password" value={f.confirm} onInput={(e) => set({ ...f, confirm: e.target.value })} required /></Field>
          {err && <div class="error">{err}</div>}
          <Btn type="submit" style="width:100%">Сохранить</Btn>
        </>}
      </form>
    </Shell>
  );
}
