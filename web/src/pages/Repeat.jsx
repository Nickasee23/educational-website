import { useEffect, useRef, useState } from 'preact/hooks';
import { api } from '../api.js';
import { useApp } from '../app.jsx';
import { Header, Card, Btn, Loading, ErrorBox, Markdown, Badge, VideoPlayer, Icon, navigate, toast, fmtDate } from '../ui.jsx';
import { QuestionInput } from './Attempt.jsx';
import { mins } from './RepeatTeaser.jsx';

// ===== «Повторение дня / недели» — карточка вверху главной метро и страница изучения с мини-тестом =====

const href = (link) => (link ? `#${link}` : null);

/** «По моим ошибкам» (B1): ошибки прошлых попыток по документам, прогресс исправления, запуск повтора */
export function MyMistakes({ open: initOpen }) {
  const [m, setM] = useState(null), [open, setOpen] = useState(!!initOpen);
  useEffect(() => { api('/api/tests/mistakes').then(setM, () => setM({ total: 0, groups: [] })); }, []);
  if (!m) return null;
  const go = async (document_id) => { try { const x = await api('/api/tests/start', { method: 'POST', body: { kind: 'mistakes', document_id } }); navigate(`/attempt/${x.attempt_id}`); } catch (e) { toast(e.message, 'err'); } };
  return (
    <Card class="mistake-box">
      <div class="row wrap"><h3 class="grow">По моим ошибкам</h3>{m.total > 0 && <Btn onClick={() => go()}><Icon name="repeat" size={18} /> Повторить все ({m.total})</Btn>}</div>
      {!m.total ? <p class="muted">Неисправленных ошибок нет{m.progress?.fixed ? ` — исправлено ${m.progress.fixed}` : ''}.</p> : <>
        <p class="muted small">Ошибок: {m.total} · исправлено повтором: {m.progress?.fixed || 0} из {m.progress?.tried || 0}. Повтор даёт другой вопрос на то же правило, если он есть.</p>
        <button class="linklike" onClick={() => setOpen(!open)}>{open ? 'Свернуть' : `По документам (${m.groups.length})`}</button>
        {open && <div class="list">{m.groups.map((g) => (
          <div class="list-item" key={g.document_id || 0}><span class="grow"><b>{g.doc_code || ''} {g.doc_title}</b><br /><span class="muted small">{g.count} ош.{g.topics.length ? ` · ${g.topics.slice(0, 3).join(', ')}` : ''}</span></span>
            {g.document_id && <a class="btn btn-ghost" href={`#/metro/doc/${g.document_id}`}>Лекция</a>}<Btn kind="secondary" onClick={() => go(g.document_id)}>Повторить</Btn></div>))}</div>}
      </>}
    </Card>
  );
}

export function RepeatPage() {
  const { query } = useApp();
  const [d, setD] = useState(null), [err, setErr] = useState(null), [test, setTest] = useState(null), [result, setResult] = useState(null);
  const load = () => api('/api/metro/review').then((x) => { setD(x); if (x.progress?.finished) api('/api/metro/review/start', { method: 'POST' }).then((r) => r.finished && setResult(r)).catch(() => {}); }, setErr);
  useEffect(() => { load(); }, []);
  if (err) return <div class="container"><ErrorBox error={err} /></div>;
  if (!d) return <Loading />;
  if (!d.available) return <div class="container"><Header title="Повторение" back="/metro" /><Card>Повторение доступно машинистам метрополитена.</Card></div>;
  if (d.empty) return <div class="container"><Header title={d.label} back="/metro" /><Card><h3>{d.message}</h3>{d.owner_reason && <p class="muted">{d.owner_reason} <a href={`#${d.editor_link}`}>Открыть редактор карточек</a></p>}</Card></div>;
  const c = d.card, p = d.progress;
  const viewed = async () => { try { await api('/api/metro/review/viewed', { method: 'POST' }); setD({ ...d, progress: { ...p, viewed: true } }); toast('Отмечено: повторил'); } catch (e) { toast(e.message, 'err'); } };
  const start = async () => { try { const r = await api('/api/metro/review/start', { method: 'POST' }); if (r.finished) setResult(r); else setTest(r); } catch (e) { toast(e.message, 'err'); } };
  return (
    <div class="container narrow repeat-page">
      <Header title={d.label} back="/metro" />
      {d.replaced && <div class="notice">Прежний материал стал недоступен — тема заменена.</div>}
      {query?.mode === 'mistakes' && <MyMistakes open />}
      <RepeatCard card={c} />
      {query?.mode !== 'mistakes' && <MyMistakes />}
      {!test && !result && (
        <div class="repeat-actions">
          <Btn kind={p.viewed ? 'secondary' : 'primary'} onClick={viewed} disabled={p.viewed}>{p.viewed ? '✓ Повторил' : 'Повторил'}</Btn>
          <Btn kind="secondary" onClick={start}>{p.started && !p.finished ? 'Продолжить проверку' : `Проверить себя · ${d.questions} вопросов`}</Btn>
          <div class="small muted">Проверка добровольная: {d.questions} вопросов — {d.questions} минут на всю попытку, таймер запускается при старте. Чтение карточки временем не ограничено.</div>
        </div>
      )}
      {test && <MiniTest t={test} onDone={(r) => { setTest(null); setResult(r); setD({ ...d, progress: { ...p, finished: true, score: r.score, max_score: r.max_score } }); }} />}
      {result && <MiniResult r={result} card={c} />}
      <RepeatHistory />
    </div>
  );
}

