import { useEffect, useMemo, useState } from 'preact/hooks';
import { api } from '../api.js';
import { useApp } from '../app.jsx';
import { Header, Card, Btn, Field, Badge, Modal, toast, navigate, ImagePicker, Loading } from '../ui.jsx';
import { QuestionInput } from './Attempt.jsx';
import { PRESETS, SCOPES, defaultPeriod, findConflicts, holidayStatus, themeStatus, fmtEkb, ekbLocal, validateHolidays, toMs, presetDate } from '../lib/holiday-core.js';
import { checkVideoUrl, VIDEO_HOSTS_NOTE } from '../lib/look.jsx';
import { HolidayGarland, HolidayCorner, PREVIEW_KEY, paletteOf } from '../lib/holiday.jsx';

// ===== Оформление → Праздничные темы =====
// Базовые настройки сайта (ключ site) не меняются: праздник хранится отдельно (ключ holidays) и после окончания сайт сам возвращается к базе.
const PAL = [['accent', 'Акцент'], ['header', 'Шапка'], ['bg', 'Фон'], ['text', 'Текст'], ['btn', 'Кнопки'], ['btnText', 'Текст кнопок'], ['glow', 'Свет активной плитки']];
const IMGS = [['header', 'Полоса под шапкой'], ['corner', 'Угловой узор'], ['metro', 'Обложка главной метро'], ['football', 'Обложка главной Арены'], ['bg', 'Фоновая картинка (главные экраны; обложка видеообоев)']];
const INT = { low: 'Сдержанно', normal: 'Обычно', high: 'Заметно' };
const uid = () => Math.random().toString(36).slice(2, 9);

