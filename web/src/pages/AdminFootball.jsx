import { useState, useEffect } from 'preact/hooks';
import { api, downloadBlob } from '../api.js';
import { Icon, Header, Card, Btn, Field, Modal, useAsync, Loading, ErrorBox, Empty, Badge, StatusBadge, toast, navigate, fmtDate, toEkbInput, fromEkbInput, ROLE_FB, DIFF } from '../ui.jsx';
import { CrudTable, FormFields } from './AdminCore.jsx';
import { QuestionBuilder, FrameCoverBtn } from './AdminMetro.jsx';
import { ReportView } from './Football.jsx';
import { AdminPerm, AdminForecast, AdminNotes, Handbook, MatchMetaBtn, LoyaltyPage } from './FootballMore.jsx';

const SAMPLE = { key: 'is_sample', label: 'Пример', type: 'checkbox' };
const AUD = (mOpts, pOpts) => ({ key: 'audience', label: 'Адресаты: матчи и позиции', type: 'audience', mOpts, pOpts });
const AUD_COL = [{ label: 'Адресаты', render: (it) => <span class="small">{(it.audience || []).map((a) => `${a.match_title}: ${a.position_title}`).join('; ') || <span class="error-text">нет — черновик</span>}</span> }];
const STATUS = { key: 'status', label: 'Статус', type: 'status' };

