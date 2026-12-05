// Поиск в шапке (ТЗ «Что добавить», B9): названия, коды, подписи, темы, синонимы владельца;
// для доступа к метро — сразу и пункты инструкций (неисправность и что делать), права проверяет сервер до выдачи.
import { useState, useEffect, useRef } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { api } from '../api.js';
import { Icon } from '../ui.jsx';
const SEC = { metro: 'Метро', football: 'Футбол', node: 'Разделы' };
export function SearchButton() {
  const [open, setOpen] = useState(false);
  useEffect(() => { const h = (e) => { if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))) { e.preventDefault(); setOpen(true); } }; addEventListener('keydown', h); return () => removeEventListener('keydown', h); }, []);
  return (<>
    <button type="button" class="top-link" onClick={() => setOpen(true)} title="Поиск" aria-label="Поиск"><Icon name="search" size={22} /><span>Поиск</span></button>
    {open && <SearchPanel onClose={() => setOpen(false)} />}
  </>);
}
function SearchPanel({ onClose }) {
  const [q, setQ] = useState(''), [sec, setSec] = useState(''), [res, setRes] = useState(null), [busy, setBusy] = useState(false);
  const inp = useRef();
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    inp.current?.focus();
    const h = (e) => { if (e.key === 'Escape') { e.preventDefault(); onClose(); } };
    addEventListener('keydown', h);
    return () => { document.body.style.overflow = prev; removeEventListener('keydown', h); };
  }, []);
  // запрос с задержкой 250 мс; ответ предыдущего запроса отбрасывается
  useEffect(() => {
    if (q.trim().length < 2) { setRes(null); setBusy(false); return; }
    setBusy(true);
    let live = true;
    const t = setTimeout(() => api(`/api/home/search?q=${encodeURIComponent(q)}${sec ? `&section=${sec}` : ''}`)
      .then((d) => { if (live) setRes(d); }, () => { if (live) setRes({ items: [] }); })
      .finally(() => { if (live) setBusy(false); }), 250);
    return () => { live = false; clearTimeout(t); };
  }, [q, sec]);
  const groups = {};
  for (const it of res?.items || []) (groups[it.g] ||= []).push(it);
  const close = (e) => { e?.preventDefault?.(); e?.stopPropagation?.(); onClose(); };
  const fixed = (res?.terms || []).filter((t) => t.fixed?.length);
  const node = (
    <div class="search-back" role="presentation" onPointerDown={(e) => { if (e.target === e.currentTarget) close(e); }}>
      <div class="search-panel" role="dialog" aria-modal="true" aria-label="Поиск" onPointerDown={(e) => e.stopPropagation()}>
        <div class="search big"><Icon name="search" size={20} /><input ref={inp} value={q} onInput={(e) => setQ(e.target.value)} placeholder="Неисправность, код смены, документ…" aria-label="Что найти" />
          <button type="button" class="icon-btn" onClick={close} aria-label="Закрыть">✕</button></div>
        {(res?.sections || sec) && <div class="chips">{['', ...(res?.sections || [sec])].filter((v, i, a) => a.indexOf(v) === i).map((s) => <button type="button" key={s} class={sec === s ? 'chip on' : 'chip'} onClick={() => setSec(s)}>{s ? SEC[s] : 'Везде'}</button>)}</div>}
        <div class="search-res">
          {busy && <div class="muted small">Ищу…</div>}
          {fixed.length > 0 && !busy && <p class="small muted">Учтены возможные опечатки: {fixed.map((t) => `«${t.word}» → ${t.fixed.join(', ')}`).join('; ')}</p>}
          {res && !res.items.length && !busy && <div class="empty">Ничего не найдено. Попробуйте неисправность («выбивает автомат А21»), код («35П») или часть названия.</div>}
          {Object.entries(groups).map(([g, list]) => (<div key={g}><div class="search-g">{g}</div>
            {list.map((it) => <a key={it.k + it.id} class={`search-item${it.x ? ' with-ex' : ''}`} href={it.h} onClick={close}><span class="grow"><span class="search-t">{it.t}</span>{it.x && <span class="search-ex muted small">{it.x}</span>}</span><span class="muted small">{SEC[it.s]}</span></a>)}</div>))}
          <a class="search-item" href={`#/metro/find${q.trim() ? '?q=' + encodeURIComponent(q.trim()) : ''}`} onClick={close}><span class="grow"><Icon name="book" size={16} /> Найти инструкцию{q.trim() ? `: «${q.trim()}»` : ''}{groups['Неисправности и инструкции'] ? ' — все результаты' : ''}</span><span class="muted small">Метро</span></a>
          {!res && <div class="muted small">Например: «выбивает автомат А21», «35П», «баранки». Открыть поиск: Ctrl+K или «/».</div>}
        </div>
        <div class="row" style="justify-content:flex-end;margin-top:10px"><button type="button" class="btn btn-secondary" onClick={close}>Закрыть</button></div>
      </div>
    </div>
  );
  return createPortal(node, document.body);
}
