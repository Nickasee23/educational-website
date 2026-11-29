// «Сообщить о неточности» (pdf4 п. 8): участник вводит только суть; страница, версия материала, номер вопроса/строки и
// контекст просмотра прикладываются автоматически. Автоматически ничего в материале не меняется.
import { useState } from 'preact/hooks';
import { api } from '../api.js';
import { Icon, Modal, Btn, toast } from '../ui.jsx';
export function FeedbackButton({ kind, refId, version, context, label = 'Сообщить о неточности', compact }) {
  const [open, setOpen] = useState(false), [text, setText] = useState(''), [busy, setBusy] = useState(false);
  const send = async () => {
    if (text.trim().length < 3) { toast('Опишите суть замечания', 'err'); return; }
    setBusy(true);
    try {
      await api('/api/feedback', { method: 'POST', body: { kind, ref: String(refId ?? ''), version: version ?? null, page: location.hash.slice(1), context: { ...(context || {}), w: innerWidth }, text } });
      toast('Спасибо! Сообщение передано редактору'); setOpen(false); setText('');
    } catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
  };
  return (<>
    <button type="button" class={compact ? 'fb-btn compact' : 'fb-btn'} onClick={() => setOpen(true)} title={label} aria-label={label}><Icon name="msg" size={16} />{!compact && <span>{label}</span>}</button>
    {open && <Modal title={label} onClose={() => setOpen(false)}>
      <p class="small muted">Опишите суть: что не так и где. Страница, версия материала и номер строки приложатся сами.</p>
      <textarea rows={4} value={text} onInput={(e) => setText(e.target.value)} placeholder="Например: в карточке 35П последняя операция заканчивается в 00:23, а сдача указана в 00:22" />
      <div class="row" style="justify-content:flex-end;gap:8px;margin-top:8px"><Btn kind="secondary" onClick={() => setOpen(false)}>Отмена</Btn><Btn disabled={busy} onClick={send}>Отправить</Btn></div>
    </Modal>}
  </>);
}
