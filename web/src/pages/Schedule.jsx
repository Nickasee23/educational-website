// «Расписание» (ТЗ-2, стр. 8–10): «По станциям», «Ближайшие отправления», «Поезда на линии».
// Один набор данных версии на три экрана; один секундный таймер на страницу; опорное время сервера + монотонные часы.
import { useEffect, useState } from 'preact/hooks';
import { api } from '../api.js';
import { useApp, can } from '../app.jsx';
import { Header, Card, Btn, Field, Loading, ErrorBox, toast, useAsync } from '../ui.jsx';
import { STATIONS, TRACKS, DAY_TYPES, CAPTION, expandSchedule, ekb, hms, countdown, dayTypeOf, listFor, nextDep, hourBlocks, NIGHT_WINDOW, isTerminal, tripAt, sourceNote, trainKind } from '../lib/schedule-core.js';

// ---------- часы: опорное время сервера + performance.now(); один интервал на все подписки ----------
const clock = { base: null, subs: new Set(), timer: null };
const nowMs = () => (clock.base ? clock.base.server + (performance.now() - clock.base.perf) : Date.now());
async function syncTime() {
  try { const t0 = performance.now(); const r = await api('/api/metro/schedule/time', { raw: true }); const t1 = performance.now(); clock.base = { server: r.now + (t1 - t0) / 2, perf: t1 }; } catch { /* остаётся прежняя опора или часы устройства */ }
}
function tick() { clock.subs.forEach((f) => f()); }
function startTimer() {
  if (clock.timer || document.hidden) return;
  const align = () => { clock.timer = setTimeout(() => { tick(); align(); }, 1000 - (nowMs() % 1000) + 5); };
  align();
}
function stopTimer() { clearTimeout(clock.timer); clock.timer = null; }
function useNow() {
  const [, set] = useState(0);
  useEffect(() => {
    const f = () => set((x) => x + 1);
    clock.subs.add(f);
    if (clock.subs.size === 1) {
      syncTime().then(f); startTimer();
      clock.onVis = () => { if (document.hidden) stopTimer(); else { syncTime().then(f); startTimer(); } };
      clock.onOnline = () => syncTime().then(f);
      document.addEventListener('visibilitychange', clock.onVis); window.addEventListener('online', clock.onOnline);
    }
    return () => { clock.subs.delete(f); if (!clock.subs.size) { stopTimer(); document.removeEventListener('visibilitychange', clock.onVis); window.removeEventListener('online', clock.onOnline); } };
  }, []);
  return nowMs();
}

// ---------- данные: версия по дате, последняя проверенная копия при ошибке ----------
const LS = 'lk.sched.v1';
function useSchedule() {
  const r = useAsync(async () => {
    try { const d = await api('/api/metro/schedule'); if (d?.version) localStorage.setItem(LS, JSON.stringify(d)); expandSchedule(d?.data); return { ...d, offline: false }; }
    catch (e) { const c = localStorage.getItem(LS); if (c) { const o = JSON.parse(c); expandSchedule(o?.data); return { ...o, offline: true, error: e.message }; } throw e; }
  }, []);
  return r;
}
const fmtD = (d) => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;
const stName = (id) => STATIONS.find((s) => s.id === id)?.name || id;
const TABS = [['stations', 'По станциям'], ['board', 'Ближайшие отправления'], ['line', 'Поезда на линии']];

export function SchedulePage() {
  const { query } = useApp();
  const s = useSchedule();
  const [tab, setTab] = useState(() => query?.tab || localStorage.getItem('lk.sched.tab') || 'stations');
  const now = useNow();
  useEffect(() => { localStorage.setItem('lk.sched.tab', tab); }, [tab]);
  if (s.loading) return <Loading />;
  if (s.error && !s.data) return <div class="container"><Header title="Расписание" back="/metro" /><ErrorBox error={s.error} /><Btn onClick={s.reload}>Повторить</Btn></div>;
  const d = s.data, data = d.data, assign = d.day_types || {};
  const L = ekb(now), opNight = L.sec < NIGHT_WINDOW;
  const todayType = dayTypeOf(L.date, assign);
  return (
    <div class="container wide sched">
      <Header title="Расписание" back="/metro" />
      <div class="sched-head">
        <span class="sched-clock tnum" aria-live="off">{hms(L.sec)}</span>
        <span>{fmtD(L.date)} · Екатеринбург</span>
        <span class="sched-daytype">{DAY_TYPES[todayType]}{assign[L.date] ? ' · назначено' : ''}</span>
        {opNight && <span class="small muted">ночное окно: учитываются рейсы прошлых суток</span>}
      </div>
      <div class="sched-tabs" role="tablist">{TABS.map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} class={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t}</button>)}</div>
      {!d.version ? <Card><p>Нет опубликованного расписания.</p></Card> : <>
        {tab === 'stations' && <ByStation data={data} assign={assign} now={now} todayType={todayType} />}
        {tab === 'board' && <Board data={data} assign={assign} now={now} />}
        {tab === 'line' && <LazyLine data={data} assign={assign} now={now} config={d.config} />}
      </>}
      <p class="sched-caption">{CAPTION}</p>
      {d.version && <p class="small muted">Версия: {d.version.title} · действует с {fmtD(d.version.period_from)}{d.version.period_to ? ` по ${fmtD(d.version.period_to)}` : ''}{d.version.checked_at ? ` · сверено ${d.version.checked_at.slice(0, 10)}` : ''}{d.version.stale ? ' · срок версии истёк — показаны последние проверенные данные' : ''}{d.offline ? ' · нет связи с сервером, показана сохранённая копия' : ''}{d.next ? ` · следующая версия с ${fmtD(d.next.period_from)}` : ''}</p>}
      {d.offline && <div class="warn small">Ошибка загрузки: {d.error} <Btn kind="ghost" onClick={s.reload}>Повторить</Btn></div>}
    </div>
  );
}

