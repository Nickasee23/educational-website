import { useState, useMemo, useEffect } from 'preact/hooks';
import { api } from '../api.js';
import { useApp, can } from '../app.jsx';
import { FeedbackButton } from '../lib/feedback.jsx';
import { navigate, Header, Card, Btn, useAsync, Loading, ErrorBox, Empty, Markdown, VideoPlayer, MediaImg, Icon, toast, Cover, VideoCover, ActiveFilters, fmtDate, RefSource } from '../ui.jsx';

const startTest = async (body) => { try { const a = await api('/api/tests/start', { method: 'POST', body }); navigate(`/attempt/${a.attempt_id}`); } catch (e) { toast(e.message, 'err'); } };

// ===== Билеты: три режима — изучить, «Проверь себя» (устно, без оценки), сдать (таймер и проверка) =====
export function Tickets() {
  const r = useAsync(() => api('/api/metro/tickets'), []);
  const items = r.data?.items || [];
  const rnd = () => items.length && navigate(`/metro/ticket/${items[Math.floor(Math.random() * items.length)].id}/oral`);
  return (
    <div class="container">
      <Header title="Подготовка к экзамену" back="/metro" />
      <div class="modes">
        <Card class="mode"><h3><Icon name="book" size={20} /> Изучить</h3><p class="muted small">Вопросы билета, эталонный ответ, сверенный ответ с документом, пунктом и редакцией, фрагмент лекции.</p></Card>
        <Card class="mode"><h3><Icon name="chat" size={20} /> Проверь себя</h3><p class="muted small">Устная самоподготовка: видно только вопрос, ответ — по кнопке «Показать ответ». Оценка не ставится. Можно озвучить вопрос.</p>
          <Btn kind="secondary" onClick={rnd} disabled={!items.length}><Icon name="shuffle" size={18} /> Случайный билет</Btn></Card>
        <Card class="mode"><h3><Icon name="clock" size={20} /> Сдать</h3><p class="muted small">Сколько вопросов — столько минут. Развёрнутые ответы метро проверяет проверяющий, эталон до проверки скрыт.</p>
          <Btn kind="secondary" onClick={() => startTest({ kind: 'random_ticket' })} disabled={!items.length}>Сдать случайный билет</Btn></Card>
      </div>
      {r.loading ? <Loading /> : <ErrorBox error={r.error} />}
      <div class="ticket-grid">
        {items.map((t) => (
          <Card key={t.id} class="ticket">
            <b>{t.title}</b><span class="muted small">{t.question_count} вопросов · сдача {t.question_count} мин</span>
            <div class="row wrap">
              <a class="btn btn-secondary" href={`#/metro/ticket/${t.id}`}>Изучить</a>
              <a class="btn btn-ghost" href={`#/metro/ticket/${t.id}/oral`}>Проверь себя</a>
              <Btn kind="ghost" onClick={() => startTest({ kind: 'ticket', ticket_id: t.id, mode: 'exam' })}>Сдать</Btn>
            </div>
          </Card>
        ))}
      </div>
      {r.data && !items.length && <Empty>Билеты ещё не загружены</Empty>}
    </div>
  );
}

