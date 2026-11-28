import { useState } from 'preact/hooks';
import { api } from '../api.js';
import { Pager, Header, Card, Btn, Field, Modal, useAsync, Loading, ErrorBox, Empty, ImagePicker, StatusBadge, Badge, toast, navigate, fmtDate, DIFF, Markdown } from '../ui.jsx';
import { CrudTable, FormFields } from './AdminCore.jsx';
import { QuestionInput, PointInput } from './Attempt.jsx';

const STATUS = { key: 'status', label: 'Статус', type: 'status' };

export function AdminMetro() {
  const [tab, setTab] = useState('docs');
  const docs = useAsync(() => api('/api/metro/admin/documents?lite=1'), []);
  const docOpts = (docs.data?.items || []).map((d) => [d.id, d.code]);
  const T = [['docs', 'Документы'], ['tickets', 'Билеты'], ['groups', 'Группы'], ['videos', 'Видео'], ['memos', 'Памятки']];
  return (
    <div class="container wide">
      <Header title="Метрополитен: материалы" back="/admin" />
      <div class="tabs">{T.map(([k, t]) => <button key={k} class={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{t}</button>)}</div>
      {tab === 'docs' && <CrudTable title="Документы" path="/api/metro/admin/documents" onSaved={docs.reload} newDefaults={{ status: 'draft' }}
        fields={[{ key: 'code', label: 'Обозначение', required: true }, { key: 'title', label: 'Название', required: true }, { key: 'topic', label: 'Тема' }, { key: 'edition', label: 'Редакция / дата' }, { key: 'sort', label: 'Порядок', type: 'number' }, STATUS, { key: 'source_note', label: 'Происхождение, нечитаемые страницы', type: 'textarea', rows: 3 }]}
        extraActions={(it) => <><Btn kind="secondary" onClick={() => navigate(`/admin/metro/doc/${it.id}`)}>Комплект</Btn>{it.needs_review_note && <Badge tone="orange">пересмотреть</Badge>}</>} />}
      {tab === 'tickets' && <CrudTable title="Билеты (вопросы билета — кнопка «Вопросы»)" path="/api/metro/admin/tickets" newDefaults={{ status: 'published' }}
        fields={[{ key: 'number', label: '№', type: 'number' }, { key: 'title', label: 'Название' }, STATUS, { key: 'note', label: 'Примечание', type: 'textarea', rows: 2 }]}
        extraActions={(it) => <Btn kind="secondary" onClick={() => navigate(`/admin/questions/metro?ticket_id=${it.id}&title=${encodeURIComponent(it.title)}`)}>Вопросы</Btn>} />}
      {tab === 'groups' && <CrudTable title="Группы документов для групповых тестов" path="/api/metro/admin/groups" fields={[{ key: 'title', label: 'Название' }, { key: 'doc_ids', label: 'Документы', type: 'multiselect', options: docOpts }]} />}
      {tab === 'videos' && <CrudTable title="Видеотека" path="/api/metro/admin/videos" newDefaults={{ status: 'published', doc_ids: [] }}
        fields={[{ key: 'title', label: 'Название' }, { key: 'topic', label: 'Тема' }, { key: 'equipment', label: 'Тип оборудования' }, { key: 'media_id', label: 'Файл видео (в хранилище)', type: 'media', section: 'metro', accept: 'video/*' }, { key: 'external_url', label: 'или ссылка (YouTube, VK, Rutube, Яндекс.Диск)' }, { key: 'doc_ids', label: 'Связанные инструкции', type: 'multiselect', options: docOpts, list: false }, STATUS]} />}
      {tab === 'memos' && <CrudTable title="Памятки" path="/api/metro/admin/memos" newDefaults={{ status: 'published' }}
        fields={[{ key: 'title', label: 'Название' }, { key: 'equipment', label: 'Оборудование / признак' }, { key: 'doc_id', label: 'Документ', type: 'select', options: docOpts }, { key: 'source_ref', label: 'Пункт и редакция' }, { key: 'media_id', label: 'JPEG памятки', type: 'image', section: 'metro' }, { key: 'text', label: 'Текст памятки', type: 'markdown' }, STATUS]} />}
    </div>
  );
}

export function AdminDoc({ id }) {
  const r = useAsync(() => api(`/api/metro/documents/${id}`), [id]);
  const roles = useAsync(() => api('/api/admin/roles').catch(() => ({ roles: [] })), []);
  const [doc, setDoc] = useState(null);
  const [mats, setMats] = useState(null);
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
          <FormFields value={d} onChange={setDoc} fields={[{ key: 'code', label: 'Обозначение' }, { key: 'title', label: 'Название' }, { key: 'topic', label: 'Тема' }, { key: 'edition', label: 'Редакция / дата' }, STATUS,
            { key: 'original_media_id', label: 'Оригинал (PDF)', type: 'media', section: 'metro', accept: '.pdf,.doc,.docx,image/*' },
            { key: 'role_ids', label: 'Доступ только для ролей (пусто — всем ролям метро)', type: 'multiselect', options: metroRoles },
            { key: 'source_note', label: 'Происхождение, нечитаемые страницы', type: 'textarea', rows: 3 }]} />
          <div class="row"><Btn onClick={() => saveDoc()}>Сохранить</Btn><Btn kind="secondary" onClick={() => saveDoc({ new_edition: true })} title="Отметит связанные материалы для пересмотра">Сохранить как новую редакцию</Btn></div>
        </Card>
        <Card>
          {['lecture', 'summary'].map((k) => (
            <div key={k} class="mat-edit">
              <div class="row"><h3 class="grow">{k === 'lecture' ? 'Лекция' : 'Конспект'}</h3>
                <select value={m[k].status} onChange={(e) => setMats({ ...m, [k]: { ...m[k], status: e.target.value } })}><option value="draft">Черновик</option><option value="published">Опубликовано</option><option value="unpublished">Снято</option></select>
                {m[k].ai_generated ? <Badge tone="orange">черновик ИИ — сверьте</Badge> : null}</div>
              <textarea rows={k === 'lecture' ? 14 : 8} value={m[k].content} onInput={(e) => setMats({ ...m, [k]: { ...m[k], content: e.target.value } })} />
              <div class="row"><Btn onClick={() => saveMat(k)}>Сохранить</Btn><span class="muted small">Markdown: ## заголовок, - список, **жирный**</span></div>
            </div>
          ))}
        </Card>
      </div>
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

const TYPES = { single: 'Один вариант', multi: 'Несколько вариантов', text: 'Слово / пропуск', blanks: 'Несколько пропусков', fragment: 'Найти фрагмент в тексте', number: 'Число', slider: 'Ползунок', order: 'Последовательность', point: 'Точка на фото / схеме', essay: 'Развёрнутый ответ / кейс', case_map: 'Практический кейс с картой' };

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
      {section === 'football' && <p class="muted small">Тест футбола берёт ровно 20 разных опубликованных вопросов нужного уровня; если их меньше 20 — тест не откроется.</p>}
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

function lines(a) { return (a || []).join('\n'); }
function unlines(s) { return s.split('\n').map((x) => x.trim()).filter(Boolean); }

function QuestionEditor({ q, onChange, docOptions }) {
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
          {(b.options || []).map((o, i) => (
            <div class="row" key={i}>
              <input type={t === 'single' ? 'radio' : 'checkbox'} checked={t === 'single' ? b.correct === i : (b.correct || []).includes(i)} onChange={(e) => setB({ correct: t === 'single' ? i : e.target.checked ? [...(b.correct || []), i] : (b.correct || []).filter((x) => x !== i) })} />
              <input class="grow" value={o} onInput={(e) => { const x = [...b.options]; x[i] = e.target.value; setB({ options: x }); }} />
              <button class="icon-btn" onClick={() => setB({ options: b.options.filter((_, j) => j !== i), correct: t === 'single' ? 0 : [] })}>✕</button>
            </div>))}
          <Btn kind="ghost" onClick={() => setB({ options: [...(b.options || []), ''] })}>+ вариант</Btn>
          {t === 'multi' && <label><input type="checkbox" checked={!!b.partial} onChange={(e) => setB({ partial: e.target.checked })} /> частичные баллы</label>}
        </>}
        {(t === 'text' || t === 'fragment') && <>
          {t === 'fragment' && <Field label="Текст, в котором искать"><textarea rows="4" value={b.passage || ''} onInput={(e) => setB({ passage: e.target.value })} /></Field>}
          <Field label="Допустимые ответы (по одному на строку)" hint="Регистр, ё/е и знаки препинания не учитываются"><textarea rows="3" value={lines(b.accepted)} onInput={(e) => setB({ accepted: unlines(e.target.value) })} /></Field>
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
        <Field label="Разбор (показывается после сдачи)"><textarea rows="2" value={b.explanation || ''} onInput={(e) => setB({ explanation: e.target.value })} /></Field>
      </div>
      <div>
        <div class="muted small">Предпросмотр на телефоне</div>
        <div class="phone"><div class="card question"><div class="src">{q.source_ref}</div><h3>{b.text}</h3>
          <QuestionInput type={t} body={{ ...b, items: t === 'order' ? (b.items || []).map((x, i) => ({ id: i, text: x })).reverse() : b.items, blank_count: (b.blanks || []).length }} value={undefined} onChange={() => {}} />
        </div></div>
      </div>
    </div>
  );
}

export function AdminAI() {
  const docs = useAsync(() => api('/api/metro/admin/documents?lite=1'), []);
  const [f, set] = useState({ kind: 'summary', document_id: '', source_text: '', count: 10 });
  const [busy, setBusy] = useState(false), [out, setOut] = useState(null);
  return (
    <div class="container">
      <Header title="ИИ-помощник" back="/admin" />
      <Card class="warn">ИИ готовит только <b>черновики</b>. Перед публикацией сверьте каждое утверждение с оригиналом документа.</Card>
      <Card>
        <div class="row wrap">
          <Field label="Что подготовить"><select value={f.kind} onChange={(e) => set({ ...f, kind: e.target.value })}><option value="lecture">Лекцию</option><option value="summary">Конспект</option><option value="questions">Вопросы теста</option></select></Field>
          <Field label="Документ (куда сохранить черновик)"><select value={f.document_id} onChange={(e) => set({ ...f, document_id: Number(e.target.value) || '' })}><option value="">—</option>{docs.data?.items.map((d) => <option key={d.id} value={d.id}>{d.code}</option>)}</select></Field>
          {f.kind === 'questions' && <Field label="Сколько вопросов"><input type="number" min="1" max="30" value={f.count} onInput={(e) => set({ ...f, count: Number(e.target.value) })} style="width:90px" /></Field>}
        </div>
        <Field label="Текст документа или раздела" hint="До ~24 000 символов за раз; большие документы готовьте по главам"><textarea rows="12" value={f.source_text} onInput={(e) => set({ ...f, source_text: e.target.value })} /></Field>
        <Btn disabled={busy} onClick={async () => { setBusy(true); setOut(null); try { setOut(await api('/api/ai/draft', { method: 'POST', body: f })); } catch (e) { toast(e.message, 'err'); } finally { setBusy(false); } }}>{busy ? 'Готовлю черновик…' : 'Подготовить черновик'}</Btn>
      </Card>
      {out && <Card>{out.content ? <><p class="muted">{out.saved_as_draft ? 'Сохранено черновиком в документе.' : 'Не сохранено (документ не выбран).'}</p><Markdown text={out.content} /></> : <p>{out.note} Создано: {out.created?.length}. {f.document_id && <a href={`#/admin/metro/doc/${f.document_id}`}>Открыть банк вопросов документа</a>}</p>}</Card>}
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
