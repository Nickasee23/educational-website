// Администрирование → Метрополитен: справочник смен, разъяснения смен, правила зарплаты, производственный календарь, изменения инструкций.
import { useState } from 'preact/hooks';
import { api } from '../api.js';
import { useApp } from '../app.jsx';
import { Header, Card, Btn, Field, Loading, ErrorBox, Empty, Icon, Badge, Modal, toast, useAsync, ImagePicker, SampleBadge } from '../ui.jsx';
import { layoutsOf, layoutNotice } from '../lib/layouts.js';
import { calcShift, checkOps, fmtH, fmtHM, clock, DAY_LABEL, typeOf, parseTabel, fmtTabel } from '../lib/shifts-core.js';
import { computePay, DEFAULT_PAY, VARS, parse, refs, EVENING_RULE } from '../lib/pay-core.js';
import { WORKCAL_DEFAULT, holidaysOf } from '../lib/workcal.js';
import { AdminSheets } from './AdminSheets.jsx';

const CATS = [['day', 'Дневная'], ['evening', 'Вечерняя'], ['night', 'Ночная'], ['cross', 'Переходящая'], ['split', 'Разделённая']];
const DAYS = ['any', 'weekday', 'weekend', 'holiday', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const OP_TYPES = [['work', 'Работа'], ['sub', 'Подмена'], ['turn', 'Оборот'], ['move', 'Передвижение'], ['gd', 'Работа в ГД'], ['pz', 'Работа в ПЗ'], ['tech', 'Технологический перерыв'], ['lunch', 'Обеденный перерыв'], ['special', 'Специальный перерыв'], ['medical', 'ПРМО'], ['other', 'Другое']];
const BR_TYPES = [['lunch', 'Отдых и питание'], ['tech', 'Технологический'], ['special', 'Специальный'], ['break', 'Перерыв']];

export function AdminShifts() {
  const { query } = useApp();
  const [tab, setTab] = useState(query.tab || 'tpl');
  return (<div class="container wide"><Header title="Метрополитен: смены" back="/admin" />
    <div class="tabs scroll">{[['tpl', 'Справочник смен'], ['layouts', 'Наборы раскладок'], ['trans', 'Переходы ночь → утро'], ['expl', 'Разъяснения смен'], ['import', 'Исходные фото и «баранки»'], ['types', 'Типы операций'], ['cal', 'Производственный календарь']].map(([k, t]) => <button key={k} class={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{t}</button>)}</div>
    {tab === 'tpl' && <Templates />}{tab === 'layouts' && <LayoutSets />}{tab === 'trans' && <Transitions />}{tab === 'import' && <AdminSheets />}{tab === 'expl' && <Explanations />}{tab === 'types' && <OpTypes />}{tab === 'cal' && <WorkCal />}
  </div>);
}

function Templates() {
  const r = useAsync(() => api('/api/metro/admin/work/shifts'), []);
  const [ed, setEd] = useState(null), [q, setQ] = useState('');
  if (r.loading) return <Loading />;
  if (r.error) return <ErrorBox error={r.error} />;
  const list = r.data.items.filter((t) => !q || (t.code + ' ' + (t.name || '')).toLowerCase().includes(q.toLowerCase()));
  // проверка: первая цифра номера не 1/2/3 или категория противоречит типу по номеру
  const CAT_OF = { morning: ['split', 'day', 'cross'], day: ['day', 'evening', 'cross'], night: ['night', 'cross', 'split'] };
  const conflicts = r.data.items.filter((t) => t.status !== 'ended' && (typeOf(t.code).conflict || !(CAT_OF[typeOf(t.code).key] || []).includes(t.category)));
  const noTabel = r.data.items.filter((t) => t.status === 'published' && !t.is_sample && t.tabel_hours == null).length;
  return (<>
    {conflicts.length > 0 && <div class="warn small"><b>Проверка типов смен ({conflicts.length}):</b> {conflicts.map((t) => <button key={t.id} class="chip" onClick={() => setEd(t)}>{t.code} — {typeOf(t.code).conflict ? 'первая цифра не 1/2/3' : `категория «${(CATS.find((c) => c[0] === t.category) || [])[1] || t.category}» при типе «${typeOf(t.code).label}»`}</button>)}</div>}
    {noTabel > 0 && <p class="small muted">Без «Часов в табель»: {noTabel} действующих смен — в расчёте они предварительные.</p>}
    <div class="row wrap" style="gap:8px"><input type="search" placeholder="Код или название" value={q} onInput={(e) => setQ(e.target.value)} style="flex:1" /><Btn onClick={() => setEd({ code: '', category: 'day', days: ['any'], segments: [{ start: '08:00', end: '16:00' }], breaks: [], extra: [], status: 'published' })}>+ Создать смену</Btn></div>
    <div class="list" style="margin-top:8px">{list.map((t) => <div key={t.id} class="list-item"><span class="grow"><b class="mono">{t.code}</b> <span class="type-chip" style={{ background: typeOf(t.code).bg, color: typeOf(t.code).color, borderColor: typeOf(t.code).color }}>{typeOf(t.code).label}</span> {t.name} <SampleBadge show={t.is_sample} />{t.status !== 'published' && <Badge tone="gray">{t.status === 'ended' ? 'завершён' : 'черновик'}</Badge>}<br />
      <span class="small muted">{t.segments.map((s) => `${s.start}–${s.end}`).join(' + ')} · {(t.days || []).map((d) => DAY_LABEL[d] || d).join(', ')} · в табель {t.tabel_hours != null ? fmtTabel(Number(t.tabel_hours)) : '—'} · ред. {t.version}{t.valid_from ? ` · с ${t.valid_from}` : ''}{t.valid_to ? ` по ${t.valid_to}` : ''} · использован: {t.used}</span></span>
      <span class="row" style="gap:4px"><Btn kind="secondary" onClick={() => setEd(t)}>Изменить</Btn><Btn kind="ghost" onClick={async () => { await api(`/api/metro/admin/work/shifts/${t.id}/copy`, { method: 'POST' }); toast('Копия создана (черновик)'); r.reload(); }}>Копировать</Btn>
        {!t.used && <Btn kind="ghost" onClick={async () => { if (!confirm('Удалить неиспользованный шаблон?')) return; try { await api('/api/metro/admin/work/shifts/' + t.id, { method: 'DELETE' }); r.reload(); } catch (e) { toast(e.message, 'err'); } }}>Удалить</Btn>}</span></div>)}
      {!list.length && <Empty>Справочник пуст. Нажмите «Создать смену».</Empty>}</div>
    {ed && <TplEditor t={ed} onClose={() => setEd(null)} onSaved={() => { setEd(null); r.reload(); }} />}
  </>);
}
function TplEditor({ t: t0, onClose, onSaved }) {
  const [t, setT] = useState(t0), [date, setDate] = useState(new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Yekaterinburg' }).format(new Date())), [rc, setRc] = useState(null);
  const set = (p) => setT({ ...t, ...p });
  const prev = calcShift(date, t, {});
  const save = async () => {
    try {
      if (!parseTabel(t.tabel_hours).ok) { toast(parseTabel(t.tabel_hours).error, 'err'); return; }
      const body = { code: t.code, name: t.name, category: t.category, days: t.days, segments: t.segments, breaks: t.breaks, extra: t.extra, norm_paid_min: t.norm_paid_min, valid_from: t.valid_from, valid_to: t.valid_to, basis: t.basis, status: t.status, note: t.note, tabel_hours: t.tabel_hours ?? '', split_work: t.split_work_set || t.split_work_touched ? t.split_work : null };
      const r = t.id ? await api('/api/metro/admin/work/shifts/' + t.id, { method: 'PUT', body }) : await api('/api/metro/admin/work/shifts', { method: 'POST', body });
      toast(r.message || 'Сохранено'); onSaved();
    } catch (e) { toast(e.message, 'err'); }
  };
  const recalc = async (apply) => { try { const r = await api(`/api/metro/admin/work/shifts/${t.id}/recalc`, { method: 'POST', body: { from: rc?.from, to: rc?.to, apply } }); if (apply) { toast(`Пересчитано смен: ${r.count}`); setRc(null); } else setRc({ ...rc, res: r }); } catch (e) { toast(e.message, 'err'); } };
  const segRow = (k, i, s, br) => <div class="row wrap" key={k + i} style="gap:6px;margin-bottom:4px"><input type="time" value={s.start} onInput={(e) => set({ [k]: t[k].map((x, j) => (j === i ? { ...x, start: e.target.value } : x)) })} aria-label="Начало" />–<input type="time" value={s.end} onInput={(e) => set({ [k]: t[k].map((x, j) => (j === i ? { ...x, end: e.target.value } : x)) })} aria-label="Конец" />
    {br && <><select value={s.type || 'break'} onChange={(e) => set({ [k]: t[k].map((x, j) => (j === i ? { ...x, type: e.target.value } : x)) })} aria-label="Тип">{BR_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><label class="row"><input type="checkbox" checked={!!s.paid} onChange={(e) => set({ [k]: t[k].map((x, j) => (j === i ? { ...x, paid: e.target.checked } : x)) })} /> оплачивается</label><input placeholder="основание статуса" value={s.status || ''} onInput={(e) => set({ [k]: t[k].map((x, j) => (j === i ? { ...x, status: e.target.value } : x)) })} /></>}
    <button class="icon-btn" aria-label="Удалить" onClick={() => set({ [k]: t[k].filter((_, j) => j !== i) })}>✕</button></div>;
  return (<Modal title={t.id ? `Смена ${t.code}` : 'Создать смену'} onClose={onClose} wide>
    <div class="node-ed"><div>
      <div class="row wrap" style="gap:8px"><Field label="Код (как текст: пробелы и ведущие нули сохраняются)"><input class="mono" value={t.code} onInput={(e) => set({ code: e.target.value })} /></Field><Field label="Название"><input value={t.name || ''} onInput={(e) => set({ name: e.target.value })} /></Field>
        <Field label="Категория"><select value={t.category} onChange={(e) => set({ category: e.target.value })}>{CATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field></div>
      <Field label="Дни применения"><div class="chips">{DAYS.map((d) => <label key={d} class={`chip ${(t.days || []).includes(d) ? 'on' : ''}`}><input type="checkbox" checked={(t.days || []).includes(d)} onChange={(e) => set({ days: e.target.checked ? [...(t.days || []).filter((x) => x !== 'any' || d === 'any'), d] : (t.days || []).filter((x) => x !== d) })} />{DAY_LABEL[d]}</label>)}</div></Field>
      <Field label="Рабочие (оплачиваемые) отрезки" hint="Конец раньше начала — переход через полночь. Для разделённой смены — несколько отрезков.">{t.segments.map((s, i) => segRow('segments', i, s))}<Btn kind="ghost" onClick={() => set({ segments: [...t.segments, { start: '', end: '' }] })}>+ Отрезок</Btn></Field>
      <Field label="Перерывы">{t.breaks.map((s, i) => segRow('breaks', i, s, true))}<Btn kind="ghost" onClick={() => set({ breaks: [...t.breaks, { start: '', end: '', type: 'lunch', paid: false }] })}>+ Перерыв</Btn></Field>
      <Field label="Документированные поправки (мин)" hint="Например, оплачиваемые 30 минут на приёмку/сдачу, если они не внесены интервалом">{(t.extra || []).map((x, i) => <div class="row" key={i} style="gap:6px"><input type="number" value={x.min} onInput={(e) => set({ extra: t.extra.map((y, j) => (j === i ? { ...y, min: Number(e.target.value) } : y)) })} style="width:90px" /><input placeholder="основание" value={x.reason || ''} onInput={(e) => set({ extra: t.extra.map((y, j) => (j === i ? { ...y, reason: e.target.value } : y)) })} style="flex:1" /><button class="icon-btn" aria-label="Удалить" onClick={() => set({ extra: t.extra.filter((_, j) => j !== i) })}>✕</button></div>)}<Btn kind="ghost" onClick={() => set({ extra: [...(t.extra || []), { min: 30, reason: '' }] })}>+ Поправка</Btn></Field>
      <div class="row wrap" style="gap:8px"><Field label="Нормативная оплачиваемая длительность, мин"><input type="number" value={t.norm_paid_min ?? ''} onInput={(e) => set({ norm_paid_min: e.target.value === '' ? null : Number(e.target.value) })} /></Field>
        <Field label="Действует с"><input type="date" value={t.valid_from || ''} onInput={(e) => set({ valid_from: e.target.value })} /></Field><Field label="по"><input type="date" value={t.valid_to || ''} onInput={(e) => set({ valid_to: e.target.value })} /></Field></div>
      <div class="row wrap" style="gap:8px"><Field label="Часы в табель" hint="Вводится вручную, например 3,6. Пусто — не задано (предварительно), 0 — ноль. Прежние записи календаря не меняются."><input inputMode="decimal" class={parseTabel(t.tabel_hours).ok ? '' : 'invalid'} value={t.tabel_hours == null ? '' : String(t.tabel_hours).replace('.', ',')} onInput={(e) => set({ tabel_hours: e.target.value })} /></Field>
        <Field label="Разрывная работа (161/162)"><select value={t.split_work_set || t.split_work_touched ? String(t.split_work ? 1 : 0) : ''} onChange={(e) => set({ split_work: e.target.value === '' ? null : Number(e.target.value), split_work_touched: e.target.value !== '', split_work_set: false })}><option value="">По категории ({t.category === 'split' ? 'да' : 'нет'})</option><option value="1">Да — подтверждено</option><option value="0">Нет</option></select></Field></div>
      <div class="small">Тип по номеру: <b style={{ color: typeOf(t.code).color }}>{typeOf(t.code).label}</b>{typeOf(t.code).conflict ? ' — проверьте номер' : ''}</div>
      <Field label="Основание (документ)"><input value={t.basis || ''} onInput={(e) => set({ basis: e.target.value })} /></Field>
      <Field label="Статус"><select value={t.status} onChange={(e) => set({ status: e.target.value })}><option value="published">Действует</option><option value="draft">Черновик</option><option value="ended">Завершён</option></select></Field>
      {t.used > 0 && <p class="small warn-text">Шаблон использован в {t.used} сменах: изменение времени создаст новую редакцию с даты «Действует с»; прежние смены сохранят свои интервалы.</p>}
    </div>
    <div class="node-prev"><Card><b>Предпросмотр на дате</b> <input type="date" value={date} onInput={(e) => setDate(e.target.value)} />
      <div class="small">Отрезки: {prev.segs.map((s) => `${clock(s.start)}–${clock(s.end)}${s.end > 1440 ? ' (след.)' : ''}`).join(' + ') || '—'}</div>
      <div class="small">Перерывы: {prev.breaks.map((b) => `${clock(b.start)}–${clock(b.end)} ${b.paid ? 'оплач.' : 'неоплач.'}`).join(', ') || 'нет'}</div>
      <div class="small">Работа: <b>{fmtH(prev.work)}</b> · оплачиваемое: <b>{fmtH(prev.paid)}</b> · продолжительность по раскладке: <b>{fmtHM(prev.paid)}</b></div>
      <div class="small">До полуночи {fmtH(prev.beforeMid)} · после {fmtH(prev.afterMid)} · ночью (22–06) {fmtH(prev.night)}</div>
      {prev.gaps.length > 0 && <div class="small">Разрыв: {prev.gaps.map((g) => `${clock(g.start)}–${clock(g.end)} (${fmtH(g.min)})`).join(', ')}</div>}
      {t.basis && <div class="small">Основание: {t.basis}</div>}
      {prev.issues.map((x) => <div class="small warn-text" key={x}>{x}</div>)}
    </Card>
      {t.id && t.used > 0 && <Card><b>Пересчёт прошлого периода</b><p class="small muted">Только сознательно: сначала список изменяемых дат.</p>
        <div class="row" style="gap:6px"><input type="date" value={rc?.from || ''} onInput={(e) => setRc({ ...rc, from: e.target.value })} aria-label="С" /><input type="date" value={rc?.to || ''} onInput={(e) => setRc({ ...rc, to: e.target.value })} aria-label="По" /></div>
        <Btn kind="secondary" onClick={() => recalc(false)}>Показать изменения</Btn>
        {rc?.res && <><div class="small">Будет изменено смен: {rc.res.count}</div><ul class="small">{rc.res.changes.slice(0, 30).map((x) => <li key={x.user_id + x.date}>{x.date} · пользователь #{x.user_id}: {x.old.segments?.map((s) => s.start + '–' + s.end).join('+')} → {x.new.segments.map((s) => s.start + '–' + s.end).join('+')}</li>)}</ul>{rc.res.count > 0 && <Btn onClick={() => recalc(true)}>Пересчитать</Btn>}</>}
      </Card>}
    </div></div>
    <div class="row" style="justify-content:flex-end;gap:8px;margin-top:10px"><Btn kind="secondary" onClick={onClose}>Отмена</Btn><Btn onClick={save}>Сохранить</Btn></div>
  </Modal>);
}

// Наборы раскладок: период действия и надпись на сайте. «Применить срок» переносит период на шаблоны, разъяснения и переходы набора.
function LayoutSets() {
  const { settings, reloadSettings } = useApp();
  const [L, setL] = useState(() => JSON.parse(JSON.stringify(layoutsOf(settings))));
  const [busy, setBusy] = useState(false);
  const setSet = (i, k, v) => setL({ ...L, sets: L.sets.map((x, j) => (j === i ? { ...x, [k]: v || null } : x)) });
  const save = async () => { setBusy(true); try { await api('/api/admin/settings/layouts', { method: 'PUT', body: L }); toast('Сохранено'); reloadSettings?.(); } catch (e) { toast(e.message, 'err'); } finally { setBusy(false); } };
  const apply = async (x) => { if (!confirm(`Записать период ${x.from || '…'} — ${x.to || '…'} (${x.after_end === 'off' ? 'после даты выключить' : 'после даты оставить включёнными'}) всем строкам набора «${x.id}»?`)) return; setBusy(true); try { const r = await api('/api/metro/admin/work/layouts/apply', { method: 'POST', body: { set: x.id, from: x.from, to: x.to, after_end: x.after_end === 'off' ? 'off' : 'keep' } }); toast(`Готово: шаблонов ${r.changed[0]}, разъяснений ${r.changed[1]}, переходов ${r.changed[2]}`); } catch (e) { toast(e.message, 'err'); } finally { setBusy(false); } };
  // одна кнопка: «после даты оставить» ⇄ «после даты выключить» — сохраняет настройку и сразу применяет к строкам набора
  const toggleAfter = async (i) => {
    const x = L.sets[i], off = x.after_end !== 'off';
    if (!confirm(off ? `Выключить набор «${x.id}» после ${x.to}? Смены, разъяснения и переходы набора перестанут предлагаться с этой даты.` : `Оставить набор «${x.id}» включённым и после ${x.to}?`)) return;
    const next = { ...L, sets: L.sets.map((y, j) => (j === i ? { ...y, after_end: off ? 'off' : 'keep' } : y)) };
    setBusy(true);
    try { await api('/api/admin/settings/layouts', { method: 'PUT', body: next }); await api('/api/metro/admin/work/layouts/apply', { method: 'POST', body: { set: x.id, from: x.from, to: x.to, after_end: next.sets[i].after_end } }); setL(next); toast(off ? 'Набор будет выключен после даты окончания' : 'Набор остаётся включённым'); reloadSettings?.(); } catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
  };
  const n = layoutNotice({ layouts: L }, new Date().toISOString().slice(0, 10));
  return (
    <Card>
      <h3 style="margin-top:0">Наборы раскладок</h3>
      <p class="small muted">Каждый набор — свой период действия. Строки справочника, разъяснений и переходов помечены кодом набора (layout_set). Новый набор с 01.01.2027: добавьте строку «2027» с датой начала, загрузите смены с этим кодом и нажмите «Применить срок» у обоих наборов — код сайта менять не нужно.</p>
      {L.sets.map((x, i) => <div key={i} class="row wrap" style="gap:6px;margin:6px 0;align-items:flex-end">
        <Field label="Код набора"><input value={x.id || ''} onInput={(e) => setSet(i, 'id', e.target.value)} style="width:90px" /></Field>
        <Field label="Название"><input value={x.title || ''} onInput={(e) => setSet(i, 'title', e.target.value)} /></Field>
        <Field label="Действует с"><input type="date" value={x.from || ''} onInput={(e) => setSet(i, 'from', e.target.value)} /></Field>
        <Field label="по"><input type="date" value={x.to || ''} onInput={(e) => setSet(i, 'to', e.target.value)} /></Field>
        <Btn kind="secondary" disabled={busy || !x.id} onClick={() => apply(x)}>Применить срок к строкам</Btn>
        <Btn kind={x.after_end === 'off' ? 'primary' : 'secondary'} disabled={busy || !x.id || !x.to} onClick={() => toggleAfter(i)}>{x.after_end === 'off' ? `Выключен после ${x.to || '…'} — включить` : `Включён после ${x.to || '…'} — выключить`}</Btn>
        <button class="icon-btn" aria-label="Удалить набор" onClick={() => setL({ ...L, sets: L.sets.filter((_, j) => j !== i) })}>✕</button>
      </div>)}
      <Btn kind="ghost" onClick={() => setL({ ...L, sets: [...L.sets, { id: '', title: '', from: null, to: null }] })}>Добавить набор</Btn>
      <Field label="Надпись о следующих раскладках"><input value={L.next_note || ''} onInput={(e) => setL({ ...L, next_note: e.target.value })} style="width:100%" /></Field>
      {n && <p class="small">Сейчас на сайте: <b>{n.text}</b></p>}
      <Btn disabled={busy} onClick={save}>Сохранить наборы</Btn>
      <HolidayLayouts L={L} setL={setL} busy={busy} save={save} />
    </Card>
  );
}

// Праздничные даты и раскладки: по умолчанию праздник = выходной день; для отдельной даты можно выбрать будний
function HolidayLayouts({ L, setL, busy, save }) {
  const pay = useAsync(() => api('/api/metro/admin/work/pay'), []);
  const cfg = L.holidays || { default: 'weekend', by_date: {} };
  const set = (p) => setL({ ...L, holidays: { ...cfg, ...p } });
  const y = new Date().getFullYear();
  const dates = pay.data ? [y, y + 1].flatMap((yy) => holidaysOf(pay.data.calendar || WORKCAL_DEFAULT, yy)).sort() : [];
  const WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  const mode = (d) => cfg.by_date?.[d] || '';
  const setDate = (d, v) => { const by = { ...(cfg.by_date || {}) }; if (v) by[d] = v; else delete by[d]; set({ by_date: by }); };
  return (<div style="margin-top:14px">
    <h4 style="margin:0 0 4px">Праздничные даты и раскладки</h4>
    <p class="small muted">Какую раскладку показывать в праздничную дату: выходного или рабочего дня. Для большинства праздников — выходной. Любую дату можно переключить отдельно.</p>
    <Field label="По умолчанию для праздников"><select value={cfg.default || 'weekend'} onChange={(e) => set({ default: e.target.value })}><option value="weekend">раскладка выходного дня</option><option value="weekday">раскладка рабочего дня</option></select></Field>
    <div class="table-scroll" style="max-height:260px;overflow:auto"><table class="table small"><thead><tr><th>Дата</th><th>День</th><th>Раскладка</th></tr></thead><tbody>
      {dates.map((d) => <tr key={d}><td>{d.slice(8, 10)}.{d.slice(5, 7)}.{d.slice(0, 4)}</td><td>{WD[new Date(d + 'T12:00:00Z').getUTCDay()]}</td><td><select value={mode(d)} onChange={(e) => setDate(d, e.target.value)} aria-label={`Раскладка ${d}`}><option value="">как по умолчанию</option><option value="weekend">выходного дня</option><option value="weekday">рабочего дня</option></select></td></tr>)}
    </tbody></table></div>
    <Btn disabled={busy} onClick={save}>Сохранить праздничные раскладки</Btn>
  </div>);
}

function Transitions() {
  const r = useAsync(() => api('/api/metro/admin/work/transitions'), []);
  const [ed, setEd] = useState(null);
  if (r.loading) return <Loading />;
  if (r.error) return <ErrorBox error={r.error} />;
  const save = async () => { try { if (ed.id) await api('/api/metro/admin/work/transitions/' + ed.id, { method: 'PUT', body: ed }); else await api('/api/metro/admin/work/transitions', { method: 'POST', body: ed }); toast('Сохранено'); setEd(null); r.reload(); } catch (e) { toast(e.message, 'err'); } };
  const ST = { approved: ['green', 'утверждено'], draft: ['gray', 'черновик'], ended: ['gray', 'завершено'] };
  return (<>
    <p class="small muted">Какая утренняя смена следует за ночной. Машинистам предлагаются только утверждённые записи; при вводе ночной смены утренняя добавляется на следующий день одной операцией (занятый день не перезаписывается без явного выбора).</p>
    <Btn onClick={() => setEd({ night_code: '', morning_code: '', status: 'approved', source: '' })}>+ Добавить переход</Btn>
    <div class="list" style="margin-top:8px">{r.data.items.map((x) => <div key={x.id} class="list-item"><span class="grow"><b class="mono">{x.night_code}</b> → <b class="mono">{x.morning_code}</b> <Badge tone={ST[x.status]?.[0]}>{ST[x.status]?.[1]}</Badge><br /><span class="small muted">{x.valid_from ? `с ${x.valid_from} ` : ''}{x.valid_to ? `по ${x.valid_to} ` : ''}{x.source ? `· источник: ${x.source}` : ''}{x.note ? ` · ${x.note}` : ''}</span></span>
      <span class="row" style="gap:4px"><Btn kind="secondary" onClick={() => setEd(x)}>Изменить</Btn><Btn kind="ghost" onClick={async () => { if (!confirm('Удалить переход?')) return; await api('/api/metro/admin/work/transitions/' + x.id, { method: 'DELETE' }); r.reload(); }}>Удалить</Btn></span></div>)}
      {!r.data.items.length && <Empty>Таблица переходов пуста. Исходные таблицы переходов в присланных материалах не найдены — добавьте записи вручную или пришлите фото таблиц.</Empty>}</div>
    {ed && <Modal title={ed.id ? 'Переход' : 'Новый переход'} onClose={() => setEd(null)}>
      <div class="row wrap" style="gap:8px"><Field label="Ночная смена (номер)"><input class="mono" value={ed.night_code} onInput={(e) => setEd({ ...ed, night_code: e.target.value })} /></Field><Field label="Утренняя смена (номер)"><input class="mono" value={ed.morning_code} onInput={(e) => setEd({ ...ed, morning_code: e.target.value })} /></Field></div>
      <div class="row wrap" style="gap:8px"><Field label="Действует с"><input type="date" value={ed.valid_from || ''} onInput={(e) => setEd({ ...ed, valid_from: e.target.value })} /></Field><Field label="по"><input type="date" value={ed.valid_to || ''} onInput={(e) => setEd({ ...ed, valid_to: e.target.value })} /></Field></div>
      <Field label="Статус"><select value={ed.status} onChange={(e) => setEd({ ...ed, status: e.target.value })}><option value="approved">Утверждено</option><option value="draft">Черновик (на проверке)</option><option value="ended">Завершено</option></select></Field>
      <Field label="Источник (документ, фото)"><input value={ed.source || ''} onInput={(e) => setEd({ ...ed, source: e.target.value })} /></Field>
      <Field label="Примечание"><input value={ed.note || ''} onInput={(e) => setEd({ ...ed, note: e.target.value })} /></Field>
      <div class="row modal-actions" style="justify-content:flex-end;gap:8px"><Btn kind="secondary" onClick={() => setEd(null)}>Отмена</Btn><Btn onClick={save}>Сохранить</Btn></div>
    </Modal>}
  </>);
}
function Explanations() {
  const r = useAsync(() => api('/api/metro/admin/work/explanations'), []);
  const tp = useAsync(() => api('/api/metro/admin/work/shifts'), []);
  const [ed, setEd] = useState(null);
  if (r.loading || tp.loading) return <Loading />;
  if (r.error) return <ErrorBox error={r.error} />;
  return (<>
    <div class="row"><div class="grow" /><Btn onClick={() => setEd({ code: '', ops: [], meta: {}, status: 'draft' })}>+ Создать разъяснение</Btn></div>
    <div class="list" style="margin-top:8px">{r.data.items.map((e) => <div class="list-item" key={e.id}><span class="grow"><b>{e.code}</b> {e.variant && <span class="muted">· {e.variant}</span>} <SampleBadge show={e.is_sample} /><Badge tone={e.status === 'published' ? 'green' : e.status === 'unclear' ? 'orange' : 'gray'}>{{ published: 'опубликовано', draft: 'черновик', unpublished: 'снято', unclear: 'на уточнении' }[e.status]}</Badge><br /><span class="small muted">операций: {e.ops.length}</span></span>
      <Btn kind="secondary" onClick={() => setEd(e)}>Изменить</Btn><a class="btn btn-ghost" href={`#/metro/explain/${e.id}`}>Как видит машинист</a></div>)}
      {!r.data.items.length && <Empty>Пока нет разъяснений</Empty>}</div>
    {ed && <ExplEditor e={ed} templates={tp.data?.items || []} onClose={() => setEd(null)} onSaved={() => { setEd(null); r.reload(); }} />}
  </>);
}
function ExplEditor({ e: e0, templates, onClose, onSaved }) {
  const [e, setE] = useState(e0);
  const set = (p) => setE({ ...e, ...p });
  const tpl = templates.find((t) => t.id === e.template_id);
  const total = tpl ? calcShift('2026-01-05', tpl).span : null;
  const chk = checkOps(e.ops, null);
  const bad = new Map(chk.issues.filter((x) => x.i != null).map((x) => [x.i, x.msg]));
  const upd = (i, p) => set({ ops: e.ops.map((o, j) => (j === i ? { ...o, ...p } : o)) });
  const mv = (i, d) => { const a = [...e.ops]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; set({ ops: a }); };
  const save = async (status) => { try { const body = { code: e.code, template_id: e.template_id || null, variant: e.variant, valid_from: e.valid_from, valid_to: e.valid_to, title: e.title, text: e.text, ops: e.ops, meta: e.meta, photo_media_id: e.photo_media_id || null, status: status || e.status }; if (e.id) await api('/api/metro/admin/work/explanations/' + e.id, { method: 'PUT', body }); else await api('/api/metro/admin/work/explanations', { method: 'POST', body }); toast('Сохранено'); onSaved(); } catch (x) { toast(x.message, 'err'); } };
  return (<Modal title={e.id ? `Разъяснение ${e.code}` : 'Создать разъяснение'} onClose={onClose} wide>
    <div class="row wrap" style="gap:8px">
      <Field label="Смена из справочника"><select value={e.template_id || ''} onChange={(x) => { const t = templates.find((y) => y.id === Number(x.target.value)); set({ template_id: t?.id || null, code: t ? t.code : e.code }); }}><option value="">— без привязки —</option>{templates.map((t) => <option key={t.id} value={t.id}>{t.code} {t.name || ''} (ред. {t.version})</option>)}</select></Field>
      <Field label="Код"><input value={e.code} onInput={(x) => set({ code: x.target.value })} /></Field><Field label="Вариант графика"><input value={e.variant || ''} placeholder="например, в пятницу" onInput={(x) => set({ variant: x.target.value })} /></Field>
      <Field label="С"><input type="date" value={e.valid_from || ''} onInput={(x) => set({ valid_from: x.target.value })} /></Field><Field label="По"><input type="date" value={e.valid_to || ''} onInput={(x) => set({ valid_to: x.target.value })} /></Field>
    </div>
    <Field label="Общий текст"><textarea rows={2} value={e.text || ''} onInput={(x) => set({ text: x.target.value })} /></Field>
    <h3>Операции</h3>
    <div class="ops-ed">{e.ops.map((o, i) => <div key={i} class={`op-ed ${bad.has(i) ? 'bad' : ''}`}>
      {o.group_head ? <div class="row" style="gap:6px"><b>Баранка:</b><input value={o.label} onInput={(x) => upd(i, { label: x.target.value })} style="flex:1" /></div> : <>
        <div class="row wrap" style="gap:6px"><select value={o.type || 'work'} onChange={(x) => upd(i, { type: x.target.value })} aria-label="Тип">{OP_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          <input value={o.label || ''} placeholder="Название (Работа М5)" onInput={(x) => upd(i, { label: x.target.value })} style="flex:1;min-width:140px" />
          <input type="time" value={o.start || ''} onInput={(x) => upd(i, { start: x.target.value })} aria-label="Начало" />–<input type="time" value={o.end || ''} onInput={(x) => upd(i, { end: x.target.value })} aria-label="Конец" />
          <span class="small muted">{chk.rows.find((r) => r.i === i)?.min ?? '—'} мин</span></div>
        <div class="row wrap" style="gap:6px"><input value={o.from || ''} placeholder="Сесть: место" onInput={(x) => upd(i, { from: x.target.value })} /><input value={o.path_in || ''} placeholder="путь" onInput={(x) => upd(i, { path_in: x.target.value })} style="width:70px" /><input value={o.to || ''} placeholder="Выйти: место" onInput={(x) => upd(i, { to: x.target.value })} /><input value={o.path_out || ''} placeholder="путь" onInput={(x) => upd(i, { path_out: x.target.value })} style="width:70px" />
          <input type="number" min="0" max="20" value={o.baranki || ''} placeholder="баранок" aria-label="Число баранок" onInput={(x) => upd(i, { baranki: Number(x.target.value) || undefined })} style="width:80px" /><input value={o.group || ''} placeholder="баранка" onInput={(x) => upd(i, { group: x.target.value })} style="width:100px" /><input value={o.note || ''} placeholder="пояснение" onInput={(x) => upd(i, { note: x.target.value })} style="flex:1" /><input value={o.unclear || ''} placeholder="на уточнении: что" onInput={(x) => upd(i, { unclear: x.target.value })} /></div></>}
      <div class="row" style="gap:4px"><button class="icon-btn" aria-label="Выше" onClick={() => mv(i, -1)}>↑</button><button class="icon-btn" aria-label="Ниже" onClick={() => mv(i, 1)}>↓</button><button class="icon-btn" aria-label="Копировать" onClick={() => set({ ops: [...e.ops.slice(0, i + 1), { ...o }, ...e.ops.slice(i + 1)] })}>⧉</button><button class="icon-btn" aria-label="Удалить" onClick={() => set({ ops: e.ops.filter((_, j) => j !== i) })}>✕</button>{bad.has(i) && <span class="small warn-text">{bad.get(i)}</span>}</div>
    </div>)}</div>
    <div class="row wrap" style="gap:6px"><Btn kind="secondary" onClick={() => set({ ops: [...e.ops, { type: 'work', label: '', start: e.ops[e.ops.length - 1]?.end || '', end: '' }] })}>+ Операция</Btn><Btn kind="ghost" onClick={() => set({ ops: [...e.ops, { group_head: true, label: 'Баранка' }] })}>+ Заголовок «баранки»</Btn></div>
    <Card><div class="small">По строкам: {fmtH(chk.span)}{total != null ? ` · в справочнике: ${fmtH(total)}` : ''}</div>{chk.issues.filter((x) => x.i == null).map((x) => <div class="small warn-text" key={x.msg}>{x.msg}</div>)}{total != null && chk.span && total !== chk.span && <div class="small warn-text">Расхождение с временем смены в справочнике: {fmtH(chk.span - total)}</div>}</Card>
    <ImagePicker value={e.photo_media_id} section="metro" onChange={(id) => set({ photo_media_id: id })} label="Фото исходного графика" />
    <div class="row wrap" style="gap:8px;justify-content:flex-end;margin-top:10px"><a class="btn btn-ghost" href={e.id ? `#/metro/explain/${e.id}` : undefined} target="_blank">Предпросмотр машиниста</a><Btn kind="secondary" onClick={() => save('draft')}>Черновик</Btn><Btn kind="secondary" onClick={() => save('unclear')}>На уточнение</Btn><Btn onClick={() => save('published')}>Опубликовать</Btn></div>
  </Modal>);
}

function OpTypes() {
  const r = useAsync(() => api('/api/metro/admin/work/pay'), []);
  const [v, setV] = useState(null);
  if (r.loading) return <Loading />;
  const st = v ?? { types: OP_TYPES.map(([key, title]) => ({ key, title, short: '' })), ...(r.data.shift_types || {}) };
  return (<Card><p class="small muted">Наименования и сокращения типов операций. Изменение названия не меняет расчёт зарплаты.</p>
    {st.types.map((t, i) => <div class="row" key={t.key} style="gap:6px;margin-bottom:4px"><span class="mono small" style="width:70px">{t.key}</span><input value={t.title} onInput={(e) => setV({ ...st, types: st.types.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })} style="flex:1" /><input value={t.short || ''} placeholder="сокр." onInput={(e) => setV({ ...st, types: st.types.map((x, j) => (j === i ? { ...x, short: e.target.value } : x)) })} style="width:90px" /></div>)}
    <Btn kind="ghost" onClick={() => setV({ ...st, types: [...st.types, { key: 'c' + Date.now().toString(36), title: 'Новый тип', short: '' }] })}>+ Тип</Btn>
    <Btn disabled={!v} onClick={async () => { await api('/api/metro/admin/work/pay', { method: 'PUT', body: { shift_types: st } }); toast('Сохранено'); setV(null); r.reload(); }}>Сохранить</Btn></Card>);
}
function WorkCal() {
  const r = useAsync(() => api('/api/metro/admin/work/pay'), []);
  const [v, setV] = useState(null), [y, setY] = useState(new Date().getFullYear());
  if (r.loading) return <Loading />;
  const cal = v ?? r.data.calendar ?? WORKCAL_DEFAULT, yr = (cal.years || {})[y] || {};
  const setYr = (p) => setV({ ...cal, years: { ...(cal.years || {}), [y]: { ...yr, ...p } } });
  return (<Card><p class="small muted">{cal.note}</p>
    <div class="row" style="gap:6px"><button class="icon-btn" onClick={() => setY(y - 1)} aria-label="Предыдущий год">‹</button><b>{y}</b><button class="icon-btn" onClick={() => setY(y + 1)} aria-label="Следующий год">›</button>{yr.checked ? <Badge tone="green">проверено владельцем</Badge> : <Badge tone="orange">проверить</Badge>}</div>
    <Field label="Праздничные даты (по одной в строке, ГГГГ-ММ-ДД)"><textarea rows={6} value={holidaysOf(cal, y).join('\n')} onInput={(e) => setYr({ holidays: e.target.value.split(/\s+/).filter((s) => /^\d{4}-\d\d-\d\d$/.test(s)) })} /></Field>
    <Field label="Переносы выходных (с → на, по одному в строке)"><textarea rows={3} value={(yr.transfers || []).map((t) => `${t.from} ${t.to}`).join('\n')} onInput={(e) => setYr({ transfers: e.target.value.split('\n').map((l) => l.trim().split(/\s+/)).filter((p) => p.length === 2).map(([from, to]) => ({ from, to })) })} /></Field>
    <label class="row"><input type="checkbox" checked={!!yr.checked} onChange={(e) => setYr({ checked: e.target.checked })} /> Календарь года проверен</label>
    <Btn disabled={!v} onClick={async () => { await api('/api/metro/admin/work/pay', { method: 'PUT', body: { calendar: cal } }); toast('Сохранено'); setV(null); r.reload(); }}>Сохранить</Btn></Card>);
}

// ===================== Правила зарплаты =====================
export function AdminPay() {
  const r = useAsync(() => api('/api/metro/admin/work/pay'), []);
  const [v, setV] = useState(null), [test, setTest] = useState({ rate_hour: 400, hours_paid: 160, hours_night: 7.5, night_pct: 20, seniority_base: 50000, class_pct: 5, hours_holiday: 0, hours_evening: 0, split_base_hours: 0, salary: 60000, seniority_years: 4 });
  if (r.loading) return <Loading />;
  if (r.error) return <ErrorBox error={r.error} />;
  const P = v ?? r.data.pay, set = (p) => setV({ ...P, ...p });
  const res = computePay(P.lines.map((l) => (l.key === 'evening' && P.evening ? { ...l, status: 'confirmed' } : l)), test, '2026-12');
  const updL = (i, p) => set({ lines: P.lines.map((l, j) => (j === i ? { ...l, ...p } : l)) });
  const fErr = (f) => { try { parse(f); return null; } catch (e) { return e.message; } };
  return (<div class="container wide"><Header title="Метрополитен: правила зарплаты" back="/admin" right={<Btn disabled={!v} onClick={async () => { try { await api('/api/metro/admin/work/pay', { method: 'PUT', body: { pay: P } }); toast('Правила сохранены (предыдущая версия — в истории)'); setV(null); r.reload(); } catch (e) { toast(e.message, 'err'); } }}>Сохранить</Btn>} />
    <Card><h3>Ночные часы</h3><div class="row wrap" style="gap:8px"><Field label="Начало"><input type="time" value={P.night?.start || '22:00'} onInput={(e) => set({ night: { ...P.night, start: e.target.value } })} /></Field><Field label="Конец"><input type="time" value={P.night?.end || '06:00'} onInput={(e) => set({ night: { ...P.night, end: e.target.value } })} /></Field><Field label="Процент (не ниже 20)"><input type="number" value={P.night?.pct ?? 20} onInput={(e) => set({ night: { ...P.night, pct: Number(e.target.value) } })} /></Field></div><div class="small muted">Основание: {P.night?.source}</div>{Number(P.night?.pct) < 20 && <div class="error">Ниже минимума 20 % (ст. 154 ТК РФ, ПП № 436)</div>}</Card>
    <Card><h3>Надбавка «Старший машинист 5 %»: куда входит</h3><p class="small muted">По умолчанию надбавка не входит никуда — это отдельная строка. Включайте только по решению работодателя; каждый пункт отдельно.</p>
      {[['bonus', 'В базу премии 40 %'], ['district', 'В базу районного коэффициента 15 %'], ['advance', 'В аванс (1–15 число)']].map(([k, t]) => <label key={k} class="row" style="gap:8px"><input type="checkbox" checked={!!P.senior_in?.[k]} onChange={(e) => set({ senior_in: { ...(P.senior_in || {}), [k]: e.target.checked } })} /> {t}</label>)}</Card>
    <Card><h3>Вечерние часы</h3>{!P.evening ? <><p class="small muted">Действует единое правило: 16:00–22:00, 20 % × 1,12.</p><Btn kind="secondary" onClick={() => set({ evening: { ...EVENING_RULE } })}>Настроить</Btn></> :
      <div class="row wrap" style="gap:8px"><Field label="Начало"><input type="time" value={P.evening.start} onInput={(e) => set({ evening: { ...P.evening, start: e.target.value } })} /></Field><Field label="Конец"><input type="time" value={P.evening.end} onInput={(e) => set({ evening: { ...P.evening, end: e.target.value } })} /></Field><Field label="Ставка, %"><input type="number" value={P.evening.pct ?? ''} onInput={(e) => set({ evening: { ...P.evening, pct: Number(e.target.value) } })} /></Field><Field label="Типы смен"><input value={(P.evening.types || []).join(', ')} onInput={(e) => set({ evening: { ...P.evening, types: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) } })} /></Field><Field label="Источник локального правила"><input value={P.evening.source || ''} onInput={(e) => set({ evening: { ...P.evening, source: e.target.value } })} /></Field><Btn kind="ghost" onClick={() => set({ evening: null })}>Отключить</Btn></div>}</Card>
    <Card><h3>Таблица соответствий кодов</h3><p class="small muted">«точный код / префикс / явная отметка → вид смены → расчётная величина». «3…» и «1…» из диктовки — в черновике до подтверждения.</p>
      <div class="table-scroll"><table class="table"><thead><tr><th>Совпадение</th><th>Значение</th><th>Вид смены</th><th>Величина</th><th>Статус</th><th>Комментарий</th><th></th></tr></thead><tbody>{(P.code_map || []).map((m, i) => <tr key={i}>
        <td><select value={m.match} onChange={(e) => set({ code_map: P.code_map.map((x, j) => (j === i ? { ...x, match: e.target.value } : x)) })}><option value="exact">точный код</option><option value="prefix">префикс</option><option value="mark">отметка</option></select></td>
        <td><input value={m.value} onInput={(e) => set({ code_map: P.code_map.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) })} style="width:80px" /></td>
        <td><input value={m.kind} onInput={(e) => set({ code_map: P.code_map.map((x, j) => (j === i ? { ...x, kind: e.target.value } : x)) })} style="width:110px" /></td>
        <td><select value={m.metric} onChange={(e) => set({ code_map: P.code_map.map((x, j) => (j === i ? { ...x, metric: e.target.value } : x)) })}><option value="paid_all">вся оплачиваемая длительность</option><option value="count">число смен</option><option value="interval">длительность интервала</option><option value="fixed">фиксированная сумма</option></select></td>
        <td><select value={m.status} onChange={(e) => set({ code_map: P.code_map.map((x, j) => (j === i ? { ...x, status: e.target.value } : x)) })}><option value="draft">черновик</option><option value="confirmed">подтверждено</option><option value="off">выключено</option></select></td>
        <td><input value={m.note || ''} onInput={(e) => set({ code_map: P.code_map.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)) })} /></td>
        <td><button class="icon-btn" aria-label="Удалить" onClick={() => set({ code_map: P.code_map.filter((_, j) => j !== i) })}>✕</button></td></tr>)}</tbody></table></div>
      <Btn kind="ghost" onClick={() => set({ code_map: [...(P.code_map || []), { match: 'exact', value: '', kind: '', metric: 'paid_all', status: 'draft' }] })}>+ Строка</Btn></Card>
    <Card><h3>Начисления</h3><p class="small muted">Формулы: + − × / ( ), if(условие; да; нет), min, max, round(x; 2), scale(стаж; 1; 0,05; 3; 0,1). Имена показателей: {Object.entries(VARS).map(([k, t]) => <code key={k} title={t}>{k}</code>).reduce((a, x) => [...a, ' ', x], [])}. Можно ссылаться на другие начисления по ключу (base, night…).</p>
      {P.lines.map((l, i) => { const row = res.rows.find((x) => x.key === l.key); return <div class="tile-edit" key={i}>
        <div class="row wrap" style="gap:6px"><input value={l.title} onInput={(e) => updL(i, { title: e.target.value })} style="flex:1;min-width:140px" aria-label="Название" /><input class="mono" value={l.key} onInput={(e) => updL(i, { key: e.target.value.replace(/[^a-z0-9_]/gi, '') })} style="width:110px" aria-label="Ключ" />
          <select value={l.status || 'confirmed'} onChange={(e) => updL(i, { status: e.target.value })}><option value="confirmed">подтверждено</option><option value="draft">черновик (пример)</option><option value="needs_rule">ждёт локального документа</option></select>
          <label class="row"><input type="checkbox" checked={l.enabled !== false} onChange={(e) => updL(i, { enabled: e.target.checked })} /> включено</label><input type="number" value={l.order || 0} onInput={(e) => updL(i, { order: Number(e.target.value) })} style="width:70px" aria-label="Порядок" />
          <button class="icon-btn" aria-label="Удалить" onClick={() => set({ lines: P.lines.filter((_, j) => j !== i) })}>✕</button></div>
        <input class="mono" value={l.formula} onInput={(e) => updL(i, { formula: e.target.value })} style="width:100%" aria-label="Формула" />{fErr(l.formula) && <div class="small error">{fErr(l.formula)}</div>}
        <div class="row wrap" style="gap:6px"><input value={l.source || ''} placeholder="Источник" onInput={(e) => updL(i, { source: e.target.value })} style="flex:1" /><input value={l.missing_text || ''} placeholder="Текст «не настроено»" onInput={(e) => updL(i, { missing_text: e.target.value })} style="flex:1" /><input type="date" value={l.valid_from || ''} onInput={(e) => updL(i, { valid_from: e.target.value })} aria-label="С" /><input type="date" value={l.valid_to || ''} onInput={(e) => updL(i, { valid_to: e.target.value })} aria-label="По" /></div>
        <div class="small">Контрольный месяц: {row?.error ? <span class="warn-text">{row.error}</span> : <b>{row?.amount} ₽</b>}</div>
      </div>; })}
      <Btn kind="secondary" onClick={() => set({ lines: [...P.lines, { key: 'new' + P.lines.length, title: 'Новое начисление', formula: '0', order: P.lines.length + 1, status: 'draft', unit: '₽' }] })}>+ Добавить начисление</Btn></Card>
    <Card><h3>Проверка на контрольном месяце</h3><p class="small muted">Условные числа: ставка 400 ₽, ночные 7,5 ч, 20 % → 600 ₽; база старшинства 50 000 ₽ × 5 % → 2 500 ₽.</p>
      <div class="row wrap" style="gap:8px">{Object.keys(test).map((k) => <Field key={k} label={VARS[k] || k}><input type="number" step="0.01" value={test[k] ?? ''} onInput={(e) => setTest({ ...test, [k]: e.target.value === '' ? null : Number(e.target.value) })} style="width:120px" /></Field>)}</div>
      <table class="table small"><tbody>{res.rows.map((x) => <tr key={x.key}><td>{x.title}</td><td>{x.error ? <span class="warn-text">{x.error}</span> : `${x.amount} ₽`}</td></tr>)}<tr><td><b>Итого до удержаний</b></td><td><b>{res.total} ₽</b></td></tr></tbody></table></Card>
  </div>);
}

// ===================== Изменения инструкций (редактор) =====================
export function AdminChanges() {
  const r = useAsync(() => api('/api/metro/admin/work/changes'), []);
  const docs = useAsync(() => api('/api/metro/documents?all=1'), []);
  const [ed, setEd] = useState(null);
  if (r.loading) return <Loading />;
  const save = async (status) => { try { const b = { ...ed, status }; delete b.doc_code; if (ed.id) await api('/api/metro/admin/work/changes/' + ed.id, { method: 'PUT', body: b }); else await api('/api/metro/admin/work/changes', { method: 'POST', body: b }); toast(status === 'published' ? 'Изменение опубликовано' : 'Сохранено'); setEd(null); r.reload(); } catch (e) { toast(e.message, 'err'); } };
  return (<div class="container wide"><Header title="Изменения инструкций" back="/admin" right={<Btn onClick={() => setEd({ status: 'draft' })}>+ Изменение</Btn>} />
    <div class="list">{(r.data?.items || []).map((x) => <div class="list-item" key={x.id}><span class="grow"><b>{x.doc_code}</b> п. {x.clause || '—'} · с {x.effective_date || '—'} <Badge tone={x.status === 'published' ? 'green' : 'gray'}>{x.status === 'published' ? 'опубликовано' : 'черновик'}</Badge><br /><span class="small muted">{String(x.new_text).slice(0, 120)}</span></span><Btn kind="secondary" onClick={() => setEd(x)}>Изменить</Btn></div>)}{!r.data?.items?.length && <Empty>Пока нет изменений</Empty>}</div>
    {ed && <Modal title="Изменение в инструкции" onClose={() => setEd(null)} wide>
      <Field label="Документ"><select value={ed.doc_id || ''} onChange={(e) => setEd({ ...ed, doc_id: Number(e.target.value) })}><option value="">—</option>{(docs.data?.items || []).map((d) => <option key={d.id} value={d.id}>{d.code} {d.title}</option>)}</select></Field>
      <div class="row wrap" style="gap:8px"><Field label="Редакция"><input value={ed.edition || ''} onInput={(e) => setEd({ ...ed, edition: e.target.value })} /></Field><Field label="Пункт"><input value={ed.clause || ''} onInput={(e) => setEd({ ...ed, clause: e.target.value })} /></Field><Field label="Дата действия"><input type="date" value={ed.effective_date || ''} onInput={(e) => setEd({ ...ed, effective_date: e.target.value })} /></Field><Field label="Стр. прежней"><input type="number" value={ed.old_page || ''} onInput={(e) => setEd({ ...ed, old_page: Number(e.target.value) || null })} style="width:80px" /></Field><Field label="Стр. новой"><input type="number" value={ed.new_page || ''} onInput={(e) => setEd({ ...ed, new_page: Number(e.target.value) || null })} style="width:80px" /></Field></div>
      <Field label="Прежняя формулировка"><textarea rows={3} value={ed.old_text || ''} onInput={(e) => setEd({ ...ed, old_text: e.target.value })} /></Field>
      <Field label="Новая формулировка"><textarea rows={3} value={ed.new_text || ''} onInput={(e) => setEd({ ...ed, new_text: e.target.value })} /></Field>
      <div class="row wrap" style="gap:8px"><Field label="Ссылка на источник"><input value={ed.link || ''} onInput={(e) => setEd({ ...ed, link: e.target.value })} /></Field><Field label="Проверочный вопрос (№)"><input type="number" value={ed.question_id || ''} onInput={(e) => setEd({ ...ed, question_id: Number(e.target.value) || null })} /></Field></div>
      <div class="row" style="justify-content:flex-end;gap:8px">{ed.id && <Btn kind="ghost" onClick={async () => { if (confirm('Удалить?')) { await api('/api/metro/admin/work/changes/' + ed.id, { method: 'DELETE' }); setEd(null); r.reload(); } }}>Удалить</Btn>}<Btn kind="secondary" onClick={() => save('draft')}>Черновик</Btn><Btn onClick={() => save('published')}>Опубликовать</Btn></div>
    </Modal>}
  </div>);
}
