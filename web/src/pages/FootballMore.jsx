// Футбол, ТЗ 29.11 и «Что добавить»: карточки матчей, погода к игре, «Ваша команда», прогноз, справочник позиции,
// готовность, «Моя смена на Арене» (без связи), заметки тимлидера, лояльность, постоянные позиции, копия матча.
import { useState, useEffect } from 'preact/hooks';
import { api, mediaUrl, uploadFile } from '../api.js';
import { useApp, can } from '../app.jsx';
import { tx } from '../lib/texts.js';
/** надписи владельца (Администрирование → Надписи) */
const T = (k) => tx(window.__ucSettings, k);
import { Header, Card, Btn, Field, Modal, useAsync, Loading, ErrorBox, Empty, Badge, SampleBadge, Icon, toast, navigate, fmtDate, ROLE_FB, MediaImg, Markdown, ImagePicker } from '../ui.jsx';

const ekb = (iso, o = { dateStyle: 'medium', timeStyle: 'short' }) => (iso ? new Intl.DateTimeFormat('ru-RU', { ...o, timeZone: 'Asia/Yekaterinburg' }).format(new Date(iso)) : '—');
const split = (m) => { const t = (m.teams || m.title || '').split(/\s[—–-]\s|\svs\s/i); return [m.meta?.home || t[0] || m.title, m.meta?.away || t[1] || '']; };

/** A46: широкая цветная карточка матча (вертикально на телефоне), клик по всей карточке */
export function MatchCard({ m, href, my }) {
  const [h, a] = split(m), me = m.meta || {};
  const past = Date.parse(m.starts_at) < Date.now() - 3 * 3600e3;
  return (
    <a class={`mcard ${past ? 'past' : ''}`} href={href} style={{ '--hc': me.home_color || 'var(--accent)', '--ac': me.away_color || '#64748b', ...(me.accent ? { '--accent': me.accent } : {}) }}>
      <span class="mc-team mc-h">{me.home_logo ? <img src={me.home_logo} alt="" /> : <span class="mc-badge">{h.slice(0, 1)}</span>}<b>{h}</b></span>
      <span class="mc-mid"><span class="mc-date">{ekb(m.starts_at, { day: 'numeric', month: 'long' })}</span><span class="mc-time">{ekb(m.starts_at, { hour: '2-digit', minute: '2-digit' })}</span>
        <span class="muted small">{m.venue || 'Екатеринбург Арена'}</span>{me.tournament && <span class="muted small">{me.tournament}{me.season ? ` · ${me.season}` : ''}</span>}</span>
      <span class="mc-team mc-a">{me.away_logo ? <img src={me.away_logo} alt="" /> : <span class="mc-badge">{(a || '?').slice(0, 1)}</span>}<b>{a}</b></span>
      {(my?.length > 0 || m.is_sample || m.status === 'draft') && <span class="mc-foot">{my?.map((p) => <Badge key={p.position_id} tone={p.src === 'perm' ? 'green' : 'blue'}>{p.position} · {ROLE_FB[p.role] || p.role}{p.src === 'perm' ? ' · постоянно' : ''}</Badge>)}<SampleBadge show={m.is_sample} />{m.status === 'draft' && <Badge tone="gray">черновик</Badge>}</span>}
    </a>
  );
}

