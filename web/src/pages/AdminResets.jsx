import { useState } from 'preact/hooks';
import { api } from '../api.js';
import { useApp } from '../app.jsx';
import { Header, Card, Btn, Field, Modal, useAsync, Loading, ErrorBox, Badge, fmtDate, toast } from '../ui.jsx';

// Запросы на сброс пароля («Забыли пароль?»). Видны только главному администратору (сервер тоже это проверяет).
export function AdminPasswordRequests() {
  const { user } = useApp();
  const r = useAsync(() => (user.is_owner ? api('/api/admin/password-requests') : Promise.resolve(null)), []);
  const [dlg, setDlg] = useState(null);   // { req, password }
  const [shown, setShown] = useState(null);
  if (!user.is_owner) return <div class="container"><Header title="Запросы на сброс пароля" back="/admin" /><Card>Эта страница доступна только главному администратору.</Card></div>;
  const open = async (req) => {
    try { const g = await api('/api/admin/password-requests/generate', { method: 'POST' }); setDlg({ req, password: g.password }); } catch (e) { toast(e.message, 'err'); }
  };
  const regenerate = async () => { try { setDlg({ ...dlg, password: (await api('/api/admin/password-requests/generate', { method: 'POST' })).password }); } catch (e) { toast(e.message, 'err'); } };
  const save = async () => {
    try {
      const x = await api(`/api/admin/password-requests/${dlg.req.id}/resolve`, { method: 'POST', body: { password: dlg.password } });
      setShown({ name: x.full_name, login: x.login, password: x.initial_password }); setDlg(null); r.reload();
    } catch (e) { toast(e.message, 'err'); }
  };
  const dismiss = async (req) => {
    if (!confirm(`Отклонить запрос от «${req.full_name}»? Пароль не изменится.`)) return;
    try { await api(`/api/admin/password-requests/${req.id}/dismiss`, { method: 'POST' }); toast('Запрос отклонён'); r.reload(); } catch (e) { toast(e.message, 'err'); }
  };
  const copy = (t) => { navigator.clipboard?.writeText(t); toast('Скопировано'); };
  return (
    <div class="container">
      <Header title="Запросы на сброс пароля" back="/admin" />
      <p class="muted small">Сюда попадают запросы тех, кто нажал «Забыли пароль?». Прежде чем задать пароль, убедитесь, что просит именно этот человек. Пароль передайте лично: письма не отправляются.</p>
      {r.loading && !r.data ? <Loading /> : <ErrorBox error={r.error} />}
      {r.data && !r.data.open.length && <Card>Открытых запросов нет.</Card>}
      {r.data?.open.map((q) => (
        <Card key={q.id}>
          <div class="row wrap" style="align-items:center;gap:8px">
            <div class="grow"><b>{q.full_name}</b> <span class="muted">· логин {q.login}{q.phone ? ` · ${q.phone}` : ''}</span><div class="small muted">Запрос: {fmtDate(q.created_at)}</div></div>
            <Btn onClick={() => open(q)}>Задать временный пароль</Btn>
            <Btn kind="ghost" onClick={() => dismiss(q)}>Отклонить</Btn>
          </div>
        </Card>
      ))}
      {r.data?.recent.length > 0 && <><h3>Недавно обработанные</h3>
        <div class="table-wrap"><table class="table"><thead><tr><th>Кто</th><th>Логин</th><th>Итог</th><th>Когда</th></tr></thead>
          <tbody>{r.data.recent.map((q) => <tr key={q.id}><td>{q.full_name}</td><td>{q.login}</td><td>{q.status === 'done' ? <Badge tone="green">пароль выдан</Badge> : <Badge>отклонён</Badge>}</td><td class="small">{fmtDate(q.resolved_at)}</td></tr>)}</tbody></table></div></>}
      {dlg && (
        <Modal title={`Временный пароль для «${dlg.req.full_name}»`} onClose={() => setDlg(null)}>
          <Field label="Временный пароль" hint="Не короче 10 символов, буквы и цифры. Можно оставить предложенный или ввести свой.">
            <input class="mono" value={dlg.password} onInput={(e) => setDlg({ ...dlg, password: e.target.value })} />
          </Field>
          <p class="muted small">После сохранения человек выйдет со всех устройств, а при входе с этим паролем сайт попросит придумать свой.</p>
          <div class="row wrap"><Btn onClick={save}>Сохранить пароль</Btn><Btn kind="secondary" onClick={() => copy(dlg.password)}>Скопировать</Btn><Btn kind="ghost" onClick={regenerate}>Другой пароль</Btn></div>
        </Modal>
      )}
      {shown && <Modal title="Пароль задан" onClose={() => setShown(null)}><p>{shown.name}</p><p>Логин: <b>{shown.login}</b></p><p>Временный пароль: <b class="mono">{shown.password}</b></p>
        <p class="muted small">Пароль больше не будет показан. Передайте его человеку лично.</p>
        <Btn onClick={() => { navigator.clipboard?.writeText(`Логин: ${shown.login}\nПароль: ${shown.password}`); toast('Скопировано'); }}>Скопировать логин и пароль</Btn></Modal>}
    </div>
  );
}
