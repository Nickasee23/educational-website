import { useEffect, useRef, useState } from 'preact/hooks';
import { api } from '../api.js';
import { Header, Card, Btn, useAsync, Loading, ErrorBox, Markdown, MediaImg, StatusBadge, fmtDate, toast, navigate, useMediaUrl, Badge, RefSource, Icon } from '../ui.jsx';
import { AppearanceButton } from '../lib/look.jsx';
import { FeedbackButton } from '../lib/feedback.jsx';
import { useApp } from '../app.jsx';

/** Поле ответа для любого типа вопроса (используется и в предпросмотре конструктора) */
/** Вариант ответа. Состояния различаются не только цветом, но и подписью/значком: выбран ✓, верно ✓, ошибка ✕. */
function Opt({ kind, checked, disabled, onChange, text, correct, review }) {
  let st = checked ? 'sel' : '', tag = checked ? 'Выбрано' : '';
  if (review) {
    if (correct && checked) { st = 'ok'; tag = 'Верно'; }
    else if (correct) { st = 'miss'; tag = 'Правильный ответ'; }
    else if (checked) { st = 'bad'; tag = 'Ошибка'; }
  }
  return (
    <label class={`opt ${st}`}>
      <input type={kind} disabled={disabled} checked={checked} onChange={onChange} />
      <span class="grow">{text && typeof text === 'object' ? <>{text.media_id && <MediaImg id={text.media_id} class="opt-img" />}{text.text}</> : text}</span>
      {tag && <span class={`opt-tag opt-tag-${st}`}>{{ sel: '✓', ok: '✓', miss: '→', bad: '✕' }[st]} {tag}</span>}
    </label>
  );
}
export function QuestionInput({ type, body, value, onChange, disabled, review }) {
  const set = (v) => !disabled && onChange(v);
  switch (type) {
    case 'single':
      return <div class="opts" role="radiogroup">{(body.options || []).map((o, i) => <Opt key={i} kind="radio" disabled={disabled} checked={value === i} onChange={() => set(i)} text={o} review={review} correct={review && Number(body.correct) === i} />)}</div>;
    case 'multi': {
      const v = value || [];
      return <div class="opts"><div class="muted small">Выберите все верные варианты</div>{(body.options || []).map((o, i) => <Opt key={i} kind="checkbox" disabled={disabled} checked={v.includes(i)} onChange={(e) => set(e.target.checked ? [...v, i] : v.filter((x) => x !== i))} text={o} review={review} correct={review && (body.correct || []).includes(i)} />)}</div>;
    }
    case 'text':
      return <input class="answer-input" disabled={disabled} value={value || ''} onInput={(e) => set(e.target.value)} placeholder="Ваш ответ" />;
    case 'fragment':
      return <><blockquote class="passage">{body.passage}</blockquote><div class="muted small">Выделите фрагмент в тексте и нажмите «Взять выделенное», или впишите его.</div>
        <div class="row"><input class="answer-input grow" disabled={disabled} value={value || ''} onInput={(e) => set(e.target.value)} /><Btn kind="secondary" type="button" disabled={disabled} onClick={() => set(String(getSelection()).trim())}>Взять выделенное</Btn></div></>;
    case 'blanks': {
      const n = body.blank_count ?? (body.blanks || []).length;
      const v = value || Array(n).fill('');
      return <div class="opts">{Array.from({ length: n }, (_, i) => <label class="row" key={i}><span class="muted">Пропуск {i + 1}</span><input class="answer-input grow" disabled={disabled} value={v[i] || ''} onInput={(e) => { const x = [...v]; x[i] = e.target.value; set(x); }} /></label>)}</div>;
    }
    case 'number':
      return <div class="row"><input class="answer-input" inputMode="decimal" disabled={disabled} value={value ?? ''} onInput={(e) => set(e.target.value)} style="max-width:200px" />{body.unit && <span>{body.unit}</span>}</div>;
    case 'slider': {
      const v = value ?? body.min;
      return <div><input type="range" min={body.min} max={body.max} step={body.step || 1} disabled={disabled} value={v} onInput={(e) => set(Number(e.target.value))} style="width:100%" /><div class="slider-val">{v}{body.unit ? ' ' + body.unit : ''}</div></div>;
    }
    case 'order':
      return <OrderInput items={body.items || []} value={value} onChange={set} disabled={disabled} />;
    case 'match':
      return <MatchInput left={body.left || []} right={body.right || []} value={value} onChange={set} disabled={disabled} />;
    case 'point':
      return <PointInput mediaId={body.image_media_id} value={value} onChange={set} disabled={disabled} />;
    case 'case_map':
      return <><PointInput mediaId={body.image_media_id} value={value?.point} onChange={(p) => set({ ...(value || {}), point: p })} disabled={disabled} />
        <textarea class="answer-input" rows="4" disabled={disabled} placeholder="Ваше пояснение" value={value?.text || ''} onInput={(e) => set({ ...(value || {}), text: e.target.value })} /></>;
    case 'essay':
    default:
      return <textarea class="answer-input" rows="6" disabled={disabled} placeholder="Развёрнутый ответ" value={value || ''} onInput={(e) => set(e.target.value)} />;
  }
}