// Озвучивание (необязательно): встроенный синтез речи браузера, без микрофона и без ИИ
const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;
function speak(text) {
  if (!canSpeak) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(String(text).replace(/[#*_>|`]/g, ' ').slice(0, 3000));
  u.lang = 'ru-RU';
  const v = speechSynthesis.getVoices().find((x) => x.lang?.startsWith('ru'));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}
const Speak = ({ text, label = 'Озвучить' }) => (canSpeak ? <Btn kind="ghost" onClick={() => speak(text)}><Icon name="volume" size={18} /> {label}</Btn> : null);

/** Материал рядом с вопросом: фрагмент лекции с кнопкой «Открыть лекцию» */
function Material({ q }) {
  const m = q.body.material;
  if (!m?.excerpt && !q.document_id) return null;
  const href = `#/metro/doc/${m?.doc_id || q.document_id}?tab=lecture${m?.anchor ? `&h=${encodeURIComponent(m.anchor)}` : ''}`;
  return (
    <details class="material">
      <summary>Материал к вопросу{m?.title ? `: ${m.title}` : ''}</summary>
      {m?.excerpt && <Markdown text={m.excerpt} />}
      <a class="btn btn-ghost" href={href}>Открыть лекцию →</a>
    </details>
  );
}
/** Два блока ответа (ТЗ 29.11, стр. 10): «Ответ из файла владельца» и «Разбор по инструкциям» (по подпунктам: пункт, страница, ссылка).
 *  Если разбор ещё не сверен вручную, показывается фрагмент лекции, к которому привязан вопрос, с пометкой «проверьте». */
function Answers({ q }) {
  const b = q.body, v = b.verified, m = b.material;
  const docHref = (x) => `#/metro/doc/${x.doc_id || m?.doc_id || q.document_id}?tab=lecture${x.anchor ? `&h=${encodeURIComponent(x.anchor)}` : ''}`;
  return (
    <div class="answers">
      {b.reference ? <div class="reference"><div class="ref-head"><b>Ответ из файла владельца</b> <RefSource body={b} /></div><Markdown text={b.reference} /></div> : <Empty>Ответ владельца не заполнен</Empty>}
      <div class={`reference verified ${v?.discrepancy ? 'is-diff' : ''}`}>
        <div class="ref-head"><b>Разбор по инструкциям</b>
          {v ? <span class="muted small">{[v.doc_code, v.edition && `ред. ${v.edition}`, v.clause].filter(Boolean).join(' · ')}</span> : m?.excerpt ? <span class="badge badge-gray">фрагмент лекции — проверьте</span> : null}
          {v?.discrepancy && <span class="badge badge-orange">Есть расхождение с ответом владельца — уточните</span>}</div>
        {Array.isArray(v?.items) && v.items.length ? <ol class="analysis">{v.items.map((x, i) => <li key={i}><Markdown text={x.text} /><span class="muted small">{[x.clause && `п. ${x.clause}`, x.page && `стр. ${x.page}`].filter(Boolean).join(', ')}</span> {(x.doc_id || x.anchor || q.document_id) && <a href={docHref(x)}>открыть пункт →</a>}</li>)}</ol>
          : v?.text ? <Markdown text={v.text} />
          : m?.excerpt ? <><Markdown text={m.excerpt} /><a class="btn btn-ghost" href={docHref(m)}>Открыть пункт в лекции{m.title ? `: ${m.title}` : ''} →</a></>
          : <p class="muted small">Разбор готовится.{q.document_id ? <> <a href={`#/metro/doc/${q.document_id}`}>Открыть документ</a></> : ''}</p>}
        {v?.note && <div class="muted small">{v.note}</div>}
      </div>
      {b.explanation && <div class="muted small"><b>Пояснение:</b> {b.explanation}</div>}
    </div>
  );
}

export function TicketPage({ id, mode = 'study' }) {
  const r = useAsync(() => api(`/api/metro/tickets/${id}/study`), [id]);
  const all = useAsync(() => api('/api/metro/tickets'), []);
  const [i, setI] = useState(0), [shown, setShown] = useState(false);
  useEffect(() => { setI(0); setShown(false); }, [id, mode]);
  useEffect(() => () => canSpeak && speechSynthesis.cancel(), []);
  if (r.loading) return <Loading />;
  if (r.error) return <div class="container"><ErrorBox error={r.error} /></div>;
  const { ticket, questions } = r.data;
  const tabs = <div class="tabs">{[['study', 'Изучить'], ['oral', 'Проверь себя']].map(([k, t]) => <button key={k} class={mode === k ? 'active' : ''} onClick={() => navigate(`/metro/ticket/${id}${k === 'study' ? '' : '/' + k}`)}>{t}</button>)}<button onClick={() => startTest({ kind: 'ticket', ticket_id: ticket.id, mode: 'exam' })}>Сдать ({questions.length} мин)</button></div>;
  const tickets = all.data?.items || [];
  const pick = (
    <div class="row wrap">
      <select value={id} onChange={(e) => navigate(`/metro/ticket/${e.target.value}${mode === 'oral' ? '/oral' : ''}`)} aria-label="Номер билета">{tickets.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</select>
      <Btn kind="secondary" onClick={() => tickets.length && navigate(`/metro/ticket/${tickets[Math.floor(Math.random() * tickets.length)].id}${mode === 'oral' ? '/oral' : ''}`)}><Icon name="shuffle" size={18} /> Случайный</Btn>
    </div>
  );
  if (mode === 'oral') {
    const q = questions[i];
    return (
      <div class="container narrow">
        <Header title={ticket.title} back="/metro/tickets" />
        {tabs}{pick}
        <p class="muted small">Ответьте вслух или про себя, затем откройте ответ. Оценка не ставится и никуда не записывается.</p>
        {q ? <Card class="oral">
          <div class="muted small">Вопрос {i + 1} из {questions.length}{q.source_ref ? ` · ${q.source_ref}` : ''}</div>
          <h2>{q.body.text}</h2>
          {q.body.image_media_id && <MediaImg id={q.body.image_media_id} class="q-img" />}
          <div class="row wrap"><Speak text={q.body.text} label="Озвучить вопрос" />
            {!shown ? <Btn onClick={() => setShown(true)}>Показать ответ</Btn> : <Btn kind="secondary" onClick={() => setShown(false)}>Скрыть ответ</Btn>}</div>
          {shown && <><Answers q={q} /><Speak text={q.body.verified?.text || q.body.reference || ''} label="Озвучить ответ" /></>}
          <div class="row" style="justify-content:space-between;margin-top:14px">
            <Btn kind="ghost" disabled={i === 0} onClick={() => { setI(i - 1); setShown(false); }}>← Назад</Btn>
            {i < questions.length - 1 ? <Btn onClick={() => { setI(i + 1); setShown(false); }}>Следующий вопрос →</Btn> : <Btn kind="secondary" onClick={() => { setI(0); setShown(false); }}>Сначала</Btn>}
          </div>
        </Card> : <Empty>В билете нет вопросов</Empty>}
      </div>
    );
  }
  return (
    <div class="container">
      <Header title={ticket.title} back="/metro/tickets" />
      {tabs}{pick}
      {ticket.note && <p class="muted small">{ticket.note}</p>}
      {questions.map((q, k) => (
        <Card key={q.id}>
          <div class="src">{q.source_ref}{q.document_id && <> · <a href={`#/metro/doc/${q.document_id}`}>открыть документ</a></>}</div>
          <h3>{k + 1}. {q.body.text}</h3>
          {q.body.image_media_id && <figure class="q-fig"><MediaImg id={q.body.image_media_id} class="q-img" />{(q.body.image_caption || q.body.image_page) && <figcaption>{q.body.image_caption}{q.body.image_page ? ` (стр. ${q.body.image_page})` : ''}</figcaption>}</figure>}
          <Answers q={q} />
          <FeedbackButton compact kind="question" refId={q.id} context={{ title: `${ticket.title}, вопрос ${k + 1}` }} />
        </Card>
      ))}
    </div>
  );
}

// ===== Видеотека: каталог обложек (без плееров в списке) и отдельная страница просмотра =====
export function MetroVideos() {
  const { query } = useApp();
  const [q, setQ] = useState(query.q || ''), [topic, setTopic] = useState(query.topic || ''), [sub, setSub] = useState(query.sub || ''), [eq, setEq] = useState(query.eq || '');
  const r = useAsync(() => api('/api/metro/videos'), []);
  const all = r.data?.items || [];
  const uniq = (f, src = all) => [...new Set(src.map(f).filter(Boolean))].sort();
  const items = useMemo(() => all.filter((v) => (!q || `${v.title} ${v.topic} ${v.equipment} ${v.subtopic || ''}`.toLowerCase().includes(q.toLowerCase())) && (!topic || v.topic === topic) && (!sub || v.subtopic === sub) && (!eq || v.equipment === eq)), [all, q, topic, sub, eq]);
  const reset = () => { setQ(''); setTopic(''); setSub(''); setEq(''); };
  // фильтры сохраняются в адресе — «Назад» со страницы просмотра возвращает к тем же фильтрам
  useEffect(() => { const p = new URLSearchParams(Object.entries({ q, topic, sub, eq }).filter(([, v]) => v)).toString(); history.replaceState(null, '', `#/metro/videos${p ? '?' + p : ''}`); }, [q, topic, sub, eq]);
  return (
    <div class="container wide">
      <Header title="Видеотека" back="/metro" />
      <div class="filters">
        <div class="search"><Icon name="search" size={18} /><input placeholder="Название, тема, оборудование" value={q} onInput={(e) => setQ(e.target.value)} /></div>
        <select value={topic} onChange={(e) => { setTopic(e.target.value); setSub(''); }} aria-label="Тема"><option value="">Все темы</option>{uniq((v) => v.topic).map((t) => <option key={t}>{t}</option>)}</select>
        {uniq((v) => v.subtopic, all.filter((v) => !topic || v.topic === topic)).length > 0 && <select value={sub} onChange={(e) => setSub(e.target.value)} aria-label="Подтема"><option value="">Все подтемы</option>{uniq((v) => v.subtopic, all.filter((v) => !topic || v.topic === topic)).map((t) => <option key={t}>{t}</option>)}</select>}
        <select value={eq} onChange={(e) => setEq(e.target.value)} aria-label="Оборудование"><option value="">Любое оборудование</option>{uniq((v) => v.equipment).map((t) => <option key={t}>{t}</option>)}</select>
      </div>
      <ActiveFilters onReset={reset} items={[{ label: 'Поиск', value: q, clear: () => setQ('') }, { label: 'Тема', value: topic, clear: () => setTopic('') }, { label: 'Подтема', value: sub, clear: () => setSub('') }, { label: 'Оборудование', value: eq, clear: () => setEq('') }]} />
      {r.loading && !r.data ? <Loading /> : <ErrorBox error={r.error} />}
      <div class="cover-grid">{items.map((v) => <VideoCard key={v.id} v={v} href={`#/metro/video/${v.id}`} />)}</div>
      {r.data && !items.length && <Empty>Видео не найдены</Empty>}
    </div>
  );
}
export function VideoCard({ v, href }) {
  const { settings } = useApp();
  return (
    <a class="vcard" href={href}>
      <VideoCover v={v} settings={settings} icon="play" />
      <span class="vcard-body"><b>{v.title}</b><span class="muted small">{[v.topic, v.subtopic, v.equipment].filter(Boolean).join(' · ')}</span><span class="vcard-go">Смотреть →</span></span>
    </a>
  );
}
export function VideoPage({ id }) {
  const r = useAsync(() => api(`/api/metro/videos/${id}`), [id]);
  if (r.loading) return <Loading />;
  if (r.error) return <div class="container"><Header title="Видео" back /><ErrorBox error={r.error} /></div>;
  const { video: v, documents, same_topic, relations } = r.data;
  return (
    <div class="container">
      <Header title="Видео" back />
      <Card>
        <VideoPlayer video={v} />
        {v.external_url && v.media_id && <a class="btn btn-ghost" href={v.external_url} target="_blank" rel="noopener">Не открывается? Открыть видео на исходной площадке ↗</a>}
        <h2 style="margin:8px 0 4px">{v.title}</h2>
        <div class="muted small">{[v.topic, v.subtopic, v.equipment].filter(Boolean).join(' · ')}</div>
        {v.description && <Markdown text={v.description} />}
      </Card>
      {(documents.length > 0 || relations.length > 0) && <><h3>Материалы по теме</h3><div class="related">
        {documents.map((d) => <a class="rel" key={`d${d.id}`} href={`#/metro/doc/${d.id}`}><span class="badge badge-blue">Документ</span> {d.code} — {d.title}</a>)}
        {relations.map((x) => <a class="rel" key={`r${x.id}`} href={{ document: `#/metro/doc/${x.item_id}`, video: `#/metro/video/${x.item_id}`, memo: `#/metro/memo/${x.item_id}`, ticket: `#/metro/ticket/${x.item_id}` }[x.kind]}><span class="badge badge-gray">{{ document: 'Документ', video: 'Видео', memo: 'Памятка', ticket: 'Билет' }[x.kind]}</span> {x.title}</a>)}
      </div></>}
      {same_topic.length > 0 && <><h3>Ещё по теме «{v.topic}»</h3><div class="cover-grid small">{same_topic.map((x) => <VideoCard key={x.id} v={x} href={`#/metro/video/${x.id}`} />)}</div></>}
    </div>
  );
}

// ===== Памятки: карточки конкретных ситуаций, поиск и фильтры, страница для чтения и скачивание JPEG =====
export function Memos() {
  const { query, user } = useApp();
  const [q, setQ] = useState(query.q || ''), [doc, setDoc] = useState(query.doc || ''), [ch, setCh] = useState(''), [topic, setTopic] = useState(''), [eq, setEq] = useState(''), [sign, setSign] = useState('');
  const r = useAsync(() => api('/api/metro/memos'), []);
  const all = r.data?.items || [];
  const uniq = (f, src = all) => [...new Set(src.map(f).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'ru', { numeric: true }));
  const items = all.filter((m) => (!q || `${m.title} ${m.excerpt} ${m.doc_code} ${m.chapter} ${m.topic} ${m.sign}`.toLowerCase().includes(q.toLowerCase())) && (!doc || m.doc_code === doc) && (!ch || m.chapter === ch) && (!topic || m.topic === topic) && (!eq || m.equipment === eq) && (!sign || m.sign === sign));
  const reset = () => { setQ(''); setDoc(''); setCh(''); setTopic(''); setEq(''); setSign(''); };
  // компактный первый экран (ТЗ 29.11, A45): поиск, инструкция и группы с количеством; расширенные фильтры свёрнуты
  const [showAll, setShowAll] = useState(false);
  const filtered = !!(q || doc || ch || topic || eq || sign);
  const groups = Object.entries(all.reduce((o, m) => { const k = m.doc_code || 'Без инструкции'; o[k] = (o[k] || 0) + 1; return o; }, {})).sort((a, b) => a[0].localeCompare(b[0], 'ru', { numeric: true }));
  return (
    <div class="container wide">
      <Header title="Памятки" back="/metro" right={can(user, 'metro.edit') && <a class="btn btn-ghost" href="#/admin/memo/new">+ Памятка</a>} />
      <p class="muted small">Карточки конкретных ситуаций: признак, условия, порядок действий, пункт и редакция инструкции. Откройте памятку — её можно скачать картинкой (JPEG) для телефона.</p>
      <div class="filters">
        <div class="search"><Icon name="search" size={18} /><input placeholder="Ситуация, признак, слово" value={q} onInput={(e) => setQ(e.target.value)} /></div>
        <select value={doc} onChange={(e) => { setDoc(e.target.value); setCh(''); }} aria-label="Инструкция"><option value="">Все инструкции</option>{uniq((m) => m.doc_code).map((t) => <option key={t}>{t}</option>)}</select>
      </div>
      <details class="more-filters" open={!!(ch || topic || eq || sign)}><summary>Ещё фильтры</summary><div class="filters">
        {uniq((m) => m.chapter, all.filter((m) => !doc || m.doc_code === doc)).length > 0 && <select value={ch} onChange={(e) => setCh(e.target.value)} aria-label="Глава"><option value="">Все главы</option>{uniq((m) => m.chapter, all.filter((m) => !doc || m.doc_code === doc)).map((t) => <option key={t}>{t}</option>)}</select>}
        {uniq((m) => m.topic).length > 0 && <select value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Тема"><option value="">Все темы</option>{uniq((m) => m.topic).map((t) => <option key={t}>{t}</option>)}</select>}
        {uniq((m) => m.equipment).length > 0 && <select value={eq} onChange={(e) => setEq(e.target.value)} aria-label="Оборудование"><option value="">Любое оборудование</option>{uniq((m) => m.equipment).map((t) => <option key={t}>{t}</option>)}</select>}
        {uniq((m) => m.sign).length > 0 && <select value={sign} onChange={(e) => setSign(e.target.value)} aria-label="Признак"><option value="">Любой признак</option>{uniq((m) => m.sign).map((t) => <option key={t}>{t}</option>)}</select>}
      </div></details>
      <ActiveFilters onReset={reset} items={[{ label: 'Поиск', value: q, clear: () => setQ('') }, { label: 'Инструкция', value: doc, clear: () => setDoc('') }, { label: 'Глава', value: ch, clear: () => setCh('') }, { label: 'Тема', value: topic, clear: () => setTopic('') }, { label: 'Оборудование', value: eq, clear: () => setEq('') }, { label: 'Признак', value: sign, clear: () => setSign('') }]} />
      {r.loading && !r.data ? <Loading /> : <ErrorBox error={r.error} />}
      {!filtered && !showAll && r.data ? <>
        <div class="memo-groups">{groups.map(([code, n]) => <button key={code} class="memo-group" onClick={() => setDoc(code)}><b>{code}</b><span class="muted small">{n} {n % 10 === 1 && n % 100 !== 11 ? "памятка" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "памятки" : "памяток"}</span></button>)}</div>
        <Btn kind="secondary" onClick={() => setShowAll(true)}>Показать все ({all.length})</Btn>
      </> : <>
      <div class="memo-list compact">{items.map((m) => (
        <a class="card memo-card" key={m.id} href={`#/metro/memo/${m.id}`}>
          <b>{m.title}</b>
          <div class="muted small">{[m.doc_code, m.source_ref, m.edition && `ред. ${m.edition}`].filter(Boolean).join(" · ")}</div>
          {(m.sign || m.excerpt) && <div class="small memo-purpose">{m.sign ? `Признак: ${m.sign}` : m.excerpt}</div>}
        </a>))}</div>
      {showAll && !filtered && <Btn kind="ghost" onClick={() => setShowAll(false)}>Свернуть к группам</Btn>}
      </>}
      {r.data && !items.length && <Empty>Памятки не найдены</Empty>}
    </div>
  );
}

/** Памятка → JPEG (1080 px по ширине, для экрана телефона). Рисуется из текущего текста, поэтому после публикации картинка всегда свежая. */
export async function memoJpeg(m) {
  const W = 1080, P = 64, cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  const font = (w, s) => `${w} ${s}px -apple-system, 'Segoe UI', Roboto, Arial, sans-serif`;
  const lines = [];
  const wrap = (text, f, size, color, gap = 10, indent = 0) => {
    ctx.font = f; let line = '';
    for (const w of String(text).split(/\s+/)) { const t = line ? `${line} ${w}` : w; if (ctx.measureText(t).width > W - 2 * P - indent && line) { lines.push({ t: line, f, size, color, indent }); line = w; } else line = t; }
    if (line) lines.push({ t: line, f, size, color, indent }); lines.push({ gap });
  };
  wrap(m.title, font(700, 46), 46, '#0b1f3a', 18);
  wrap([m.doc_code, m.chapter, m.source_ref, m.edition && `ред. ${m.edition}`].filter(Boolean).join(' · '), font(400, 28), 28, '#5b6472', 24);
  for (const raw of String(m.text || '').split('\n')) {
    const l = raw.trim(); if (!l) { lines.push({ gap: 8 }); continue; }
    const clean = l.replace(/\*\*(.+?)\*\*/g, '$1').replace(/[*_`]/g, '').replace(/^#+\s*/, '');
    if (/^#/.test(l)) wrap(clean, font(700, 36), 36, '#0b1f3a', 10);
    else if (/^(\d+[.)]|[-•])\s/.test(l)) wrap(clean.replace(/^[-•]\s/, '• '), font(400, 32), 32, '#14181f', 8, 0);
    else wrap(clean, font(/^\*\*/.test(l) ? 700 : 400, 32), 32, '#14181f', 8);
  }
  wrap((window.__siteTitle || 'Личный кабинет') + ' · сверяйте с действующей редакцией инструкции', font(400, 24), 24, '#8a94a3', 0);
  const H = lines.reduce((h, x) => h + (x.gap ?? x.size * 1.35), 2 * P);
  cv.width = W; cv.height = Math.max(H, 600);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, cv.height);
  ctx.fillStyle = '#0a5bd8'; ctx.fillRect(0, 0, W, 14);
  let y = P;
  for (const x of lines) { if (x.gap !== undefined) { y += x.gap; continue; } ctx.font = x.f; ctx.fillStyle = x.color; ctx.textBaseline = 'top'; ctx.fillText(x.t, P + x.indent, y); y += x.size * 1.35; }
  return new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.9));
}
export function MemoPage({ id }) {
  const { user } = useApp();
  const r = useAsync(() => api(`/api/metro/memos/${id}`), [id]);
  if (r.loading) return <Loading />;
  if (r.error) return <div class="container"><Header title="Памятка" back="/metro/memos" /><ErrorBox error={r.error} /></div>;
  const m = r.data.memo;
  const dl = async () => { const b = await memoJpeg(m); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${m.title.replace(/[^\p{L}\p{N}]+/gu, '_').slice(0, 60)}.jpg`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  return (
    <div class="container narrow memo-page">
      <Header title="Памятка" back="/metro/memos" right={<div class="row">{can(user, 'metro.edit') && <a class="btn btn-ghost" href={`#/admin/memo/${m.id}`}>Редактировать</a>}<Btn kind="secondary" onClick={dl}><Icon name="download" size={18} /> JPEG</Btn></div>} />
      <Card class="memo-print">
        <div class="memo-tags">{m.doc_code && <span class="badge badge-blue">{m.doc_code}</span>}{m.chapter && <span class="badge badge-gray">{m.chapter}</span>}{m.topic && <span class="badge badge-gray">{m.topic}</span>}</div>
        <h2>{m.title}</h2>
        <div class="muted small">{[m.source_ref, m.edition && `редакция ${m.edition}`, m.equipment].filter(Boolean).join(' · ')}</div>
        {m.media_id && <MediaImg id={m.media_id} class="memo-img" />}
        {m.text && <Markdown text={m.text} />}
        {m.doc_id && <p class="small no-print"><a href={`#/metro/doc/${m.doc_id}`}>Открыть документ: {m.doc_title || m.doc_code}</a></p>}
        {m.updated_at && <p class="muted small">Обновлено: {fmtDate(m.updated_at)}</p>}
        <div class="no-print"><FeedbackButton kind="memo" refId={m.id} version={m.edition || m.updated_at || null} context={{ title: m.title }} /></div>
      </Card>
    </div>
  );
}

