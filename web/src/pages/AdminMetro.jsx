import { useState, useRef } from 'preact/hooks';
import { api, mediaUrl, uploadFile } from '../api.js';
import { Pager, Header, Card, Btn, Field, Modal, useAsync, Loading, ErrorBox, Empty, ImagePicker, StatusBadge, Badge, toast, navigate, fmtDate, DIFF, Markdown } from '../ui.jsx';
import { CrudTable, FormFields } from './AdminCore.jsx';
import { QuestionInput, PointInput } from './Attempt.jsx';

const STATUS = { key: 'status', label: 'Статус', type: 'status' };

export function AdminMetro() {
  const [tab, setTab] = useState('docs');
  const docs = useAsync(() => api('/api/metro/admin/documents?lite=1'), []);
  const docOpts = (docs.data?.items || []).map((d) => [d.id, d.code]);
  const T = [['docs', 'Документы'], ['tickets', 'Билеты'], ['groups', 'Группы'], ['videos', 'Видео'], ['memos', 'Памятки'], ['repeat', 'Повторение →']];
  const topicsLink = <a class="btn btn-ghost" href="#/admin/topics">Темы, подтемы и связи →</a>;
  return (
    <div class="container wide">
      <Header title="Метрополитен: материалы" back="/admin" right={topicsLink} />
      <div class="tabs">{T.map(([k, t]) => <button key={k} class={tab === k ? 'active' : ''} onClick={() => (k === 'repeat' ? navigate('/admin/metro/repeat') : setTab(k))}>{t}</button>)}</div>
      {tab === 'docs' && <CrudTable title="Документы" path="/api/metro/admin/documents" onSaved={docs.reload} newDefaults={{ status: 'draft' }}
        fields={[{ key: 'code', label: 'Обозначение', required: true }, { key: 'title', label: 'Название', required: true }, { key: 'topic', label: 'Тема' }, { key: 'equipment', label: 'Оборудование (через запятую)' }, { key: 'edition', label: 'Редакция / дата' }, { key: 'sort', label: 'Порядок', type: 'number' }, STATUS, { key: 'source_note', label: 'Происхождение, нечитаемые страницы', type: 'textarea', rows: 3 }]}
        extraActions={(it) => <><Btn kind="secondary" onClick={() => navigate(`/admin/metro/doc/${it.id}`)}>Комплект</Btn>{it.needs_review_note && <Badge tone="orange">пересмотреть</Badge>}</>} />}
      {tab === 'tickets' && <CrudTable title="Билеты (вопросы билета — кнопка «Вопросы»)" path="/api/metro/admin/tickets" newDefaults={{ status: 'published' }}
        fields={[{ key: 'number', label: '№', type: 'number' }, { key: 'title', label: 'Название' }, STATUS, { key: 'note', label: 'Примечание', type: 'textarea', rows: 2 }]}
        extraActions={(it) => <Btn kind="secondary" onClick={() => navigate(`/admin/questions/metro?ticket_id=${it.id}&title=${encodeURIComponent(it.title)}`)}>Вопросы</Btn>} />}
      {tab === 'groups' && <CrudTable title="Группы документов для групповых тестов" path="/api/metro/admin/groups" fields={[{ key: 'title', label: 'Название' }, { key: 'doc_ids', label: 'Документы', type: 'multiselect', options: docOpts }]} />}
      {tab === 'videos' && <p class="muted small">Обложка: своя картинка, кадр из ролика (кнопка «Кадр для обложки») или превью площадки (YouTube). Без них — обложка темы или фирменная из «Оформления» (ключи изображений <code>video_topic:Тема</code> и <code>video_default</code>).</p>}
      {tab === 'videos' && <CrudTable title="Видеотека" path="/api/metro/admin/videos" newDefaults={{ status: 'published', doc_ids: [] }} extraActions={(it) => it.media_id ? <FrameCoverBtn video={it} path="/api/metro/admin/videos" section="metro" /> : null}
        fields={[{ key: 'title', label: 'Название' }, { key: 'topic', label: 'Тема' }, { key: 'subtopic', label: 'Подтема', list: false }, { key: 'equipment', label: 'Тип оборудования' }, { key: 'cover_media_id', label: 'Обложка 16:9 (без неё — пиктограмма темы)', type: 'image', section: 'metro' }, { key: 'description', label: 'Описание', type: 'textarea', rows: 3 }, { key: 'media_id', label: 'Файл видео (в хранилище)', type: 'media', section: 'metro', accept: 'video/*' }, { key: 'external_url', label: 'или ссылка (YouTube, VK, Rutube, Яндекс.Диск)' }, { key: 'doc_ids', label: 'Связанные инструкции', type: 'multiselect', options: docOpts, list: false }, STATUS]} />}
      {tab === 'memos' && <CrudTable title="Памятки (редактор открывается на всю страницу)" path="/api/metro/admin/memos" readOnly
        fields={[{ key: 'title', label: 'Название' }, { key: 'chapter', label: 'Глава' }, { key: 'equipment', label: 'Оборудование' }, { key: 'doc_id', label: 'Документ', type: 'select', options: docOpts }, STATUS]}
        extraActions={(it) => <Btn kind="secondary" onClick={() => navigate(`/admin/memo/${it.id}`)}>Открыть редактор</Btn>} />}
      {tab === 'memos' && <p><Btn onClick={() => navigate('/admin/memo/new')}>Новая памятка</Btn></p>}
    </div>
  );
}