/** Сопоставление: для каждой левой части выбрать правую из списка (на телефоне — обычный выпадающий список, без перетаскивания). */
function MatchInput({ left, right, value, onChange, disabled }) {
  const v = Array.isArray(value) ? value : left.map(() => null);
  const used = new Set(v.filter((x) => x !== null && x !== undefined));
  return (
    <div class="match">{left.map((l, i) => (
      <label class="match-row" key={i}>
        <span class="match-l">{l.media_id && <MediaImg id={l.media_id} class="opt-img" />}{l.text}</span>
        <select disabled={disabled} value={v[i] ?? ''} onChange={(e) => { const x = [...v]; x[i] = e.target.value === '' ? null : Number(e.target.value); onChange(x); }}>
          <option value="">— выберите —</option>
          {right.map((r) => <option key={r.id} value={r.id}>{used.has(r.id) && v[i] !== r.id ? '· ' : ''}{r.text}</option>)}
        </select>
      </label>))}
    </div>
  );
}

function OrderInput({ items, value, onChange, disabled }) {
  const order = value?.length === items.length ? value : items.map((i) => i.id);
  const byId = Object.fromEntries(items.map((i) => [i.id, i.text ?? i]));
  const [drag, setDrag] = useState(null);
  const move = (from, to) => { if (to < 0 || to >= order.length) return; const x = [...order]; const [m] = x.splice(from, 1); x.splice(to, 0, m); onChange(x); };
  return (
    <ol class="order">{order.map((id, i) => (
      <li key={id} draggable={!disabled} onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { move(drag, i); setDrag(null); }}>
        <span class="grip">⋮⋮</span><span class="grow">{byId[id]}</span>
        {!disabled && <><button type="button" class="icon-btn" onClick={() => move(i, i - 1)}>↑</button><button type="button" class="icon-btn" onClick={() => move(i, i + 1)}>↓</button></>}
      </li>))}</ol>
  );
}

export function PointInput({ mediaId, value, onChange, disabled, zone }) {
  const url = useMediaUrl(mediaId);
  const click = (e) => { if (disabled) return; const r = e.currentTarget.getBoundingClientRect(); onChange({ x: +((e.clientX - r.left) / r.width).toFixed(4), y: +((e.clientY - r.top) / r.height).toFixed(4) }); };
  return (
    <div class="point-wrap" onClick={click}>
      {url ? <img src={url} alt="схема" draggable={false} /> : <div class="img-ph" />}
      {zone && <div class="zone" style={{ left: `${zone.x * 100}%`, top: `${zone.y * 100}%`, width: `${zone.w * 100}%`, height: `${zone.h * 100}%` }} />}
      {value && typeof value.x === 'number' && <div class="dot" style={{ left: `${value.x * 100}%`, top: `${value.y * 100}%` }} />}
    </div>
  );
}