function HandbookAdmin({ pOpts }) {
  const [pos, setPos] = useState('');
  return (<><Field label="Позиция"><select value={pos} onChange={(e) => setPos(e.target.value)}><option value="">Все позиции</option>{pOpts.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
    <Handbook pos={pos ? Number(pos) : null} key={pos} /></>);
}

export function AdminFootball({ tab = 'matches' }) {
  const matches = useAsync(() => api('/api/football/admin/matches?lite=1'), []);
  const positions = useAsync(() => api('/api/football/admin/positions?lite=1'), []);
  const mOpts = (matches.data?.items || []).map((m) => [m.id, `${m.title} (${fmtDate(m.starts_at, { dateStyle: 'short' })})`]);
  const pOpts = (positions.data?.items || []).map((p) => [p.id, p.title]);
  // T25: три раздела; адреса /admin/football/<вкладка> прежние (старые ссылки работают)
  const G = [
    { id: 'matches', title: 'Матчи для волонтёров', icon: 'stadium', color: '#1d4ed8', tabs: [['matches', 'Календарь матчей', 'Создайте матч: дата, время, команды. Затем — «Оформление»: соперник из списка, сбор, карта.'], ['positions', 'Позиции', 'Проверьте справочник позиций (вход, сектор, гейт…).'], ['assignments', 'Назначения на матч', 'Назначьте волонтёров на матч и позицию — им откроются материалы.'], ['announcements', 'Информация', 'Опубликуйте схемы, ДРО, важные сообщения для назначенных.'], ['lessons', 'Уроки', 'Уроки к матчу: текст, картинки, файлы.'], ['videos', 'Видео', 'Видео к матчу (файл или ссылка).'], ['faq', 'Вопросы и ответы', 'Частые вопросы волонтёров.'], ['questions', 'Банк вопросов', 'Вопросы для теста (автопроверка).'], ['tests', 'Тесты и отчёты', 'Соберите тест, проверьте ключи, опубликуйте; после матча — сводка и PDF.'], ['forecast', 'Таблица и прогноз', 'Таблица лиги загружается с Sports.ru сама; если нет — вставьте вручную.']] },
    { id: 'loyalty', title: 'Система лояльности', icon: 'trophy', color: '#b45309', tabs: [['loyalty', 'Правила, реестр, рейтинг', 'Откройте правила волонтёрам, отмечайте посещения, начисляйте баллы.']] },
    { id: 'leads', title: 'База данных тимлидеров', icon: 'users', color: '#047857', tabs: [['perm', 'Постоянные позиции', 'Закрепите тимлидеров и волонтёров за позициями — они будут подставляться на каждый матч.'], ['handbook', 'Справочник позиций', 'Скрипты, фото, карты, правила по позиции.'], ['notes', 'Заметки тимлидеров', 'Что учесть на следующем матче: разберите и отметьте «Учтено».']] },
  ];
  const grp = G.find((g) => g.tabs.some(([k]) => k === tab)) || G[0];
  const cur = grp.tabs.find(([k]) => k === tab) || grp.tabs[0];
  useEffect(() => { const el = document.querySelector('.tabs.steps .active'); el?.scrollIntoView?.({ block: 'nearest', inline: 'center' }); }, [tab]);
  return (
    <div class="container wide">
      <Header title="Футбол" back="/admin" />
      <div class="fb-groups">{G.map((g) => <button key={g.id} class={`fb-group ${g.id === grp.id ? 'active' : ''}`} style={{ '--sc': g.color }} onClick={() => navigate(`/admin/football/${g.tabs[0][0]}`)}><span class="fb-sec-ic"><Icon name={g.icon} size={22} /></span><b>{g.title}</b></button>)}</div>
      <div class="tabs scroll steps">{grp.tabs.map(([k, t], i) => <button key={k} class={tab === k ? 'active' : ''} onClick={() => navigate(`/admin/football/${k}`)}>{grp.tabs.length > 1 ? <span class="step-n">{i + 1}</span> : null}{t}</button>)}</div>
      <p class="fb-hint"><Icon name="bulb" size={18} /> <span>{grp.tabs.length > 1 && <b>Шаг {grp.tabs.indexOf(cur) + 1} из {grp.tabs.length}. </b>}{cur[2]}</span></p>
      {tab === 'matches' && <><CrudTable title="Матчи (время — по Екатеринбургу)" path="/api/football/admin/matches" onSaved={matches.reload} extraActions={(it) => <MatchMetaBtn match={it} onSaved={matches.reload} />}
        fields={[{ key: 'title', label: 'Название' }, { key: 'teams', label: 'Команды' }, { key: 'starts_at', label: 'Дата и время', type: 'datetime' }, { key: 'venue', label: 'Место' }, { key: 'hero_media_id', label: 'Фото Арены для главной матча', type: 'image', section: 'football' }, SAMPLE]} />
        <ImportMatches onDone={matches.reload} /></>}
      {tab === 'positions' && <CrudTable title="Справочник позиций" path="/api/football/admin/positions" onSaved={positions.reload} fields={[{ key: 'title', label: 'Позиция' }, { key: 'sort', label: 'Порядок', type: 'number' }]} />}
      {tab === 'assignments' && <Assignments mOpts={mOpts} pOpts={pOpts} />}
      {tab === 'perm' && <AdminPerm />}
      {tab === 'handbook' && <HandbookAdmin pOpts={pOpts} />}
      {tab === 'forecast' && <AdminForecast />}
      {tab === 'notes' && <AdminNotes />}
      {tab === 'loyalty' && <LoyaltyPage embedded />}
      {tab === 'announcements' && <CrudTable title="Публикации «Информация» (без адресатов — остаётся черновиком)" path="/api/football/admin/announcements" newDefaults={{ status: 'draft', media_ids: [], links: [], audience: [] }} extraCols={AUD_COL}
        fields={[{ key: 'title', label: 'Заголовок' }, AUD(mOpts, pOpts), { key: 'body', label: 'Текст', type: 'markdown' },
          { key: 'media_ids_one', label: 'Файл (схема, ДРО…)', type: 'media', section: 'football' }, { key: 'links_text', label: 'Ссылки (по одной на строку)', type: 'textarea', rows: 2 }, STATUS, SAMPLE]}
        transform={(x) => ({ ...x, media_ids: x.media_ids_one ? [...new Set([...(x.media_ids || []), x.media_ids_one])] : x.media_ids || [], links: x.links_text !== undefined ? x.links_text.split('\n').map((s) => s.trim()).filter(Boolean) : x.links })} />}
      {tab === 'lessons' && <CrudTable title="Уроки (открываются отдельной страницей)" path="/api/football/admin/lessons" newDefaults={{ status: 'published', audience: [], media_ids: [] }} extraCols={AUD_COL} loadFull
        fields={[{ key: 'title', label: 'Название' }, AUD(mOpts, pOpts), { key: 'goal', label: 'Цель' }, { key: 'body', label: 'Текст', type: 'markdown', rows: 14 }, { key: 'media_ids', label: 'Изображения к уроку', type: 'images', section: 'football' }, { key: 'video_id', label: 'Видео к уроку (id из видеотеки)', type: 'number', list: false }, STATUS, SAMPLE]} />}
      {tab === 'videos' && <CrudTable title="Видеотека футбола" path="/api/football/admin/videos" newDefaults={{ status: 'published', audience: [] }} extraCols={AUD_COL} extraActions={(it) => it.media_id ? <FrameCoverBtn video={it} path="/api/football/admin/videos" section="football" /> : null}
        fields={[{ key: 'title', label: 'Название' }, AUD(mOpts, pOpts), { key: 'topic', label: 'Тема' }, { key: 'subtopic', label: 'Подтема', list: false }, { key: 'cover_media_id', label: 'Обложка (16:9; без обложки — пиктограмма)', type: 'image', section: 'football' }, { key: 'description', label: 'Описание', type: 'textarea', rows: 3 },
          { key: 'media_id', label: 'Файл видео', type: 'media', section: 'football', accept: 'video/*' }, { key: 'external_url', label: 'или ссылка (YouTube, VK, Rutube, Яндекс)' }, STATUS, SAMPLE]} />}
      {tab === 'faq' && <CrudTable title="Вопросы и ответы" path="/api/football/admin/faq" fields={[{ key: 'question', label: 'Вопрос' }, { key: 'answer', label: 'Ответ', type: 'textarea' }, { key: 'match_id', label: 'Матч (пусто — для всех)', type: 'select', options: mOpts }, { key: 'sort', label: 'Порядок', type: 'number' }, SAMPLE]} />}
      {tab === 'questions' && <QuestionBuilder section="football" />}
      {tab === 'tests' && <Tests mOpts={mOpts} pOpts={pOpts} />}
    </div>
  );
}

function ImportMatches({ onDone }) {
  const [text, setText] = useState(''), [prev, setPrev] = useState(null);
  const run = async (dry) => { try { const r = await api('/api/football/admin/matches/import', { method: 'POST', body: { text, dry_run: dry } }); setPrev(r); if (!dry) { toast(`Импортировано: ${r.imported}`); onDone(); } } catch (e) { toast(e.message, 'err'); } };
  return (
    <Card>
      <h3>Импорт календаря списком</h3>
      <p class="muted small">Одна строка — один матч: <code>Название; Команды; ДД.ММ.ГГГГ; ЧЧ:ММ; Место</code> (время по Екатеринбургу). Можно вставить из Excel (табуляция).</p>
      <textarea rows="4" value={text} onInput={(e) => setText(e.target.value)} />
      <div class="row"><Btn kind="secondary" onClick={() => run(true)}>Предпросмотр</Btn><Btn disabled={!prev} onClick={() => run(false)}>Импортировать</Btn></div>
      {prev && <table class="table small"><tbody>{prev.rows.map((r) => <tr key={r.line}><td>{r.line}</td><td>{r.error ? <span class="error-text">{r.error}: {r.raw}</span> : `${r.title} · ${fmtDate(r.starts_at)} · ${r.venue || ''}`}</td><td>{r.duplicate && <Badge tone="orange">дубль — пропущен</Badge>}</td></tr>)}</tbody></table>}
    </Card>
  );
}

function Assignments({ mOpts, pOpts }) {
  const [match, setMatch] = useState('');
  const r = useAsync(() => api(`/api/football/admin/assignments${match ? `?match_id=${match}` : ''}`), [match]);
  const users = useAsync(() => api('/api/admin/users?lite=1'), []);
  const [edit, setEdit] = useState(null), [newUser, setNewUser] = useState(null), [shown, setShown] = useState(null);
  const save = async () => {
    try {
      let user_id = edit.user_id;
      if (newUser) { const x = await api('/api/admin/users', { method: 'POST', body: newUser }); user_id = x.id; setShown({ login: newUser.login || newUser.phone, password: x.initial_password }); users.reload(); }
      const x = await api('/api/football/admin/assignments', { method: 'POST', body: { ...edit, user_id } });
      if (x.note) toast(x.note);
      setEdit(null); setNewUser(null); r.reload();
    } catch (e) { toast(e.message, 'err'); }
  };
  return (
    <div>
      <div class="row"><select value={match} onChange={(e) => setMatch(e.target.value)}><option value="">Все матчи</option>{mOpts.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select><div class="grow" />
        <Btn onClick={() => setEdit({ role: 'volunteer', match_id: Number(match) || null })}>Назначить</Btn></div>
      {r.loading ? <Loading /> : <ErrorBox error={r.error} />}
      <div class="table-wrap"><table class="table"><thead><tr><th>ФИО</th><th>Матч</th><th>Позиция</th><th>Роль</th><th>Период (Екб)</th><th /></tr></thead>
        <tbody>{r.data?.items.map((a) => <tr key={a.id}><td>{a.full_name}</td><td>{a.match_title}</td><td>{a.position_title}</td><td>{ROLE_FB[a.role]}</td><td class="small">{fmtDate(a.starts_at)} – {fmtDate(a.ends_at)}</td>
          <td><Btn kind="ghost" onClick={() => setEdit({ ...a })}>Изменить</Btn><Btn kind="ghost" onClick={async () => { if (confirm('Снять назначение? Результаты сохранятся.')) { await api(`/api/football/admin/assignments/${a.id}`, { method: 'DELETE' }); r.reload(); } }}>✕</Btn></td></tr>)}</tbody></table></div>
      {edit && <Modal title="Назначение на матч" onClose={() => { setEdit(null); setNewUser(null); }} wide>
        {!newUser ? <Field label="Пользователь"><div class="row"><select class="grow" value={edit.user_id || ''} onChange={(e) => setEdit({ ...edit, user_id: Number(e.target.value) })}><option value="">—</option>{users.data?.users.map((u) => <option key={u.id} value={u.id}>{u.full_name} ({u.login})</option>)}</select><Btn kind="ghost" onClick={() => setNewUser({ full_name: '', phone: '', login: '', roles: [] })}>+ новый</Btn></div></Field>
          : <Card><b>Новый пользователь</b><FormFields value={newUser} onChange={setNewUser} fields={[{ key: 'full_name', label: 'ФИО' }, { key: 'phone', label: 'Телефон' }, { key: 'login', label: 'Логин (если пусто — телефон)' }]} /></Card>}
        <FormFields value={edit} onChange={setEdit} fields={[{ key: 'match_id', label: 'Матч', type: 'select', options: mOpts }, { key: 'position_id', label: 'Позиция', type: 'select', options: pOpts },
          { key: 'role', label: 'Роль', type: 'select', options: Object.entries(ROLE_FB) }, { key: 'starts_at', label: 'Начало доступа', type: 'datetime' },
          { key: 'ends_at', label: 'Окончание доступа', type: 'datetime', hint: 'Если указать только дату — доступ закроется в 23:59 по Екатеринбургу' }]} />
        <div class="row"><Btn onClick={save}>Сохранить</Btn></div>
      </Modal>}
      {shown && <Modal title="Данные для входа" onClose={() => setShown(null)}><p>Логин: <b>{shown.login}</b></p><p>Пароль: <b class="mono">{shown.password}</b></p><p class="muted small">Показывается один раз.</p></Modal>}
    </div>
  );
}

function Tests({ mOpts, pOpts }) {
  const r = useAsync(() => api('/api/football/admin/tests'), []);
  const [edit, setEdit] = useState(null), [sum, setSum] = useState(null);
  const save = async () => {
    try {
      const body = { title: edit.title, status: edit.status, is_sample: edit.is_sample, config: edit.config };
      if (edit.id) await api(`/api/football/admin/tests/${edit.id}`, { method: 'PUT', body }); else await api('/api/football/admin/tests', { method: 'POST', body });
      toast('Сохранено'); setEdit(null); r.reload();
    } catch (e) { toast(e.message, 'err'); }
  };
  const manual = async (t, action) => { try { const closes = action === 'open' ? fromEkbInput(prompt('Время закрытия (Екатеринбург), ГГГГ-ММ-ДДTЧЧ:ММ', toEkbInput(new Date(Date.now() + 3600e3).toISOString()))) : null; await api(`/api/football/admin/tests/${t.id}/manual`, { method: 'POST', body: { action, closes_at: closes } }); r.reload(); } catch (e) { toast(e.message, 'err'); } };
  const cfg = edit?.config || {};
  const setC = (patch) => setEdit({ ...edit, config: { ...cfg, ...patch } });
  return (
    <div>
      <div class="row"><h3 class="grow">Тесты</h3>{r.data?.pool && <span class="muted small">Автопроверяемых вопросов в банке: {r.data.pool.total} (лёгких {r.data.pool.easy || 0}, средних {r.data.pool.medium || 0}, сложных {r.data.pool.hard || 0})</span>}<Btn onClick={() => setEdit({ title: '', status: 'draft', config: { count: 20, pass_pct: 70, level: 'easy', difficulty: 'easy', position_ids: [] } })}>Создать тест</Btn></div>
      {r.loading ? <Loading /> : <ErrorBox error={r.error} />}
      {r.data?.items.map((t) => (
        <Card key={t.id}>
          <div class="row wrap"><b class="grow">{t.title}</b> {t.is_sample ? <Badge tone="orange">Пример</Badge> : null} <StatusBadge status={t.status} />
            <span class="muted">v{t.version || 1}</span>
            <span class={t.pool_size < (t.config.count || 20) ? 'error-text' : 'muted'}>банк: {t.pool_size}{t.pool_size < (t.config.count || 20) ? ` (не хватает ${(t.config.count || 20) - t.pool_size})` : ''}</span></div>
          <div class="muted small">{mOpts.find((m) => m[0] === t.config.match_id)?.[1]} · позиции: {(t.config.position_ids || []).map((p) => pOpts.find((x) => x[0] === p)?.[1]).join(', ')} · {t.config.count || 20} вопр. / {t.config.count || 20} мин · уровень: {DIFF[t.config.difficulty || t.config.level] || 'любой'} · порог {t.config.pass_pct}% · {t.config.manual ? 'ручной старт' : `окно ${fmtDate(t.config.opens_at)} – ${fmtDate(t.config.closes_at)}`}</div>
          <div class="row wrap">
            <Btn kind="ghost" onClick={() => setEdit(structuredClone(t))}>Изменить</Btn>
            <Btn kind="ghost" onClick={() => manual(t, 'open')}>Открыть вручную</Btn><Btn kind="ghost" onClick={() => manual(t, 'close')}>Закрыть</Btn>
            <Btn kind="secondary" onClick={async () => setSum(await api(`/api/reports/tests/${t.id}/summary`))}>Сводка</Btn>
            <Btn kind="secondary" onClick={() => downloadBlob(`/api/reports/tests/${t.id}/pdf`, `otchet-${t.id}.pdf`).catch((e) => toast(e.message, 'err'))}>PDF (все позиции)</Btn>
            {(t.config.position_ids || []).map((p) => <Btn kind="ghost" key={p} onClick={() => downloadBlob(`/api/reports/tests/${t.id}/pdf?position_id=${p}`, `otchet-${t.id}-${p}.pdf`)}>PDF {pOpts.find((x) => x[0] === p)?.[1]}</Btn>)}
          </div>
        </Card>))}
      {r.data && !r.data.items.length && <Empty>Тестов пока нет</Empty>}
      {sum && <Modal title={`Сводка: ${sum.test.title}`} onClose={() => setSum(null)} wide><ReportView s={sum} /></Modal>}
      {edit && <Modal title={edit.id ? 'Тест' : 'Новый тест'} onClose={() => setEdit(null)} wide>
        <FormFields value={edit} onChange={setEdit} fields={[{ key: 'title', label: 'Название' }, { key: 'status', label: 'Статус', type: 'select', options: [['draft', 'Черновик'], ['published', 'Опубликован'], ['closed', 'Закрыт']] }, SAMPLE]} />
        <FormFields value={cfg} onChange={(c) => setEdit({ ...edit, config: c })} fields={[{ key: 'match_id', label: 'Матч', type: 'select', options: mOpts }, { key: 'position_ids', label: 'Позиции', type: 'multiselect', options: pOpts },
          { key: 'pass_pct', label: 'Проходной порог, %', type: 'number' }]} />
        <div class="row wrap">
          <Field label="Вопросов в попытке" hint={`= ${cfg.count || 20} мин на попытку`}><input type="number" min="1" max="100" value={cfg.count ?? 20} onInput={(e) => setC({ count: Number(e.target.value) })} style="width:110px" /></Field>
          <Field label="Сложность вопросов"><select value={cfg.difficulty || ''} onChange={(e) => setC({ level: e.target.value, difficulty: e.target.value })}><option value="">Любая</option>{Object.entries(DIFF).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Оформление теста"><select value={cfg.theme || ''} onChange={(e) => setC({ theme: e.target.value })}><option value="">Как на сайте</option><option value="blue">Синий</option><option value="light">Светлый</option><option value="photo">Фотография</option></select></Field>
        </div>
        <Field label="Вес вопроса по сложности (баллы)" hint="Пусто — по баллам самого вопроса"><div class="row">{Object.entries(DIFF).map(([k, v]) => <label key={k} class="row small">{v}<input type="number" min="0" step="0.5" style="width:80px" value={cfg.weights?.[k] ?? ''} onInput={(e) => setC({ weights: { ...(cfg.weights || {}), [k]: e.target.value === '' ? undefined : Number(e.target.value) } })} /></label>)}</div></Field>
        <p class="muted small">Ключи ответов и допустимые варианты (список, диапазон, правило, регистр, пробелы, опечатки) редактируются в «Банке вопросов»; там же можно проверить ключ на примерах. В тест попадают только автопроверяемые вопросы — результат участник видит сразу. Любое изменение настроек увеличивает версию теста (она указывается в отчёте).</p>
        <Field label="Старт"><select value={cfg.manual ? 'manual' : 'auto'} onChange={(e) => setC({ manual: e.target.value === 'manual' })}><option value="auto">Автоматически по окну (Екатеринбург)</option><option value="manual">Вручную — кнопкой «Открыть»</option></select></Field>
        {!cfg.manual && <FormFields value={cfg} onChange={(c) => setEdit({ ...edit, config: c })} fields={[{ key: 'opens_at', label: 'Открытие', type: 'datetime' }, { key: 'closes_at', label: 'Закрытие', type: 'datetime' }]} />}
        <p class="muted small">Правило на границе закрытия: введённые ответы сохраняются, пустые отмечаются пропущенными. Повторная попытка: участник получает сначала вопросы, которых ещё не видел.</p>
        {edit.id && <FbKeyCheck id={edit.id} />}
        <Btn onClick={save}>Сохранить</Btn>
      </Modal>}
    </div>
  );
}

/** A49: проверка автоключей открытых ответов до публикации (публикация с ошибками ключей блокируется сервером) */
function FbKeyCheck({ id }) {
  const [r, setR] = useState(null);
  const run = async () => { try { setR(await api(`/api/football/admin/tests/${id}/keycheck`)); } catch (e) { toast(e.message, 'err'); } };
  return (<div class="keycheck"><Btn kind="secondary" onClick={run}>Проверить ключи ответов</Btn>
    {r && <div class="small">Проверено вопросов с открытым ответом: {r.checked}. {r.errors.length ? <span class="error-text">Ошибок: {r.errors.length} — публикация будет заблокирована.</span> : <span>Ошибок нет.</span>}
      {r.errors.length > 0 && <ul>{r.errors.map((e) => <li key={e} class="error-text">{e}</li>)}</ul>}
      {r.advice.length > 0 && <ul>{r.advice.map((e) => <li key={e}>{e}</li>)}</ul>}</div>}
  </div>);
}