/** Сама карточка (и мобильный предпросмотр в редакторе) */
export function RepeatCard({ card: c }) {
  return (
    <Card class="repeat-card">
      <div class="repeat-meta">{c.topic} · {mins(c)}</div>
      <h2>{c.title}</h2>
      {c.format === 'photo' && c.image && <figure class="repeat-fig keep-colors"><img src={c.image} alt={c.caption || c.title} loading="lazy" />{c.caption && <figcaption>{c.caption}</figcaption>}</figure>}
      {c.format === 'video' && c.video && <figure class="repeat-fig keep-colors"><VideoPlayer video={c.video} /><figcaption>{c.caption || c.video.title}{c.video.duration_sec ? ` · ${Math.floor(c.video.duration_sec / 60)}:${String(c.video.duration_sec % 60).padStart(2, '0')}` : ''}</figcaption></figure>}
      {c.body && <Markdown text={c.body} />}
      {c.conditions && <div class="repeat-cond"><b>Важно:</b> {c.conditions}</div>}
      <div class="repeat-src small">
        Источник: {c.source?.code || '—'}{c.source?.edition ? `, ${c.source.edition}` : ''}{c.source?.ref ? `, ${c.source.ref}` : ''}
        {c.link && <> · <a href={href(c.link)}>Открыть раздел лекции →</a></>}
      </div>
    </Card>
  );
}

const fmtLeft = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function MiniTest({ t, onDone }) {
  const KEY = `uc_rep_${t.deadline_at}`;
  const [ans, setAns] = useState(() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } });
  const skew = useRef(Date.parse(t.now) - Date.now());
  const [left, setLeft] = useState(Date.parse(t.deadline_at) - (Date.now() + skew.current));
  const sent = useRef(false);
  const submit = async () => {
    if (sent.current) return; sent.current = true;
    try { const r = await api('/api/metro/review/submit', { method: 'POST', body: { answers: ans } }); localStorage.removeItem(KEY); onDone(r); } catch (e) { sent.current = false; toast(e.message, 'err'); }
  };
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(ans)); }, [ans]);
  useEffect(() => { const i = setInterval(() => { const l = Date.parse(t.deadline_at) - (Date.now() + skew.current); setLeft(l); if (l <= 0) { clearInterval(i); submit(); } }, 500); return () => clearInterval(i); }, []);
  return (
    <div class="mini-test">
      <div class={`timer ${left < 60000 ? 'timer-warn' : ''}`} role="timer">Осталось {fmtLeft(left)}</div>
      {t.questions.map((q) => (
        <Card key={q.idx} class="question">
          <div class="q-num">Вопрос {q.idx + 1} из {t.questions.length}</div>
          <div class="q-text">{q.body.text}</div>
          <QuestionInput type={q.type} body={q.body} value={ans[q.idx]} onChange={(v) => setAns({ ...ans, [q.idx]: v })} />
        </Card>
      ))}
      <Btn onClick={submit}>Завершить проверку</Btn>
    </div>
  );
}

function MiniResult({ r }) {
  const wrong = r.items.filter((x) => !x.ok);
  return (
    <Card class="mini-result">
      <h3>Результат: {r.correct} из {r.total}</h3>
      {r.late && <p class="muted small">Время вышло — ответы после окончания времени не засчитаны.</p>}
      {!wrong.length && <p>Все ответы верные.</p>}
      {wrong.map((x) => (
        <div class="mini-err" key={x.idx}>
          <div class="q-text">{x.body.text}</div>
          <QuestionInput type={x.type} body={x.body} value={x.answer} onChange={() => {}} disabled review />
          {x.explanation && <div class="explain"><b>Почему:</b> {x.explanation}</div>}
          <div class="small">{x.source_ref && <>Источник: {x.source_ref}. </>}{x.link && <a href={href(x.link)}>Перейти к пункту →</a>}</div>
        </div>
      ))}
      <p class="small muted">Результат сохраняется в личной истории повторения и не влияет на экзаменационные результаты.</p>
    </Card>
  );
}

function RepeatHistory() {
  const [h, setH] = useState(null), [open, setOpen] = useState(false);
  useEffect(() => { if (open && !h) api('/api/metro/review/history').then((x) => setH(x.items)).catch(() => setH([])); }, [open]);
  return (
    <details class="repeat-history" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Моя история повторения</summary>
      {!h ? (open ? <Loading /> : null) : !h.length ? <p class="muted">Пока пусто</p> : (
        <div class="list">{h.map((x) => <div class="list-item" key={x.period}><span class="grow"><b>{x.title || '—'}</b><br /><span class="muted small">{x.period.startsWith('W') ? 'Неделя с ' : ''}{x.period.slice(1).split('-').reverse().join('.')}</span></span>
          {x.finished_at ? <Badge tone="green">{x.score} из {x.max_score}</Badge> : x.viewed_at ? <Badge tone="green">Повторено</Badge> : <Badge>Открыто</Badge>}</div>)}</div>
      )}
    </details>
  );
}