/** Кадр из загруженного ролика → обложка (ТЗ 29.11, A44): выбор момента ползунком, «Взять кадр», сохранение как изображение 16:9 */
export function FrameCoverBtn({ video, path, section }) {
  const [open, setOpen] = useState(false), [src, setSrc] = useState(null), [t, setT] = useState(0), [dur, setDur] = useState(0), [busy, setBusy] = useState(false);
  const ref = useRef();
  const show = async () => { setOpen(true); try { setSrc(await mediaUrl(video.media_id)); } catch (e) { toast(e.message, 'err'); } };
  const take = async () => {
    const v = ref.current; if (!v) return;
    setBusy(true);
    try {
      const W = 1280, H = 720, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const ctx = cv.getContext('2d'); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      const k = Math.max(W / v.videoWidth, H / v.videoHeight), w = v.videoWidth * k, h = v.videoHeight * k; // единое кадрирование 16:9
      ctx.drawImage(v, (W - w) / 2, (H - h) / 2, w, h);
      const blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.86));
      const m = await uploadFile(new File([blob], `cover-${video.id}-${Math.round(t)}s.jpg`, { type: 'image/jpeg' }), { section, visibility: 'private' });
      await api(`${path}/${video.id}`, { method: 'PUT', body: { ...video, cover_media_id: m.id } });
      toast('Обложка сохранена'); setOpen(false);
    } catch (e) { toast(e.name === 'SecurityError' ? 'Браузер не дал взять кадр с этого источника — загрузите обложку картинкой' : e.message, 'err'); } finally { setBusy(false); }
  };
  return (<>
    <Btn kind="ghost" onClick={show}>Кадр для обложки</Btn>
    {open && <Modal title={`Обложка: ${video.title}`} onClose={() => setOpen(false)} wide>
      {!src ? <Loading /> : <>
        <video ref={ref} src={src} crossOrigin="anonymous" muted playsInline preload="auto" class="frame-video" onLoadedMetadata={(e) => { setDur(e.target.duration || 0); e.target.currentTime = Math.min(3, (e.target.duration || 0) / 3); }} onSeeked={(e) => setT(e.target.currentTime)} />
        <input type="range" min="0" max={dur || 0} step="0.1" value={t} onInput={(e) => { setT(Number(e.target.value)); ref.current.currentTime = Number(e.target.value); }} style="width:100%" aria-label="Момент ролика" />
        <div class="row"><span class="muted grow">{Math.floor(t / 60)}:{String(Math.floor(t % 60)).padStart(2, '0')} из {Math.floor(dur / 60)}:{String(Math.floor(dur % 60)).padStart(2, '0')}</span><Btn disabled={busy} onClick={take}>{busy ? 'Сохранение…' : 'Взять этот кадр'}</Btn></div>
      </>}
    </Modal>}
  </>);
}

