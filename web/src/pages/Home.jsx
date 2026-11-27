import { useState } from 'preact/hooks';
import { api } from '../api.js';
import { useApp } from '../app.jsx';
import { Tiles, Bg, navigate, Header, Card, Btn, Field, useAsync, Loading, ErrorBox, fmtDate, StatusBadge, toast, Empty, ROLE_FB } from '../ui.jsx';

export function Home() {
  const { user, settings } = useApp();
  const tiles = (settings.tiles?.home || []).filter((t) => user.sections.includes(t.id));
  return (
    <div class="section-page">
      <Bg url={settings.image_urls?.home_bg} />
      <div class="container">
        <h1 class="hello">Здравствуйте, {user.full_name}!</h1>
        <p class="hello-sub">{settings.site?.subtitle}</p>
        {user.must_change_password && <Card class="warn">Вам выдан временный пароль. <a href="#/profile">Смените его в профиле</a>.</Card>}
        {tiles.length ? <Tiles tiles={tiles} onOpen={(t) => navigate('/' + t.id)} /> : <Empty>Вам пока не открыт ни один раздел. Обратитесь к администратору.</Empty>}
      </div>
    </div>
  );
}

const pct = (a) => (a.max_score ? Math.round((a.score / a.max_score) * 100) : null);

export function Profile() {
  const { user } = useApp();
  const hist = useAsync(() => api('/api/tests/my'), []);
  const fb = useAsync(() => (user.sections.includes('football') ? api('/api/football/my') : Promise.resolve(null)), []);
  const [f, set] = useState({ old_password: '', new_password: '', confirm: '' });
  return (
    <div class="container">
      <Header title="Профиль" back="/" />
      <div class="grid2">
        <Card>
          <h3>{user.full_name}</h3>
          <p class="muted">Логин: {user.login}{user.phone ? ` · ${user.phone}` : ''}{user.email ? ` · ${user.email}` : ''}</p>
          <p><b>Роли:</b> {user.is_owner ? 'Главный администратор' : user.roles.map((r) => r.title + (r.expires_at ? ` (до ${fmtDate(r.expires_at, { dateStyle: 'short' })})` : '')).join(', ') || '—'}</p>
          {fb.data?.assignments?.length > 0 && <><b>Футбольные назначения:</b><ul>{fb.data.assignments.map((a) => <li key={a.id}>{a.match_title} — {a.position_title}, {ROLE_FB[a.role]} ({fmtDate(a.starts_at)} – {fmtDate(a.ends_at)})</li>)}</ul></>}
        </Card>
        <Card>
          <h3>Смена пароля</h3>
          <form onSubmit={async (e) => { e.preventDefault(); try { await api('/api/auth/change-password', { method: 'POST', body: f }); toast('Пароль изменён'); set({ old_password: '', new_password: '', confirm: '' }); } catch (x) { toast(x.message, 'err'); } }}>
            <Field label="Старый пароль"><input type="password" value={f.old_password} onInput={(e) => set({ ...f, old_password: e.target.value })} required /></Field>
            <Field label="Новый пароль" hint="Не короче 8 символов"><input type="password" value={f.new_password} onInput={(e) => set({ ...f, new_password: e.target.value })} required /></Field>
            <Field label="Подтверждение"><input type="password" value={f.confirm} onInput={(e) => set({ ...f, confirm: e.target.value })} required /></Field>
            <Btn type="submit">Сменить пароль</Btn>
          </form>
        </Card>
      </div>
      <h2>История обучения</h2>
      {hist.loading ? <Loading /> : <ErrorBox error={hist.error} />}
      {hist.data && (hist.data.items.length ? (
        <div class="table-wrap"><table class="table">
          <thead><tr><th>Тест / билет</th><th>Дата</th><th>Результат</th><th>Статус</th></tr></thead>
          <tbody>{hist.data.items.map((a) => (
            <tr key={a.id} onClick={() => navigate(`/attempt/${a.id}`)} class="clickable">
              <td>{a.title}</td><td>{fmtDate(a.submitted_at || a.started_at)}</td>
              <td>{a.status === 'in_progress' ? '—' : `${a.score}/${a.max_score} (${pct(a)}%)`}</td><td><StatusBadge status={a.status} /></td>
            </tr>))}</tbody>
        </table></div>) : <Empty>Пока нет пройденных тестов</Empty>)}
    </div>
  );
}
