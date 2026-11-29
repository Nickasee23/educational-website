// Конструктор тестов метро (ТЗ 29.11, стр. 9) + каталог тестов участнику + очередь «Сообщить о неточности» (B8)
import { useState, useEffect } from 'preact/hooks';
import { api } from '../api.js';
import { Header, Card, Btn, useAsync, Loading, ErrorBox, Empty, Field, StatusBadge, Badge, Icon, toast, navigate, Modal, fmtDate } from '../ui.jsx';
import { useApp, can } from '../app.jsx';
import { QuestionEditor } from './AdminMetro.jsx';

const DIFF = { easy: 'Лёгкий', medium: 'Средний', hard: 'Сложный' };
import { durText } from '../lib/testcatalog.jsx';
export { TestCatalog } from '../lib/testcatalog.jsx';
const _unused = (d) => (d ? `${d.min} мин${d.rule === 'manual' ? ' (задано вручную)' : ' (вопросов = минут)'}` : '');

/** Страница теста перед стартом: описание, число вопросов, длительность видна до начала */
export function TestStart({ id }) {
  const r = useAsync(() => api(`/api/metro/tests/${id}`), [id]);
  const t = r.data?.test;
  const [busy, setBusy] = useState(false);
  const start = async () => { setBusy(true); try { const a = await api('/api/tests/start', { method: 'POST', body: { kind: 'test', test_id: Number(id) } }); navigate(`/attempt/${a.attempt_id}`); } catch (e) { toast(e.message, 'err'); setBusy(false); } };
  if (r.loading) return <Loading />;
  return (
    <div class="container">
      <Header title={t?.title || 'Тест'} back={t?.node_id ? `/s/${t.node_id}` : '/metro/testing'} />
      <ErrorBox error={r.error} />
      {!t ? <Empty>Тест недоступен</Empty> : <Card>
        {t.description && <p style="white-space:pre-line">{t.description}</p>}
        <div class="kv"><span>Вопросов: <b>{t.questions}</b></span><span>Время: <b>{durText(t.duration)}</b></span><span>Порог: <b>{t.pass_pct}%</b></span>{t.topic && <span>Тема: <b>{t.topic}</b></span>}</div>
        <p class="muted small">Таймер считается на сервере и не сбрасывается при перезагрузке страницы. По окончании времени ответы сохраняются, попытка завершается.</p>
        <Btn disabled={busy} onClick={start}>Начать тест</Btn>
      </Card>}
    </div>
  );
}