export function AdminDoc({ id }) {
  const r = useAsync(() => api(`/api/metro/documents/${id}`), [id]);
  const roles = useAsync(() => api('/api/admin/roles').catch(() => ({ roles: [] })), []);
  const [doc, setDoc] = useState(null);
  const [mats, setMats] = useState(null);
  const [matTab, setMatTab] = useState('lecture'), [preview, setPreview] = useState(false);
  if (r.loading || !r.data) return r.error ? <ErrorBox error={r.error} /> : <Loading />;
  const d = doc || { ...r.data.document, role_ids: r.data.role_ids };
  const m = mats || { lecture: r.data.lecture || { content: '', status: 'draft' }, summary: r.data.summary || { content: '', status: 'draft' } };
  const saveDoc = async (extra = {}) => { try { await api(`/api/metro/admin/documents/${id}`, { method: 'PUT', body: { ...d, ...extra } }); toast('Сохранено'); r.reload(); setDoc(null); } catch (e) { toast(e.message, 'err'); } };
  const saveMat = async (kind) => { try { await api(`/api/metro/admin/documents/${id}/materials/${kind}`, { method: 'PUT', body: m[kind] }); toast('Сохранено'); } catch (e) { toast(e.message, 'err'); } };
  const metroRoles = (roles.data?.roles || []).filter((x) => x.section === 'metro').map((x) => [x.id, x.title]);
  return (
    <div class="container wide">
      <Header title={`Комплект: ${d.code}`} back="/admin/metro" right={<a class="btn btn-ghost" href={`#/metro/doc/${id}`}>Предпросмотр</a>} />
      {d.needs_review_note && <Card class="warn">{d.needs_review_note} <Btn kind="ghost" onClick={() => saveDoc({ needs_review_note: null })}>Отметить пересмотренным</Btn></Card>}
      <div class="grid2">
        <Card>
          <h3>Карточка</h3>
          <FormFields value={d} onChange={setDoc} fields={[{ key: 'code', label: 'Обозначение' }, { key: 'title', label: 'Название' }, { key: 'topic', label: 'Тема' }, { key: 'equipment', label: 'Оборудование (через запятую)' }, { key: 'edition', label: 'Редакция / дата' }, STATUS,
            { key: 'original_media_id', label: 'Оригинал (PDF)', type: 'media', section: 'metro', accept: '.pdf,.doc,.docx,image/*' },
            { key: 'role_ids', label: 'Доступ только для ролей (пусто — всем ролям метро)', type: 'multiselect', options: metroRoles },
            { key: 'source_note', label: 'Происхождение, нечитаемые страницы', type: 'textarea', rows: 3 }]} />
          <div class="row"><Btn onClick={() => saveDoc()}>Сохранить</Btn><Btn kind="secondary" onClick={() => saveDoc({ new_edition: true })} title="Отметит связанные материалы для пересмотра">Сохранить как новую редакцию</Btn></div>
        </Card>
        <Card>
          <div class="tabs">{[['lecture', 'Лекция'], ['summary', 'Конспект']].map(([k, t]) => <button key={k} class={matTab === k ? 'active' : ''} onClick={() => setMatTab(k)}>{t}</button>)}
            <button class={preview ? 'active' : ''} onClick={() => setPreview(!preview)}>Предпросмотр</button></div>
          <p class="muted small">Лекция и конспект редактируются и сохраняются отдельно: сохранение одного не меняет другой. Подразделы — заголовки «## 1.2 Название»: по ним строится оглавление и ИИ-помощник делит лекцию на главы.</p>
          {[matTab].map((k) => (
            <div key={k} class="mat-edit">
              <div class="row"><h3 class="grow">{k === 'lecture' ? 'Лекция' : 'Конспект'}</h3>
                <select value={m[k].status} onChange={(e) => setMats({ ...m, [k]: { ...m[k], status: e.target.value } })}><option value="draft">Черновик</option><option value="published">Опубликовано</option><option value="unpublished">Снято</option></select>
                {m[k].ai_generated ? <Badge tone="orange">черновик ИИ — сверьте</Badge> : null}</div>
              {preview ? <div class="md-preview"><Markdown text={m[k].content} /></div> : <textarea rows={22} value={m[k].content} onInput={(e) => setMats({ ...m, [k]: { ...m[k], content: e.target.value } })} />}
              <div class="row"><Btn onClick={() => saveMat(k)}>Сохранить</Btn><span class="muted small">Markdown: ## заголовок, - список, **жирный**</span></div>
            </div>
          ))}
        </Card>
      </div>
      <ItemTopics kind="document" id={Number(id)} />
      <QuestionBuilder section="metro" filter={{ document_id: Number(id) }} docOptions={[[Number(id), d.code]]} />
    </div>
  );
}