// ---------- Экран 1 ----------
function ByStation({ data, assign, now, todayType }) {
  const [st, setSt] = useState(() => localStorage.getItem('lk.sched.st') || 'dinamo');
  const [track, setTrack] = useState(() => localStorage.getItem('lk.sched.tr') || 'I');
  const [dt, setDt] = useState(null); // ручной выбор не сбрасывается таймером
  useEffect(() => { localStorage.setItem('lk.sched.st', st); localStorage.setItem('lk.sched.tr', track); }, [st, track]);
  const day = dt || todayType;
  const list = listFor(data, day, track, st);
  const nx = nextDep(data, assign, now, track, st);
  const showNext = nx.status === 'next' && nx.dayType === day;
  const blocks = hourBlocks(list);
  const disputed = new Set((data.disputed || []).filter((x) => x.day === day && x.track === track && x.station === st).map((x) => x.sec));
  const curHour = showNext ? Math.floor(nx.sec / 3600) : null;
  const [open, setOpen] = useState(() => new Set()); // часы свёрнуты, пока не открыты
  useEffect(() => { setOpen(new Set()); }, [st, track, day]);
  const toggle = (h) => setOpen((o) => { const n = new Set(o); n.has(h) ? n.delete(h) : n.add(h); return n; });
  const note = sourceNote(data, day, track, st);
  return (
    <div class="sched-st">
      <nav class="sched-stlist" aria-label="Станции">{STATIONS.map((x) => <button key={x.id} class={x.id === st ? 'on' : ''} aria-current={x.id === st} onClick={() => setSt(x.id)}><i class="dot" />{x.name}</button>)}</nav>
      <div class="sched-times">
        <div class="seg">{['I', 'II'].map((k) => <button key={k} class={track === k ? 'on' : ''} onClick={() => setTrack(k)}>{TRACKS[k].title}</button>)}</div>
        <div class="seg">{Object.entries(DAY_TYPES).map(([k, t]) => <button key={k} class={day === k ? 'on' : ''} onClick={() => setDt(k)}>{t}{k === todayType ? ' · сегодня' : ''}</button>)}</div>
        <h3 class="sched-sttitle">{stName(st)} · {TRACKS[track].short}</h3>
        {isTerminal(track, st) ? <p class="sched-note">Конечная · пассажирских отправлений по этому пути нет</p>
          : !list ? <p class="sched-note">Нет подтверждённых данных для типа дня «{DAY_TYPES[day]}»</p>
          : <>
            {showNext && <div class="sched-next"><span>Ближайшее <b class="tnum">{hms(nx.sec)}</b>{nx.sec >= 86400 ? ' (+1 день)' : ''}{(() => { const t = tripAt(data, day, track, st, nx.sec); return t ? <span class="muted"> · № {t.n} · маршрут {t.r}</span> : null; })()} · через <b class="tnum">{countdown(nx.wait)}</b></span></div>}
            {note && <p class="small muted sched-src">{note}</p>}
            <div class="sched-acc-bar"><button class="link" onClick={() => setOpen(open.size ? new Set() : new Set(blocks.map((b) => b.hour)))}>{open.size ? 'Свернуть все' : 'Развернуть все'}</button></div>
            <div class="sched-hours">{blocks.map((b) => { const on = open.has(b.hour), cur = b.hour === curHour; return (<div key={b.hour} class={`sched-hour ${on ? 'open' : ''}`}>
              <button class="h" aria-expanded={on} aria-controls={'sh-' + b.hour} onClick={() => toggle(b.hour)}><span class="tnum hh">{String(b.hour % 24).padStart(2, '0')}:00{b.hour >= 24 ? <span class="plus1"> +1 день</span> : null}</span><span class="muted small">{b.items.length ? `${b.items.length} отпр.` : 'нет'}</span>{cur && <i class="cur" title="Ближайшее отправление в этом часе" />}<i class="chev" aria-hidden="true" /></button>
              {on && <div class="t" id={'sh-' + b.hour}>{b.items.length ? b.items.map((x) => { const tp = tripAt(data, day, track, st, x); return <span key={x} class={`tnum ${showNext && x === nx.sec ? 'next' : ''} ${disputed.has(x) ? 'disp' : ''}`} title={disputed.has(x) ? 'Требует сверки' : tp ? `№ ${tp.n} · маршрут ${tp.r}` : undefined}>{hms(x)}{disputed.has(x) ? <small> ?</small> : null}</span>; }) : <span class="muted">Отправлений нет</span>}</div>}</div>); })}</div>
          </>}
      </div>
    </div>
  );
}

