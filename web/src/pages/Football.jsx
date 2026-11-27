import { useState } from 'preact/hooks';
import { api, mediaUrl, downloadBlob } from '../api.js';
import { useApp } from '../app.jsx';
import { Tiles, Bg, navigate, Header, Card, Btn, useAsync, Loading, ErrorBox, Empty, Markdown, Badge, SampleBadge, VideoPlayer, fmtDate, toast, ROLE_FB, DIFF, MediaImg } from '../ui.jsx';

export function FootballHome() {
  const { settings } = useApp();
  const r = useAsync(() => api('/api/football/my'), []);
  const label = { active: ['Идёт', 'green'], upcoming: ['Скоро', 'blue'], finished: ['Завершено', 'gray'] };
  return (
    <div class="section-page">
      <Bg url={settings.image_urls?.football_bg} mobileUrl={settings.image_urls?.football_bg_mobile} />
      <div class="container">
        <Header title="Футбол" back="/" />
        {r.loading ? <Loading /> : <ErrorBox error={r.error} />}
        {r.data && <>
          <h3 class="on-bg">Мои назначения</h3>
          <div class="list">
            {r.data.assignments.map((a) => (
              <a class={`list-item ${a.state === 'active' ? '' : 'dim'}`} key={a.id} href={a.state === 'active' ? `#/football/match/${a.match_id}?pos=${a.position_id}` : undefined} onClick={(e) => { if (a.state !== 'active') { e.preventDefault(); toast(a.state === 'upcoming' ? `Материалы откроются ${fmtDate(a.starts_at)} (Екб)` : 'Назначение завершено. Результаты — в профиле.', 'info'); } }}>
                <span class="grow"><b>{a.match_title}</b> <SampleBadge show={a.is_sample} /><br /><span class="muted">{fmtDate(a.match_starts_at)} · {a.position_title} · {ROLE_FB[a.role]}</span></span>
                <Badge tone={label[a.state][1]}>{label[a.state][0]}</Badge>
              </a>
            ))}
            {!r.data.assignments.length && <Empty>Назначений пока нет</Empty>}
          </div>
          {r.data.staff && <>
            <h3 class="on-bg">Все матчи (администратор)</h3>
            <div class="list">{r.data.staff_matches.map((m) => <a class="list-item" key={m.id} href={`#/football/match/${m.id}`}><span class="grow"><b>{m.title}</b> <SampleBadge show={m.is_sample} /><br /><span class="muted">{fmtDate(m.starts_at)} · {m.venue}</span></span></a>)}</div>
          </>}
        </>}
      </div>
    </div>
  );
}

export function MatchPage({ id, tab }) {
  const { settings, query } = useApp();
  const pos = query.pos ? `?position_id=${query.pos}` : '';
  const r = useAsync(() => api(`/api/football/matches/${id}${pos}`), [id, pos]);
  if (r.loading) return <Loading />;
  if (r.error) return <div class="container"><Header title="Матч" back="/football" /><ErrorBox error={r.error} /></div>;
  const d = r.data;
  const base = `/football/match/${id}`;
  const go = (t) => navigate(`${base}/${t}${query.pos ? `?pos=${query.pos}` : ''}`);
  const tiles = (settings.tiles?.football || []).filter((t) => t.id !== 'results' || d.supervisor);
  const hero = d.match.hero_media_id;
  return (
    <div class="section-page">
      {(hero ? <div class="page-bg"><MediaImg id={hero} /></div> : <Bg url={settings.image_urls?.football_bg} mobileUrl={settings.image_urls?.football_bg_mobile} />)}
      <div class="container">
        <Header title={d.match.title} back={tab ? `${base}${query.pos ? `?pos=${query.pos}` : ''}` : '/football'} />
        <Card class="match-head">
          <b>{fmtDate(d.match.starts_at)}</b> · {d.match.venue} <SampleBadge show={d.match.is_sample} />
          {d.position && <div>Позиция: <b>{d.position.title}</b>{d.assignment?.role && <> · Роль: <b>{ROLE_FB[d.assignment.role]}</b></>}</div>}
          {d.assignment?.ends_at && <div class="muted small">Доступ до {fmtDate(d.assignment.ends_at)} (Екб)</div>}
        </Card>
        {!tab && <Tiles tiles={tiles} onOpen={(t) => go(t.id)} />}
        {tab === 'info' && <Info items={d.announcements} />}
        {tab === 'lessons' && (d.lessons.length ? d.lessons.map((l) => <Card key={l.id}><h3>{l.title} <SampleBadge show={l.is_sample} /></h3>{l.goal && <p class="muted">Цель: {l.goal}</p>}{l.video_id && <VideoPlayer video={d.videos.find((v) => v.id === l.video_id) || {}} />}<Markdown text={l.body} /></Card>) : <Empty>Уроков пока нет</Empty>)}
        {tab === 'videos' && (d.videos.length ? <div class="video-grid">{d.videos.map((v) => <Card key={v.id}><VideoPlayer video={v} /><b>{v.title}</b> <SampleBadge show={v.is_sample} /></Card>)}</div> : <Empty>Видео пока нет</Empty>)}
        {tab === 'tests' && <Tests tests={d.tests} />}
        {tab === 'faq' && (d.faq.length ? d.faq.map((f) => <details class="card faq" key={f.id}><summary>{f.question} <SampleBadge show={f.is_sample} /></summary><p>{f.answer}</p></details>) : <Empty>Вопросов пока нет</Empty>)}
        {tab === 'results' && d.supervisor && <Results tests={d.tests} positionId={query.pos} />}
      </div>
    </div>
  );
}