export function AdminQuestions({ section }) {
  const q = Object.fromEntries(new URLSearchParams(location.hash.split('?')[1] || ''));
  const filter = q.ticket_id ? { ticket_id: Number(q.ticket_id) } : q.document_id ? { document_id: Number(q.document_id) } : {};
  const docs = useAsync(() => (section === 'metro' ? api('/api/metro/admin/documents?lite=1') : Promise.resolve({ items: [] })), []);
  return (
    <div class="container wide">
      <Header title={`Вопросы${q.title ? ': ' + q.title : section === 'football' ? ': банк футбола' : ''}`} back />
      <QuestionBuilder section={section} filter={filter} docOptions={(docs.data?.items || []).map((d) => [d.id, d.code])} />
    </div>
  );
}

const TYPES = { single: 'Один вариант', multi: 'Несколько вариантов', text: 'Слово / пропуск', blanks: 'Несколько пропусков', fragment: 'Найти фрагмент в тексте', number: 'Число', slider: 'Ползунок', order: 'Последовательность', match: 'Сопоставление пар', point: 'Точка на фото / схеме', essay: 'Развёрнутый ответ / кейс', case_map: 'Практический кейс с картой' };

/** Общий конструктор вопросов для метро и футбола */
export function QuestionBuilder({ section, filter = {}, docOptions = [] }) {
  const qs = new URLSearchParams({ section, ...Object.fromEntries(Object.entries(filter).map(([k, v]) => [k, String(v)])) });
  const [offset, setOffset] = useState(0);
  const r = useAsync(() => api(`/api/questions?${qs}&limit=50&offset=${offset}`), [qs.toString(), offset]);
  const [edit, setEdit] = useState(null);
  const save = async () => {
    try {
      const body = { ...edit, section, ...filter };
      const x = edit.id ? await api(`/api/questions/${edit.id}`, { method: 'PUT', body }) : await api('/api/questions', { method: 'POST', body });
      if (x.errors?.length) toast(`Сохранено как черновик: ${x.errors.join('; ')}`, 'err'); else toast('Сохранено');
      setEdit(null); r.reload();
    } catch (e) { toast(e.message, 'err'); }
  };
  const blank = { type: 'single', difficulty: section === 'football' ? 'easy' : 'medium', max_points: 1, status: 'published', body: { text: '', options: ['', ''], correct: 0 } };
  return (
    <Card>
      <div class="row"><h3 class="grow">Банк вопросов ({r.data?.total ?? '…'})</h3><Btn onClick={() => setEdit(structuredClone(blank))}>Добавить вопрос</Btn></div>
      {section === 'football' && <p class="muted small">В тест футбола попадают только автопроверяемые типы (варианты, слово, число, порядок и т. п.) — результат виден сразу. Развёрнутые ответы и схемы для футбола сохраняются как черновик.</p>}
      {r.loading ? <Loading /> : <ErrorBox error={r.error} />}
      <div class="list">{r.data?.items.map((q) => (
        <div class="list-item" key={q.id}>
          <span class="grow"><b>{q.body.text?.slice(0, 160) || '(без текста)'}</b><br /><span class="muted small">{TYPES[q.type]} · {DIFF[q.difficulty]} · {q.max_points} б. · v{q.version}{q.source_ref ? ` · ${q.source_ref}` : ''}</span></span>
          <StatusBadge status={q.status} />{q.ai_generated ? <Badge tone="orange">ИИ</Badge> : null}{q.is_sample ? <Badge tone="orange">Пример</Badge> : null}
          <Btn kind="ghost" onClick={() => setEdit(structuredClone(q))}>Изменить</Btn>
          <Btn kind="ghost" onClick={async () => { if (confirm('Удалить вопрос? Если он уже был в попытках — он будет снят с публикации.')) { const x = await api(`/api/questions/${q.id}`, { method: 'DELETE' }); if (x.note) toast(x.note); r.reload(); } }}>✕</Btn>
        </div>))}</div>
      {r.data && !r.data.items.length && <Empty>Вопросов пока нет</Empty>}
      <Pager data={r.data} onOffset={setOffset} />
      {edit && <Modal title={edit.id ? `Вопрос #${edit.id} (изменение ключа создаст новую версию)` : 'Новый вопрос'} onClose={() => setEdit(null)} wide>
        <QuestionEditor q={edit} onChange={setEdit} docOptions={section === 'metro' && !filter.document_id ? docOptions : []} />
        <div class="row"><Btn onClick={save}>Сохранить</Btn><Btn kind="ghost" onClick={() => setEdit(null)}>Отмена</Btn></div>
      </Modal>}
    </Card>
  );
}

