import { useState, useRef } from 'preact/hooks';
import { api, compressImage } from '../api.js';
import { useApp } from '../app.jsx';
import { navigate, Header, Card, Btn, Field, useAsync, Loading, ErrorBox, fmtDate, StatusBadge, toast, Empty, ROLE_FB, Avatar } from '../ui.jsx';
import { AppearanceButton } from '../lib/look.jsx';

const pct = (a) => (a.max_score ? Math.round((a.score / a.max_score) * 100) : null);

// Личный кабинет: человек сам заполняет личные данные. Роли, права, группы, логин и срок действия учётной записи
// здесь не меняются — это делает только администратор (сервер принимает лишь поля из белого списка).
export function Profile() {
  const [motion, setMotion] = useState(() => localStorage.getItem('uc_reduce_motion') === '1');
  const { user, setUser } = useApp();
  const hist = useAsync(() => api('/api/tests/my'), []);
  const fb = useAsync(() => (user.sections.includes('football') ? api('/api/football/my') : Promise.resolve(null)), []);
  const init = () => ({ full_name: user.full_name || '', first_name: user.first_name || '', position: user.position || '', org: user.org || '', city: user.city || '', birth_date: user.birth_date || '', about: user.about || '', email: user.email || '', phone: user.phone || '', current_password: '' });
  const [p, setP] = useState(init);
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState({ old_password: '', new_password: '', confirm: '' });
  const fileRef = useRef();
  const contactChanged = (p.email || '') !== (user.email || '') || (p.phone || '') !== (user.phone || '');
  const F = (k) => ({ value: p[k], onInput: (e) => setP({ ...p, [k]: e.target.value }) });

  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      const body = { ...p };
      if (!contactChanged) { delete body.email; delete body.phone; delete body.current_password; }
      const r = await api('/api/auth/profile', { method: 'PUT', body });
      setUser({ ...user, ...r.user }); setP({ ...p, current_password: '' });
      toast('Личные данные сохранены');
    } catch (x) { toast(x.message, 'err'); } finally { setBusy(false); }
  };
  const avatar = async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const small = await compressImage(f, { max: 512, quality: 0.82 });
      const r = await api('/api/auth/profile/avatar', { method: 'POST', raw: true, body: small, headers: { 'Content-Type': small.type || 'image/jpeg' } });
      setUser({ ...user, avatar_media_id: r.avatar_media_id }); toast('Фото профиля обновлено');
    } catch (x) { toast(x.message, 'err'); }
  };
  const dropAvatar = async () => { try { await api('/api/auth/profile/avatar', { method: 'DELETE' }); setUser({ ...user, avatar_media_id: null }); } catch (x) { toast(x.message, 'err'); } };

  return (
    <div class="container">
      <Header title="Личный кабинет" back="/" right={<AppearanceButton user={user} setUser={setUser} />} />
      <div class="profile-head card">
        <Avatar user={user} size={84} />
        <div class="grow">
          <h2 style="margin:0">{user.full_name}</h2>
          <div class="muted">{[user.position, user.org, user.city].filter(Boolean).join(' · ') || 'Расскажите о себе в форме ниже'}</div>
          <div class="row wrap" style="margin-top:8px">
            <Btn kind="secondary" onClick={() => fileRef.current.click()}>{user.avatar_media_id ? 'Сменить фото' : 'Добавить фото'}</Btn>
            {user.avatar_media_id && <Btn kind="ghost" onClick={dropAvatar}>Убрать фото</Btn>}
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={avatar} />
          </div>
        </div>
      </div>

      <div class="grid2">
        <Card>
          <h3>Личные данные</h3>
          <form onSubmit={save}>
            <Field label="ФИО"><input {...F('full_name')} required maxLength={120} autoComplete="name" /></Field>
            <Field label="Как к вам обращаться" hint="Используется в приветствии, например «Никита»"><input {...F('first_name')} maxLength={60} /></Field>
            <Field label="Кто вы" hint="Должность или роль: машинист, помощник машиниста, волонтёр, супервайзер…"><input {...F('position')} maxLength={120} /></Field>
            <Field label="Подразделение / организация"><input {...F('org')} maxLength={160} /></Field>
            <div class="grid2">
              <Field label="Город"><input {...F('city')} maxLength={80} /></Field>
              <Field label="Дата рождения"><input type="date" {...F('birth_date')} /></Field>
            </div>
            <Field label="О себе"><textarea rows={3} {...F('about')} maxLength={1500} /></Field>
            <div class="grid2">
              <Field label="E-mail" hint="Необязательно. Можно использовать для входа. Пароль восстанавливает главный администратор"><input type="email" {...F('email')} autoComplete="email" /></Field>
              <Field label="Телефон"><input type="tel" {...F('phone')} autoComplete="tel" placeholder="+7 900 000-00-00" /></Field>
            </div>
            {contactChanged && <Field label="Текущий пароль" hint="E-mail и телефон используются для входа, поэтому их смена подтверждается паролем"><input type="password" {...F('current_password')} required autoComplete="current-password" /></Field>}
            <Btn type="submit" disabled={busy}>{busy ? 'Сохранение…' : 'Сохранить'}</Btn>
          </form>
        </Card>
        <div>
          <Card>
            <h3>Учётная запись</h3>
            <p class="muted small">Эти данные меняет администратор.</p>
            <p><b>Логин:</b> {user.login}</p>
            <p><b>Доступ:</b> {user.is_owner ? 'Главный администратор' : user.roles.map((r) => r.title + (r.expires_at ? ` (до ${fmtDate(r.expires_at, { dateStyle: 'short' })})` : '')).join(', ') || '—'}</p>
            {fb.data?.assignments?.length > 0 && <><b>Назначения на матчи:</b><ul>{fb.data.assignments.map((a) => <li key={a.id}>{a.match_title} — {a.position_title}, {ROLE_FB[a.role]} ({fmtDate(a.starts_at)} – {fmtDate(a.ends_at)})</li>)}</ul></>}
          </Card>
          <Card>
            <h3>Оформление</h3>
            <label class="row"><input type="checkbox" checked={motion} onChange={(e) => { localStorage.setItem('uc_reduce_motion', e.target.checked ? '1' : '0'); setMotion(e.target.checked); dispatchEvent(new Event('uc-holiday')); }} /> Отключить анимацию (снег, видеофон входа)</label>
            <p class="muted small">Настройка действует на этом устройстве. Звук на сайте по умолчанию выключен.</p>
          </Card>
          <Card>
            <h3>Смена пароля</h3>
            <form onSubmit={async (e) => { e.preventDefault(); try { await api('/api/auth/change-password', { method: 'POST', body: pw }); toast('Пароль изменён'); setPw({ old_password: '', new_password: '', confirm: '' }); } catch (x) { toast(x.message, 'err'); } }}>
              <Field label="Старый пароль"><input type="password" autoComplete="current-password" value={pw.old_password} onInput={(e) => setPw({ ...pw, old_password: e.target.value })} required /></Field>
              <Field label="Новый пароль" hint="Не короче 10 символов, нужны и буквы, и цифры. Не используйте простые пароли вроде 12345678"><input type="password" autoComplete="new-password" value={pw.new_password} onInput={(e) => setPw({ ...pw, new_password: e.target.value })} required /></Field>
              <Field label="Подтверждение"><input type="password" autoComplete="new-password" value={pw.confirm} onInput={(e) => setPw({ ...pw, confirm: e.target.value })} required /></Field>
              <Btn type="submit">Сменить пароль</Btn>
            </form>
          </Card>
        </div>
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