/** A61: «Материалы моей позиции» и «Все матчи» (ближайшие, архив, поиск по команде, сезон) */
export function MatchLists() {
  const r = useAsync(() => api('/api/football/x/matches'), []);
  const [tab, setTab] = useState('mine'), [q, setQ] = useState(''), [season, setSeason] = useState(''), [arch, setArch] = useState(false);
  if (r.loading) return <Loading />;
  if (r.error) return <ErrorBox error={r.error} />;
  const d = r.data;
  const list = (tab === 'mine' ? d.mine : d.all).filter((m) => (!q || `${m.title} ${m.teams || ''}`.toLowerCase().includes(q.toLowerCase())) && (!season || m.meta?.season === season));
  const now = Date.now() - 3 * 3600e3;
  const up = list.filter((m) => Date.parse(m.starts_at) >= now).sort((a, b) => a.starts_at.localeCompare(b.starts_at)), old = list.filter((m) => Date.parse(m.starts_at) < now);
  const seasons = [...new Set([...d.mine, ...d.all].map((m) => m.meta?.season).filter(Boolean))];
  const href = (m) => `#/football/match/${m.id}${m.my?.[0] ? `?pos=${m.my[0].position_id}` : ''}`;
  return (<>
    {d.lead && <div class="tabs on-bg">{[['mine', T('fb.tl.my')], ['all', T('fb.tl.all')]].map(([k, t]) => <button key={k} class={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{t}</button>)}</div>}
    {tab === 'all' && <p class="small on-bg">Список виден руководителям; материалы матча открываются по вашим правам на него.</p>}
    <div class="row wrap filters"><div class="search grow"><Icon name="search" size={18} /><input placeholder="Команда или матч" value={q} onInput={(e) => setQ(e.target.value)} /></div>
      {seasons.length > 0 && <select value={season} onChange={(e) => setSeason(e.target.value)} aria-label="Сезон"><option value="">Все сезоны</option>{seasons.map((s) => <option key={s}>{s}</option>)}</select>}</div>
    <h3 class="on-bg">Ближайшие</h3>
    {up.length ? <div class="mcards">{up.map((m) => <MatchCard key={m.id} m={m} my={m.my} href={href(m)} />)}</div> : <Empty>{tab === 'mine' ? 'Ближайших матчей по вашим позициям нет' : 'Ближайших матчей нет'}</Empty>}
    {old.length > 0 && <><button class="linklike on-bg" onClick={() => setArch(!arch)}>{arch ? 'Скрыть архив' : `Архив (${old.length})`}</button>
      {arch && <div class="mcards">{old.map((m) => <MatchCard key={m.id} m={m} my={m.my} href={href(m)} />)}</div>}</>}
  </>);
}

/** A48: погода ко времени игры и к сбору */
export function MatchWeather({ id }) {
  const r = useAsync(() => api(`/api/football/x/matches/${id}/weather`), [id]);
  const d = r.data;
  if (!d || d.hidden || r.error) return null;
  const one = (w, label, at) => {
    if (!w?.data) return <div class="mw-cell"><b>{label}</b><span class="muted small">нет данных{w?.error ? ` (${w.error})` : ''}</span></div>;
    if (w.data.beyond) return <div class="mw-cell"><b>{label}</b><span class="muted small">{T('fb.weather.beyond')} (прогноз — за 16 дней)</span></div>;
    if (w.data.past) return <div class="mw-cell"><b>{label}</b><span class="muted small">Время прошло</span></div>;
    return <div class="mw-cell"><b>{label} · {ekb(at, { hour: '2-digit', minute: '2-digit' })}</b><span class="mw-t">{Math.round(w.data.t)}°</span><span class="small">{w.data.text}, ощущается {Math.round(w.data.feels)}°, ветер {Math.round(w.data.wind)} м/с{w.data.pop != null ? `, осадки ${w.data.pop}%` : ''}</span></div>;
  };
  return (
    <Card class="match-weather"><div class="row wrap"><Icon name="cloud" /><b class="grow">Погода: {d.place}</b><span class="muted small">{d.source}{d.game?.fetched_at ? `, обновлено ${ekb(d.game.fetched_at, { hour: '2-digit', minute: '2-digit' })}` : ''}{d.game?.stale ? ' (данные устарели)' : ''}</span></div>
      <div class="mw-grid">{d.gather_at && one(d.gather, 'К сбору', d.gather_at)}{one(d.game, 'К игре', d.starts_at)}</div>
    </Card>
  );
}

/** A63: «Ваша команда» — руководитель из назначений и канал связи */
export function TeamCard({ id }) {
  const r = useAsync(() => api(`/api/football/x/matches/${id}/team`), [id]);
  if (!r.data) return null;
  const d = r.data;
  return (
    <Card class="team-card"><div class="row"><Icon name="users" /><b class="grow">{T('fb.team.title')}</b></div>
      {d.leaders.length ? d.leaders.map((l, i) => <div key={i} class="team-row"><b>{l.name}</b> <span class="muted small">{ROLE_FB[l.role] || l.role} · {l.position}</span>
        {l.contact ? <div class="small">{/^https?:|^tg:|^mailto:|^tel:/.test(l.contact) ? <a href={l.contact} target="_blank" rel="noopener">{l.contact.replace(/^https?:\/\//, '')}</a> : l.contact}</div> : <div class="muted small">Канал связи не указан</div>}</div>)
        : <p class="muted">{d.empty_text}</p>}
    </Card>
  );
}

/** A50–A53: прогноз */
export function Forecast({ id }) {
  const { user } = useApp();
  const r = useAsync(() => api(`/api/football/x/matches/${id}/forecast`), [id]);
  const [full, setFull] = useState(false), [open, setOpen] = useState(null);
  if (r.loading) return <Loading />;
  if (r.error) return <ErrorBox error={r.error} />;
  const d = r.data, p = d.prediction || {};
  const rows = d.table?.rows || [];
  const hl = new Set(d.table?.highlight || []);
  const shown = full ? rows : rows.filter((x, i) => i < 5 || hl.has(x.team));
  const L5 = ({ list, title }) => <div><h4>{title}</h4>{list?.length ? <ul class="last5">{list.map((m, i) => <li key={i}><span class={`res res-${m.res}`}>{m.res}</span> {m.score} · {m.opponent} <span class="muted small">({m.venue}, {m.date}{m.tournament ? `, ${m.tournament}` : ''}{m.extra ? `, ${m.extra}` : ''})</span></li>)}</ul> : <p class="muted small">Нет данных</p>}</div>;
  return (<>
    <Card class="fc-head">
      <div class="muted small">{d.match?.tournament} · сезон {d.match?.season}{d.snapshot ? ` · предматчевый снимок ${ekb(d.taken_at)}` : ''}</div>
      <h2>Урал — {d.match?.opponent || 'соперник'}</h2>
      <div class="fc-out"><Badge tone={p.outcome === 'nodata' ? 'gray' : 'blue'}>{p.label}</Badge></div>
      {p.facts?.length > 0 && <ul class="small">{p.facts.map((f, i) => <li key={i}>{f}</li>)}</ul>}
      <p class="muted small">Прогноз по формуле владельца (веса: сезон {p.weights?.season}, последние 5 {p.weights?.last5}, дом/выезд {p.weights?.venue}; порог {p.threshold}). Это не ставка и не вероятность.</p>
      {d.error && <div class="error">{d.error}</div>}
    </Card>
    <Card>
      <div class="row wrap"><h3 class="grow">Таблица</h3><span class="muted small">{d.table?.source}{d.table?.fetched_at ? `, синхр. ${ekb(d.table.fetched_at)}` : ''}{d.table?.stale ? ' — данные устарели' : ''}</span></div>
      {d.table?.source_error && !d.table?.rows?.length && <div class="note small">Источник статистики сейчас не ответил ({d.table.source_error}). Владелец может вставить таблицу вручную в «Футбол → Прогноз».</div>}
      {d.table?.partial && <p class="muted small">Бесплатный источник отдаёт только верх таблицы. Полную таблицу владелец может вставить в «Футбол → Прогноз».</p>}
      <div class="fc-table">{shown.map((x) => (
        <div key={x.team} class={`fc-row ${hl.has(x.team) ? 'hl' : ''}`} onClick={() => setOpen(open === x.team ? null : x.team)}>
          <span class="fc-rank">{x.rank}</span><span class="grow">{x.team}</span><b>{x.points}</b>
          {open === x.team && <span class="fc-more small">И {x.played} · В {x.win} · Н {x.draw} · П {x.loss} · мячи {x.gf}:{x.ga}{x.form ? ` · форма ${x.form}` : ''}</span>}
        </div>))}</div>
      {rows.length > shown.length && <Btn kind="ghost" onClick={() => setFull(true)}>Вся таблица</Btn>}
      {!d.opponent_found && <p class="muted small">Соперник не найден в таблице — проверьте сопоставление клубов в настройках прогноза.</p>}
    </Card>
    <Card class="grid2"><L5 list={d.last5?.ural} title="«Урал»: последние матчи" /><L5 list={d.last5?.opponent} title="Соперник: последние матчи" /></Card>
    {can(user, 'football.edit') && <p><a class="btn btn-ghost" href="#/admin/football/forecast">Настройки прогноза</a></p>}
  </>);
}

/** B5: готовность позиции */
export function Ready({ id, pos }) {
  const r = useAsync(() => api(`/api/football/x/matches/${id}/ready${pos ? `?position_id=${pos}` : ''}`), [id, pos]);
  const [show, setShow] = useState(null);
  if (r.loading) return <Loading />;
  if (r.error) return <ErrorBox error={r.error} />;
  const { summary: s, rows } = r.data;
  const lists = { assigned: rows, passed: rows.filter((x) => x.passed), gather: rows.filter((x) => x.gather), no_map: rows.filter((x) => !x.map) };
  const box = (k, t, v) => <button class={`ready-box ${show === k ? 'on' : ''}`} onClick={() => setShow(show === k ? null : k)}><b>{v}</b><span>{t}</span></button>;
  return (<>
    <div class="ready-grid">{box('assigned', 'назначено', s.assigned)}{box('passed', 'прошли тест (порог)', s.passed)}{box('gather', 'подтвердили сбор', s.gather)}{box('no_map', 'не открыли схему', s.no_map)}</div>
    {show && <Card><div class="list">{lists[show].map((x, i) => <div class="list-item" key={i}><span class="grow"><b>{x.name}</b><br /><span class="muted small">{x.position}</span></span>
      <span class="small">{show === 'passed' ? `тест ${ekb(x.test_at)}` : show === 'gather' ? `подтвердил ${ekb(x.gather)}` : show === 'no_map' ? (x.map_old ? 'видел прежнюю версию' : 'не открывал') : [x.passed ? 'тест ✓' : 'тест —', x.gather ? 'сбор ✓' : 'сбор —', x.map ? 'схема ✓' : 'схема —'].join(' · ')}</span></div>)}
      {!lists[show].length && <Empty>Пусто</Empty>}</div></Card>}
    <NoteForm id={id} pos={pos} />
  </>);
}

/** B7: три поля тимлидера */
function NoteForm({ id, pos }) {
  const [v, setV] = useState({ worked: '', confusion: '', change: '' }), [busy, setBusy] = useState(false);
  const send = async () => { setBusy(true); try { await api(`/api/football/x/matches/${id}/notes`, { method: 'POST', body: { ...v, position_id: pos } }); toast('Заметка сохранена — организаторы увидят её при подготовке следующего матча'); setV({ worked: '', confusion: '', change: '' }); } catch (e) { toast(e.message, 'err'); } finally { setBusy(false); } };
  return (
    <details class="card"><summary><b>{T('fb.notes')}</b></summary>
      <Field label="Что сработало"><textarea rows="2" value={v.worked} onInput={(e) => setV({ ...v, worked: e.target.value })} /></Field>
      <Field label="Что вызвало путаницу"><textarea rows="2" value={v.confusion} onInput={(e) => setV({ ...v, confusion: e.target.value })} /></Field>
      <Field label="Что изменить"><textarea rows="2" value={v.change} onInput={(e) => setV({ ...v, change: e.target.value })} /></Field>
      <Btn disabled={busy} onClick={send}>Сохранить</Btn>
    </details>
  );
}

/** B6: «Моя смена на Арене» — сохраняется для просмотра без связи (без контактов) */
export function MyShift({ id }) {
  const key = `uc_myshift_${id}`;
  const saved = (() => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } })();
  const [d, setD] = useState(null), [err, setErr] = useState(null), [off, setOff] = useState(saved);
  useEffect(() => { api(`/api/football/x/matches/${id}/myshift`).then(setD, (e) => setErr(e)); }, [id]);
  const save = async () => {
    const copy = { ...d, saved_at: new Date().toISOString() };
    // изображения тоже сохраняем (data URL), чтобы они открывались без связи
    for (const k of ['gather_photo_media_id', 'map_media_id']) if (d[k]) try { const u = await mediaUrl(d[k]); const b = await (await fetch(u)).blob(); copy[k + '_data'] = await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(b); }); } catch {}
    try { localStorage.setItem(key, JSON.stringify(copy)); setOff(copy); toast('Сохранено: откроется и без связи'); } catch { toast('Не хватает места в браузере — сохранены только тексты', 'err'); localStorage.setItem(key, JSON.stringify({ ...d, saved_at: copy.saved_at })); }
  };
  const v = d || off;
  if (!v) return err ? <ErrorBox error={err} /> : <Loading />;
  const outdated = d && off && off.version !== d.version;
  const seen = async () => { try { await api(`/api/football/x/matches/${id}/seen-map`, { method: 'POST' }); } catch {} };
  const ok = async () => { try { await api(`/api/football/x/matches/${id}/confirm-gather`, { method: 'POST' }); toast('Спасибо! Время и место сбора подтверждены'); } catch (e) { toast(e.message, 'err'); } };
  const img = (k) => (v[k + '_data'] ? <img class="q-img" src={v[k + '_data']} alt="" /> : v[k] && d ? <MediaImg id={v[k]} class="q-img" /> : null);
  return (
    <div class="myshift">
      {!d && <div class="note">Нет связи — показана сохранённая версия от {ekb(off.saved_at)}.</div>}
      {outdated && <div class="note">Есть обновление: сохранённая версия устарела. Нажмите «Сохранить для офлайн-просмотра» ещё раз.</div>}
      <Card>
        <h2>{v.match.title}</h2>
        <div class="kv"><span>Игра: <b>{ekb(v.match.starts_at)}</b></span>{v.position && <span>Позиция: <b>{v.position}</b></span>}{v.role && <span>Роль: <b>{ROLE_FB[v.role] || v.role}</b></span>}</div>
        <div class="kv"><span>Сбор: <b>{v.gather_at ? ekb(v.gather_at) : 'время уточняется'}</b></span><span>Место: <b>{v.gather_place || 'уточняется'}</b></span></div>
        {v.leader && <div>Руководитель: <b>{v.leader}</b></div>}
        {v.note && <p style="white-space:pre-line">{v.note}</p>}
        {img('gather_photo_media_id')}
        {v.map_media_id && <details onToggle={(e) => e.target.open && seen()}><summary>Схема / карта (версия {v.map_version})</summary>{img('map_media_id')}</details>}
        <div class="muted small">Версия {v.version} · сформировано {ekb(v.generated_at)}</div>
        <div class="row wrap">{d && <Btn kind="secondary" onClick={save}><Icon name="download" size={18} /> {T('fb.offline.save')}</Btn>}{d && <Btn onClick={ok}>Время и место сбора подтверждаю</Btn>}</div>
      </Card>
    </div>
  );
}

/** A68–A70: справочник позиции (скрипты, фото, карты, правила, обучение, частые вопросы, свои вкладки) */
const HB_TABS = [['scripts', 'Скрипты'], ['photos', 'Фото'], ['maps', 'Карты'], ['rules', 'Правила'], ['learn', 'Обучение'], ['faq', 'Частые вопросы']];
export function Handbook({ matchId, pos }) {
  const [edit, setEdit] = useState(false);
  const r = useAsync(() => api(`/api/football/x/handbook?${pos ? `position_id=${pos}&` : ''}${matchId ? `match_id=${matchId}&` : ''}${edit ? 'edit=1' : ''}`), [matchId, pos, edit]);
  const [tab, setTab] = useState('scripts'), [q, setQ] = useState(''), [form, setForm] = useState(null);
  if (r.loading) return <Loading />;
  if (r.error) return <ErrorBox error={r.error} />;
  const tabs = [...HB_TABS, ...((r.data.tabs || []).map((t) => [t.key, t.title]))];
  const items = r.data.items.filter((i) => i.tab === tab && (!q || `${i.title} ${i.situation || ''} ${i.body || ''}`.toLowerCase().includes(q.toLowerCase())));
  const folders = [...new Set(items.map((i) => i.folder || ''))];
  const copy = async (t) => { try { await navigator.clipboard.writeText(t); toast('Скопировано'); } catch { toast('Не удалось скопировать', 'err'); } };
  return (<>
    <div class="tabs scroll">{tabs.map(([k, t]) => <button key={k} class={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{t}</button>)}</div>
    <div class="row wrap"><div class="search grow"><Icon name="search" size={18} /><input placeholder="Поиск по справочнику" value={q} onInput={(e) => setQ(e.target.value)} /></div>
      {r.data.can_edit && <><label class="row"><input type="checkbox" checked={edit} onChange={(e) => setEdit(e.target.checked)} /> редактировать</label>{edit && <Btn onClick={() => setForm({ tab, title: '', status: 'draft', position_id: pos || null, match_id: null, media_ids: [], variants: [], roles: [] })}>+ Добавить</Btn>}</>}</div>
    {!items.length && <Empty>В этой вкладке пока пусто</Empty>}
    {folders.map((f) => (<div key={f}>{f && <h4><Icon name="folder" size={16} /> {f}</h4>}
      {items.filter((i) => (i.folder || '') === f).map((i) => (
        <Card key={i.id} class="hb-item">
          <div class="row wrap"><b class="grow">{i.title}</b>{i.match_id && <Badge tone="orange">на этот матч</Badge>}{i.status !== 'published' && <Badge tone="gray">{i.status === 'draft' ? 'черновик' : 'скрыто'}</Badge>}{edit && <Btn kind="ghost" onClick={() => setForm({ ...i })}>Изменить</Btn>}</div>
          {i.situation && <div class="muted small">Ситуация: {i.situation}</div>}
          {i.body && <><div class="hb-body">{i.body}</div>{tab === 'scripts' && <Btn kind="secondary" onClick={() => copy(i.body)}><Icon name="copy" size={16} /> Скопировать</Btn>}</>}
          {i.variants?.length > 0 && <div class="hb-vars">{i.variants.map((v, k) => v.media_id ? <figure key={k}><MediaImg id={v.media_id} class="q-img" />{v.caption && <figcaption>{v.caption}</figcaption>}<Btn kind="ghost" onClick={async () => { const u = await mediaUrl(v.media_id); window.open(u + (u.includes('?') ? '&' : '?') + 'download=1'); }}>Скачать оригинал</Btn></figure>
            : <details key={k}><summary>{v.title || `Вариант ${k + 1}`}</summary><div class="hb-body">{v.body}</div>{tab === 'scripts' && <Btn kind="ghost" onClick={() => copy(v.body)}>Скопировать</Btn>}</details>)}</div>}
          {i.media_ids?.map((m) => <figure key={m}><MediaImg id={m} class="q-img zoomable" /><Btn kind="ghost" onClick={async () => { const u = await mediaUrl(m); window.open(u + (u.includes('?') ? '&' : '?') + 'download=1'); }}>Скачать</Btn></figure>)}
          {i.comment && <div class="muted small">Внутренний комментарий: {i.comment}</div>}
        </Card>))}</div>))}
    {form && <HbForm item={form} onClose={() => setForm(null)} onSaved={() => { setForm(null); r.reload(); }} tabs={tabs} />}
  </>);
}
function HbForm({ item, onClose, onSaved, tabs }) {
  const [v, setV] = useState(item), [up, setUp] = useState([]);
  const set = (p) => setV({ ...v, ...p });
  const save = async () => { try { if (v.id) await api(`/api/football/x/handbook/${v.id}`, { method: 'PUT', body: v }); else await api('/api/football/x/handbook', { method: 'POST', body: v }); toast('Сохранено'); onSaved(); } catch (e) { toast(e.message, 'err'); } };
  const del = async () => { if (!confirm('Удалить материал?')) return; await api(`/api/football/x/handbook/${v.id}`, { method: 'DELETE' }); onSaved(); };
  // мультизагрузка: статус каждого файла и повтор
  const files = async (list) => {
    const st = [...list].map((f) => ({ f, name: f.name, s: 'ждёт' })); setUp(st);
    const ids = [...(v.variants || [])];
    for (const x of st) { x.s = 'загрузка'; setUp([...st]); try { const m = await uploadFile(x.f, { section: 'football', visibility: 'private' }); ids.push({ media_id: m.id, caption: x.name.replace(/\.[^.]+$/, '') }); x.s = 'готово'; } catch (e) { x.s = 'ошибка: ' + e.message; } setUp([...st]); }
    setV((cur) => ({ ...cur, variants: ids }));
  };
  return (
    <Modal title={v.id ? 'Материал справочника' : 'Новый материал'} onClose={onClose} wide>
      <div class="row wrap"><Field label="Вкладка"><select value={v.tab} onChange={(e) => set({ tab: e.target.value })}>{tabs.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Field>
        <Field label="Папка / альбом"><input value={v.folder || ''} onInput={(e) => set({ folder: e.target.value })} /></Field>
        <Field label="Статус"><select value={v.status} onChange={(e) => set({ status: e.target.value })}><option value="draft">Черновик</option><option value="published">Опубликован</option><option value="unpublished">Скрыт</option></select></Field></div>
      <Field label="Название"><input value={v.title} onInput={(e) => set({ title: e.target.value })} /></Field>
      <Field label="Ситуация"><input value={v.situation || ''} onInput={(e) => set({ situation: e.target.value })} /></Field>
      <Field label="Текст (копируется как есть: эмодзи, абзацы, ссылки)"><textarea rows="6" value={v.body || ''} onInput={(e) => set({ body: e.target.value })} /></Field>
      <Field label="Внутренний комментарий (не копируется, виден редакторам)"><input value={v.comment || ''} onInput={(e) => set({ comment: e.target.value })} /></Field>
      <Field label="Кому видно (пусто — только организаторам)"><div class="checks">{['volunteer', 'teamlead', 'supervisor', 'manager'].map((r) => <label key={r}><input type="checkbox" checked={(v.roles || []).includes(r)} onChange={(e) => set({ roles: e.target.checked ? [...(v.roles || []), r] : v.roles.filter((x) => x !== r) })} /> {ROLE_FB[r]}</label>)}</div></Field>
      <Field label="Только для матча (id, для замены карты на одну игру)"><input type="number" value={v.match_id || ''} onInput={(e) => set({ match_id: Number(e.target.value) || null })} style="width:120px" /></Field>
      {v.match_id && <Field label="Заменяет общий материал (id)"><input type="number" value={v.replaces_id || ''} onInput={(e) => set({ replaces_id: Number(e.target.value) || null })} style="width:120px" /></Field>}
      <h4>Фото и варианты</h4>
      {(v.variants || []).map((x, i) => <div class="row wrap" key={i}>{x.media_id ? <MediaImg id={x.media_id} class="thumb" /> : null}
        <input class="grow" placeholder={x.media_id ? 'подпись' : 'название варианта'} value={x.media_id ? x.caption || '' : x.title || ''} onInput={(e) => set({ variants: v.variants.map((y, j) => (j === i ? (x.media_id ? { ...y, caption: e.target.value } : { ...y, title: e.target.value }) : y)) })} />
        {!x.media_id && <textarea rows="2" class="grow" value={x.body || ''} onInput={(e) => set({ variants: v.variants.map((y, j) => (j === i ? { ...y, body: e.target.value } : y)) })} />}
        <button class="icon-btn" aria-label="Выше" onClick={() => { if (!i) return; const a = [...v.variants]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set({ variants: a }); }}>↑</button>
        <button class="icon-btn" aria-label="Удалить" onClick={() => set({ variants: v.variants.filter((_, j) => j !== i) })}>✕</button></div>)}
      <div class="row wrap"><Btn kind="ghost" onClick={() => set({ variants: [...(v.variants || []), { title: '', body: '' }] })}>+ текстовый вариант</Btn>
        <label class="btn btn-secondary">+ фото (несколько)<input type="file" accept="image/*" multiple hidden onChange={(e) => files(e.target.files)} /></label></div>
      {up.length > 0 && <ul class="small">{up.map((x, i) => <li key={i}>{x.name}: {x.s}{x.s.startsWith('ошибка') && <button class="linklike" onClick={() => files([x.f])}>повторить</button>}</li>)}</ul>}
      <div class="row" style="justify-content:space-between">{v.id ? <Btn kind="ghost" onClick={del}>Удалить</Btn> : <span />}<Btn onClick={save}>Сохранить</Btn></div>
    </Modal>
  );
}

/** A71–A75: система лояльности */
export function LoyaltyPage() {
  const { user } = useApp();
  const [tab, setTab] = useState('rules');
  const reg = useAsync(() => api('/api/football/x/loyalty/registry').catch((e) => ({ denied: e.message })), []);
  const staff = reg.data && !reg.data.denied;
  return (
    <div class="container wide">
      <Header title="Система лояльности" back="/football" />
      <div class="tabs">{[['rules', 'Правила системы'], ...(staff ? [['reg', 'Баллы и посещения'], ['rating', 'Рейтинг']] : [['me', 'Мои посещения и баллы']]), ...(can(user, 'loyalty.manage') ? [['log', 'Журнал']] : [])].map(([k, t]) => <button key={k} class={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{t}</button>)}</div>
      {tab === 'rules' && <LoyRules />}
      {tab === 'reg' && staff && <LoyRegistry />}
      {tab === 'rating' && staff && <LoyRating data={reg.data} />}
      {tab === 'me' && <LoyMe />}
      {tab === 'log' && <LoyLog />}
    </div>
  );
}
function LoyRules() {
  const r = useAsync(() => api('/api/football/x/loyalty/rules'), []);
  const [v, setV] = useState(null);
  if (r.loading) return <Loading />;
  if (r.error) return <Empty>{r.error.message}</Empty>;
  const d = v || r.data;
  const save = async () => { try { await api('/api/football/x/loyalty/rules', { method: 'PUT', body: { rules: d.rules, published: d.published } }); toast('Сохранено (новая редакция)'); setV(null); r.reload(); } catch (e) { toast(e.message, 'err'); } };
  if (!r.data.can_edit) return d.rules.length ? d.rules.map((x, i) => <Card key={i}><h3>{x.title}</h3><Markdown text={x.body || ''} />{x.media_id && <MediaImg id={x.media_id} class="q-img" />}</Card>) : <Empty>Правила пока не опубликованы</Empty>;
  return (<>
    <label class="row"><input type="checkbox" checked={!!d.published} onChange={(e) => setV({ ...d, published: e.target.checked })} /> Открыть правила волонтёрам</label>
    {d.rules.map((x, i) => <Card key={i}>
      <div class="row"><input class="grow" placeholder="Пункт" value={x.title || ''} onInput={(e) => setV({ ...d, rules: d.rules.map((y, j) => (j === i ? { ...y, title: e.target.value } : y)) })} /><button class="icon-btn" aria-label="Удалить пункт" onClick={() => setV({ ...d, rules: d.rules.filter((_, j) => j !== i) })}>✕</button></div>
      <Field label="Текст (поддерживаются таблицы Markdown)"><textarea rows="4" value={x.body || ''} onInput={(e) => setV({ ...d, rules: d.rules.map((y, j) => (j === i ? { ...y, body: e.target.value } : y)) })} /></Field>
      <ImagePicker label="Картинка" section="football" value={x.media_id} onChange={(id) => setV({ ...d, rules: d.rules.map((y, j) => (j === i ? { ...y, media_id: id } : y)) })} />
    </Card>)}
    <div class="row wrap"><Btn kind="ghost" onClick={() => setV({ ...d, rules: [...d.rules, { title: '', body: '' }] })}>+ пункт</Btn><Btn onClick={save}>Сохранить</Btn></div>
    {r.data.editions?.length > 0 && <p class="muted small">Прежние редакции: {r.data.editions.map((e) => fmtDate(e.created_at)).join(', ')} (восстановление — в «Администрирование → Сайт → История настроек», ключ loyalty)</p>}
  </>);
}
function LoyRegistry() {
  const [f, setF] = useState({ season: '', from: '', to: '', position_id: '' }), [q, setQ] = useState('');
  const qs = Object.entries(f).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  const r = useAsync(() => api(`/api/football/x/loyalty/registry?${qs}`), [qs]);
  const pos = useAsync(() => api('/api/football/admin/positions?lite=1').catch(() => ({ items: [] })), []);
  const [pt, setPt] = useState(null);
  if (r.loading) return <Loading />;
  if (r.error) return <ErrorBox error={r.error} />;
  const { matches, rows } = r.data;
  const mark = async (m, u, val) => {
    let reason = '';
    if (val === 0) { reason = prompt('Причина неявки (для журнала)') || ''; if (!reason) return; }
    try { await api('/api/football/x/loyalty/mark', { method: 'PUT', body: { match_id: m.id, user_id: u.user_id, value: val, reason } }); r.reload(); } catch (e) { toast(e.message, 'err'); }
  };
  const list = rows.filter((x) => !q || x.name.toLowerCase().includes(q.toLowerCase()));
  return (<>
    <div class="row wrap filters"><div class="search grow"><Icon name="search" size={18} /><input placeholder="ФИО" value={q} onInput={(e) => setQ(e.target.value)} /></div>
      <input placeholder="Сезон" value={f.season} onInput={(e) => setF({ ...f, season: e.target.value })} style="width:110px" aria-label="Сезон" />
      <input type="date" value={f.from} onInput={(e) => setF({ ...f, from: e.target.value })} aria-label="С даты" /><input type="date" value={f.to} onInput={(e) => setF({ ...f, to: e.target.value })} aria-label="По дату" />
      <select value={f.position_id} onChange={(e) => setF({ ...f, position_id: e.target.value })} aria-label="Позиция"><option value="">Все позиции</option>{(pos.data?.items || []).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></div>
    <p class="muted small">«1» — пришёл, «0» — неявка (с причиной), «Назначен» — ещё не отмечен. Одна единица на матч. Баллы — отдельно и на посещения не влияют.</p>
    <div class="loy-scroll"><table class="table loy">
      <thead><tr><th class="sticky-col">ФИО</th>{matches.map((m) => <th key={m.id} title={m.title}>{ekb(m.starts_at, { day: '2-digit', month: '2-digit' })}</th>)}<th>Итого</th><th>Баллы</th></tr></thead>
      <tbody>{list.map((u) => <tr key={u.user_id}>
        <td class="sticky-col"><b>{u.name}</b>{u.phone && <div class="muted small"><a href={`tel:${u.phone}`}>{u.phone}</a></div>}<div class="muted small">{u.positions.join(', ')}</div></td>
        {matches.map((m) => { const c = u.cells[m.id]; return <td key={m.id} class="loy-cell">{!c ? '' : !m.past ? <span class="muted small">Назначен</span> : <select value={c.v ?? ''} onChange={(e) => mark(m, u, e.target.value === '' ? null : Number(e.target.value))} aria-label={`${u.name}, ${m.title}`} title={c.reason || ''}><option value="">Назначен</option><option value="1">1</option><option value="0">0</option></select>}</td>; })}
        <td><b>{u.total}</b></td><td><button class="linklike" onClick={() => setPt(u)}>{u.points}</button></td></tr>)}</tbody>
    </table></div>
    {pt && <PointsModal u={pt} matches={matches} onClose={() => { setPt(null); r.reload(); }} />}
  </>);
}
function PointsModal({ u, matches, onClose }) {
  const r = useAsync(() => api(`/api/football/x/loyalty/points?user_id=${u.user_id}`), [u.user_id]);
  const [v, setV] = useState({ points: '', reason: '', rule: '', match_id: '' });
  const add = async () => { try { await api('/api/football/x/loyalty/points', { method: 'POST', body: { ...v, user_id: u.user_id } }); toast('Начислено'); r.reload(); setV({ points: '', reason: '', rule: '', match_id: '' }); } catch (e) { toast(e.message, 'err'); } };
  return (
    <Modal title={`Баллы: ${u.name}`} onClose={onClose}>
      {(r.data?.items || []).map((p) => <div key={p.id} class="list-item"><b>{p.points > 0 ? '+' : ''}{p.points}</b><span class="grow">{p.reason}{p.rule ? ` (правило: ${p.rule})` : ''}<br /><span class="muted small">{fmtDate(p.at)}{p.match_title ? ` · ${p.match_title}` : ''} · {p.by_name}</span></span></div>)}
      <div class="row wrap"><input type="number" placeholder="баллы" value={v.points} onInput={(e) => setV({ ...v, points: e.target.value })} style="width:90px" aria-label="Баллы" />
        <input class="grow" placeholder="пояснение (обязательно)" value={v.reason} onInput={(e) => setV({ ...v, reason: e.target.value })} aria-label="Пояснение" />
        <input placeholder="правило" value={v.rule} onInput={(e) => setV({ ...v, rule: e.target.value })} style="width:120px" aria-label="Правило" />
        <select value={v.match_id} onChange={(e) => setV({ ...v, match_id: e.target.value })} aria-label="Матч"><option value="">без матча</option>{matches.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select>
        <Btn onClick={add}>Начислить</Btn></div>
    </Modal>
  );
}
function LoyRating({ data }) {
  const [q, setQ] = useState('');
  const rows = [...data.rows].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'ru')).filter((x) => !q || x.name.toLowerCase().includes(q.toLowerCase()));
  return (<><div class="search"><Icon name="search" size={18} /><input placeholder="ФИО" value={q} onInput={(e) => setQ(e.target.value)} /></div>
    <ol class="rating">{rows.map((u) => <li key={u.user_id}><span class="grow">{u.name}</span><b>{u.total}</b> <span class="muted small">матч. · {u.points} балл.</span></li>)}</ol></>);
}
function LoyMe() {
  const r = useAsync(() => api('/api/football/x/loyalty/me'), []);
  if (r.loading) return <Loading />;
  if (r.error) return <ErrorBox error={r.error} />;
  const d = r.data;
  return (<><Card><div class="kv"><span>Посещений: <b>{d.visits}</b></span><span>Баллов: <b>{d.points}</b></span></div></Card>
    <div class="list">{d.matches.map((m) => <div class="list-item" key={m.id}><span class="grow">{m.title}<br /><span class="muted small">{ekb(m.starts_at)}</span></span><span>{m.value === 1 ? '1' : m.value === 0 ? '0' : 'Назначен'}</span></div>)}</div>
    {d.log.length > 0 && <><h3>Баллы</h3>{d.log.map((p, i) => <div class="list-item" key={i}><b>{p.points}</b><span class="grow">{p.reason}</span><span class="muted small">{fmtDate(p.at)}</span></div>)}</>}</>);
}
function LoyLog() {
  const r = useAsync(() => api('/api/football/x/loyalty/log'), []);
  if (r.loading) return <Loading />;
  return <div class="list">{(r.data?.items || []).map((x, i) => <div class="list-item" key={i}><span class="grow"><b>{x.who}</b> — {x.kind === 'mark' ? `посещение «${x.val}»` : `баллы ${x.val}`}{x.match_title ? ` · ${x.match_title}` : ''}<br /><span class="muted small">{x.reason || 'без пояснения'}</span></span><span class="muted small">{x.by_name} · {fmtDate(x.at)}</span></div>)}</div>;
}

// ===== Администрирование: постоянные позиции, прогноз, заметки, оформление и копия матча =====
export function AdminPerm() {
  const r = useAsync(() => Promise.all([api('/api/football/x/admin/perm'), api('/api/admin/users?limit=200').catch(() => ({ items: [] })), api('/api/football/admin/positions?lite=1'), api('/api/football/admin/matches?limit=100')]), []);
  const [v, setV] = useState({ kind: 'perm', role: 'volunteer', user_id: '', position_id: '', starts_on: new Date().toISOString().slice(0, 10), ends_on: '', match_id: '', mode: 'add', contact: '' });
  if (r.loading) return <Loading />;
  if (r.error) return <ErrorBox error={r.error} />;
  const [perm, users, pos, ms] = r.data;
  const add = async () => { try { await api('/api/football/x/admin/perm', { method: 'POST', body: v }); toast('Назначение добавлено'); r.reload(); } catch (e) { toast(e.message, 'err'); } };
  const revoke = async (p) => { try { const x = await api(`/api/football/x/admin/perm/${p.id}`, { method: 'DELETE' }); toast(x.note); r.reload(); } catch (e) { toast(e.message, 'err'); } };
  const apply = async (mid) => { try { const x = await api(`/api/football/x/admin/matches/${mid}/apply-perm`, { method: 'POST' }); toast(`Добавлено назначений: ${x.added}`); } catch (e) { toast(e.message, 'err'); } };
  const today = new Date().toISOString().slice(0, 10);
  return (<>
    <Card><h3>Добавить назначение</h3>
      <div class="seg">{[['perm', 'Постоянно'], ['match', 'На матч']].map(([k, t]) => <button key={k} class={v.kind === k ? 'on' : ''} onClick={() => setV({ ...v, kind: k })}>{t}</button>)}</div>
      <div class="row wrap">
        <Field label="Пользователь"><select value={v.user_id} onChange={(e) => setV({ ...v, user_id: e.target.value })}><option value="">—</option>{(users.items || users.users || []).map((u) => <option key={u.id} value={u.id}>{u.full_name}</option>)}</select></Field>
        <Field label="Роль"><select value={v.role} onChange={(e) => setV({ ...v, role: e.target.value })}>{['volunteer', 'teamlead', 'supervisor', 'manager'].map((k) => <option key={k} value={k}>{ROLE_FB[k]}</option>)}</select></Field>
        <Field label="Позиция"><select value={v.position_id} onChange={(e) => setV({ ...v, position_id: e.target.value })}><option value="">—</option>{pos.items.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></Field>
        {v.kind === 'perm' ? <><Field label="С"><input type="date" value={v.starts_on} onInput={(e) => setV({ ...v, starts_on: e.target.value })} /></Field><Field label="По (пусто — бессрочно)"><input type="date" value={v.ends_on} onInput={(e) => setV({ ...v, ends_on: e.target.value })} /></Field></>
          : <><Field label="Матч"><select value={v.match_id} onChange={(e) => setV({ ...v, match_id: e.target.value })}><option value="">—</option>{ms.items.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select></Field>
            <Field label="На этом матче"><select value={v.mode} onChange={(e) => setV({ ...v, mode: e.target.value })}><option value="add">Дополнить постоянные</option><option value="replace">Заменить постоянные</option></select></Field></>}
        <Field label="Канал связи (для «Ваша команда»)"><input value={v.contact} onInput={(e) => setV({ ...v, contact: e.target.value })} placeholder="https://t.me/…" /></Field>
      </div>
      <Btn onClick={add}>Добавить</Btn>
    </Card>
    <Card><h3>Постоянные позиции</h3>
      <div class="list">{perm.items.map((p) => <div class={`list-item ${p.ends_on && p.ends_on < today ? 'dim' : ''}`} key={p.id}><span class="grow"><b>{p.full_name}</b> · {p.position} · {ROLE_FB[p.role]}<br /><span class="muted small">с {p.starts_on}{p.ends_on ? ` по ${p.ends_on}` : ' бессрочно'}{p.contact ? ` · ${p.contact}` : ''}</span></span>{(!p.ends_on || p.ends_on >= today) && <Btn kind="ghost" onClick={() => revoke(p)}>Отозвать</Btn>}</div>)}
        {!perm.items.length && <Empty>Постоянных позиций нет</Empty>}</div></Card>
    <Card><h3>Применить постоянные к матчу</h3><div class="list">{ms.items.filter((m) => Date.parse(m.starts_at) > Date.now()).map((m) => <div class="list-item" key={m.id}><span class="grow">{m.title} <span class="muted small">{ekb(m.starts_at)}</span></span><Btn kind="secondary" onClick={() => apply(m.id)}>Применить</Btn></div>)}</div></Card>
  </>);
}
export function AdminForecast() {
  const r = useAsync(() => api('/api/football/x/forecast/settings'), []);
  const [v, setV] = useState(null);
  useEffect(() => { if (r.data) setV({ ...r.data, map_text: Object.entries(r.data.team_map || {}).map(([a, b]) => `${a} = ${b}`).join('\n') }); }, [r.data]);
  if (!v) return <Loading />;
  const w = v.model?.weights || {};
  const setM = (p) => setV({ ...v, model: { ...v.model, ...p } });
  const save = async () => { try { const team_map = Object.fromEntries(v.map_text.split('\n').map((l) => l.split('=').map((x) => x.trim())).filter((x) => x.length === 2 && x[0] && x[1])); await api('/api/football/x/forecast/settings', { method: 'PUT', body: { ...v, team_map } }); toast('Сохранено'); } catch (e) { toast(e.message, 'err'); } };
  const refresh = async () => { try { const x = await api('/api/football/x/forecast/refresh', { method: 'POST' }); toast(x.note); } catch (e) { toast(e.message, 'err'); } };
  return (<Card>
    <h3>Источник</h3>
    <p class="muted small">TheSportsDB, бесплатный ключ (без регистрации): таблица (только верх), последние матчи. Обновление раз в 6 часов; «Обновить сейчас» сбрасывает кэш. Полная таблица — вставьте вручную ниже.</p>
    <div class="row wrap">{[['team_id', 'id «Урала»'], ['league', 'id лиги'], ['season', 'Сезон'], ['cup', 'id кубка']].map(([k, t]) => <Field key={k} label={t}><input value={v[k] || ''} onInput={(e) => setV({ ...v, [k]: e.target.value })} style="width:130px" /></Field>)}</div>
    <Field label="Сопоставление клубов (строка: «как в матче = как в источнике»)"><textarea rows="3" value={v.map_text} onInput={(e) => setV({ ...v, map_text: e.target.value })} placeholder="Шинник = Shinnik Yaroslavl" /></Field>
    <Field label="Таблица вручную (строка: место;клуб;И;В;Н;П;забито;пропущено;очки;форма)"><textarea rows="5" value={v.manual_table || ''} onInput={(e) => setV({ ...v, manual_table: e.target.value })} /></Field>
    <h3>Формула</h3>
    <div class="row wrap">{[['season', 'Вес сезона'], ['last5', 'Вес 5 матчей'], ['venue', 'Вес дом/выезд']].map(([k, t]) => <Field key={k} label={t}><input type="number" step="0.05" value={w[k]} onInput={(e) => setM({ weights: { ...w, [k]: Number(e.target.value) } })} style="width:100px" /></Field>)}
      <Field label="Порог «явного фаворита»"><input type="number" step="0.05" value={v.model.threshold} onInput={(e) => setM({ threshold: Number(e.target.value) })} style="width:100px" /></Field>
      <Field label="Преимущество хозяев"><input type="number" step="0.05" value={v.model.home_adv} onInput={(e) => setM({ home_adv: Number(e.target.value) })} style="width:100px" /></Field>
      <Field label="Мин. игр"><input type="number" value={v.model.min_games} onInput={(e) => setM({ min_games: Number(e.target.value) })} style="width:80px" /></Field></div>
    <div class="row wrap"><Btn onClick={save}>Сохранить</Btn><Btn kind="secondary" onClick={refresh}>Обновить сейчас</Btn></div>
  </Card>);
}
export function AdminNotes() {
  const r = useAsync(() => api('/api/football/x/notes'), []);
  const [cm, setCm] = useState({});
  if (r.loading) return <Loading />;
  if (r.error) return <ErrorBox error={r.error} />;
  const upd = async (n, status) => { try { await api(`/api/football/x/notes/${n.id}`, { method: 'PUT', body: { status, comment: cm[n.id] || '' } }); setCm({ ...cm, [n.id]: '' }); r.reload(); } catch (e) { toast(e.message, 'err'); } };
  const ST = { new: 'Новое', work: 'В работе', done: 'Учтено' };
  return r.data.items.length ? r.data.items.map((n) => <Card key={n.id}>
    <div class="row wrap"><Badge tone={n.status === 'new' ? 'blue' : n.status === 'work' ? 'orange' : 'green'}>{ST[n.status]}</Badge><b class="grow">{n.match_title} · {n.position || 'все позиции'}</b><span class="muted small">{n.author} · {fmtDate(n.created_at)}</span></div>
    {n.worked && <p><b>Сработало:</b> {n.worked}</p>}{n.confusion && <p><b>Путаница:</b> {n.confusion}</p>}{n.change && <p><b>Изменить:</b> {n.change}</p>}
    {n.thread.map((t, i) => <div key={i} class="small"><b>{t.by}</b> ({fmtDate(t.at)}): {t.text}</div>)}
    <div class="row wrap"><input class="grow" placeholder="Комментарий организатора" value={cm[n.id] || ''} onInput={(e) => setCm({ ...cm, [n.id]: e.target.value })} />{Object.entries(ST).map(([k, t]) => <Btn key={k} kind={n.status === k ? 'primary' : 'ghost'} onClick={() => upd(n, k)}>{t}</Btn>)}</div>
  </Card>) : <Empty>Заметок пока нет</Empty>;
}
/** Оформление матча (A47) и «Создать на основе» (B4) */
export function MatchMetaBtn({ match, onSaved }) {
  const [open, setOpen] = useState(false), [v, setV] = useState(null), [copy, setCopy] = useState(null);
  const show = () => { setV({ ...match, meta: { ...(match.meta || {}) } }); setOpen(true); };
  const m = v?.meta || {};
  const setM = (p) => setV({ ...v, meta: { ...m, ...p } });
  const save = async () => { try { await api(`/api/football/admin/matches/${match.id}`, { method: 'PUT', body: { ...v, meta: m } }); toast('Сохранено'); setOpen(false); onSaved?.(); } catch (e) { toast(e.message, 'err'); } };
  const doCopy = async () => { try { const x = await api(`/api/football/x/admin/matches/${match.id}/copy`, { method: 'POST', body: copy }); toast(x.note); setCopy(null); onSaved?.(); } catch (e) { toast(e.message, 'err'); } };
  const TILE_IDS = [['info', 'Информация'], ['lessons', 'Обучение'], ['videos', 'Видеотека'], ['tests', 'Тестирование'], ['faq', 'Вопросы и ответы'], ['forecast', 'Прогноз'], ['handbook', 'Справочник позиции'], ['myshift', 'Моя смена на Арене'], ['ready', 'Готовность'], ['results', 'Результаты']];
  return (<>
    <Btn kind="ghost" onClick={show}>Оформление</Btn>
    <Btn kind="ghost" onClick={() => setCopy({ title: match.title + ' (новый)', starts_at: '', copy: { audience: true, tests: true, faq: true, handbook: false } })}>Создать на основе</Btn>
    {open && <Modal title={`Матч: ${match.title}`} onClose={() => setOpen(false)} wide>
      <div class="row wrap">
        <Field label="Статус"><select value={v.status || 'published'} onChange={(e) => setV({ ...v, status: e.target.value })}><option value="draft">Черновик</option><option value="published">Опубликован</option></select></Field>
        <Field label="Хозяева"><input value={m.home || ''} onInput={(e) => setM({ home: e.target.value })} /></Field><Field label="Гости"><input value={m.away || ''} onInput={(e) => setM({ away: e.target.value })} /></Field>
        <Field label="Соперник (для прогноза)"><input value={m.opponent || ''} onInput={(e) => setM({ opponent: e.target.value })} /></Field>
        <Field label="Турнир"><input value={m.tournament || ''} onInput={(e) => setM({ tournament: e.target.value })} /></Field><Field label="Сезон"><input value={m.season || ''} onInput={(e) => setM({ season: e.target.value })} style="width:110px" /></Field>
        <Field label="Цвет хозяев"><input type="color" value={m.home_color || '#1d4ed8'} onInput={(e) => setM({ home_color: e.target.value })} /></Field><Field label="Цвет гостей"><input type="color" value={m.away_color || '#64748b'} onInput={(e) => setM({ away_color: e.target.value })} /></Field>
        <Field label="Эмблема хозяев (адрес)"><input value={m.home_logo || ''} onInput={(e) => setM({ home_logo: e.target.value })} /></Field><Field label="Эмблема гостей (адрес)"><input value={m.away_logo || ''} onInput={(e) => setM({ away_logo: e.target.value })} /></Field>
      </div>
      <h4>Сбор и смена</h4>
      <div class="row wrap"><Field label="Время сбора (UTC ISO или местное ГГГГ-ММ-ДДTЧЧ:ММ+05:00)"><input value={m.gather_at || ''} onInput={(e) => setM({ gather_at: e.target.value })} placeholder="2026-12-05T12:00:00+05:00" /></Field>
        <Field label="Место сбора"><input value={m.gather_place || ''} onInput={(e) => setM({ gather_place: e.target.value, gather_version: (Number(m.gather_version) || 1) + 1 })} /></Field></div>
      <Field label="Памятка смены"><textarea rows="2" value={m.shift_note || ''} onInput={(e) => setM({ shift_note: e.target.value })} /></Field>
      <div class="grid2"><ImagePicker label="Фото подхода к месту сбора" section="football" value={m.gather_photo} onChange={(id) => setM({ gather_photo: id })} />
        <ImagePicker label="Схема / карта (новая версия — повторное ознакомление)" section="football" value={m.map_media_id} onChange={(id) => setM({ map_media_id: id, map_version: (Number(m.map_version) || 1) + 1 })} /></div>
      <h4>Погода</h4>
      <div class="row wrap"><label class="row"><input type="checkbox" checked={!!m.weather_hidden} onChange={(e) => setM({ weather_hidden: e.target.checked })} /> скрыть виджет погоды</label>
        <Field label="Широта"><input value={m.lat || ''} onInput={(e) => setM({ lat: e.target.value })} style="width:100px" /></Field><Field label="Долгота"><input value={m.lon || ''} onInput={(e) => setM({ lon: e.target.value })} style="width:100px" /></Field></div>
      <h4>Плитки матча</h4>
      {TILE_IDS.map(([k, t]) => { const x = (m.tiles || {})[k] || {}; return <div class="row wrap" key={k}><label class="row" style="min-width:200px"><input type="checkbox" checked={x.hidden !== true} onChange={(e) => setM({ tiles: { ...(m.tiles || {}), [k]: { ...x, hidden: !e.target.checked } } })} /> {t}</label>
        <input placeholder="своя подпись" value={x.title || ''} onInput={(e) => setM({ tiles: { ...(m.tiles || {}), [k]: { ...x, title: e.target.value } } })} />
        <input type="number" placeholder="порядок" value={x.sort ?? ''} onInput={(e) => setM({ tiles: { ...(m.tiles || {}), [k]: { ...x, sort: e.target.value === '' ? undefined : Number(e.target.value) } } })} style="width:90px" />
        <input type="color" value={x.accent || '#1d4ed8'} onInput={(e) => setM({ tiles: { ...(m.tiles || {}), [k]: { ...x, accent: e.target.value } } })} aria-label="Акцент" /></div>; })}
      <div class="row" style="justify-content:flex-end"><Btn onClick={save}>Сохранить</Btn></div>
    </Modal>}
    {copy && <Modal title="Создать матч на основе" onClose={() => setCopy(null)}>
      <Field label="Название"><input value={copy.title} onInput={(e) => setCopy({ ...copy, title: e.target.value })} /></Field>
      <Field label="Дата и время (UTC ISO)"><input value={copy.starts_at} onInput={(e) => setCopy({ ...copy, starts_at: e.target.value })} placeholder="2026-12-12T14:00:00Z" /></Field>
      <div class="checks">{[['audience', 'Материалы (подключить те же, без копирования)'], ['tests', 'Тесты (копия черновиком)'], ['faq', 'Вопросы и ответы (копия)'], ['handbook', 'Материалы справочника этого матча (копия)']].map(([k, t]) => <label key={k}><input type="checkbox" checked={!!copy.copy[k]} onChange={(e) => setCopy({ ...copy, copy: { ...copy.copy, [k]: e.target.checked } })} /> {t}</label>)}</div>
      <p class="muted small">Новый матч создаётся черновиком. Результаты остаются у исходного. После создания проверьте карту, ссылки и время сбора.</p>
      <Btn onClick={doCopy}>Создать</Btn>
    </Modal>}
  </>);
}