const optT = (o) => (o && typeof o === 'object' ? o.text || '[изображение]' : o);
function correctText(type, body) {
  switch (type) {
    case 'single': return optT(body.options?.[body.correct]);
    case 'multi': return (body.correct || []).map((i) => optT(body.options?.[i])).join('; ');
    case 'match': return (body.pairs || []).map((p) => `${p.left} — ${p.right}`).join('; ');
    case 'text': case 'fragment': return (body.accepted || []).join(' / ');
    case 'blanks': return (body.blanks || []).map((b, i) => `${i + 1}) ${b.join(' / ')}`).join('; ');
    case 'number': return body.value !== undefined ? `${body.value}${body.tolerance ? ' ± ' + body.tolerance : ''} ${body.unit || ''}` : `от ${body.min} до ${body.max} ${body.unit || ''}`;
    case 'slider': return body.range ? `от ${body.range[0]} до ${body.range[1]}` : body.value;
    case 'order': return (body.items || []).map((x, i) => `${i + 1}. ${x}`).join('  ');
    default: return null;
  }
}

const THEMES = { blue: 'Синий', light: 'Светлый', photo: 'Фотография' };
const LS = (id) => `uc_att_${id}`;
const fmtLeft = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/** После сдачи: «Повторить N тем» — ошибки, пояснение, лекция/пункт; новая попытка берёт другой вопрос на то же правило (B1) */
function MistakesBox({ a, items }) {
  const wrong = items.filter((it) => !it.needs_review && !it.skipped && Number(it.manual_points ?? it.auto_points ?? 0) < it.max_points);
  const skipped = items.filter((it) => it.skipped);
  const all = [...wrong, ...skipped];
  if (!all.length || a.mode === 'trial') return null;
  const topics = new Set(all.map((it) => it.doc_code || it.source_ref || it.idx)).size;
  const go = async () => { try { const x = await api('/api/tests/start', { method: 'POST', body: { kind: 'mistakes', attempt_id: a.mode === 'mistakes' ? undefined : a.id } }); navigate(`/attempt/${x.attempt_id}`); } catch (e) { toast(e.message, 'err'); } };
  return (
    <Card class="mistake-box">
      <h3>Ошибки этой попытки: {all.length}</h3>
      <ul class="small">{all.slice(0, 12).map((it) => <li key={it.idx}>Вопрос {it.idx + 1}{it.skipped ? ' (без ответа)' : ''}{it.source_ref ? ` · ${it.source_ref}` : ''}{it.document_id && <> · <a href={`#/metro/doc/${it.document_id}`}>лекция {it.doc_code || ''}</a></>}{it.body?.explanation ? ` — ${it.body.explanation.slice(0, 120)}` : ''}</li>)}</ul>
      <Btn onClick={go}><Icon name="repeat" size={18} /> Повторить {topics} {topics % 10 === 1 && topics % 100 !== 11 ? 'тему' : topics % 10 >= 2 && topics % 10 <= 4 && (topics % 100 < 10 || topics % 100 >= 20) ? 'темы' : 'тем'}</Btn>
      <p class="muted small">Будут другие вопросы на те же правила (если в банке есть), результат — отдельно от этой попытки. Все ошибки собраны в «Повторении дня» → «По моим ошибкам».</p>
    </Card>
  );
}

