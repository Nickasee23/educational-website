// Администрирование → Метро → Исходные фото и «баранки» (ТЗ стр. 6–7):
// 1 загрузка комплекта (фото, тип документа, будни/выходные, путь, период) → 2 строки (ввод/распознавание) →
// 3 проверка рядом с фото (пропуски, сомнительное время, конфликты явок) → 4 публикация версии → 5 новая версия / откат.
import { useState } from 'preact/hooks';
import { api } from '../api.js';
import { Card, Btn, Field, Loading, ErrorBox, Empty, Badge, Modal, toast, useAsync, FileUpload, MediaImg } from '../ui.jsx';
import { checkRows } from '../lib/sheets-core.js';

const DOC = { track_sheet: 'Ведомость пути (распределение явок)', explain: 'Разъяснение смен', transitions: 'Таблица переходов', graph: 'График движения', other: 'Другое' };
const DAY = { weekday: 'Будни', weekend: 'Выходные' };
const ST = { draft: ['gray', 'черновик'], published: ['green', 'действует'], archived: ['gray', 'архив'] };

export function AdminSheets() {
  const r = useAsync(() => api('/api/metro/admin/work/sheets'), []);
  const [ed, setEd] = useState(null);
  if (r.loading) return <Loading />;
  if (r.error) return <ErrorBox error={r.error} />;
  const open = async (id) => { try { setEd((await api('/api/metro/admin/work/sheets/' + id)).item); } catch (e) { toast(e.message, 'err'); } };
  const act = async (id, what) => { try { const x = await api(`/api/metro/admin/work/sheets/${id}/${what}`, { method: 'POST' }); toast(what === 'publish' ? 'Опубликовано' : what === 'restore' ? 'Версия восстановлена' : 'Создан черновик новой версии'); r.reload(); if (x.id) open(x.id); } catch (e) { toast(e.message, 'err'); } };
  return (<>
    <p class="small muted">Загрузите фото комплекта, заполните строки (номер рейса/маршрут, время, исходная явка, кто фактически едет) и сверьте их с фото. После публикации разъяснения смен показывают «Баранка снята · едет N». Опубликованная версия не меняется: правки — через «Новая версия», прежняя уходит в архив и может быть восстановлена.</p>
    <Btn onClick={() => setEd({ title: '', doc_type: 'track_sheet', day_type: 'weekday', track: '1', media_ids: [], rows: [], status: 'draft' })}>+ Новый комплект</Btn>
    <div class="list" style="margin-top:8px">{r.data.items.map((x) => <div key={x.id} class="list-item"><span class="grow"><b>{x.title}</b> <Badge tone={ST[x.status][0]}>{ST[x.status][1]}</Badge> <span class="small muted">в. {x.version}</span><br />
      <span class="small muted">{DOC[x.doc_type]}{x.day_type ? ` · ${DAY[x.day_type]}` : ''}{x.track ? ` · путь ${x.track}` : ''}{x.station ? ` · ${x.station}` : ''} · фото {x.media_ids.length} · строк {x.n}{x.period_from ? ` · с ${x.period_from}` : ''}</span></span>
      <span class="row wrap" style="gap:4px"><Btn kind="secondary" onClick={() => open(x.id)}>{x.status === 'draft' ? 'Изменить' : 'Открыть'}</Btn>
        {x.status === 'draft' && <Btn kind="ghost" onClick={() => act(x.id, 'publish')}>Опубликовать</Btn>}
        {x.status === 'published' && <Btn kind="ghost" onClick={() => act(x.id, 'version')}>Новая версия</Btn>}
        {x.status === 'archived' && <Btn kind="ghost" onClick={() => confirm('Сделать эту версию действующей?') && act(x.id, 'restore')}>Откатить к этой</Btn>}</span></div>)}
      {!r.data.items.length && <Empty>Комплектов пока нет. Присланные фото ведомостей ст. Чкаловская (1 и 2 путь, рабочий и выходной) можно загрузить здесь.</Empty>}</div>
    {ed && <SheetEditor s={ed} onClose={() => setEd(null)} onSaved={() => { setEd(null); r.reload(); }} />}
  </>);
}