export function AdminHolidays() {
  const { setSettings } = useApp();
  const [h, setH] = useState(null), [edit, setEdit] = useState(null), [prev, setPrev] = useState(null), [busy, setBusy] = useState(false);
  useEffect(() => { api('/api/admin/settings').then((s) => setH(normalize(s.holidays))).catch((e) => toast(e.message, 'err')); }, []);
  if (!h) return <Loading />;
  const conflicts = findConflicts(h);
  const st = holidayStatus(h);
  const persist = async (next, msg = 'Расписание сохранено') => {
    const err = validateHolidays(next);
    if (err) { toast(err, 'err'); return false; }
    setBusy(true);
    try { const clean = { ...next, themes: next.themes.map(({ image_urls, ...t }) => t) }; const fresh = await api('/api/admin/settings/holidays', { method: 'PUT', body: clean }); setH(next); if (fresh?.site) { delete fresh.site.photo_credits; setSettings(fresh); } toast(msg); return true; }
    catch (e) { toast(e.message, 'err'); return false; } finally { setBusy(false); }
  };
  const upd = (t) => ({ ...h, themes: h.themes.map((x) => (x.id === t.id ? t : x)) });
  const applyNow = (t) => persist({ ...upd({ ...t, enabled: true }), override: { mode: 'theme', id: t.id, until: t.end ? new Date(toMs(t.end)).toISOString() : null } }, `«${t.name}» применена сейчас`);
  const backToBase = () => {
    const cur = st.current;
    // показ прекращается сразу; запланированные позже темы продолжают работать по расписанию
    const until = cur?.end ? new Date(toMs(cur.end)).toISOString() : new Date(Date.now() + 86400e3).toISOString();
    return persist({ ...h, override: { mode: 'base', until } }, 'Возвращена базовая тема');
  };
  const copy = (t) => { const c = { ...structuredClone(t), id: uid(), name: `${t.name} (копия)`, custom: true, enabled: false }; setH({ ...h, themes: [...h.themes, c] }); setEdit(c); };
  const own = () => { const [s, e] = [ekbLocal(), ekbLocal(Date.now() + 7 * 86400e3)]; const c = { id: uid(), preset: 'custom', name: 'Свой набор', custom: true, enabled: false, scope: 'all', start: s, end: e, priority: 0, intensity: 'normal', animation: false, palette: { ...PRESETS.custom.palette }, images: {} }; setH({ ...h, themes: [...h.themes, c] }); setEdit(c); };
  const preview = (t) => { sessionStorage.setItem(PREVIEW_KEY, JSON.stringify({ ...t, image_urls: t.image_urls || {} })); dispatchEvent(new Event('uc-holiday')); setPrev(t); };
  return (
    <div class="container wide">
      <Header title="Праздничные темы" back="/admin" />
      <Card class="hol-status">
        <div><b>Сейчас:</b> {st.override?.mode === 'base' ? `базовая тема (праздник выключен вручную до ${fmtDate(st.override.until)})` : st.current ? `«${st.current.name}» — ${SCOPES[st.current.scope || 'all']}, до ${fmtEkb(st.current.end)}` : 'базовая тема'}</div>
        <div><b>Следующая:</b> {st.next ? `«${st.next.name}» с ${fmtEkb(st.next.start)} (время Екатеринбурга)` : 'не запланирована'}</div>
        <div class="row wrap"><Btn kind="secondary" disabled={busy} onClick={backToBase}>Вернуть базовую тему</Btn><Btn kind="ghost" onClick={own}>+ Собрать свой набор</Btn></div>
        {conflicts.length > 0 && <div class="notice">Конфликт: {conflicts.map(([a, b]) => `«${a.name}» и «${b.name}»`).join('; ')} — периоды пересекаются для одной области. Измените даты или задайте разный приоритет.</div>}
        <p class="small muted">Смена темы меняет только оформление: права, сроки матчей, результаты экзаменов и публикация материалов не затрагиваются. Учебные фото, схемы, оригиналы и JPEG-памятки сохраняют свои цвета. Звук выключен; движение (снег) — только на главных экранах и отключается в личном кабинете или системной настройкой «уменьшить движение».</p>
      </Card>
      <p class="small muted">Тем в галерее: {h.themes.length}. Время начала и окончания — по Екатеринбургу; после окончания сайт сам возвращается к базовому оформлению.</p>
      <div class="hol-gallery">
        {h.themes.map((t) => { const s = themeStatus(h, t); return (
          <Card key={t.id} class={`hol-card st-${s.code}`}>
            <ThemeThumb t={t} />
            {PRESETS[t.preset]?.group && <div class="small muted">{PRESETS[t.preset].group}</div>}
            <div class="row"><b class="grow">{t.name}</b><Badge tone={{ live: 'green', planned: 'blue', paused: 'orange', past: 'gray', off: 'gray' }[s.code]}>{s.text}</Badge></div>
            <div class="small muted">{SCOPES[t.scope || 'all']} · {t.start ? `${fmtEkb(t.start)} — ${fmtEkb(t.end)}` : 'даты не заданы'} · {INT[t.intensity || 'normal']}{t.priority ? ` · приоритет ${t.priority}` : ''}</div>
            <div class="row wrap">
              <Btn kind="ghost" onClick={() => preview(t)}>Предпросмотр</Btn>
              <Btn kind="ghost" disabled={busy} onClick={() => applyNow(t)}>Включить сейчас</Btn>
              <Btn kind="ghost" onClick={() => setEdit(structuredClone(t))}>{t.custom ? 'Настроить' : 'По расписанию'}</Btn>
              {!t.custom && <Btn kind="ghost" onClick={() => copy(t)}>Редактировать копию</Btn>}
              {(t.enabled || h.override?.id === t.id) && <Btn kind="ghost" disabled={busy} onClick={() => persist({ ...upd({ ...t, enabled: false }), override: h.override?.id === t.id ? null : h.override }, `«${t.name}» выключена`)}>Выключить</Btn>}
            </div>
          </Card>); })}
      </div>
      {edit && <ThemeEditor t={edit} h={h} onClose={() => setEdit(null)} onPreview={preview} onSave={async (t) => { if (await persist({ ...h, themes: h.themes.some((x) => x.id === t.id) ? h.themes.map((x) => (x.id === t.id ? t : x)) : [...h.themes, t] })) setEdit(null); }} />}
      {prev && <PreviewFrames t={prev} onClose={() => { sessionStorage.removeItem(PREVIEW_KEY); dispatchEvent(new Event('uc-holiday')); setPrev(null); }} />}
    </div>
  );
}
const fmtDate = (iso) => (iso ? fmtEkb(ekbLocal(Date.parse(iso))) : '—');