/** Админка: список тестов с поиском и фильтрами + инструкции с нулём вопросов */
export function AdminTests() {
  const r = useAsync(() => api('/api/metro/admin/tests'), []);
  const [q, setQ] = useState(''), [st, setSt] = useState(''), [diff, setDiff] = useState(''), [doc, setDoc] = useState(''), [topic, setTopic] = useState('');
  const act = async (fn, msg) => { try { const x = await fn(); toast(x?.note || msg); r.reload(); } catch (e) { toast(e.message, 'err'); } };
  if (r.loading) return <Loading />;
  const docs = r.data?.docs || [];
  const topics = [...new Set((r.data?.items || []).map((t) => t.config.topic).filter(Boolean))];
  const items = (r.data?.items || []).filter((t) => (!q || t.title.toLowerCase().includes(q.toLowerCase())) && (!st || t.status === st) && (!diff || t.config.difficulty === diff)
    && (!topic || t.config.topic === topic) && (!doc || (t.config.doc_ids || []).includes(Number(doc)) || (t.config.placement?.doc_ids || []).includes(Number(doc))));
  const zero = docs.filter((d) => d.status === 'published' && !d.q.total);
  const place = (t) => [t.config.placement?.catalog !== false && 'каталог', (t.config.placement?.doc_ids || []).length && `документы: ${t.config.placement.doc_ids.length}`, (t.config.placement?.group_ids || []).length && `группы: ${t.config.placement.group_ids.length}`, t.config.node_id && 'раздел'].filter(Boolean).join(', ') || '—';
  return (
    <div class="container wide">
      <Header title="Тесты метро" back="/admin/metro" right={<Btn onClick={() => navigate('/admin/metro/test/new')}><Icon name="plus" size={16} /> Создать тест</Btn>} />
      <ErrorBox error={r.error} />
      <div class="row wrap filters">
        <div class="search grow"><Icon name="search" size={18} /><input placeholder="Поиск по названию" value={q} onInput={(e) => setQ(e.target.value)} /></div>
        <select value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Тема"><option value="">Все темы</option>{topics.map((t) => <option key={t}>{t}</option>)}</select>
        <select value={doc} onChange={(e) => setDoc(e.target.value)} aria-label="Документ"><option value="">Все документы</option>{docs.map((d) => <option key={d.id} value={d.id}>{d.code} {d.title}</option>)}</select>
        <select value={st} onChange={(e) => setSt(e.target.value)} aria-label="Состояние"><option value="">Любое состояние</option><option value="draft">Черновик</option><option value="published">Опубликован</option><option value="unpublished">Снят</option><option value="closed">Закрыт</option></select>
        <select value={diff} onChange={(e) => setDiff(e.target.value)} aria-label="Сложность"><option value="">Любая сложность</option>{Object.entries(DIFF).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </div>
      {!items.length ? <Empty>Тестов пока нет. Нажмите «Создать тест».</Empty> : <div class="list">{items.map((t) => (
        <div class="list-item wrap" key={t.id}>
          <span class="grow"><b>{t.title}</b> <StatusBadge status={t.status} /> {t.version > 1 && <Badge>ред. {t.version}</Badge>}<br />
            <span class="muted small">{t.questions} вопр. ({t.config.mode === 'random' ? 'случайная выборка' : 'фиксированный список'}) · {durText(t.duration)} · размещение: {place(t)}</span></span>
          <span class="row wrap" style="gap:6px">
            <Btn kind="secondary" onClick={() => navigate(`/admin/metro/test/${t.id}`)}>Изменить</Btn>
            <Btn kind="ghost" onClick={() => act(async () => { const a = await api('/api/tests/start', { method: 'POST', body: { kind: 'test', test_id: t.id, trial: true } }); navigate(`/attempt/${a.attempt_id}`); })}>Предпросмотр</Btn>
            {t.status === 'published' ? <Btn kind="ghost" onClick={() => act(() => api(`/api/metro/admin/tests/${t.id}/status`, { method: 'PUT', body: { status: 'unpublished' } }), 'Снят с публикации')}>Снять</Btn>
              : <Btn kind="ghost" onClick={() => act(() => api(`/api/metro/admin/tests/${t.id}/status`, { method: 'PUT', body: { status: 'published' } }), 'Опубликован')}>Опубликовать</Btn>}
            <Btn kind="ghost" onClick={() => act(async () => { const x = await api(`/api/metro/admin/tests/${t.id}/copy`, { method: 'POST' }); navigate(`/admin/metro/test/${x.id}`); })}>Копия</Btn>
          </span>
        </div>))}</div>}
      <Card>
        <h3>Инструкции и число вопросов</h3>
        {zero.length > 0 && <p><Badge tone="orange">Без вопросов: {zero.length}</Badge> — для них нужны задания и короткий тест.</p>}
        <div class="table-scroll"><table class="table"><thead><tr><th>Документ</th><th>Лёгк.</th><th>Средн.</th><th>Сложн.</th><th>Всего</th></tr></thead>
          <tbody>{docs.filter((d) => d.status === 'published').map((d) => <tr key={d.id} class={d.q.total ? '' : 'warn-row'}><td>{d.code} {d.title}</td><td>{d.q.easy}</td><td>{d.q.medium}</td><td>{d.q.hard}</td><td><b>{d.q.total}</b></td></tr>)}</tbody></table></div>
      </Card>
    </div>
  );
}

const EMPTY = { title: '', config: { description: '', topic: '', role_ids: [], difficulty: '', mode: 'fixed', question_ids: [], doc_ids: [], count: 10, points: '', pass_pct: 70, duration_min: '', placement: { catalog: true, doc_ids: [], group_ids: [] }, node_id: null } };

/** Полноэкранный редактор теста */
export function AdminTestEditor({ id }) {
  const { query } = useApp();
  const isNew = id === 'new';
  const meta = useAsync(() => Promise.all([api('/api/metro/admin/tests'), api('/api/admin/roles').catch(() => ({ items: [] })), api('/api/metro/groups').catch(() => ({ items: [] }))]), []);
  const one = useAsync(() => (isNew ? Promise.resolve({ test: { ...EMPTY, config: { ...EMPTY.config, node_id: Number(query?.node) || null } } }) : api(`/api/metro/admin/tests/${id}`)), [id]);
  const [t, setT] = useState(null);
  useEffect(() => { if (one.data) setT(JSON.parse(JSON.stringify(one.data.test))); }, [one.data]);
  const qs = useAsync(() => (t?.config.question_ids?.length ? api(`/api/questions?section=metro&ids=${t.config.question_ids.join(',')}&limit=200`) : Promise.resolve({ items: [] })), [t?.config.question_ids?.join(',')]);
  const [bank, setBank] = useState(false), [edit, setEdit] = useState(null), [busy, setBusy] = useState(false);
  if (!t || meta.loading) return <Loading />;
  const cfg = t.config;
  const setC = (patch) => setT({ ...t, config: { ...cfg, ...patch } });
  const docs = meta.data?.[0]?.docs || [], roles = (meta.data?.[1]?.items || meta.data?.[1]?.roles || []).filter((r) => r.section === 'metro' || !r.section), groups = meta.data?.[2]?.items || [];
  const byId = Object.fromEntries((qs.data?.items || []).map((q) => [q.id, q]));
  const n = cfg.mode === 'random' ? Number(cfg.count) || 0 : cfg.question_ids.length;
  const dur = Number(cfg.duration_min) > 0 ? `${cfg.duration_min} мин (задано вручную — приоритетно)` : `${Math.max(1, n)} мин (по правилу «N вопросов = N минут»)`;
  const save = async (andStatus) => {
    if (!t.title.trim()) { toast('Нужно название', 'err'); return null; }
    setBusy(true);
    try {
      let tid = t.id;
      if (!tid) { tid = (await api('/api/metro/admin/tests', { method: 'POST', body: { title: t.title, config: cfg } })).id; setT({ ...t, id: tid }); }
      else await api(`/api/metro/admin/tests/${tid}`, { method: 'PUT', body: { title: t.title, config: cfg } });
      if (andStatus) await api(`/api/metro/admin/tests/${tid}/status`, { method: 'PUT', body: { status: andStatus } });
      toast(andStatus === 'published' ? 'Тест опубликован' : 'Сохранено (черновик не виден участникам)');
      if (isNew) navigate(`/admin/metro/test/${tid}`, true);
      return tid;
    } catch (e) { toast(e.message, 'err'); return null; } finally { setBusy(false); }
  };
  const trial = async () => { const tid = await save(); if (!tid) return; try { const a = await api('/api/tests/start', { method: 'POST', body: { kind: 'test', test_id: tid, trial: true } }); navigate(`/attempt/${a.attempt_id}`); } catch (e) { toast(e.message, 'err'); } };
  const move = (i, d) => { const x = [...cfg.question_ids]; const j = i + d; if (j < 0 || j >= x.length) return; [x[i], x[j]] = [x[j], x[i]]; setC({ question_ids: x }); };
  const dup = async (qid) => { const q = byId[qid]; if (!q) return; try { const r = await api('/api/questions', { method: 'POST', body: { section: 'metro', type: q.type, body: q.body, difficulty: q.difficulty, max_points: q.max_points, document_id: q.document_id, topic: q.topic, source_ref: q.source_ref, status: 'draft' } }); setC({ question_ids: [...cfg.question_ids, r.id] }); toast('Копия добавлена черновиком'); } catch (e) { toast(e.message, 'err'); } };
  const saveQ = async () => {
    try {
      const body = { ...edit, section: 'metro' };
      const r = edit.id ? await api(`/api/questions/${edit.id}`, { method: 'PUT', body }) : await api('/api/questions', { method: 'POST', body });
      const qid = edit.id || r.id;
      if (r.errors?.length) toast(`Сохранено черновиком: ${r.errors.join('; ')}`, 'err'); else toast('Вопрос сохранён');
      if (!cfg.question_ids.includes(qid)) setC({ question_ids: [...cfg.question_ids, qid] }); else qs.reload();
      setEdit(null);
    } catch (e) { toast(e.message, 'err'); }
  };
  const tog = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  return (
    <div class="container wide test-ed">
      <Header title={isNew ? 'Новый тест' : 'Тест'} back="/admin/metro/tests" right={<StatusBadge status={t.status || 'draft'} />} />
      <Card>
        <Field label="Название"><input value={t.title} onInput={(e) => setT({ ...t, title: e.target.value })} /></Field>
        <Field label="Описание (видно до старта)"><textarea rows="3" value={cfg.description} onInput={(e) => setC({ description: e.target.value })} /></Field>
        <div class="row wrap">
          <Field label="Тема"><input value={cfg.topic || ''} onInput={(e) => setC({ topic: e.target.value })} /></Field>
          <Field label="Сложность"><select value={cfg.difficulty || ''} onChange={(e) => setC({ difficulty: e.target.value })}><option value="">Любая</option>{Object.entries(DIFF).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        </div>
        {roles.length > 0 && <Field label="Для ролей (пусто — все с доступом к метро)"><div class="checks">{roles.map((r) => <label key={r.id}><input type="checkbox" checked={cfg.role_ids.includes(r.id)} onChange={() => setC({ role_ids: tog(cfg.role_ids, r.id) })} /> {r.title}</label>)}</div></Field>}
      </Card>
      <Card>
        <h3>Вопросы</h3>
        <div class="seg" role="radiogroup">{[['fixed', 'Фиксированный список'], ['random', 'Случайная выборка']].map(([k, v]) => <button key={k} type="button" class={cfg.mode === k ? 'on' : ''} onClick={() => setC({ mode: k })}>{v}</button>)}</div>
        {cfg.mode === 'random' ? <>
          <Field label="Из документов (пусто — из всех)"><select multiple size="6" value={cfg.doc_ids.map(String)} onChange={(e) => setC({ doc_ids: [...e.target.selectedOptions].map((o) => Number(o.value)) })}>{docs.map((d) => <option key={d.id} value={d.id}>{d.code} {d.title} ({d.q.total})</option>)}</select></Field>
          <Field label="Число вопросов"><input type="number" min="1" max="200" value={cfg.count} onInput={(e) => setC({ count: e.target.value })} style="width:110px" /></Field>
        </> : <>
          {!cfg.question_ids.length && <Empty>Вопросов пока нет: создайте новый или добавьте из банка.</Empty>}
          <ol class="tq-list">{cfg.question_ids.map((qid, i) => { const q = byId[qid]; return (
            <li key={qid} class="tq">
              <span class="grow"><b>{q?.body?.text?.slice(0, 140) || `Вопрос #${qid}`}</b><br /><span class="muted small">{q ? `${q.type} · ${DIFF[q.difficulty] || ''} · ${q.max_points} б.` : ''} {q && q.status !== 'published' && <Badge tone="orange">черновик</Badge>}</span></span>
              <span class="row" style="gap:4px">
                <button class="icon-btn" aria-label="Выше" onClick={() => move(i, -1)}>↑</button><button class="icon-btn" aria-label="Ниже" onClick={() => move(i, 1)}>↓</button>
                <button class="icon-btn" aria-label="Изменить" onClick={() => q && setEdit(JSON.parse(JSON.stringify(q)))}>✎</button>
                <button class="icon-btn" aria-label="Дублировать" onClick={() => dup(qid)}><Icon name="copy" size={16} /></button>
                <button class="icon-btn" aria-label="Убрать из теста" onClick={() => setC({ question_ids: cfg.question_ids.filter((x) => x !== qid) })}>✕</button>
              </span>
            </li>); })}</ol>
          <div class="row wrap"><Btn kind="secondary" onClick={() => setEdit({ section: 'metro', type: 'single', difficulty: cfg.difficulty || 'medium', max_points: 1, status: 'draft', topic: cfg.topic || '', body: { text: '', options: ['', ''], correct: 0 } })}>+ Создать вопрос</Btn><Btn kind="secondary" onClick={() => setBank(true)}>+ Из банка вопросов</Btn></div>
        </>}
      </Card>
      <Card>
        <h3>Оценка и время</h3>
        <div class="row wrap">
          <Field label="Баллы за вопрос (пусто — как в вопросе)"><input type="number" min="0.5" step="0.5" value={cfg.points || ''} onInput={(e) => setC({ points: e.target.value })} style="width:120px" /></Field>
          <Field label="Порог, %"><input type="number" min="1" max="100" value={cfg.pass_pct} onInput={(e) => setC({ pass_pct: e.target.value })} style="width:100px" /></Field>
          <Field label="Длительность, мин (пусто — N вопросов = N минут)"><input type="number" min="1" max="600" value={cfg.duration_min || ''} onInput={(e) => setC({ duration_min: e.target.value })} style="width:120px" /></Field>
        </div>
        <p class="duration"><Icon name="clock" size={18} /> Участник увидит до старта: <b>{dur}</b></p>
      </Card>
      <Card>
        <h3>Размещение</h3>
        {cfg.node_id ? <p class="muted">Тест принадлежит разделу из «Структуры сайта» (доступ — по правам раздела).</p> : <>
          <label><input type="checkbox" checked={cfg.placement.catalog !== false} onChange={(e) => setC({ placement: { ...cfg.placement, catalog: e.target.checked } })} /> В каталоге «Тестирование»</label>
          <Field label="На карточке документа"><select multiple size="5" value={cfg.placement.doc_ids.map(String)} onChange={(e) => setC({ placement: { ...cfg.placement, doc_ids: [...e.target.selectedOptions].map((o) => Number(o.value)) } })}>{docs.map((d) => <option key={d.id} value={d.id}>{d.code} {d.title}</option>)}</select></Field>
          {groups.length > 0 && <Field label="В группе документов"><div class="checks">{groups.map((g) => <label key={g.id}><input type="checkbox" checked={cfg.placement.group_ids.includes(g.id)} onChange={() => setC({ placement: { ...cfg.placement, group_ids: tog(cfg.placement.group_ids, g.id) } })} /> {g.title}</label>)}</div></Field>}
        </>}
      </Card>
      <div class="sticky-actions row wrap">
        <Btn kind="secondary" disabled={busy} onClick={() => save()}>Сохранить черновик</Btn>
        <Btn kind="secondary" disabled={busy} onClick={trial}>Пробная попытка</Btn>
        <Btn disabled={busy} onClick={() => save('published')}>Опубликовать</Btn>
      </div>
      {bank && <BankPicker selected={cfg.question_ids} onClose={() => setBank(false)} onAdd={(ids) => { setC({ question_ids: [...cfg.question_ids, ...ids.filter((x) => !cfg.question_ids.includes(x))] }); setBank(false); }} docs={docs} />}
      {edit && <Modal title={edit.id ? 'Вопрос' : 'Новый вопрос'} onClose={() => setEdit(null)} wide>
        <QuestionEditor q={edit} onChange={setEdit} docOptions={docs.map((d) => [d.id, `${d.code} ${d.title}`])} />
        <p class="muted small">Изменение ключа создаёт новую версию вопроса: прошлые попытки остаются со своей версией.</p>
        <div class="row" style="justify-content:flex-end;gap:8px"><Btn kind="secondary" onClick={() => setEdit(null)}>Отмена</Btn><Btn onClick={saveQ}>Сохранить вопрос</Btn></div>
      </Modal>}
    </div>
  );
}

function BankPicker({ selected, onClose, onAdd, docs }) {
  const [q, setQ] = useState(''), [doc, setDoc] = useState(''), [diff, setDiff] = useState(''), [pick, setPick] = useState([]);
  const r = useAsync(() => api(`/api/questions?section=metro&limit=100${q ? `&q=${encodeURIComponent(q)}` : ''}${doc ? `&document_id=${doc}` : ''}${diff ? `&difficulty=${diff}` : ''}`), [q, doc, diff]);
  return (
    <Modal title="Банк вопросов" onClose={onClose} wide>
      <div class="row wrap"><input class="grow" placeholder="Поиск по тексту" value={q} onInput={(e) => setQ(e.target.value)} />
        <select value={doc} onChange={(e) => setDoc(e.target.value)} aria-label="Документ"><option value="">Все документы</option>{docs.map((d) => <option key={d.id} value={d.id}>{d.code}</option>)}</select>
        <select value={diff} onChange={(e) => setDiff(e.target.value)} aria-label="Сложность"><option value="">Любая</option>{Object.entries(DIFF).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      {r.loading ? <Loading /> : <div class="list bank">{(r.data?.items || []).map((x) => (
        <label class="list-item" key={x.id}><input type="checkbox" disabled={selected.includes(x.id)} checked={selected.includes(x.id) || pick.includes(x.id)} onChange={(e) => setPick(e.target.checked ? [...pick, x.id] : pick.filter((y) => y !== x.id))} />
          <span class="grow">{x.body?.text?.slice(0, 160)}<br /><span class="muted small">{x.type} · {DIFF[x.difficulty]} · {x.status}</span></span></label>))}</div>}
      <div class="row" style="justify-content:flex-end;gap:8px"><span class="muted grow">Выбрано: {pick.length}</span><Btn onClick={() => onAdd(pick)} disabled={!pick.length}>Добавить</Btn></div>
    </Modal>
  );
}

// ===== B8: очередь владельца =====
const FB_ST = { new: ['Новое', 'blue'], work: ['В работе', 'orange'], done: ['Исправлено', 'green'], rejected: ['Отклонено', 'gray'] };
const FB_KIND = { question: 'Вопрос', lecture: 'Лекция', map: 'Карта', memo: 'Памятка', shift: 'Разъяснение смены', handbook: 'Справочник', node: 'Раздел', video: 'Видео', change: 'Изменение инструкции', other: 'Другое' };
export function AdminFeedback() {
  const [st, setSt] = useState('');
  const r = useAsync(() => api(`/api/feedback/admin${st ? `?status=${st}` : ''}`), [st]);
  const [res, setRes] = useState({});
  const upd = async (f, status) => { try { await api(`/api/feedback/admin/${f.id}`, { method: 'PUT', body: { status, resolution: res[f.id] ?? f.resolution ?? '' } }); toast('Сохранено'); r.reload(); } catch (e) { toast(e.message, 'err'); } };
  const c = r.data?.counts || {};
  return (
    <div class="container">
      <Header title="Сообщения о неточностях" back="/admin" />
      <p class="muted small">Сообщения ничего не меняют в материалах автоматически: исправление вносит редактор, затем отмечает статус.</p>
      <div class="tabs">{[['', 'Все'], ...Object.entries(FB_ST).map(([k, [v]]) => [k, `${v}${c[k] ? ` (${c[k]})` : ''}`])].map(([k, v]) => <button key={k} class={st === k ? 'active' : ''} onClick={() => setSt(k)}>{v}</button>)}</div>
      {r.loading ? <Loading /> : <ErrorBox error={r.error} />}
      {r.data && !r.data.items.length && <Empty>Сообщений нет</Empty>}
      {(r.data?.items || []).map((f) => (
        <Card key={f.id}>
          <div class="row wrap"><Badge tone={FB_ST[f.status][1]}>{FB_ST[f.status][0]}</Badge><b>{FB_KIND[f.kind] || f.kind}</b>{f.ref && <span class="muted">№ {f.ref}</span>}{f.version && <span class="muted small">версия {f.version}</span>}<span class="grow" /><span class="muted small">{fmtDate(f.created_at)}</span></div>
          <p style="white-space:pre-line">{f.text}</p>
          <div class="muted small">{f.full_name || 'Пользователь удалён'} · {f.page && <a href={`#${f.page}`}>открыть страницу</a>}{f.context?.title ? ` · ${f.context.title}` : ''}</div>
          <Field label="Комментарий / что сделано"><input value={res[f.id] ?? f.resolution ?? ''} onInput={(e) => setRes({ ...res, [f.id]: e.target.value })} /></Field>
          <div class="row wrap">{Object.entries(FB_ST).map(([k, [v]]) => <Btn key={k} kind={f.status === k ? 'primary' : 'ghost'} onClick={() => upd(f, k)}>{v}</Btn>)}</div>
          {f.resolver && <div class="muted small">Обработал: {f.resolver}{f.resolved_at ? `, ${fmtDate(f.resolved_at)}` : ''}</div>}
        </Card>))}
    </div>
  );
}
