// Администрирование → Главная, вход, значок вкладки, видеообои, предпросмотр экранов, надписи, история версий.
// Изменения — черновик до нажатия «Опубликовать»; предпросмотр показывает черновик (только у владельца), всем — после публикации.
import { useEffect, useState } from 'preact/hooks';
import { api } from '../api.js';
import { useApp } from '../app.jsx';
import { Header, Card, Btn, Field, useAsync, Loading, ErrorBox, ImagePicker, FileUpload, toast, fmtDate, Icon, Badge, useMediaUrl } from '../ui.jsx';
import { HOME_DEFAULT, homeCfg } from './Home.jsx';
import { ABOUT_DEFAULT } from './Login.jsx';
import { checkVideoUrl, VIDEO_HOSTS_NOTE } from '../lib/look.jsx';
import { TEXT_KEYS } from '../lib/texts.js';

const SCREENS = [['login', 'Вход'], ['home', 'Главная'], ['metro', 'Метрополитен'], ['football', 'Футбол'], ['all', 'Все экраны (кроме тестов)']];
const WNAMES = { clock: 'Дата и время Екатеринбурга', weather: 'Погода сегодня', news: 'Новости', video: 'Видеоблок «Екатеринбург»' };
const move = (a, i, d) => { const b = [...a]; const j = i + d; if (j < 0 || j >= b.length) return b; [b[i], b[j]] = [b[j], b[i]]; return b; };

export function setDraft(key, value) { const d = JSON.parse(localStorage.getItem('uc_draft') || '{}'); if (value === undefined) delete d[key]; else d[key] = value; localStorage.setItem('uc_draft', JSON.stringify(d)); }

