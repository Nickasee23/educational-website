import { useState } from 'preact/hooks';
import { api, mediaUrl } from '../api.js';
import { useApp, can } from '../app.jsx';
import { Tiles, Bg, navigate, Header, Card, Btn, Field, useAsync, Loading, ErrorBox, Empty, Markdown, Badge, StatusBadge, VideoPlayer, MediaImg, Icon, toast } from '../ui.jsx';

export function MetroHome() {
  const { settings } = useApp();
  return (
    <div class="section-page">
      <Bg url={settings.image_urls?.metro_bg} mobileUrl={settings.image_urls?.metro_bg_mobile} />
      <div class="container">
        <Header title="Метрополитен" back="/" />
        <Tiles tiles={settings.tiles?.metro || []} onOpen={(t) => navigate('/metro/' + t.id)} />
      </div>
    </div>
  );
}

export function Library() {
  const [q, setQ] = useState(''), [topic, setTopic] = useState('');
  const r = useAsync(() => api(`/api/metro/documents?q=${encodeURIComponent(q)}${topic ? `&topic=${encodeURIComponent(topic)}` : ''}`), [q, topic]);
  return (
    <div class="container">
      <Header title="Библиотека инструкций" back="/metro" />
      <div class="filters">
        <div class="search"><Icon name="search" size={18} /><input placeholder="Поиск по названию или обозначению" value={q} onInput={(e) => setQ(e.target.value)} /></div>
        <select value={topic} onChange={(e) => setTopic(e.target.value)}><option value="">Все темы</option>{(r.data?.topics || []).map((t) => <option key={t}>{t}</option>)}</select>
      </div>
      {r.loading && !r.data ? <Loading /> : <ErrorBox error={r.error} />}
      <div class="list">
        {r.data?.items.map((d) => (
          <a class="list-item" href={`#/metro/doc/${d.id}`} key={d.id}>
            <span class="code">{d.code}</span>
            <span class="grow"><b>{d.title}</b><br /><span class="muted">{[d.topic, d.edition].filter(Boolean).join(' · ')}</span></span>
            <span class="muted small">{d.question_count} вопр.</span>
          </a>
        ))}
        {r.data && !r.data.items.length && <Empty>Документы не найдены</Empty>}
      </div>
    </div>
  );
}