// ---------- Экран 2 ----------
function Board({ data, assign, now }) {
  const [open, setOpen] = useState(null);
  const cell = (st, tr) => {
    const r = nextDep(data, assign, now, tr, st), key = st + tr;
    if (r.status === 'terminal') return <td class="b-term">Конечная</td>;
    if (r.status === 'nodata') return <td class="muted">Нет данных</td>;
    if (r.status === 'finished') return <td><div class="b-fin">Движение завершено</div>{r.next && <div class="small">Первый в <span class="tnum">{hms(r.next.sec)}</span></div>}</td>;
    return <td><button class="b-cell" aria-expanded={open === key} onClick={() => setOpen(open === key ? null : key)}>
      <span class="b-cd tnum">{countdown(r.wait)}</span><span class="b-lbl">{r.wait === 0 ? 'Отправление' : r.isFirst ? `Первый в ${hms(r.sec)}` : 'До отправления'}</span></button>
      {open === key && <div class="small b-det">{hms(r.sec)}{r.sec >= 86400 ? ' (+1 день)' : ''} · {TRACKS[tr].short}{(() => { const t = tripAt(data, r.dayType, tr, st, r.sec); return t ? ` · поезд № ${t.n} · маршрут ${t.r} · ${trainKind(t.p)}` : ' · маршрут: нет подтверждённых данных'; })()}</div>}</td>;
  };
  return (<div class="table-scroll sched-board"><table class="table"><thead><tr><th>Станция</th><th>I {TRACKS.I.arrow} к Ботанической</th><th>II {TRACKS.II.arrow} к Проспекту Космонавтов</th></tr></thead>
    <tbody>{STATIONS.map((s) => <tr key={s.id}><th scope="row">{s.name}</th>{cell(s.id, 'I')}{cell(s.id, 'II')}</tr>)}</tbody></table></div>);
}

// ---------- Экран 3: схема грузится только при открытии вкладки ----------
let lineMod = null;
function LazyLine(props) {
  const [M, setM] = useState(() => lineMod);
  useEffect(() => { if (!lineMod) import('./ScheduleLine.jsx').then((m) => { lineMod = m.default; setM(() => m.default); }); }, []);
  return M ? <M {...props} /> : <Loading />;
}