export function AttemptPage({ id }) {
  const { settings, user, setUser } = useApp();
  const r = useAsync(() => api(`/api/tests/attempts/${id}`), [id]);
  const [answers, setAnswers] = useState({});
  const [saved, setSaved] = useState(null);
  const [busy, setBusy] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('uc_test_theme') || settings.site?.test_theme || 'blue');
  const dirty = useRef({});
  const timer = useRef();
  const auto = useRef(false);
  const skew = useRef(0);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!r.data) return;
    if (r.data.attempt.server_now) skew.current = Date.parse(r.data.attempt.server_now) - Date.now(); // часы устройства могут спешить или отставать
    const server = Object.fromEntries(r.data.items.map((i) => [i.idx, i.answer]));
    // копия ответов в браузере: если сеть пропала, после перезагрузки страницы несохранённые ответы вернутся и отправятся
    let local = {};
    try { local = r.data.attempt.status === 'in_progress' ? JSON.parse(localStorage.getItem(LS(id)) || '{}') : {}; } catch {}
    if (r.data.attempt.status !== 'in_progress') localStorage.removeItem(LS(id));
    const merged = { ...server, ...local };
    setAnswers(merged);
    if (Object.keys(local).length) { dirty.current = { ...local }; flush(); }
  }, [r.data]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const flush = async () => {
    const d = dirty.current; dirty.current = {};
    if (!Object.keys(d).length) return;
    try {
      const x = await api(`/api/tests/attempts/${id}/answers`, { method: 'PUT', body: { answers: d } });
      setSaved(x.saved_at || new Date().toISOString());
      if (!Object.keys(dirty.current).length) localStorage.removeItem(LS(id));
      if (x.finalized) { toast('Время вышло — ответы сохранены, попытка завершена'); r.reload(); }
    } catch (e) { if (e.data?.finalized) { toast(e.message, 'err'); localStorage.removeItem(LS(id)); r.reload(); } else { dirty.current = { ...d, ...dirty.current }; } }
  };
  const change = (idx, v) => {
    setAnswers((a) => ({ ...a, [idx]: v })); dirty.current[idx] = v;
    try { const l = JSON.parse(localStorage.getItem(LS(id)) || '{}'); l[idx] = v; localStorage.setItem(LS(id), JSON.stringify(l)); } catch {}
    clearTimeout(timer.current); timer.current = setTimeout(flush, 800);
  };

  const data = r.data;
  const a = data?.attempt;
  const isOpen = a?.status === 'in_progress';
  const left = a?.deadline_at ? Math.max(0, Date.parse(a.deadline_at) - (now + skew.current)) : null;
  const doSubmit = async (force) => {
    setBusy(true); clearTimeout(timer.current);
    try { await api(`/api/tests/attempts/${id}/submit`, { method: 'POST', body: { answers } }); dirty.current = {}; localStorage.removeItem(LS(id)); await r.reload(); window.scrollTo(0, 0); if (force) toast('Время вышло — ответы сохранены, попытка завершена'); }
    catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
  };
  // по окончании времени — сохранить введённые ответы и завершить попытку автоматически
  useEffect(() => { if (isOpen && left === 0 && !auto.current) { auto.current = true; doSubmit(true); } }, [isOpen, left]);

  if (r.loading && !data) return <Loading />;
  if (r.error) return <div class="container"><ErrorBox error={r.error} /></div>;
  const { result, items } = data;
  const open = isOpen;
  const answered = items.filter((i) => answers[i.idx] !== null && answers[i.idx] !== undefined && answers[i.idx] !== '').length;
  const submit = () => {
    const empty = items.length - answered;
    if (empty && !confirm(`Без ответа: ${empty}. Пустые ответы будут отмечены как пропущенные. Отправить?`)) return;
    doSubmit(false);
  };
  const minutes = Math.round((a.time_limit_sec || items.length * 60) / 60);
  const bg = settings.image_urls?.test_bg;

  return (
    <div class={`test-theme test-${theme}`}>
      {theme === 'photo' && <div class="test-photo-bg" style={bg ? { backgroundImage: `url(${bg})` } : null} />}
    <div class="container narrow">
      <Header title={a.title} back right={<><AppearanceButton user={user} setUser={setUser} compact /><select class="theme-pick" value={theme} onChange={(e) => { setTheme(e.target.value); localStorage.setItem('uc_test_theme', e.target.value); }} aria-label="Тема теста">{Object.entries(THEMES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></>} />
      {open ? (
        <Card class="attempt-head">
          <span>Вопросов: <b>{items.length}</b> · Отвечено: <b>{answered}</b> · Максимум: <b>{items.reduce((s, i) => s + i.max_points, 0)}</b> б. · Порог: {a.pass_pct}%</span>
          {left !== null && <span class={`timer ${left < 120000 ? 'timer-warn' : ''}`} role="timer" aria-live="off"><Icon name="clock" size={18} /> Осталось {fmtLeft(left)}</span>}
          <span class="muted small">{saved ? `Сохранено ${fmtDate(saved, { timeStyle: 'medium' })}` : 'Ответы сохраняются автоматически'}</span>
          <div class="muted small">Время на попытку: {minutes} мин ({minutes !== items.length && a.section === 'metro' ? 'задано для этого теста' : `${items.length} вопр. — ${items.length} мин`}{a.section === 'football' && minutes < items.length ? '; ограничено временем закрытия теста' : ''}). Завершится {fmtDate(a.deadline_at)} (Екб). Введённые ответы будут учтены, пустые — отмечены как пропущенные.</div>
        </Card>
      ) : (
        <>{a.mode === 'trial' && <div class="note">Пробная попытка редактора: в результаты участников не входит.</div>}{a.mode === 'mistakes' && <div class="note">Повторение ошибок: результат хранится отдельно и не меняет оценку исходной попытки.</div>}</>
      )}
      {!open && (
        <Card class={`result ${result.pending ? 'result-pending' : result.passed ? 'result-ok' : 'result-bad'}`}>
          <div class="result-big">{result.score} / {result.max} · {result.pct}%</div>
          <div>{result.pending ? 'Часть ответов ожидает ручной проверки — итог обновится после оценки.' : result.passed ? `Порог ${a.pass_pct}% пройден` : `Порог ${a.pass_pct}% не пройден`}</div>
          <StatusBadge status={a.status} /> <span class="muted small">Сдано {fmtDate(a.submitted_at)}</span>
        </Card>
      )}
      {items.map((it) => (
        <Card key={it.idx} class="question">
          <div class="q-fb"><FeedbackButton compact kind="question" refId={it.question_id} version={it.qv} context={{ title: a.title, idx: it.idx + 1, source: it.source_ref }} /></div>
          <div class="src">Вопрос {it.idx + 1} из {items.length} · {it.max_points} б.{it.source_ref ? ` · ${it.source_ref}` : ''}{it.document_id && <> · <a href={`#/metro/doc/${it.document_id}`}>к документу</a></>}</div>
          <h3>{it.body.text}</h3>
          {it.body.image_media_id && it.type !== 'point' && it.type !== 'case_map' && <MediaImg id={it.body.image_media_id} class="q-img" />}
          {it.body.image_media_id && it.body.image_caption && it.type !== 'point' && <div class="muted small">{it.body.image_caption}{it.body.image_page ? ` (стр. ${it.body.image_page})` : ''}</div>}
          <QuestionInput type={it.type} review={!open} body={open ? it.body : { ...it.body, items: it.type === 'order' ? (it.body.items || []).map((t, i) => ({ id: i, text: t })) : it.body.items, blank_count: (it.body.blanks || []).length, ...(it.type === 'match' ? { left: (it.body.pairs || []).map((p) => ({ text: p.left })), right: (it.body.pairs || []).map((p, i) => ({ id: i, text: p.right })) } : {}) }} value={answers[it.idx]} onChange={(v) => change(it.idx, v)} disabled={!open} />
          {!open && (
            <div class="review-box">
              <div><b>Баллы:</b> {it.needs_review && it.manual_points === null ? <Badge tone="orange">ожидает проверки</Badge> : `${it.manual_points ?? it.auto_points ?? 0} из ${it.max_points}`} {it.skipped && <Badge>пропущен</Badge>}</div>
              {correctText(it.type, it.body) && <div><b>Правильный ответ:</b> {correctText(it.type, it.body)}</div>}
              {(it.type === 'point' || it.type === 'case_map') && <PointInput mediaId={it.body.image_media_id} value={it.type === 'point' ? it.answer : it.answer?.point} zone={it.body.zone} disabled />}
              {it.body.reference && <div class="reference"><b>Эталон:</b> <RefSource body={it.body} /><Markdown text={it.body.reference} /></div>}
              {it.body.explanation && <div><b>Разбор:</b> {it.body.explanation}</div>}
              {it.review_comment && <div class="comment"><b>Комментарий проверяющего:</b> {it.review_comment}</div>}
            </div>
          )}
        </Card>
      ))}
      {open && <div class="sticky-actions"><Btn disabled={busy} onClick={submit}>{busy ? 'Отправка…' : 'Завершить и отправить'}</Btn></div>}
      {!open && a.section === 'metro' && <MistakesBox a={a} items={items} />}
      {!open && <div class="row"><Btn kind="secondary" onClick={() => navigate('/profile')}>К истории обучения</Btn></div>}
    </div>
    </div>
  );
}