/** Проверка ключа на примерах: администратор вводит возможные ответы и видит, как система их оценит */
function KeyCheck({ q }) {
  const [ex, setEx] = useState(''), [res, setRes] = useState(null);
  const parse = (s) => { const t = q.type; if (t === 'single') return Number(s) - 1; if (t === 'multi' || t === 'order') return s.split(/[ ,;]+/).filter(Boolean).map((x) => Number(x) - 1); if (t === 'blanks') return s.split('|').map((x) => x.trim()); return s; };
  const run = async () => { try { setRes(await api('/api/questions/check-key', { method: 'POST', body: { type: q.type, body: q.body, max_points: q.max_points, examples: ex.split('\n').filter((x) => x.trim()).map(parse) } })); } catch (e) { toast(e.message, 'err'); } };
  return (
    <details class="keycheck"><summary>Проверить ключ на примерах</summary>
      <p class="muted small">По одному ответу на строку.{q.type === 'single' || q.type === 'multi' || q.type === 'order' ? ' Номера вариантов через запятую (с 1).' : q.type === 'blanks' ? ' Ответы пропусков через |.' : ''}</p>
      <textarea rows="3" value={ex} onInput={(e) => setEx(e.target.value)} />
      <Btn kind="secondary" type="button" onClick={run}>Проверить</Btn>
      {res && <>{res.errors?.length > 0 && <p class="error-text small">{res.errors.join('; ')}</p>}
        {!res.auto && <p class="small">Этот тип проверяется вручную.</p>}
        <ul class="small">{res.results.map((x, i) => <li key={i}>{JSON.stringify(x.answer)} → {x.skipped ? 'пусто' : x.review ? 'на ручную проверку' : x.ok ? <b class="ok-text">засчитан</b> : x.points > 0 ? `частично (${x.points})` : <b class="error-text">не засчитан</b>}</li>)}</ul></>}
    </details>
  );
}

/** Темы и подтемы, к которым относится материал */
export function ItemTopics({ kind, id }) {
  const tree = useAsync(() => api('/api/metro/topics'), []);
  const [sel, setSel] = useState(null);
  const all = tree.data?.items || [];
  const ids = sel ?? all.filter((t) => (t.items[kind] || []).includes(id)).map((t) => t.id);
  const save = async () => { try { await api('/api/metro/admin/item-topics', { method: 'PUT', body: { kind, item_id: id, topic_ids: ids } }); toast('Темы сохранены'); } catch (e) { toast(e.message, 'err'); } };
  const flat = topicFlat(all);
  return (
    <Card><div class="row"><h3 class="grow">Темы и подтемы</h3><a class="btn btn-ghost" href="#/admin/topics">Управление темами →</a></div>
      {flat.length ? <div class="checks">{flat.map(([k, t]) => <label key={k}><input type="checkbox" checked={ids.includes(k)} onChange={(e) => setSel(e.target.checked ? [...ids, k] : ids.filter((x) => x !== k))} /> {t}</label>)}</div> : <Empty>Тем пока нет</Empty>}
      <Btn kind="secondary" onClick={save}>Сохранить темы</Btn>
    </Card>
  );
}
/** Плоский список тем с отступом по вложенности: [[id, '— Название']] */
export function topicFlat(all) {
  const out = [];
  const walk = (pid, d) => all.filter((t) => (t.parent_id || null) === pid).forEach((t) => { out.push([t.id, `${'— '.repeat(d)}${t.title}`, t]); walk(t.id, d + 1); });
  walk(null, 0);
  return out;
}

function lines(a) { return (a || []).join('\n'); }
function unlines(s) { return s.split('\n').map((x) => x.trim()).filter(Boolean); }

