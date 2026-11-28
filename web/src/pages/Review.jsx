import { RefSource } from './Metro.jsx';
import { useState } from 'preact/hooks';
import { api } from '../api.js';
import { Header, Card, Btn, useAsync, Loading, ErrorBox, Empty, Markdown, fmtDate, toast, Badge, Field } from '../ui.jsx';
import { PointInput } from './Attempt.jsx';

export function ReviewPage() {
  const r = useAsync(() => api('/api/tests/review/queue'), []);
  return (
    <div class="container narrow">
      <Header title="Проверка ответов" back="/" />
      {r.loading ? <Loading /> : <ErrorBox error={r.error} />}
      {r.data && !r.data.items.length && <Empty>Нет ответов, ожидающих проверки 🎉</Empty>}
      {r.data?.items.map((it) => <ReviewItem key={it.item_id} it={it} onDone={r.reload} />)}
    </div>
  );
}

function ReviewItem({ it, onDone }) {
  const manualMax = it.type === 'case_map' ? it.max_points - Number(it.body.point_points ?? it.max_points / 2) : it.max_points;
  const [points, setPoints] = useState(''), [comment, setComment] = useState('');
  const text = it.type === 'case_map' ? it.answer?.text : it.answer;
  return (
    <Card>
      <div class="src">{it.full_name} · {it.title} · {fmtDate(it.submitted_at)} {it.match_title && <Badge tone="blue">{it.match_title} · {it.position_title}</Badge>}</div>
      <h3>{it.body.text}</h3>
      {it.source_ref && <div class="muted small">Источник: {it.source_ref}</div>}
      {it.type === 'case_map' && <><PointInput mediaId={it.body.image_media_id} value={it.answer?.point} zone={it.body.zone} disabled /><p>Точка: <b>{it.auto_points}</b> из {it.body.point_points} (автоматически)</p></>}
      <div class="answer-box"><b>Ответ:</b><p>{text || <i>пусто</i>}</p></div>
      {it.body.criteria && <div><b>Критерии:</b> <Markdown text={it.body.criteria} /></div>}
      {it.body.reference && <div class="reference"><b>Эталон:</b> <RefSource body={it.body} /><Markdown text={it.body.reference} /></div>}
      <div class="row wrap">
        <Field label={`Баллы (0–${manualMax})`}><input type="number" min="0" max={manualMax} step="0.5" value={points} onInput={(e) => setPoints(e.target.value)} style="width:120px" /></Field>
        <Field label="Комментарий ученику"><input value={comment} onInput={(e) => setComment(e.target.value)} style="min-width:260px" /></Field>
      </div>
      <Btn disabled={points === ''} onClick={async () => { try { await api(`/api/tests/review/items/${it.item_id}`, { method: 'POST', body: { points: Number(points), comment } }); toast('Оценка сохранена'); onDone(); } catch (e) { toast(e.message, 'err'); } }}>Сохранить оценку</Btn>
    </Card>
  );
}