export function DocPage({ id }) {
  const { user } = useApp();
  const r = useAsync(() => api(`/api/metro/documents/${id}`), [id]);
  const [tab, setTab] = useState('lecture');
  if (r.loading) return <Loading />;
  if (r.error) return <div class="container"><Header title="Документ" back="/metro/library" /><ErrorBox error={r.error} /></div>;
  const { document: d, lecture, summary, videos, memos, groups, question_count } = r.data;
  const start = async (kind, extra = {}) => { try { const a = await api('/api/tests/start', { method: 'POST', body: { kind, ...extra } }); navigate(`/attempt/${a.attempt_id}`); } catch (e) { toast(e.message, 'err'); } };
  const open = async (dl) => { try { const u = await mediaUrl(d.original_media_id); window.open(dl ? u + '&download=1' : u, '_blank'); } catch (e) { toast(e.message, 'err'); } };
  return (
    <div class="container">
      <Header title={d.code} back="/metro/library" right={can(user, 'metro.edit') && <a class="btn btn-ghost" href={`#/admin/metro/doc/${d.id}`}>Редактировать</a>} />
      <Card>
        <h2 class="doc-title">{d.title}</h2>
        <p class="muted">{[d.topic, d.edition].filter(Boolean).join(' · ')} {d.status !== 'published' && <StatusBadge status={d.status} />}</p>
        {d.source_note && <p class="small muted">{d.source_note}</p>}
        <div class="row">
          {d.original_media_id ? <><Btn kind="secondary" onClick={() => open(false)}>Оригинал (просмотр)</Btn><Btn kind="ghost" onClick={() => open(true)}>Скачать</Btn></> : <Badge>Оригинал ещё не загружен</Badge>}
          <Btn onClick={() => start('doc', { doc_id: d.id, count: 20 })} disabled={!question_count}>Короткий тест ({Math.min(20, question_count)})</Btn>
        </div>
      </Card>
      <div class="tabs">
        {[['lecture', 'Лекция'], ['summary', 'Конспект']].map(([k, t]) => <button key={k} class={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{t}</button>)}
      </div>
      <Card>{tab === 'lecture' ? (lecture?.content ? <Markdown text={lecture.content} /> : <Empty>Лекция готовится</Empty>) : summary?.content ? <Markdown text={summary.content} /> : <Empty>Конспект готовится</Empty>}</Card>
      {(videos.length > 0 || memos.length > 0 || groups.length > 0) && <h3>Связанные материалы</h3>}
      <div class="row wrap">
        {groups.map((g) => <Btn kind="secondary" key={g.id} onClick={() => start('group', { group_id: g.id, count: 30 })}>Групповой тест: {g.title}</Btn>)}
        {memos.map((m) => <a class="btn btn-secondary" key={m.id} href={`#/metro/memo/${m.id}`}>📄 {m.title}</a>)}
        {videos.map((v) => <a class="btn btn-ghost" key={v.id} href={`#/metro/videos/${encodeURIComponent(v.title)}`}>▶ {v.title}</a>)}
      </div>
    </div>
  );
}

export function Testing() {
  const docs = useAsync(() => api('/api/metro/documents'), []);
  const groups = useAsync(() => api('/api/metro/groups'), []);
  const [sel, setSel] = useState([]), [count, setCount] = useState(20), [diff, setDiff] = useState('');
  const start = async (body) => { try { const a = await api('/api/tests/start', { method: 'POST', body: { count, difficulty: diff || undefined, ...body } }); navigate(`/attempt/${a.attempt_id}`); } catch (e) { toast(e.message, 'err'); } };
  return (
    <div class="container">
      <Header title="Тестирование по материалам" back="/metro" />
      <Card>
        <p class="muted">Тесты метро открыты круглосуточно и без таймера. Ответы сохраняются автоматически — можно закрыть страницу и вернуться.</p>
        <div class="row wrap">
          <Field label="Число вопросов"><input type="number" min="1" max="300" value={count} onInput={(e) => setCount(e.target.value)} style="width:110px" /></Field>
          <Field label="Сложность"><select value={diff} onChange={(e) => setDiff(e.target.value)}><option value="">Любая</option><option value="easy">Лёгкие</option><option value="medium">Средние</option><option value="hard">Сложные</option></select></Field>
        </div>
        <Btn onClick={() => start({ kind: 'all' })}>Итоговый тест по всем материалам</Btn>
      </Card>
      {groups.data?.items.length > 0 && <><h3>Группы документов</h3><div class="row wrap">{groups.data.items.map((g) => <Btn kind="secondary" key={g.id} onClick={() => start({ kind: 'group', group_id: g.id })}>{g.title}</Btn>)}</div></>}
      <h3>Выбрать документы</h3>
      {docs.loading ? <Loading /> : <ErrorBox error={docs.error} />}
      <div class="list">
        {docs.data?.items.map((d) => (
          <label class="list-item" key={d.id}>
            <input type="checkbox" checked={sel.includes(d.id)} onChange={(e) => setSel(e.target.checked ? [...sel, d.id] : sel.filter((x) => x !== d.id))} />
            <span class="code">{d.code}</span><span class="grow">{d.title}</span><span class="muted small">{d.question_count} вопр.</span>
            <Btn kind="ghost" onClick={(e) => { e.preventDefault(); start({ kind: 'doc', doc_id: d.id }); }}>Тест</Btn>
          </label>
        ))}
      </div>
      <div class="sticky-actions"><Btn disabled={!sel.length} onClick={() => start({ kind: 'docs', doc_ids: sel })}>Тест по выбранным ({sel.length})</Btn></div>
    </div>
  );
}

export function Tickets() {
  const r = useAsync(() => api('/api/metro/tickets'), []);
  const start = async (body) => { try { const a = await api('/api/tests/start', { method: 'POST', body }); navigate(`/attempt/${a.attempt_id}`); } catch (e) { toast(e.message, 'err'); } };
  return (
    <div class="container">
      <Header title="Подготовка к экзамену" back="/metro" right={<Btn onClick={() => start({ kind: 'random_ticket' })}>🎲 Случайный билет</Btn>} />
      <p class="muted">«Изучить» — вопросы с эталонами и ссылками на пункты. «Проверить себя» — тест по билету. «Сдать» — эталон скрыт до отправки, развёрнутые ответы оценивает проверяющий.</p>
      {r.loading ? <Loading /> : <ErrorBox error={r.error} />}
      <div class="ticket-grid">
        {r.data?.items.map((t) => (
          <Card key={t.id} class="ticket">
            <b>{t.title}</b><span class="muted small">{t.question_count} вопросов</span>
            <div class="row wrap">
              <a class="btn btn-secondary" href={`#/metro/ticket/${t.id}`}>Изучить</a>
              <Btn kind="ghost" onClick={() => start({ kind: 'ticket', ticket_id: t.id, mode: 'check' })}>Проверить себя</Btn>
              <Btn kind="ghost" onClick={() => start({ kind: 'ticket', ticket_id: t.id, mode: 'exam' })}>Сдать</Btn>
            </div>
          </Card>
        ))}
      </div>
      {r.data && !r.data.items.length && <Empty>Билеты ещё не загружены</Empty>}
    </div>
  );
}

export function TicketPage({ id }) {
  const r = useAsync(() => api(`/api/metro/tickets/${id}/study`), [id]);
  if (r.loading) return <Loading />;
  if (r.error) return <div class="container"><ErrorBox error={r.error} /></div>;
  return (
    <div class="container">
      <Header title={r.data.ticket.title} back="/metro/tickets" />
      {r.data.ticket.note && <p class="muted small">{r.data.ticket.note}</p>}
      {r.data.questions.map((q, i) => (
        <Card key={q.id}>
          <div class="src">{q.source_ref}{q.document_id && <> · <a href={`#/metro/doc/${q.document_id}`}>открыть документ</a></>}</div>
          <h3>{i + 1}. {q.body.text}</h3>
          {q.body.reference ? <div class="reference"><b>Эталон:</b> <RefSource body={q.body} /><Markdown text={q.body.reference} /></div> : <Empty>Эталон не заполнен</Empty>}
          {q.body.image_media_id && <MediaImg id={q.body.image_media_id} class="q-img" />}
        </Card>
      ))}
    </div>
  );
}

export function MetroVideos({ q: q0 }) {
  const [q, setQ] = useState(q0 || '');
  const r = useAsync(() => api(`/api/metro/videos?q=${encodeURIComponent(q)}`), [q]);
  return (
    <div class="container">
      <Header title="Видеотека" back="/metro" />
      <div class="search"><Icon name="search" size={18} /><input placeholder="Название, тема, оборудование" value={q} onInput={(e) => setQ(e.target.value)} /></div>
      {r.loading && !r.data ? <Loading /> : <ErrorBox error={r.error} />}
      <div class="video-grid">{r.data?.items.map((v) => <Card key={v.id}><VideoPlayer video={v} /><b>{v.title}</b><div class="muted small">{[v.topic, v.equipment].filter(Boolean).join(' · ')}</div></Card>)}</div>
      {r.data && !r.data.items.length && <Empty>Видео пока нет</Empty>}
    </div>
  );
}

export function Memos() {
  const [q, setQ] = useState('');
  const r = useAsync(() => api(`/api/metro/memos?q=${encodeURIComponent(q)}`), [q]);
  return (
    <div class="container">
      <Header title="Памятки" back="/metro" />
      <p class="muted small no-print">Короткие памятки по основным инструкциям: правила, сигналы, цифры, порядок действий. Откройте памятку и нажмите «Печать».</p>
      <div class="search no-print"><Icon name="search" size={18} /><input placeholder="Документ, тема или слово" value={q} onInput={(e) => setQ(e.target.value)} /></div>
      {r.loading && !r.data ? <Loading /> : <ErrorBox error={r.error} />}
      <div class="memo-list">{r.data?.items.map((m) => (
        <a class="card memo-card" key={m.id} href={`#/metro/memo/${m.id}`}>
          <b>📄 {m.title}</b><div class="muted small">{[m.equipment, m.doc_code].filter(Boolean).join(' · ')}</div>
        </a>))}</div>
      {r.data && !r.data.items.length && <Empty>Памятки пока не добавлены</Empty>}
    </div>
  );
}

export function MemoPage({ id }) {
  const r = useAsync(() => api(`/api/metro/memos/${id}`), [id]);
  if (r.loading) return <Loading />;
  if (r.error) return <div class="container"><Header title="Памятка" back="/metro/memos" /><ErrorBox error={r.error} /></div>;
  const m = r.data.memo;
  return (
    <div class="container memo-page">
      <Header title="Памятка" back="/metro/memos" right={<Btn kind="secondary" onClick={() => window.print()}>🖨 Печать</Btn>} />
      <Card class="memo-print">
        <h2>{m.title}</h2>
        <div class="muted small">{[m.equipment, m.source_ref].filter(Boolean).join(' · ')}</div>
        {m.media_id && <MediaImg id={m.media_id} class="memo-img" />}
        {m.text && <Markdown text={m.text} />}
        {m.doc_id && <p class="small no-print"><a href={`#/metro/doc/${m.doc_id}`}>Открыть документ: {m.doc_code}</a></p>}
        <p class="small print-only">Источник: {m.doc_title || m.doc_code || m.source_ref}</p>
      </Card>
    </div>
  );
}

export function RefSource({ body }) {
  if (!body?.reference_source) return null;
  const cls = body.reference_source === 'ai' ? 'badge badge-orange' : 'badge badge-blue';
  return <><span class={cls}>{body.reference_source_label || body.reference_source}</span>{body.reference_note && <div class="muted small">{body.reference_note}</div>}</>;
}