export function AdminSite() {
  const { settings, reloadSettings, query } = useApp();
  const full = useAsync(() => api('/api/admin/settings'), []);
  const [tab, setTab] = useState(query.tab || 'login');
  const [home, setHome] = useState(null), [fav, setFav] = useState(null), [walls, setWalls] = useState(null), [texts, setTexts] = useState(null), [busy, setBusy] = useState(false);
  const F = full.data || {};
  const H = home ?? homeCfg(F), FV = fav ?? (F.favicon || {}), WL = walls ?? (F.wallpapers?.items || []), TX = texts ?? (F.texts || {});
  const about = { ...ABOUT_DEFAULT, ...(H.about || {}) };
  const dirty = home || fav || walls || texts;
  useEffect(() => { // черновик для предпросмотра (виден только в этом браузере)
    setDraft('home', home ? H : undefined); setDraft('favicon', fav ? FV : undefined); setDraft('wallpapers', walls ? { items: WL } : undefined); setDraft('texts', texts ? TX : undefined);
  }, [home, fav, walls, texts]);
  if (full.loading) return <Loading />;
  if (full.error) return <ErrorBox error={full.error} />;
  const publish = async () => {
    setBusy(true);
    try {
      const strip = (o) => JSON.parse(JSON.stringify(o, (k, v) => (/_url$/.test(k) && k !== 'url' ? undefined : v)));
      if (home) await api('/api/admin/settings/home', { method: 'PUT', body: strip(H) });
      if (fav) await api('/api/admin/settings/favicon', { method: 'PUT', body: { ...strip(FV), version: (Number(F.favicon?.version) || 1) + 1 } });
      if (walls) await api('/api/admin/settings/wallpapers', { method: 'PUT', body: { items: WL.map((w) => { const { poster_url, ...x } = w; return x; }) } });
      if (texts) await api('/api/admin/settings/texts', { method: 'PUT', body: TX });
      localStorage.removeItem('uc_draft');
      setHome(null); setFav(null); setWalls(null); setTexts(null); await reloadSettings(); full.reload();
      toast('Опубликовано: изменения видны всем, в том числе до входа');
    } catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
  };
  const setH = (patch) => setHome({ ...H, ...patch });
  const setW = (items) => setH({ widgets: { ...H.widgets, items } });
  const TABS = [['login', 'Экран входа'], ['home', 'Главная и виджеты'], ['favicon', 'Значок вкладки'], ['walls', 'Видеообои'], ['preview', 'Предпросмотр экранов'], ['texts', 'Надписи'], ['history', 'История версий']];
  return (
    <div class="container wide">
      <Header title="Главная, вход и значок" back="/admin/design" right={<Btn onClick={publish} disabled={!dirty || busy}>{busy ? 'Публикую…' : 'Опубликовать'}</Btn>} />
      {dirty && <p class="muted small">Черновик: изменения ещё не видны пользователям. Проверьте их во вкладке «Предпросмотр экранов», затем нажмите «Опубликовать».</p>}
      <div class="tabs scroll">{TABS.map(([k, t]) => <button key={k} class={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{t}</button>)}</div>

      {tab === 'login' && <Card>
        <p class="muted small">До входа показываются только название «Учебный центр», форма входа, восстановление пароля и кнопка «Что это за сайт?». Надписей «Арена» и «Метрополитен» нет.</p>
        <label class="row"><input type="checkbox" checked={about.enabled !== false} onChange={(e) => setH({ about: { ...about, enabled: e.target.checked } })} /> Показывать кнопку «Что это за сайт?»</label>
        <Field label="Подпись кнопки"><input value={about.button} onInput={(e) => setH({ about: { ...about, button: e.target.value } })} /></Field>
        <Field label="Заголовок окна"><input value={about.title} onInput={(e) => setH({ about: { ...about, title: e.target.value } })} /></Field>
        <Field label="Текст окна"><textarea rows={5} value={about.text} onInput={(e) => setH({ about: { ...about, text: e.target.value } })} /></Field>
        <Field label="Расположение кнопки"><select value={about.pos} onChange={(e) => setH({ about: { ...about, pos: e.target.value } })}><option value="top">Над формой</option><option value="bottom">Под формой</option></select></Field>
      </Card>}

      {tab === 'home' && <>
        <Card><h3>Шапка главной</h3>
          <Field label="Название"><input value={H.title} onInput={(e) => setH({ title: e.target.value })} /></Field>
          <Field label="Подпись автора"><input value={H.creator} onInput={(e) => setH({ creator: e.target.value })} /></Field>
          <Field label="Город в нижней строке" hint="Год подставляется автоматически по местной дате Екатеринбурга"><input value={H.city} onInput={(e) => setH({ city: e.target.value })} /></Field>
          <h3>Ссылки автора</h3><p class="muted small">Пока адрес не заполнен, иконка скрыта.</p>
          {H.links.map((l, i) => <div class="tile-edit row wrap" key={l.id} style="gap:8px">
            <Icon name={l.id === 'vk' ? 'vk' : 'telegram'} />
            <input value={l.label} onInput={(e) => setH({ links: H.links.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} style="width:140px" aria-label="Подпись" />
            <input value={l.url} placeholder={l.id === 'vk' ? 'https://vk.com/…' : 'https://t.me/…'} onInput={(e) => setH({ links: H.links.map((x, j) => (j === i ? { ...x, url: e.target.value.trim() } : x)) })} style="flex:1;min-width:200px" aria-label="Адрес" />
            <label class="row"><input type="checkbox" checked={l.visible !== false} onChange={(e) => setH({ links: H.links.map((x, j) => (j === i ? { ...x, visible: e.target.checked } : x)) })} /> видна</label>
            <button class="icon-btn" aria-label="Выше" onClick={() => setH({ links: move(H.links, i, -1) })}>↑</button><button class="icon-btn" aria-label="Ниже" onClick={() => setH({ links: move(H.links, i, 1) })}>↓</button>
          </div>)}
        </Card>
        <Card><h3>Виджеты</h3>
          <Field label="Позиция"><select value={H.widgets.pos} onChange={(e) => setH({ widgets: { ...H.widgets, pos: e.target.value } })}><option value="top">Сверху</option><option value="side">Сбоку (на широком экране; на телефоне — под плитками)</option><option value="bottom">Под плитками</option></select></Field>
          {H.widgets.items.map((w, i) => <div class="tile-edit" key={w.id}>
            <div class="row wrap" style="gap:8px"><label class="row"><input type="checkbox" checked={!!w.on} onChange={(e) => setW(H.widgets.items.map((x, j) => (j === i ? { ...x, on: e.target.checked } : x)))} /> <b>{WNAMES[w.id]}</b></label><div class="grow" />
              <button class="icon-btn" aria-label="Выше" onClick={() => setW(move(H.widgets.items, i, -1))}>↑</button><button class="icon-btn" aria-label="Ниже" onClick={() => setW(move(H.widgets.items, i, 1))}>↓</button></div>
            {w.id === 'weather' && <p class="small muted">Источник — Open-Meteo (бесплатно, без ключа), обновление раз в 30 минут; при сбое показывается время последнего обновления.</p>}
            {w.id === 'news' && <NewsUrl w={w} onChange={(url) => setW(H.widgets.items.map((x, j) => (j === i ? { ...x, url } : x)))} />}
            {w.id === 'video' && <div>
              <Field label="Подпись"><input value={w.title || ''} onInput={(e) => setW(H.widgets.items.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} /></Field>
              <Field label="Ссылка на видеофайл (https://…mp4) или загрузите файл"><input value={w.media_id ? '(файл из медиатеки)' : w.url || ''} disabled={!!w.media_id} onInput={(e) => setW(H.widgets.items.map((x, j) => (j === i ? { ...x, url: e.target.value.trim() } : x)))} /></Field>
              <div class="row wrap" style="gap:8px"><FileUpload section="design" accept="video/*" label="Загрузить видео" onDone={(m) => setW(H.widgets.items.map((x, j) => (j === i ? { ...x, media_id: m.id } : x)))} />{w.media_id && <Btn kind="ghost" onClick={() => setW(H.widgets.items.map((x, j) => (j === i ? { ...x, media_id: null } : x)))}>Убрать файл</Btn>}</div>
              <ImagePicker value={w.poster_media_id} onChange={(id) => setW(H.widgets.items.map((x, j) => (j === i ? { ...x, poster_media_id: id } : x)))} label="Обложка" />
              <p class="small muted">Видео стартует только по нажатию, без звука; есть пауза.</p>
            </div>}
          </div>)}
        </Card>
      </>}

      {tab === 'favicon' && <Card>
        <p>Значок во вкладке браузера — цветная раскрытая книга (бирюзовая обложка, светлые страницы, золотистая закладка). Используется на входе и на всех страницах.</p>
        <FavPreview id={FV.media_id} />
        <ImagePicker value={FV.media_id} onChange={(id) => setFav({ ...FV, media_id: id })} label="Заменить своим изображением (SVG или PNG, квадрат)" />
        <p class="small muted">При публикации адрес значка получает новую версию (…?v=N), поэтому браузеры не покажут старую картинку из кэша. «Убрать» возвращает встроенную книгу. Встроенные файлы: favicon.svg, favicon-16.png, favicon-32.png.</p>
      </Card>}

      {tab === 'walls' && <Card>
        <p class="small muted">{VIDEO_HOSTS_NOTE} Видео занимает фон, сохраняет пропорции, без звука, по кругу; у посетителя есть пауза. При медленной сети, запрете автовоспроизведения или «Уменьшить движение» показывается обложка. На экране теста видеообои не показываются — там спокойный статический фон.</p>
        {WL.map((w, i) => <Wall key={i} w={w} onChange={(x) => setWalls(WL.map((y, j) => (j === i ? x : y)))} onDelete={() => setWalls(WL.filter((_, j) => j !== i))} />)}
        <Btn kind="secondary" onClick={() => setWalls([...WL, { screen: 'login', url: '', dim: 0.35, mobile: 'video', enabled: true, loop: true }])}>+ Добавить видеообои</Btn>
      </Card>}

      {tab === 'preview' && <ScreenPreview />}
      {tab === 'texts' && <TextsEditor value={TX} onChange={setTexts} />}
      {tab === 'history' && <History onRestored={() => { reloadSettings(); full.reload(); }} />}
    </div>
  );
}

function NewsUrl({ w, onChange }) {
  const [res, setRes] = useState(null);
  return (<div>
    <Field label="Адрес RSS/Atom-ленты" hint="Например, лента городских новостей. Заголовки обновляются раз в 6 часов, у каждой новости — дата и ссылка на оригинал."><input value={w.url || ''} placeholder="https://…/rss" onInput={(e) => onChange(e.target.value.trim())} /></Field>
    <Btn kind="secondary" onClick={async () => { setRes('…'); try { const r = await api('/api/ext/news/check?url=' + encodeURIComponent(w.url || '')); setRes(r.data ? `Найдено новостей: ${r.data.items.length}. Первая: «${r.data.items[0].title}»` : r.error); } catch (e) { setRes(e.message); } }}>Проверить ленту</Btn>
    {res && <p class="small">{res}</p>}
  </div>);
}

function FavPreview({ id }) {
  const url = useMediaUrl(id);
  const src = (id && url) || './favicon.svg';
  return (<div class="row wrap" style="gap:14px;margin:8px 0">
    {[['#ffffff', 'Светлая вкладка'], ['#202124', 'Тёмная вкладка']].map(([bg, t]) => <div key={bg} class="fav-tab" style={{ background: bg, color: bg === '#ffffff' ? '#202124' : '#e8eaed' }}><img src={src} width="16" height="16" alt="" /><span>Учебный центр</span><img src={src} width="32" height="32" alt="" /><small>{t}</small></div>)}
  </div>);
}

function Wall({ w, onChange, onDelete }) {
  const [check, setCheck] = useState(null);
  const test = () => {
    const err = checkVideoUrl(w.url); if (err) { setCheck({ err }); return; }
    setCheck({ busy: true });
    const v = document.createElement('video'); v.muted = true; v.preload = 'metadata'; v.src = w.url;
    const t = setTimeout(() => setCheck({ err: 'Видео не ответило за 10 секунд: ссылка закрыта или сервер медленный.' }), 10000);
    v.onloadedmetadata = () => { clearTimeout(t); setCheck({ ok: `Видео доступно: ${v.videoWidth}×${v.videoHeight}, ${Math.round(v.duration)} с` }); };
    v.onerror = () => { clearTimeout(t); setCheck({ err: 'Браузер не смог открыть видео: ссылка закрыта, требует входа или формат несовместим (нужен mp4/H.264 или webm).' }); };
  };
  const set = (p) => onChange({ ...w, ...p });
  return (<div class="tile-edit">
    <div class="row wrap" style="gap:8px">
      <select value={w.screen} onChange={(e) => set({ screen: e.target.value })} aria-label="Экран">{SCREENS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
      <label class="row"><input type="checkbox" checked={w.enabled !== false} onChange={(e) => set({ enabled: e.target.checked })} /> включены</label>
      <div class="grow" /><Btn kind="ghost" onClick={onDelete}>Удалить</Btn>
    </div>
    <Field label="Ссылка на видеофайл (HTTPS)"><input value={w.url || ''} placeholder="https://…/ekaterinburg.mp4" onInput={(e) => { set({ url: e.target.value.trim() }); setCheck(null); }} /></Field>
    <div class="row wrap" style="gap:8px"><Btn kind="secondary" onClick={test}>Проверить и показать</Btn><FileUpload section="design" accept="video/mp4,video/webm" label="Или загрузить файл" onDone={(m) => set({ media_id: m.id })} /></div>
    {check?.busy && <p class="small">Проверяю…</p>}{check?.err && <div class="error">{check.err}</div>}{check?.ok && <div class="ok">{check.ok}</div>}
    {check?.ok && <video src={w.url} muted autoPlay loop playsInline style="width:100%;max-width:420px;border-radius:12px;margin-top:6px" />}
    <ImagePicker value={w.poster_media_id} onChange={(id) => set({ poster_media_id: id })} label="Статическая обложка (показывается до загрузки и вместо видео)" />
    <Field label={`Затемнение: ${Math.round((w.dim ?? 0.35) * 100)}%`}><input type="range" min="0" max="0.85" step="0.05" value={w.dim ?? 0.35} onInput={(e) => set({ dim: Number(e.target.value) })} /></Field>
    <div class="row wrap" style="gap:8px">
      <Field label="На телефоне"><select value={w.mobile || 'video'} onChange={(e) => set({ mobile: e.target.value })}><option value="video">Видео</option><option value="image">Только обложка</option><option value="off">Не показывать</option></select></Field>
      <Field label="Отдельное видео для телефона (необязательно)"><input value={w.mobile_url || ''} onInput={(e) => set({ mobile_url: e.target.value.trim() })} /></Field>
    </div>
    <div class="row wrap" style="gap:8px">
      <Field label="Показывать с"><input type="date" value={w.from || ''} onInput={(e) => set({ from: e.target.value })} /></Field>
      <Field label="по"><input type="date" value={w.to || ''} onInput={(e) => set({ to: e.target.value })} /></Field>
      <label class="row"><input type="checkbox" checked={w.loop !== false} onChange={(e) => set({ loop: e.target.checked })} /> по кругу</label>
    </div>
  </div>);
}

const PREV_PATHS = [['/login?preview=1&draft=1', 'Вход'], ['/?draft=1', 'Главная'], ['/metro?draft=1', 'Метрополитен'], ['/football?draft=1', 'Футбол'], ['/admin?draft=1', 'Администрирование']];
export function ScreenPreview({ paths = PREV_PATHS }) {
  const [p, setP] = useState(paths[0][0]), [k, setK] = useState(0);
  const src = `${location.pathname}#${p}`;
  return (<Card>
    <p class="small muted">Экраны показываются с вашим черновиком (видите только вы). Для проверки под другой ролью откройте сайт в окне инкогнито под тестовым аккаунтом.</p>
    <div class="row wrap" style="gap:8px">{paths.map(([v, t]) => <button key={v} class={`btn ${p === v ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setP(v)}>{t}</button>)}<Btn kind="ghost" onClick={() => setK(k + 1)}>Обновить</Btn></div>
    <div class="screen-prev">
      <div><div class="small muted">Телефон · 390 px</div><div class="sp-phone"><iframe key={'m' + k + p} src={src} title="Телефон" /></div></div>
      <div class="sp-desk-wrap"><div class="small muted">Компьютер · 1280 px</div><div class="sp-desk"><iframe key={'d' + k + p} src={src} title="Компьютер" /></div></div>
    </div>
  </Card>);
}

function TextsEditor({ value, onChange }) {
  const [q, setQ] = useState('');
  const list = TEXT_KEYS.filter(([k, d, g]) => !q || (d + k + g).toLowerCase().includes(q.toLowerCase()));
  return (<Card>
    <p class="small muted">Надписи сайта: названия вкладок, заголовки, кнопки, подсказки и сообщения пустого состояния. Пустое поле — исходный текст.</p>
    <input type="search" placeholder="Поиск надписи" value={q} onInput={(e) => setQ(e.target.value)} style="width:100%;margin-bottom:8px" />
    {list.map(([k, d, g]) => <Field key={k} label={`${g} · ${d}`}><input value={value[k] || ''} placeholder={d} onInput={(e) => onChange({ ...value, [k]: e.target.value || undefined })} /></Field>)}
  </Card>);
}

const HIST_KEYS = [['home', 'Главная и вход'], ['site', 'Тема и шрифт'], ['tiles', 'Плитки'], ['images', 'Фоны'], ['favicon', 'Значок'], ['wallpapers', 'Видеообои'], ['texts', 'Надписи'], ['holidays', 'Праздничные темы'], ['pay', 'Правила зарплаты'], ['loyalty', 'Лояльность'], ['forecast', 'Прогноз'], ['fb_tabs', 'Вкладки справочника позиции'], ['shift_types', 'Типы операций смен'], ['work_calendar', 'Производственный календарь']];
function History({ onRestored }) {
  const [key, setKey] = useState('home');
  const h = useAsync(() => api(`/api/admin/settings/${key}/history`), [key]);
  return (<Card>
    <p class="small muted">Хранятся 10 предыдущих версий каждой настройки. Восстановление само становится новой версией — его тоже можно отменить.</p>
    <select value={key} onChange={(e) => setKey(e.target.value)}>{HIST_KEYS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
    {h.loading ? <Loading /> : h.error ? <ErrorBox error={h.error} /> : !h.data.items.length ? <p class="muted">Предыдущих версий пока нет.</p> :
      <table class="table"><thead><tr><th>Сохранено</th><th>Кем</th><th></th></tr></thead><tbody>{h.data.items.map((x) => <tr key={x.id}><td>{fmtDate(String(x.saved_at).replace(' ', 'T') + 'Z')}</td><td>{x.saved_by_name || '—'}</td><td><Btn kind="secondary" onClick={async () => { if (!confirm('Восстановить эту версию?')) return; try { await api(`/api/admin/settings/${key}/restore/${x.id}`, { method: 'POST' }); toast('Версия восстановлена'); h.reload(); onRestored(); } catch (e) { toast(e.message, 'err'); } }}>Восстановить</Btn></td></tr>)}</tbody></table>}
  </Card>);
}