// ---------- Админка: версии, отчёт сверки, публикация, тип дня ----------
export function AdminSchedule() {
  const { user } = useApp();
  const r = useAsync(() => api('/api/metro/admin/schedule'), []);
  const [dt, setDt] = useState({ date: '', day_type: 'weekend', note: '' });
  if (r.loading) return <Loading />;
  if (r.error) return <div class="container"><Header title="Расписание: версии" back="/admin" /><ErrorBox error={r.error} /></div>;
  const act = async (fn, msg) => { try { await fn(); toast(msg); r.reload(); } catch (e) { toast(e.message, 'err'); } };
  const imp = async (file) => { try { const j = JSON.parse(await file.text()); const res = await api('/api/metro/admin/schedule/import', { method: 'POST', body: j }); toast(res.duplicate ? 'Такие данные уже загружены — дубликат не создан' : 'Черновик загружен'); r.reload(); } catch (e) { toast(e.message, 'err'); } };
  return (<div class="container wide"><Header title="Расписание: версии и сверка" back="/admin" />
    <Card><p class="small muted">Черновик не виден пользователям до публикации. Публикация — одной операцией; при ошибке остаётся прежняя проверенная версия.</p>
      <label class="btn btn-secondary">Загрузить черновик (JSON: title, source, period_from, period_to, data, report)<input type="file" accept="application/json" hidden onChange={(e) => e.target.files[0] && imp(e.target.files[0])} /></label></Card>
    {r.data.items.map((v) => <Card key={v.id}><div class="row wrap" style="gap:8px"><b>#{v.id} {v.title}</b><span class="badge">{v.status}</span><span class="small muted">с {v.period_from}{v.period_to ? ` по ${v.period_to}` : ''} · {Math.round(v.size / 1024)} КБ · {v.checksum}</span>
      {v.status !== 'published' && <Btn onClick={() => act(() => api(`/api/metro/admin/schedule/${v.id}/publish`, { method: 'POST' }), 'Опубликовано')}>Опубликовать</Btn>}
      {v.status === 'published' && <Btn kind="ghost" onClick={() => confirm('Снять версию с публикации?') && act(() => api(`/api/metro/admin/schedule/${v.id}/archive`, { method: 'POST' }), 'В архиве')}>В архив</Btn>}</div>
      <div class="small">Источник: {v.source || '—'}</div>
      {v.report && <details class="small"><summary>Отчёт сверки: исходных {v.report.totals?.source}, совпало {v.report.totals?.matched}, спорных {v.report.totals?.disputed}, исключено {v.report.totals?.excluded}</summary>
        <div class="table-scroll"><table class="table small"><thead><tr><th>Тип дня</th><th>Путь</th><th>Станция</th><th>Исходных</th><th>Совпало</th><th>Исключено</th><th>Спорных</th></tr></thead><tbody>{(v.report.rows || []).map((x, i) => <tr key={i}><td>{DAY_TYPES[x.day]}</td><td>{x.track}</td><td>{stName(x.station)}</td><td>{x.source}</td><td>{x.matched}</td><td>{x.excluded}</td><td>{x.disputed}</td></tr>)}</tbody></table></div>
        {v.report.coverage && <ul>{Object.entries(v.report.coverage).map(([k, t]) => <li key={k}><b>{DAY_TYPES[k] || k}:</b> {t}</li>)}</ul>}
        {(v.report.notes || []).map((n) => <div key={n}>{n}</div>)}</details>}
    </Card>)}
    <Card><h3>Электродепо Калиновское и стоянка</h3><p class="small muted">Сколько поездов стоит в депо на начало дня и сколько секунд длится стоянка на станции (по умолчанию 30). Используется на экране «Поезда на линии».</p>
      <DepotCfg value={r.data.config?.depot_start ?? 11} dwell={r.data.config?.dwell ?? 30} onSaved={r.reload} /></Card>
    <Card><h3>Тип дня движения на дату</h3><p class="small muted">Подтверждённое назначение важнее правила «пн–пт будни, сб–вс выходные». Зарплатный праздник тип графика не меняет.</p>
      <div class="row wrap" style="gap:8px;align-items:flex-end"><Field label="Дата"><input type="date" value={dt.date} onInput={(e) => setDt({ ...dt, date: e.target.value })} /></Field>
        <Field label="Тип"><select value={dt.day_type} onChange={(e) => setDt({ ...dt, day_type: e.target.value })}><option value="weekday">Будни</option><option value="weekend">Выходные</option><option value="">Снять назначение</option></select></Field>
        <Field label="Основание"><input value={dt.note} onInput={(e) => setDt({ ...dt, note: e.target.value })} /></Field>
        <Btn disabled={!dt.date} onClick={() => act(() => api('/api/metro/admin/schedule/day-type', { method: 'PUT', body: dt }), 'Сохранено')}>Сохранить</Btn></div>
      <ul class="small">{r.data.day_types.map((x) => <li key={x.date}>{x.date}: {DAY_TYPES[x.day_type]}{x.note ? ` — ${x.note}` : ''}</li>)}</ul></Card>
  </div>);
}

function DepotCfg({ value, dwell, onSaved }) {
  const [n, setN] = useState(String(value)), [w, setW] = useState(String(dwell));
  return (<div class="row wrap" style="gap:8px;align-items:flex-end"><Field label="Поездов в депо на начало дня"><input type="number" min="0" max="200" value={n} onInput={(e) => setN(e.target.value)} style="width:90px" /></Field>
    <Field label="Стоянка на станции, с"><input type="number" min="10" max="120" value={w} onInput={(e) => setW(e.target.value)} style="width:90px" /></Field>
    <Btn onClick={async () => { try { await api('/api/metro/admin/schedule/config', { method: 'PUT', body: { depot_start: Number(n), dwell: Number(w) } }); toast('Сохранено'); onSaved(); } catch (e) { toast(e.message, 'err'); } }}>Сохранить</Btn></div>);
}