/** Галерея строится из готовых наборов + сохранённых тем владельца */
function normalize(saved) {
  const themes = Array.isArray(saved?.themes) ? saved.themes.slice() : [];
  for (const [k, p] of Object.entries(PRESETS)) {
    if (k === 'custom' || themes.some((t) => t.id === k)) continue;
    const [s, e] = defaultPeriod(k);
    themes.push({ id: k, preset: k, name: p.name, enabled: false, scope: 'all', start: s, end: e, priority: p.priority || 0, intensity: 'normal', animation: !!p.snow, palette: { ...p.palette }, images: {}, ...(p.birthday ? { mode: 'center' } : {}), ...(p.easter ? { calendar: 'orthodox' } : {}) });
  }
  return { themes, override: saved?.override || null };
}

function ThemeThumb({ t }) {
  const pal = paletteOf(t, 'other');
  return (
    <div class={`hol-thumb hol-${t.preset}`} style={{ background: pal.bg, color: pal.text }}>
      <div class="hol-thumb-bar" style={{ background: pal.header }}><HolidayGarland theme={t} pal={pal} /></div>
      <HolidayCorner theme={t} pal={pal} pos="br" small />
      <div class="hol-thumb-tiles">{[0, 1, 2].map((i) => <span key={i} style={{ background: i === 0 ? pal.accent : '#fff', boxShadow: i === 0 ? `0 0 10px ${pal.glow}` : 'none' }} />)}</div>
      <span class="hol-thumb-btn" style={{ background: pal.btn, color: pal.btnText }}>Кнопка</span>
    </div>
  );
}

