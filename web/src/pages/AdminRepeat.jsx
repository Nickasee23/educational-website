import { useEffect, useState } from 'preact/hooks';
import { api, mediaUrl } from '../api.js';
import { useApp, can } from '../app.jsx';
import { Header, Card, Btn, Field, Loading, ErrorBox, Badge, StatusBadge, Empty, Modal, toast, navigate, ImagePicker, useAsync } from '../ui.jsx';
import { QuestionEditor } from './AdminMetro.jsx';
import { RepeatCard } from './Repeat.jsx';

// ===== Администрирование → Метрополитен → Повторение =====
const FORMATS = { text: 'Текст (правило, термин)', photo: 'Фото узла с подписью', video: 'Короткое видео' };
const KINDS = { lecture: 'Лекция документа', document: 'Документ', memo: 'Памятка', video: 'Ролик' };
const ST = { draft: 'Черновик', published: 'Опубликована', review: 'На сверке', unpublished: 'Снята' };

export function AdminRepeat() {
  const { user } = useApp();
  const r = useAsync(() => api('/api/metro/admin/review/cards'), []);
  const roles = useAsync(() => api('/api/admin/roles'), []);
  const [s, setS] = useState(null);
  useEffect(() => { if (r.data) setS(r.data.settings); }, [r.data]);
  const metroRoles = (roles.data?.roles || []).filter((x) => x.section === 'metro');
  const saveS = async () => { try { await api('/api/admin/settings/review', { method: 'PUT', body: s }); toast('Настройка сохранена'); } catch (e) { toast(e.message, 'err'); } };
  return (
    <div class="container">
      <Header title="Повторение дня" back="/admin/metro" right={<Btn onClick={() => navigate('/admin/metro/repeat/new')}>+ Карточка</Btn>} />
      {s && can(user, 'admin.design') && <Card>
        <h3>Настройка показа</h3>
        <div class="row wrap">
          <Field label="Период"><select value={s.period} onChange={(e) => setS({ ...s, period: e.target.value })}><option value="day">Раз в день («Повторение дня»)</option><option value="week">Раз в неделю, с понедельника («Повторение недели»)</option></select></Field>
          <Field label="Кому показывать (роли метро)"><div class="chips">{metroRoles.map((x) => { const on = (s.role_codes || []).includes(x.code); return <button type="button" class={`chip ${on ? 'chip-on' : ''}`} key={x.code} onClick={() => setS({ ...s, role_codes: on ? s.role_codes.filter((c) => c !== x.code) : [...(s.role_codes || []), x.code] })}>{x.title}</button>; })}</div></Field>
        </div>
        <p class="small muted">Новая тема появляется в 00:00 по Екатеринбургу (в недельном режиме — в понедельник). Пропущенные дни не накапливаются. Аккаунты только с доступом к футболу карточку не видят.</p>
        <Btn onClick={saveS}>Сохранить настройку</Btn>
      </Card>}
      {r.loading ? <Loading /> : <ErrorBox error={r.error} />}
      <Card>
        <h3>Карточки ({r.data?.items.length ?? '…'})</h3>
        <p class="small muted">Опубликовать можно только полный комплект: текст или медиа, источник с пунктом и не меньше 5 опубликованных вопросов с автоматическим ключом и объяснением. Неполная карточка остаётся черновиком. При новой редакции документа связанные карточки уходят на сверку.</p>
        <div class="list">{(r.data?.items || []).map((c) => (
          <a class="list-item" key={c.id} href={`#/admin/metro/repeat/${c.id}`}>
            <span class="grow"><b>{c.title}</b><br /><span class="muted small">{c.topic || '—'} · {FORMATS[c.format]} · {c.doc_code || 'без документа'} · вопросов: {c.nq}{c.review_note ? ` · ${c.review_note}` : ''}{c.doc_edition && c.cur_edition && c.doc_edition !== c.cur_edition ? ' · редакция источника изменилась' : ''}</span></span>
            <Badge tone={{ published: 'green', review: 'orange', draft: 'gray', unpublished: 'red' }[c.status]}>{ST[c.status]}</Badge>
          </a>))}</div>
        {r.data && !r.data.items.length && <Empty>Карточек пока нет. Соберите подборку из опубликованных материалов разных инструкций.</Empty>}
      </Card>
    </div>
  );
}

