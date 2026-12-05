// «Найти инструкцию» (ТЗ стр. 8): поиск по пунктам действующих инструкций с учётом опечаток, форм слов и синонимов.
import { useEffect, useRef, useState } from 'preact/hooks';
import { api } from '../api.js';
import { useApp, can } from '../app.jsx';
import { Header, Card, Btn, Loading, ErrorBox, Empty, Icon, toast, useAsync, navigate } from '../ui.jsx';

export function InstrFindBox({ compact }) {
  const [q, setQ] = useState('');
  return <form class={`instr-box glass ${compact ? 'compact' : ''}`} onSubmit={(e) => { e.preventDefault(); if (q.trim()) navigate('/metro/find?q=' + encodeURIComponent(q.trim())); }}>
    <Icon name="search" size={20} /><input type="search" value={q} onInput={(e) => setQ(e.target.value)} placeholder="Найти инструкцию: «не закрываются двери»" aria-label="Найти инструкцию" /><Btn type="submit">Найти</Btn>
  </form>;
}

export function InstrSearch() {
  const { query } = useApp();
  const [q, setQ] = useState(query.q || ''), [doc, setDoc] = useState(Number(query.doc) || null), [res, setRes] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState(null);
  const inp = useRef();
  const run = async (text = q, d = doc) => {
    if (text.trim().length < 2) { setRes(null); return; }
    setBusy(true); setErr(null);
    try { setRes(await api(`/api/metro/instr/search?q=${encodeURIComponent(text.trim())}${d ? '&doc=' + d : ''}`)); } catch (e) { setErr(e); } finally { setBusy(false); }
    history.replaceState(null, '', `#/metro/find?q=${encodeURIComponent(text.trim())}${d ? '&doc=' + d : ''}`);
  };
  useEffect(() => { if (q) run(); else inp.current?.focus(); }, []);
  const fixed = (res?.terms || []).filter((t) => t.fixed?.length);
  return (
    <div class="container instr-page">
      <Header title="Найти инструкцию" back="/metro" />
      <form class="instr-box glass" onSubmit={(e) => { e.preventDefault(); run(); }}>
        <Icon name="search" size={20} /><input ref={inp} type="search" value={q} onInput={(e) => setQ(e.target.value)} placeholder="Например: не закрываются двери, неисправность тормозов" aria-label="Что найти" /><Btn type="submit" disabled={busy}>Найти</Btn>
      </form>
      {busy && <Loading />}
      <ErrorBox error={err} />
      {res && !busy && <>
        {fixed.length > 0 && <p class="small muted">Учтены возможные опечатки: {fixed.map((t) => `«${t.word}» → ${t.fixed.join(', ')}`).join('; ')}</p>}
        {doc && <p class="small">Только в одном документе. <a href="javascript:void 0" onClick={() => { setDoc(null); run(q, null); }}>Искать во всех</a></p>}
        {!doc && res.need_clarify && <div class="chips"><span class="small muted">Уточните документ (модель, оборудование):</span>{res.docs.map((d) => <button key={d.id} class="chip" onClick={() => { setDoc(d.id); run(q, d.id); }}>{d.code}</button>)}</div>}
        {res.partial && res.items.length > 0 && <p class="small warn">Точного совпадения всех слов нет — показаны пункты, где встречается часть запроса.</p>}
        {!res.items.length ? <Empty>В действующих инструкциях ничего не найдено по запросу «{q}». Попробуйте другое слово (например, название узла или признак неисправности).</Empty>
          : res.items.map((it) => <Card key={it.doc_id + it.anchor} class="instr-card">
            <div class="row wrap" style="gap:6px"><b class="grow">{it.doc_code}{it.doc_title && it.doc_title !== it.doc_code ? ` — ${it.doc_title}` : ''}</b>{it.edition && <span class="small muted">Редакция: {it.edition}</span>}</div>
            <div class="small">Раздел: {it.section}{it.clause ? ` · пункт ${it.clause}` : ''}</div>
            <p class="instr-ex">{it.excerpt}</p>
            <a class="btn btn-secondary" href={`#/metro/doc/${it.doc_id}${it.anchor ? '?h=' + encodeURIComponent(it.anchor) : ''}`}>Открыть пункт</a>
          </Card>)}
        <p class="small muted">Показан текст только из опубликованных (действующих) инструкций, доступных вам.</p>
      </>}
    </div>
  );
}

export function AdminSynonyms() {
  const r = useAsync(() => api('/api/metro/instr/synonyms'), []);
  const st = useAsync(() => api('/api/metro/instr/status'), []);
  const [rows, setRows] = useState(null);
  if (r.loading) return <Loading />;
  if (r.error) return <div class="container"><Header title="Поиск инструкций: синонимы" back="/admin" /><ErrorBox error={r.error} /></div>;
  const list = rows ?? r.data.items.map((x) => x.join(', '));
  const save = async () => { try { await api('/api/metro/instr/synonyms', { method: 'PUT', body: { items: list.map((x) => x.split(',').map((s) => s.trim()).filter(Boolean)) } }); toast('Сохранено'); setRows(null); r.reload(); } catch (e) { toast(e.message, 'err'); } };
  return (
    <div class="container"><Header title="Поиск инструкций: синонимы" back="/admin" />
      <Card><p class="small">Каждая строка — группа слов, которые поиск считает равнозначными (через запятую). Например: <i>поломка, неисправность, отказ, не работает</i>.</p>
        {st.data && <p class="small muted">Индекс: документов {st.data.docs || 0}, пунктов {st.data.passages || 0}{st.data.stale ? ` · ждут обновления: ${st.data.stale} (обновляются автоматически каждые 30 минут)` : ''}.</p>}
        {list.map((x, i) => <div class="row" key={i} style="gap:6px;margin:4px 0"><input value={x} onInput={(e) => setRows(list.map((y, j) => (j === i ? e.target.value : y)))} style="flex:1" aria-label={`Группа ${i + 1}`} /><button class="icon-btn" aria-label="Удалить" onClick={() => setRows(list.filter((_, j) => j !== i))}>✕</button></div>)}
        <div class="row wrap modal-actions" style="gap:8px"><Btn kind="ghost" onClick={() => setRows([...list, ''])}>Добавить группу</Btn><Btn onClick={save} disabled={!rows}>Сохранить</Btn></div>
        <details class="small"><summary>Встроенные группы (действуют всегда)</summary><ul>{r.data.defaults.map((g) => <li key={g[0]}>{g.join(', ')}</li>)}</ul></details>
      </Card>
    </div>
  );
}