function SheetEditor({ s: s0, onClose, onSaved }) {
  const [s, setS] = useState(s0), [photo, setPhoto] = useState(0);
  const ro = s.status && s.status !== 'draft';
  const set = (p) => setS({ ...s, ...p });
  const setRow = (i, p) => set({ rows: s.rows.map((r, j) => (j === i ? { ...r, ...p } : r)) });
  const issues = checkRows(s.rows), bad = new Set(issues.map((x) => x.i));
  const save = async () => {
    try {
      const body = { title: s.title, doc_type: s.doc_type, day_type: s.day_type, track: s.track, station: s.station, period_from: s.period_from, period_to: s.period_to, media_ids: s.media_ids, rows: s.rows, note: s.note };
      if (s.id) await api('/api/metro/admin/work/sheets/' + s.id, { method: 'PUT', body }); else await api('/api/metro/admin/work/sheets', { method: 'POST', body });
      toast('Сохранено'); onSaved();
    } catch (e) { toast(e.message, 'err'); }
  };
  return (
    <Modal title={s.id ? s.title : 'Новый комплект'} onClose={onClose} wide>
      <div class="sheet-ed">
        <div class="sheet-photos">
          {s.media_ids.length ? <><MediaImg id={s.media_ids[photo]} alt={`Фото ${photo + 1}`} class="sheet-photo keep-colors" />
            <div class="row wrap" style="gap:4px">{s.media_ids.map((m, i) => <button key={m} class={`chip ${i === photo ? 'on' : ''}`} onClick={() => setPhoto(i)}>{i + 1}</button>)}{!ro && <Btn kind="ghost" onClick={() => { set({ media_ids: s.media_ids.filter((_, j) => j !== photo) }); setPhoto(0); }}>Убрать фото</Btn>}</div></>
            : <Empty>Фото не загружены</Empty>}
          {!ro && <FileUpload section="metro" accept="image/*" label="+ Фото страницы" onDone={(m) => set({ media_ids: [...s.media_ids, m.id] })} />}
        </div>
        <div class="sheet-form">
          <div class="row wrap" style="gap:8px">
            <Field label="Название"><input value={s.title} disabled={ro} onInput={(e) => set({ title: e.target.value })} placeholder="Чкаловская, 1 путь, рабочий №6" /></Field>
            <Field label="Тип документа"><select value={s.doc_type} disabled={ro} onChange={(e) => set({ doc_type: e.target.value })}>{Object.entries(DOC).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Field>
            <Field label="Тип дня"><select value={s.day_type || ''} disabled={ro} onChange={(e) => set({ day_type: e.target.value || null })}><option value="">—</option>{Object.entries(DAY).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Field>
            <Field label="Путь"><input value={s.track || ''} disabled={ro} onInput={(e) => set({ track: e.target.value })} style="width:70px" /></Field>
            <Field label="Станция"><input value={s.station || ''} disabled={ro} onInput={(e) => set({ station: e.target.value })} /></Field>
            <Field label="Действует с"><input type="date" value={s.period_from || ''} disabled={ro} onInput={(e) => set({ period_from: e.target.value })} /></Field>
          </div>
          <div class="table-scroll"><table class="table small sheet-rows"><thead><tr><th>#</th><th>Рейс / маршрут</th><th>Время</th><th>Исходная явка</th><th>Едет фактически</th><th>Примечание (основание)</th><th>Баранок</th><th>№ снятой</th><th>Фото</th><th /></tr></thead>
            <tbody>{s.rows.map((r, i) => <tr key={i} class={bad.has(i) ? 'row-warn' : ''}>
              <td>{i + 1}</td>
              {['route', 'time', 'plan', 'actual', 'note'].map((k) => <td key={k}><input value={r[k] || ''} disabled={ro} aria-label={k} onInput={(e) => setRow(i, { [k]: e.target.value })} style={k === 'note' ? 'min-width:140px' : 'width:80px'} /></td>)}
              <td><input type="number" min="0" max="20" value={r.baranki || ''} disabled={ro} aria-label="Число баранок" onInput={(e) => setRow(i, { baranki: Number(e.target.value) || undefined })} style="width:52px" /></td>
              <td><input type="number" min="1" max="20" value={r.lap || ''} disabled={ro} aria-label="Порядковый номер снятой баранки" title="Какая по счёту «баранка» снята (пусто — по времени строки)" onInput={(e) => setRow(i, { lap: Number(e.target.value) || undefined })} style="width:52px" /></td>
              <td><input type="number" min="1" value={r.photo || ''} disabled={ro} aria-label="Номер фото" onInput={(e) => setRow(i, { photo: Number(e.target.value) || null })} style="width:52px" onFocus={() => r.photo && setPhoto(r.photo - 1)} /></td>
              <td>{!ro && <button class="icon-btn" aria-label="Удалить строку" onClick={() => set({ rows: s.rows.filter((_, j) => j !== i) })}>✕</button>}</td></tr>)}</tbody></table></div>
          {!ro && <Btn kind="ghost" onClick={() => set({ rows: [...s.rows, { photo: photo + 1 }] })}>+ Строка</Btn>}
          {issues.length > 0 && <div class="warn small"><b>Требует внимания ({issues.length}):</b><ul>{issues.slice(0, 30).map((x) => <li key={x.text}>{x.text}</li>)}</ul></div>}
          <Field label="Примечание к комплекту"><textarea rows="2" value={s.note || ''} disabled={ro} onInput={(e) => set({ note: e.target.value })} /></Field>
        </div>
      </div>
      <div class="row modal-actions" style="justify-content:flex-end;gap:8px"><Btn kind="secondary" onClick={onClose}>Закрыть</Btn>{!ro && <Btn onClick={save}>Сохранить</Btn>}</div>
    </Modal>
  );
}
