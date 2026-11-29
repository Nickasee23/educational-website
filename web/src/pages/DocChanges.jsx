// Полоса «Что изменилось в инструкциях» на главной метро (последние опубликованные изменения по доступным документам)
import { useEffect, useState } from 'preact/hooks';
import { api } from '../api.js';
import { Icon, fmtDate } from '../ui.jsx';
export function DocChangesStrip() {
  const [items, setItems] = useState([]);
  useEffect(() => { api('/api/metro/work/changes?limit=3').then((r) => setItems(r.items)).catch(() => {}); }, []);
  if (!items.length) return null;
  return (<div class="changes-strip glass-card">
    <div class="row"><Icon name="history" size={18} /><b class="grow">Что изменилось в инструкциях</b><a href="#/metro/changes">Все</a></div>
    {items.map((x) => <a key={x.id} class="ch-item" href={`#/metro/changes/${x.id}`}><span class="small muted">{x.effective_date ? fmtDate(x.effective_date + 'T00:00:00+05:00', { dateStyle: 'medium' }) : ''} · {x.doc_code}</span><span>{x.clause ? `п. ${x.clause}: ` : ''}{String(x.new_text || '').slice(0, 90)}{String(x.new_text || '').length > 90 ? '…' : ''}</span></a>)}
  </div>);
}