export function QuestionEditor({ q, onChange, docOptions }) {
  const b = q.body || {};
  const setB = (patch) => onChange({ ...q, body: { ...b, ...patch } });
  const [prev, setPrev] = useState(null);
  const t = q.type;
  return (
    <div class="grid2">
      <div>
        <div class="row wrap">
          <Field label="Тип"><select value={t} onChange={(e) => onChange({ ...q, type: e.target.value })}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Сложность"><select value={q.difficulty} onChange={(e) => onChange({ ...q, difficulty: e.target.value })}>{Object.entries(DIFF).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Баллы"><input type="number" min="0.5" step="0.5" value={q.max_points} onInput={(e) => onChange({ ...q, max_points: Number(e.target.value) })} style="width:90px" /></Field>
          <Field label="Статус"><select value={q.status} onChange={(e) => onChange({ ...q, status: e.target.value })}><option value="draft">Черновик</option><option value="published">Опубликован</option><option value="unpublished">Снят</option></select></Field>
        </div>
        {docOptions.length > 0 && <Field label="Документ"><select value={q.document_id || ''} onChange={(e) => onChange({ ...q, document_id: Number(e.target.value) || null })}><option value="">—</option>{docOptions.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>}
        <Field label="Формулировка"><textarea rows="3" value={b.text || ''} onInput={(e) => setB({ text: e.target.value })} /></Field>
        <div class="row wrap"><Field label="Источник (документ, часть, пункт)"><input value={q.source_ref || ''} onInput={(e) => onChange({ ...q, source_ref: e.target.value })} /></Field><Field label="Тема"><input value={q.topic || ''} onInput={(e) => onChange({ ...q, topic: e.target.value })} /></Field></div>
        {(t === 'single' || t === 'multi') && <>
          <b>Варианты</b> <span class="muted small">(отметьте правильные)</span>
          {(b.options || []).map((o, i) => {
            const isObj = o && typeof o === 'object', txt = isObj ? o.text || '' : o, mid = isObj ? o.media_id || null : null;
            const setO = (patch) => { const x = [...b.options]; const cur = { text: txt, media_id: mid, ...patch }; x[i] = cur.media_id ? cur : cur.text; setB({ options: x }); };
            return (
            <div class="opt-ed" key={i}><div class="row">
              <input type={t === 'single' ? 'radio' : 'checkbox'} aria-label="Правильный" checked={t === 'single' ? b.correct === i : (b.correct || []).includes(i)} onChange={(e) => setB({ correct: t === 'single' ? i : e.target.checked ? [...(b.correct || []), i] : (b.correct || []).filter((x) => x !== i) })} />
              <input class="grow" value={txt} onInput={(e) => setO({ text: e.target.value })} placeholder={mid ? 'подпись к изображению (необязательно)' : ''} />
              <button class="icon-btn" aria-label="Удалить вариант" onClick={() => setB({ options: b.options.filter((_, j) => j !== i), correct: t === 'single' ? 0 : [] })}>✕</button></div>
              <details class="small"><summary>{mid ? 'Изображение варианта' : '+ изображение к варианту'}</summary><ImagePicker label="Изображение" section={q.section || 'metro'} value={mid} onChange={(id) => setO({ media_id: id || null })} /></details>
            </div>); })}
          <Btn kind="ghost" onClick={() => setB({ options: [...(b.options || []), ''] })}>+ вариант</Btn>
          {t === 'multi' && <label><input type="checkbox" checked={!!b.partial} onChange={(e) => setB({ partial: e.target.checked })} /> частичные баллы</label>}
        </>}
        {(t === 'text' || t === 'fragment') && <>
          {t === 'fragment' && <Field label="Текст, в котором искать"><textarea rows="4" value={b.passage || ''} onInput={(e) => setB({ passage: e.target.value })} /></Field>}
          <Field label="Допустимые ответы (по одному на строку)" hint="По умолчанию не учитываются регистр, ё/е, тире, кавычки и знаки препинания"><textarea rows="3" value={lines(b.accepted)} onInput={(e) => setB({ accepted: unlines(e.target.value) })} /></Field>
          <div class="row wrap small">
            <label><input type="checkbox" checked={!!b.case_sensitive} onChange={(e) => setB({ case_sensitive: e.target.checked })} /> учитывать регистр</label>
            <label><input type="checkbox" checked={!!b.ignore_spaces} onChange={(e) => setB({ ignore_spaces: e.target.checked })} /> игнорировать пробелы</label>
            <label><input type="checkbox" checked={!!b.fuzzy} onChange={(e) => setB({ fuzzy: e.target.checked })} /> допускать одну опечатку (слова от 5 букв)</label>
          </div>
        </>}
        {t === 'blanks' && <Field label="Ответы для пропусков: строка на пропуск, варианты через |" hint="В формулировке обозначьте пропуски как ___"><textarea rows="4" value={(b.blanks || []).map((x) => x.join(' | ')).join('\n')} onInput={(e) => setB({ blanks: e.target.value.split('\n').filter((x) => x.trim()).map((x) => x.split('|').map((y) => y.trim()).filter(Boolean)) })} /></Field>}
        {t === 'number' && <div class="row wrap">
          <Field label="Значение"><input type="number" value={b.value ?? ''} onInput={(e) => setB({ value: e.target.value === '' ? undefined : Number(e.target.value) })} /></Field>
          <Field label="Допуск ±"><input type="number" value={b.tolerance ?? ''} onInput={(e) => setB({ tolerance: Number(e.target.value) })} /></Field>
          <Field label="или от"><input type="number" value={b.min ?? ''} onInput={(e) => setB({ min: e.target.value === '' ? undefined : Number(e.target.value) })} /></Field>
          <Field label="до"><input type="number" value={b.max ?? ''} onInput={(e) => setB({ max: e.target.value === '' ? undefined : Number(e.target.value) })} /></Field>
          <Field label="Единица"><input value={b.unit || ''} onInput={(e) => setB({ unit: e.target.value })} /></Field></div>}
        {t === 'slider' && <div class="row wrap">
          {['min', 'max', 'step', 'value'].map((k) => <Field key={k} label={{ min: 'Мин', max: 'Макс', step: 'Шаг', value: 'Верное значение' }[k]}><input type="number" value={b[k] ?? ''} onInput={(e) => setB({ [k]: e.target.value === '' ? undefined : Number(e.target.value) })} style="width:100px" /></Field>)}
          <Field label="или диапазон от–до"><input value={(b.range || []).join('-')} onInput={(e) => { const p = e.target.value.split('-').map(Number); setB({ range: p.length === 2 && p.every((x) => !isNaN(x)) ? p : undefined }); }} style="width:100px" /></Field></div>}
        {t === 'order' && <Field label="Элементы в ПРАВИЛЬНОМ порядке (по одному на строку)" hint="Ученику они будут перемешаны"><textarea rows="5" value={lines(b.items)} onInput={(e) => setB({ items: unlines(e.target.value) })} /></Field>}
        {t === 'match' && <>
          <b>Пары</b> <span class="muted small">(левая часть — правильная правая часть; ученику правые части будут перемешаны)</span>
          {(b.pairs || []).map((p, i) => (
            <div class="row wrap match-ed" key={i}>
              <input class="grow" placeholder="Левая часть" value={p.left || ''} onInput={(e) => setB({ pairs: b.pairs.map((x, j) => (j === i ? { ...x, left: e.target.value } : x)) })} />
              <span aria-hidden="true">—</span>
              <input class="grow" placeholder="Правая часть" value={p.right || ''} onInput={(e) => setB({ pairs: b.pairs.map((x, j) => (j === i ? { ...x, right: e.target.value } : x)) })} />
              <button class="icon-btn" aria-label="Удалить пару" onClick={() => setB({ pairs: b.pairs.filter((_, j) => j !== i) })}>✕</button>
            </div>))}
          <Btn kind="ghost" onClick={() => setB({ pairs: [...(b.pairs || []), { left: '', right: '' }] })}>+ пара</Btn>
          <label><input type="checkbox" checked={!!b.partial} onChange={(e) => setB({ partial: e.target.checked })} /> баллы за каждую верную пару</label>
        </>}
        {(t === 'point' || t === 'case_map') && <>
          <ImagePicker label="Схема / фото" section={q.section || 'metro'} value={b.image_media_id} onChange={(id) => setB({ image_media_id: id })} />
          <p class="muted small">Нажмите на схему дважды: левый верхний и правый нижний угол допустимой зоны.</p>
          {b.image_media_id && <PointInput mediaId={b.image_media_id} zone={b.zone} value={null} onChange={(p) => { if (!prev) setPrev(p); else { setB({ zone: { x: Math.min(prev.x, p.x), y: Math.min(prev.y, p.y), w: Math.abs(p.x - prev.x), h: Math.abs(p.y - prev.y) } }); setPrev(null); } }} />}
          {t === 'case_map' && <Field label="Баллы за точку (остальное — за пояснение, вручную)"><input type="number" value={b.point_points ?? ''} onInput={(e) => setB({ point_points: Number(e.target.value) })} /></Field>}
        </>}
        {(t === 'essay' || t === 'case_map') && <>
          <Field label="Критерии оценки"><textarea rows="3" value={b.criteria || ''} onInput={(e) => setB({ criteria: e.target.value })} /></Field>
          <Field label="Эталон для проверяющего"><textarea rows="4" value={b.reference || ''} onInput={(e) => setB({ reference: e.target.value })} /></Field>
          <Field label="Источник эталона"><select value={b.reference_source || ''} onChange={(e) => setB({ reference_source: e.target.value, reference_source_label: e.target.selectedOptions[0].text })}>
            <option value="">—</option><option value="client_file">Файл ответов клиента</option><option value="document">Текст действующего документа</option>
            <option value="ai">Ответ ИИ по документам — проверить</option><option value="instructor">Инструктор</option></select></Field>
        </>}
        {t !== 'point' && t !== 'case_map' && <ImagePicker label="Фото к вопросу (необязательно)" section={q.section || 'metro'} value={b.image_media_id} onChange={(id) => setB({ image_media_id: id })} />}
        {b.image_media_id && <div class="row wrap"><Field label="Подпись к изображению"><input value={b.image_caption || ''} onInput={(e) => setB({ image_caption: e.target.value })} /></Field><Field label="Страница источника"><input value={b.image_page || ''} onInput={(e) => setB({ image_page: e.target.value })} style="width:90px" /></Field></div>}
        {['single', 'multi', 'text', 'fragment', 'blanks', 'number', 'slider', 'order', 'match'].includes(t) && <KeyCheck q={q} />}
        <Field label="Разбор (показывается после сдачи)"><textarea rows="2" value={b.explanation || ''} onInput={(e) => setB({ explanation: e.target.value })} /></Field>
      </div>
      <div>
        <div class="muted small">Предпросмотр на телефоне</div>
        <div class="phone"><div class="card question"><div class="src">{q.source_ref}</div><h3>{b.text}</h3>
          <QuestionInput type={t} body={{ ...b, items: t === 'order' ? (b.items || []).map((x, i) => ({ id: i, text: x })).reverse() : b.items, blank_count: (b.blanks || []).length, ...(t === 'match' ? { left: (b.pairs || []).map((p) => ({ text: p.left })), right: (b.pairs || []).map((p, i) => ({ id: i, text: p.right })).reverse() } : {}) }} value={undefined} onChange={() => {}} />
        </div></div>
      </div>
    </div>
  );
}

export function AdminResults() {
  const [section, setSection] = useState('metro');
  const [offset, setOffset] = useState(0);
  const r = useAsync(() => api(`/api/reports/attempts?section=${section}&limit=50&offset=${offset}`), [section, offset]);
  return (
    <div class="container wide">
      <Header title="Результаты" back="/admin" />
      <div class="tabs">{[['metro', 'Метрополитен'], ['football', 'Футбол']].map(([k, t]) => <button key={k} class={section === k ? 'active' : ''} onClick={() => { setSection(k); setOffset(0); }}>{t}</button>)}</div>
      {section === 'football' && <p class="muted">Сводки и PDF по матчам и позициям — в «Футбол → Тесты».</p>}
      {r.loading ? <Loading /> : <ErrorBox error={r.error} />}
      {r.data && <div class="table-wrap"><table class="table"><thead><tr><th>ФИО</th><th>Тест</th><th>Статус</th><th>Баллы</th><th>%</th><th>Дата</th></tr></thead>
        <tbody>{r.data.items.map((a) => <tr key={a.id} class="clickable" onClick={() => navigate(`/attempt/${a.id}`)}><td>{a.full_name}</td><td>{a.title}</td><td><StatusBadge status={a.status} /></td><td>{a.score ?? '—'}/{a.max_score ?? '—'}</td><td>{a.max_score ? Math.round((a.score / a.max_score) * 100) : '—'}</td><td>{fmtDate(a.submitted_at || a.started_at)}</td></tr>)}</tbody></table></div>}
      <Pager data={r.data} onOffset={setOffset} />
    </div>
  );
}