function ThemeEditor({ t: init, h, onClose, onSave, onPreview }) {
  const [t, setT] = useState(init);
  const set = (p) => setT({ ...t, ...p });
  const others = { ...h, themes: h.themes.map((x) => (x.id === t.id ? t : x)).concat(h.themes.some((x) => x.id === t.id) ? [] : [t]) };
  const conf = findConflicts(others).filter(([a, b]) => a.id === t.id || b.id === t.id);
  const pal = { ...(PRESETS[t.preset]?.palette || PRESETS.custom.palette), ...(t.palette || {}) };
  return (
    <Modal title={`Тема «${t.name}»`} onClose={onClose} wide>
      <div class="grid2">
        <div>
          <Field label="Название"><input value={t.name} onInput={(e) => set({ name: e.target.value })} /></Field>
          <div class="row wrap">
            <Field label="Начало (Екатеринбург)"><input type="datetime-local" value={t.start || ''} onInput={(e) => set({ start: e.target.value })} /></Field>
            <Field label="Окончание (Екатеринбург)"><input type="datetime-local" value={t.end || ''} onInput={(e) => set({ end: e.target.value })} /></Field>
          </div>
          <div class="row wrap">
            <Field label="Область"><select value={t.scope || 'all'} onChange={(e) => set({ scope: e.target.value })}>{Object.entries(SCOPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Приоритет (при пересечении)"><input type="number" value={t.priority || 0} onInput={(e) => set({ priority: Number(e.target.value) || 0 })} /></Field>
          </div>
          <div class="row wrap">
            <Field label="Интенсивность оформления"><select value={t.intensity || 'normal'} onChange={(e) => set({ intensity: e.target.value })}>{Object.entries(INT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <label class="row"><input type="checkbox" checked={t.animation !== false} onChange={(e) => set({ animation: e.target.checked })} /> Анимация (мягкий снег на главных экранах)</label>
          </div>
          <PresetFields t={t} set={set} />
          <Field label="Видеообои по ссылке (главные экраны)" hint={VIDEO_HOSTS_NOTE}><input value={t.video_url || ''} placeholder="https://…/video.mp4" onInput={(e) => set({ video_url: e.target.value.trim() })} /></Field>
          {t.video_url && checkVideoUrl(t.video_url) && <div class="error-text small">{checkVideoUrl(t.video_url)}</div>}
          <label class="row"><input type="checkbox" checked={!!t.enabled} onChange={(e) => set({ enabled: e.target.checked })} /> Включить по расписанию</label>
          {conf.length > 0 && <div class="notice">Пересекается с {conf.map(([a, b]) => `«${(a.id === t.id ? b : a).name}»`).join(', ')} для той же области. Измените даты или поставьте этой теме другой приоритет — тема с большим приоритетом показывается поверх.</div>}
        </div>
        <div>
          <h4>Палитра</h4>
          <div class="pal-grid">{PAL.map(([k, l]) => <label key={k} class="pal-item"><input type="color" value={pal[k] || '#000000'} onInput={(e) => set({ palette: { ...(t.palette || {}), [k]: e.target.value } })} /><span class="small">{l}</span></label>)}</div>
          <h4>Декоративные изображения (свой набор из загруженных материалов)</h4>
          {IMGS.map(([k, l]) => <ImagePicker key={k} label={l} section="design" value={t.images?.[k] || null} onChange={(v) => set({ images: { ...(t.images || {}), [k]: v } })} />)}
          <ThemeThumb t={t} />
        </div>
      </div>
      <div class="row wrap">
        <Btn disabled={conf.length > 0} onClick={() => onSave(t)}>Сохранить расписание</Btn>
        <Btn kind="secondary" onClick={() => onPreview(t)}>Предпросмотр на экранах</Btn>
        <Btn kind="ghost" onClick={onClose}>Отмена</Btn>
      </div>
    </Modal>
  );
}

/** Поля особых тем: независимость (страна/название/дата/цвета), день рождения (общий/личный, поздравление), Пасха (расчёт/ручная дата) */
function PresetFields({ t, set }) {
  const p = PRESETS[t.preset] || {};
  const y = Number(ekbLocal().slice(0, 4));
  const period = (patch) => { const nt = { ...t, ...patch }; const [s, e] = defaultPeriod(t.preset, Date.now(), nt); return { ...patch, ...(s ? { start: s, end: e } : {}) }; };
  return (<>
    {p.note && <p class="small muted">{p.note}</p>}
    {t.preset === 'independence' && <div class="row wrap">
      <Field label="Страна"><input value={t.country || ''} onInput={(e) => set({ country: e.target.value })} /></Field>
      <Field label="Название события"><input value={t.title || ''} onInput={(e) => set({ title: e.target.value })} /></Field>
      <Field label="Дата (ежегодно)"><input type="date" value={t.date_md ? `${y}-${t.date_md}` : ''} onInput={(e) => set(period({ date_md: e.target.value.slice(5) }))} /></Field>
      <Field label="Цвета флага"><div class="row">{[0, 1, 2].map((i) => <input key={i} type="color" value={(t.flag || [])[i] || ['#0b5cad', '#ffffff', '#ffd166'][i]} onInput={(e) => { const f = [...(t.flag || ['#0b5cad', '#ffffff', '#ffd166'])]; f[i] = e.target.value; set({ flag: f }); }} />)}</div></Field>
    </div>}
    {t.preset === 'birthday' && <>
      <Field label="Чей день рождения"><select value={t.mode || 'center'} onChange={(e) => set({ mode: e.target.value })}><option value="center">Общий — день рождения центра (по датам темы)</option><option value="personal">Личный — каждому пользователю в его день рождения из профиля</option></select></Field>
      {t.mode !== 'personal' && <Field label="Сколько лет центру (для {лет})"><input value={t.age || ''} onInput={(e) => set({ age: e.target.value })} style="max-width:120px" /></Field>}
      <Field label="Поздравление" hint="Подстановки: {имя}, {лет}. Пользователь может скрыть его до следующего года."><textarea rows="2" value={t.greeting || ''} onInput={(e) => set({ greeting: e.target.value })} placeholder={t.mode === 'personal' ? 'С днём рождения, {имя}!' : 'Учебному центру — {лет}!'} /></Field>
    </>}
    {t.preset === 'independence' && <Field label="Подпись на главных экранах (необязательно)"><input value={t.greeting || ''} onInput={(e) => set({ greeting: e.target.value })} /></Field>}
    {p.easter && <div class="row wrap">
      <Field label="Календарь расчёта"><select value={t.calendar || 'orthodox'} onChange={(e) => set(period({ calendar: e.target.value }))}><option value="orthodox">Православная Пасха</option><option value="western">Западная Пасха</option></select></Field>
      <Field label={`Дата на ${y + (presetDate('easter', y, t) < ekbLocal().slice(0, 10) ? 1 : 0)} (проверьте)`} hint="Рассчитано автоматически; измените, если нужно — дата хранится для этого года">
        {(() => { const yy = y + (presetDate('easter', y, t) < ekbLocal().slice(0, 10) ? 1 : 0); return <input type="date" value={presetDate('easter', yy, t)} onInput={(e) => set(period({ dates: { ...(t.dates || {}), [yy]: e.target.value } }))} />; })()}
      </Field>
    </div>}
    {(p.rule || p.easter) && <p class="small muted">Ближайшая дата: {presetDate(t.preset, Number((t.start || ekbLocal()).slice(0, 4)), t) || '—'} — период можно поправить вручную выше.</p>}
  </>);
}

/** Проверка на реальных экранах до публикации: вход, главная метро, футбол и экран вопроса в мобильном виде (тема видна только в этой вкладке) */
function PreviewFrames({ t, onClose }) {
  const base = location.href.split('#')[0];
  const screens = [['Вход', '/login?preview=1'], ['Главная метро', '/metro'], ['Арена', '/football'], ['Экран вопроса', '/holiday-demo']];
  return (
    <Modal title={`Предпросмотр: ${t.name}`} onClose={onClose} wide>
      <p class="small muted">Тема показана только в этой вкладке и не опубликована. Закройте окно, чтобы выйти из предпросмотра.</p>
      <div class="frames">{screens.map(([n, p]) => <div class="frame" key={p}><div class="small">{n}</div><iframe src={`${base}#${p}`} title={n} loading="lazy" /></div>)}</div>
    </Modal>
  );
}

/** Демонстрационный экран вопроса: проверка читаемости вариантов, выделения верного/ошибочного ответа и таймера в любой палитре */
export function HolidayDemoTest() {
  const [v, setV] = useState(1), [review, setReview] = useState(false);
  const body = { text: 'Пример: какое рабочее давление в напорной магистрали?', options: ['6,3–8,2 ат', '4,8–5,2 ат', '3,4–3,6 ат'], correct: 0 };
  return (
    <div class="container narrow">
      <Header title="Экран вопроса (пример)" back="/admin/holidays" />
      <div class="timer">Осталось 4:12</div>
      <Card class="question"><div class="q-num">Вопрос 1 из 5</div><div class="q-text">{body.text}</div>
        <QuestionInput type="single" body={body} value={v} onChange={setV} disabled={review} review={review} /></Card>
      <Btn onClick={() => setReview(!review)}>{review ? 'Скрыть разбор' : 'Показать разбор (верно/ошибка)'}</Btn>
    </div>
  );
}