function Info({ items }) {
  if (!items.length) return <Empty>Публикаций для вашей позиции пока нет</Empty>;
  return items.map((a) => (
    <Card key={a.id}>
      <h3>{a.title} <SampleBadge show={a.is_sample} /></h3>
      <Markdown text={a.body} />
      <div class="row wrap">
        {a.media_ids.map((m) => <Btn kind="secondary" key={m} onClick={async () => { try { window.open(await mediaUrl(m), '_blank'); } catch (e) { toast(e.message, 'err'); } }}>📎 Вложение</Btn>)}
        {a.links.map((l, i) => <a class="btn btn-ghost" key={i} href={l.url || l} target="_blank" rel="noopener">{l.title || l.url || l} ↗</a>)}
      </div>
    </Card>
  ));
}

function Tests({ tests }) {
  if (!tests.length) return <Empty>Тестов для вашей позиции пока нет</Empty>;
  const start = async (t) => { try { const a = await api('/api/tests/start', { method: 'POST', body: { kind: 'test', test_id: t.id } }); navigate(`/attempt/${a.attempt_id}`); } catch (e) { toast(e.message, 'err'); } };
  return tests.map((t) => (
    <Card key={t.id}>
      <h3>{t.title} <SampleBadge show={t.is_sample} /></h3>
      <p class="muted">20 вопросов · уровень: {DIFF[t.level] || '—'} · порог {t.pass_pct ?? 70}% · {t.manual ? 'старт по кнопке администратора' : `окно: ${fmtDate(t.opens_at)} – ${fmtDate(t.closes_at)} (Екб)`}</p>
      <p class="small muted">Правило: при закрытии теста по времени введённые ответы сохраняются, пустые отмечаются как пропущенные.</p>
      {t.window.open ? <Btn onClick={() => start(t)}>Начать / продолжить</Btn> : <Badge>{t.window.reason}</Badge>}
    </Card>
  ));
}

function Results({ tests, positionId }) {
  const [sel, setSel] = useState(tests[0]?.id);
  const r = useAsync(() => (sel ? api(`/api/reports/tests/${sel}/summary${positionId ? `?position_id=${positionId}` : ''}`) : Promise.resolve(null)), [sel]);
  if (!tests.length) return <Empty>Тестов нет</Empty>;
  return (
    <>
      <div class="row"><select value={sel} onChange={(e) => setSel(Number(e.target.value))}>{tests.map((t) => <option value={t.id} key={t.id}>{t.title}</option>)}</select>
        <Btn kind="secondary" onClick={() => downloadBlob(`/api/reports/tests/${sel}/pdf${positionId ? `?position_id=${positionId}` : ''}`, `otchet-${sel}.pdf`).catch((e) => toast(e.message, 'err'))}>Скачать PDF</Btn></div>
      {r.loading ? <Loading /> : <ErrorBox error={r.error} />}
      {r.data?.positions.map((p) => <PositionSummary key={p.position.id} p={p} passPct={r.data.test.pass_pct} />)}
    </>
  );
}

export function PositionSummary({ p, passPct }) {
  const total = Math.max(1, p.assigned);
  const seg = [['not_started', 'Не приступили', '#c9ccd3'], ['in_progress', 'Проходят', '#5a9af2'], ['pending_review', 'Ждут проверки', '#f6b13a'], ['graded', 'Итог', '#34b36b']];
  return (
    <Card>
      <h3>{p.position.title} {p.preliminary && <Badge tone="orange">Предварительный</Badge>}</h3>
      <div class="statusbar">{seg.map(([k, , c]) => p.counts[k] ? <span key={k} style={{ width: `${(p.counts[k] / total) * 100}%`, background: c }} /> : null)}</div>
      <div class="row wrap small">{seg.map(([k, t, c]) => <span key={k}><i class="dot-legend" style={{ background: c }} /> {t}: {p.counts[k]}</span>)}</div>
      <p>Назначено: <b>{p.assigned}</b> · Преодолели порог {passPct}%: <b>{p.passed}</b> · Средний %: <b>{p.avg_pct ?? '—'}</b> <span class="muted small">(только окончательно оценённые; {p.note})</span></p>
      <div class="table-wrap"><table class="table"><thead><tr><th>ФИО</th><th>Статус</th><th>Баллы</th><th>%</th><th>Сдано</th></tr></thead>
        <tbody>{p.rows.map((x, i) => <tr key={i} class={x.attempt_id ? 'clickable' : ''} onClick={() => x.attempt_id && navigate(`/attempt/${x.attempt_id}`)}><td>{x.full_name}</td><td>{{ not_started: 'Не приступил', in_progress: 'Проходит', pending_review: 'Ждёт проверки', graded: 'Итог' }[x.status]}</td><td>{x.score ?? '—'}{x.max ? `/${x.max}` : ''}</td><td>{x.pct ?? '—'}</td><td>{fmtDate(x.submitted_at)}</td></tr>)}</tbody></table></div>
      {p.frequent_errors.length > 0 && <><b>Частые ошибки</b><ul>{p.frequent_errors.map((e, i) => <li key={i}>{e.count} × {e.text}</li>)}</ul></>}
    </Card>
  );
}