const blankQ = () => ({ type: 'single', difficulty: 'easy', max_points: 1, status: 'published', topic: 'Повторение', section: 'metro', body: { text: '', options: ['', '', ''], correct: 0, explanation: '' } });

export function RepeatEditor({ id }) {
  const isNew = id === 'new';
  const [c, setC] = useState(isNew ? { format: 'text', read_min: 2, roles: [], status: 'draft', source_kind: 'lecture' } : null);
  const [qs, setQs] = useState([]), [issues, setIssues] = useState([]);
  const [docs, setDocs] = useState([]), [memos, setMemos] = useState([]), [videos, setVideos] = useState([]), [roles, setRoles] = useState([]);
  const [src, setSrc] = useState(null), [editQ, setEditQ] = useState(null), [aiBusy, setAiBusy] = useState(false), [pick, setPick] = useState(false);
  const load = () => api(`/api/metro/admin/review/cards/${id}`).then((x) => { setC(x.card); setQs(x.questions); setIssues(x.issues); });
  useEffect(() => {
    if (!isNew) load().catch((e) => toast(e.message, 'err'));
    api('/api/metro/admin/documents?lite=1').then((x) => setDocs(x.items)).catch(() => {});
    api('/api/metro/admin/memos?lite=1').then((x) => setMemos(x.items)).catch(() => {});
    api('/api/metro/admin/videos?lite=1').then((x) => setVideos(x.items)).catch(() => {});
    api('/api/admin/roles').then((x) => setRoles((x.roles || []).filter((r) => r.section === 'metro'))).catch(() => {});
  }, [id]);
  useEffect(() => { // источник: главы и иллюстрации лекции
    if (!c?.source_kind || !c?.source_id) { setSrc(null); return; }
    api(`/api/metro/admin/review/source?kind=${c.source_kind}&id=${c.source_id}`).then(setSrc).catch(() => setSrc(null));
  }, [c?.source_kind, c?.source_id]);
  useEffect(() => { // редакция документа подставляется автоматически
    if (src?.doc && c && src.doc.id === c.doc_id && !c.doc_edition && src.doc.edition) setC((x) => ({ ...x,  doc_edition: src.doc.edition }));
    if (c && src?.memo && !c.body) setC((x) => ({ ...x,  title: c.title || src.memo.title, body: src.memo.text, doc_id: src.memo.doc_id, source_ref: src.memo.source_ref, doc_edition: src.memo.edition }));
  }, [src]);
  if (!c) return <Loading />;
  const set = (p) => setC({ ...c, ...p });
  const chooseSource = (kind, sid) => {
    const p = { source_kind: kind, source_id: Number(sid) || null };
    if ((kind === 'lecture' || kind === 'document') && sid) { const d = docs.find((x) => x.id === Number(sid)); p.doc_id = Number(sid); if (d && !c.title) p.title = d.title; }
    if (kind === 'video' && sid) { p.video_id = Number(sid); p.format = 'video'; }
    set(p);
  };
  const takeFragment = async (heading) => {
    if (!heading) return;
    const f = await api(`/api/metro/admin/review/fragment?doc_id=${c.source_id}&heading=${encodeURIComponent(heading)}`);
    set({ body: f.text.slice(0, 1500), link: f.link, source_ref: c.source_ref || `раздел «${heading}»`, title: c.title || heading });
  };
  const suggest = async () => {
    setAiBusy(true);
    try {
      const x = await api('/api/ai/draft', { method: 'POST', body: { task: 'review_card', document_id: c.doc_id || undefined, source_text: c.body || '', chapter_title: c.title } });
      const k = x.card || {};
      set({ title: k.title || c.title, topic: k.topic || c.topic, body: k.body || c.body, conditions: k.conditions || c.conditions, source_ref: k.source_ref || c.source_ref, ai_generated: 1 });
      // вопросы ИИ — только черновиком; публикует редактор после проверки
      const made = [];
      for (const q of (k.questions || []).slice(0, 8)) {
        const body = { text: q.text, options: q.options || [], correct: q.type === 'multi' ? q.correct || [] : Number(q.correct) || 0, explanation: q.explanation || '' };
        const r = await api('/api/questions', { method: 'POST', body: { section: 'metro', type: q.type === 'multi' ? 'multi' : 'single', topic: 'Повторение', difficulty: 'easy', status: 'draft', ai_generated: 1, body, source_ref: k.source_ref || c.source_ref } });
        made.push({ id: r.id, status: 'draft', type: q.type === 'multi' ? 'multi' : 'single', body });
      }
      setQs([...qs, ...made]);
      toast(x.mode === 'manual' ? (x.note || 'ИИ недоступен — подготовлена заготовка') : `Черновик: карточка и ${made.length} вопросов (черновиками). Проверьте и опубликуйте.`);
    } catch (e) { toast(e.message, 'err'); } finally { setAiBusy(false); }
  };
  const save = async (publish) => {
    try {
      const body = { ...c, status: publish ? 'published' : c.status === 'published' ? 'published' : 'draft', question_ids: qs.map((q) => q.id) };
      const x = isNew ? await api('/api/metro/admin/review/cards', { method: 'POST', body }) : await api(`/api/metro/admin/review/cards/${id}`, { method: 'PUT', body });
      setIssues(x.issues);
      if (publish && !x.published) toast('Сохранено черновиком — комплект неполный: ' + x.issues.join('; '), 'err');
      else toast(x.published ? 'Опубликовано' : 'Сохранено');
      if (isNew) navigate(`/admin/metro/repeat/${x.id}`); else load();
    } catch (e) { toast(e.message, 'err'); }
  };
  const saveQ = async () => {
    try {
      const x = editQ.id ? await api(`/api/questions/${editQ.id}`, { method: 'PUT', body: editQ }) : await api('/api/questions', { method: 'POST', body: editQ });
      if (x.errors?.length) toast('Вопрос сохранён черновиком: ' + x.errors.join('; '), 'err');
      const row = { ...editQ, id: x.id, status: x.status };
      setQs(editQ.id ? qs.map((q) => (q.id === x.id ? row : q)) : [...qs, row]);
      setEditQ(null);
    } catch (e) { toast(e.message, 'err'); }
  };
  const preview = { ...c, image: c.image || (c.media_id ? null : c.image_url), video: c.video_id ? { id: c.video_id, title: videos.find((v) => v.id === c.video_id)?.title, duration_sec: c.duration_sec } : null, source: { code: docs.find((d) => d.id === c.doc_id)?.code, edition: c.doc_edition, ref: c.source_ref } };
  const ready = qs.filter((q) => q.status === 'published' && q.body?.explanation).length;
  return (
    <div class="container wide">
      <Header title={isNew ? 'Новая карточка повторения' : `Карточка: ${c.title}`} back="/admin/metro/repeat" />
      <div class="editor-split">
        <div>
          <Card>
            <h3>1. Исходный материал</h3>
            <div class="row wrap">
              <Field label="Тип источника"><select value={c.source_kind || ''} onChange={(e) => chooseSource(e.target.value, null)}>{Object.entries(KINDS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Field>
              <Field label="Материал">
                <select value={c.source_id || ''} onChange={(e) => chooseSource(c.source_kind, e.target.value)}>
                  <option value="">— выберите —</option>
                  {(c.source_kind === 'memo' ? memos.map((m) => [m.id, m.title]) : c.source_kind === 'video' ? videos.map((v) => [v.id, v.title]) : docs.map((d) => [d.id, `${d.code} — ${d.title}`])).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                </select>
              </Field>
            </div>
            {src?.headings?.length > 0 && <Field label="Законченный смысловой фрагмент лекции (вставит текст и ссылку на раздел)"><select onChange={(e) => takeFragment(e.target.value)}><option value="">— раздел лекции —</option>{src.headings.map((h, i) => <option key={i} value={h}>{h}</option>)}</select></Field>}
            {src?.images?.length > 0 && <details><summary>Иллюстрации из лекции ({src.images.length}) — нажмите, чтобы взять</summary>
              <div class="thumbs">{src.images.filter((im) => im.url.startsWith('media:')).map((im) => { const mid = Number(im.url.slice(6)); return <button type="button" key={mid} class={`thumb ${c.media_id === mid ? 'on' : ''}`} onClick={() => set({ media_id: mid, format: 'photo', image: null })}><LectureThumb id={mid} />{im.alt && <span class="small">{im.alt}</span>}</button>; })}</div></details>}
          </Card>
          <Card>
            <h3>2. Карточка</h3>
            <div class="row wrap">
              <Field label="Заголовок"><input value={c.title || ''} onInput={(e) => set({ title: e.target.value })} /></Field>
              <Field label="Тема"><input value={c.topic || ''} onInput={(e) => set({ topic: e.target.value })} placeholder="Например: Устройство вагона" /></Field>
            </div>
            <div class="row wrap">
              <Field label="Формат"><select value={c.format} onChange={(e) => set({ format: e.target.value })}>{Object.entries(FORMATS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Field>
              <Field label="Время изучения, мин"><input type="number" min="1" max="3" value={c.read_min || 2} onInput={(e) => set({ read_min: Number(e.target.value) })} /></Field>
            </div>
            <Field label="Текст (несколько предложений)"><textarea rows="6" value={c.body || ''} onInput={(e) => set({ body: e.target.value })} /></Field>
            <Field label="Условия, без которых меняется смысл"><textarea rows="2" value={c.conditions || ''} onInput={(e) => set({ conditions: e.target.value })} /></Field>
            {c.format === 'photo' && <><ImagePicker value={c.media_id} onChange={(v) => set({ media_id: v, image: null })} section="metro" label="Фото (из лекции выше или загрузить вручную)" /></>}
            {c.format === 'video' && <div class="row wrap">
              <Field label="Ролик"><select value={c.video_id || ''} onChange={(e) => set({ video_id: Number(e.target.value) || null })}><option value="">—</option>{videos.map((v) => <option key={v.id} value={v.id}>{v.title}</option>)}</select></Field>
              <Field label="Длительность, сек"><input type="number" value={c.duration_sec || ''} onInput={(e) => set({ duration_sec: Number(e.target.value) || null })} /></Field>
            </div>}
            <Field label="Подпись к фото / видео"><input value={c.caption || ''} onInput={(e) => set({ caption: e.target.value })} /></Field>
            <div class="row wrap">
              <Field label="Исходный документ"><select value={c.doc_id || ''} onChange={(e) => set({ doc_id: Number(e.target.value) || null })}><option value="">—</option>{docs.map((d) => <option key={d.id} value={d.id}>{d.code}</option>)}</select></Field>
              <Field label="Редакция"><input value={c.doc_edition || ''} onInput={(e) => set({ doc_edition: e.target.value })} /></Field>
              <Field label="Пункт или страница"><input value={c.source_ref || ''} onInput={(e) => set({ source_ref: e.target.value })} /></Field>
            </div>
            <Field label="Ссылка на полный материал (маршрут сайта)"><input value={c.link || ''} onInput={(e) => set({ link: e.target.value })} placeholder="/metro/doc/90?tab=lecture&h=h-…" /></Field>
            <Field label="Роли (пусто — по общей настройке)"><div class="chips">{roles.map((r) => { const on = (c.roles || []).includes(r.code); return <button type="button" key={r.code} class={`chip ${on ? 'chip-on' : ''}`} onClick={() => set({ roles: on ? c.roles.filter((x) => x !== r.code) : [...(c.roles || []), r.code] })}>{r.title}</button>; })}</div></Field>
            {c.review_note && <div class="notice">{c.review_note}</div>}
          </Card>
          <Card>
            <div class="row"><h3 class="grow">3. Пять вопросов по прочитанному ({ready} готовых из {qs.length})</h3>
              <Btn kind="secondary" onClick={() => setPick(true)}>Привязать существующий</Btn><Btn onClick={() => setEditQ({ ...blankQ(), source_ref: c.source_ref || '' })}>+ Вопрос</Btn></div>
            <p class="small muted">Вопрос проверяет факт, термин, назначение или условие из карточки. Нужны автоматический ключ и короткое объяснение. В мини-тест попадают 5 разных вопросов; состав фиксируется на попытку.</p>
            <div class="list">{qs.map((q) => (
              <div class="list-item" key={q.id}>
                <span class="grow"><b>{q.body?.text}</b><br /><span class="small muted">{q.type}{q.body?.explanation ? ' · есть объяснение' : ' · нет объяснения'}</span></span>
                <StatusBadge status={q.status} />
                <Btn kind="ghost" onClick={() => setEditQ({ ...q, section: 'metro' })}>Изменить</Btn>
                <Btn kind="ghost" onClick={() => setQs(qs.filter((x) => x.id !== q.id))} title="Отвязать">✕</Btn>
              </div>))}</div>
          </Card>
          <Card>
            {issues.length > 0 && <div class="notice"><b>Чего не хватает для публикации:</b> {issues.join('; ')}</div>}
            <div class="row wrap">
              <Btn onClick={() => save(false)}>Сохранить черновик</Btn>
              <Btn onClick={() => save(true)}>Опубликовать</Btn>
              <Btn kind="secondary" disabled={aiBusy} onClick={suggest}>{aiBusy ? 'ИИ готовит…' : 'Предложить карточку и вопросы (ИИ, черновик)'}</Btn>
              {!isNew && <Btn kind="ghost" onClick={async () => { if (confirm('Удалить карточку? Вопросы останутся в банке.')) { await api(`/api/metro/admin/review/cards/${id}`, { method: 'DELETE' }); navigate('/admin/metro/repeat'); } }}>Удалить</Btn>}
            </div>
          </Card>
        </div>
        <div class="preview-col">
          <div class="muted small">Мобильный предпросмотр</div>
          <div class="phone"><div class="phone-screen"><PreviewCard c={preview} /></div></div>
        </div>
      </div>
      {editQ && <Modal title={editQ.id ? `Вопрос #${editQ.id}` : 'Новый вопрос к карточке'} onClose={() => setEditQ(null)} wide>
        <QuestionEditor q={editQ} onChange={setEditQ} docOptions={[]} />
        <div class="row"><Btn onClick={saveQ}>Сохранить вопрос</Btn><Btn kind="ghost" onClick={() => setEditQ(null)}>Отмена</Btn></div>
      </Modal>}
      {pick && <PickQuestion onClose={() => setPick(false)} onPick={(q) => { if (!qs.some((x) => x.id === q.id)) setQs([...qs, q]); setPick(false); }} />}
    </div>
  );
}

function LectureThumb({ id }) {
  const [u, setU] = useState(null);
  useEffect(() => { mediaUrl(id).then(setU).catch(() => {}); }, [id]);
  return u ? <img src={u} alt="" loading="lazy" /> : <div class="img-ph" />;
}
function PreviewCard({ c }) {
  const [img, setImg] = useState(c.image);
  useEffect(() => { if (c.media_id && !c.image) mediaUrl(c.media_id).then(setImg).catch(() => {}); else setImg(c.image); }, [c.media_id, c.image]);
  return <RepeatCard card={{ ...c, image: img }} />;
}
function PickQuestion({ onClose, onPick }) {
  const [q, setQ] = useState(''), [items, setItems] = useState([]);
  useEffect(() => { const t = setTimeout(() => api(`/api/questions?section=metro&limit=30${q ? `&q=${encodeURIComponent(q)}` : '&status=published'}`).then((x) => setItems(x.items)).catch(() => {}), 250); return () => clearTimeout(t); }, [q]);
  return (
    <Modal title="Привязать вопрос из банка" onClose={onClose} wide>
      <input placeholder="Поиск по тексту вопроса" value={q} onInput={(e) => setQ(e.target.value)} />
      <div class="list">{items.map((x) => <div class="list-item" key={x.id}><span class="grow">{x.body.text}<br /><span class="small muted">{x.doc_code || '—'} · {x.type}{x.body.explanation ? ' · есть объяснение' : ''}</span></span><StatusBadge status={x.status} /><Btn kind="ghost" onClick={() => onPick(x)}>Привязать</Btn></div>)}</div>
    </Modal>
  );
}
