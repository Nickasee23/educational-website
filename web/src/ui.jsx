import { useEffect, useState, useCallback, useRef } from 'preact/hooks';
import { api, mediaUrl, uploadFile, registerYadisk } from './api.js';

export const TZ = 'Asia/Yekaterinburg';
export const fmtDate = (iso, opts = { dateStyle: 'medium', timeStyle: 'short' }) => (iso ? new Intl.DateTimeFormat('ru-RU', { timeZone: TZ, ...opts }).format(new Date(iso)) : '—');
/** ISO UTC → значение для <input type="datetime-local"> по Екатеринбургу */
export const toEkbInput = (iso) => (iso ? new Date(Date.parse(iso) + 5 * 3600e3).toISOString().slice(0, 16) : '');
/** <input type="datetime-local"> (Екатеринбург) → ISO UTC */
export const fromEkbInput = (v) => (v ? new Date(Date.parse(v + ':00+05:00')).toISOString() : null);

export const navigate = (path) => { location.hash = '#' + path; };

export function useAsync(fn, deps = []) {
  const [state, set] = useState({ loading: true, data: null, error: null });
  const run = useCallback(() => {
    set((s) => ({ ...s, loading: true }));
    return fn().then((data) => set({ loading: false, data, error: null }), (error) => set({ loading: false, data: null, error }));
  }, deps);
  useEffect(() => { run(); }, [run]);
  return { ...state, reload: run };
}

/** Постраничная навигация для списков админки: total/limit/offset приходят с сервера */
export function Pager({ data, onOffset }) {
  if (!data || !data.total || data.total <= data.limit) return data?.total ? <p class="muted small">Всего: {data.total}</p> : null;
  const from = data.offset + 1, to = Math.min(data.offset + data.limit, data.total);
  return (
    <div class="row pager" style="align-items:center;justify-content:center;gap:12px;margin:12px 0">
      <button class="btn btn-secondary" disabled={data.offset <= 0} onClick={() => onOffset(Math.max(0, data.offset - data.limit))}>← Назад</button>
      <span class="muted small">{from}–{to} из {data.total}</span>
      <button class="btn btn-secondary" disabled={to >= data.total} onClick={() => onOffset(data.offset + data.limit)}>Далее →</button>
    </div>
  );
}

// ===== Иконки в стиле iOS (линейные, в полупрозрачной плитке) =====
const P = {
  train: 'M7 3h10a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zm-3 8h16M8 21l2-3m6 3-2-3M8 14.5h.01M16 14.5h.01',
  ball: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4 3.5 2.5-1.3 4h-4.4l-1.3-4zM12 3v4m3.5 2.5 4.6-1.5M14.2 13.5l2.8 3.8m-7.2-3.8L7 17.3M8.5 9.5 3.9 8',
  gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm7.4 3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5zm0 16a2 2 0 0 1 2-2h13v2H6a2 2 0 0 1-2 0zM8 7h7M8 11h5',
  check: 'M9 11l2.5 2.5L16 9M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z',
  ticket: 'M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4V8zm7-2v12',
  play: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm-2 5.5v7l6-3.5z',
  note: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h5',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 8v5m0-8h.01',
  chat: 'M4 5h16v11H9l-5 4V5zm4 5h.01M12 10h.01M16 10h.01',
  chart: 'M4 20V10m6 10V4m6 16v-7m4 7H2',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0m1-10a3 3 0 1 0 0-6m5 16a6 6 0 0 0-4-5.7',
  image: 'M4 5h16v14H4zm0 11 5-5 4 4 2-2 5 5M15 9h.01',
  shield: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z',
  spark: 'M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM19 15l1 2 2 1-2 1-1 2-1-2-2-1 2-1z',
  calendar: 'M5 5h14v15H5zM5 9h14M9 3v4m6-4v4',
  pin: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zm0-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  back: 'M15 5l-7 7 7 7',
  logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
  review: 'M4 4h16v12H8l-4 4zM8 9l2 2 4-4',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4-4',
  upload: 'M12 16V4m-5 5 5-5 5 5M4 20h16',
  plus: 'M12 5v14M5 12h14',
};
export function Icon({ name, size = 24, stroke = 'currentColor' }) {
  return (<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={P[name] || P.info} /></svg>);
}
export const ICONS = Object.keys(P);

export function Tiles({ tiles, onOpen }) {
  return (
    <div class="tiles">
      {tiles.filter((t) => t.visible !== false).map((t) => (
        <button class="tile" onClick={() => onOpen(t)} key={t.id}>
          <span class="tile-icon" style={t.image_url ? { backgroundImage: `url(${t.image_url})` } : null}>{!t.image_url && <Icon name={t.icon} size={34} stroke="#fff" />}</span>
          <span class="tile-title">{t.title}</span>
        </button>
      ))}
    </div>
  );
}

export function Bg({ url, mobileUrl }) {
  if (!url && !mobileUrl) return <div class="page-bg page-bg-default" />;
  return (<picture class="page-bg">{mobileUrl && <source media="(max-width: 700px)" srcSet={mobileUrl} />}<img src={url || mobileUrl} alt="" /></picture>);
}

export function Header({ title, back, right }) {
  return (
    <div class="subhead">
      {back && <button class="icon-btn" onClick={() => (typeof back === 'string' ? navigate(back) : history.back())} aria-label="Назад"><Icon name="back" /></button>}
      <h1>{title}</h1>
      <div class="grow" />
      {right}
    </div>
  );
}

export const Card = ({ children, class: cls = '', ...p }) => <div class={`card ${cls}`} {...p}>{children}</div>;
export const Btn = ({ children, kind = 'primary', ...p }) => <button class={`btn btn-${kind}`} {...p}>{children}</button>;
export const Badge = ({ children, tone = 'gray' }) => <span class={`badge badge-${tone}`}>{children}</span>;
export const SampleBadge = ({ show }) => (show ? <Badge tone="orange">Пример</Badge> : null);
export const StatusBadge = ({ status }) => {
  const m = { draft: ['Черновик', 'gray'], published: ['Опубликовано', 'green'], unpublished: ['Снято', 'red'], closed: ['Закрыт', 'gray'], in_progress: ['В процессе', 'blue'], pending_review: ['Ожидает проверки', 'orange'], graded: ['Оценено', 'green'] };
  const [t, tone] = m[status] || [status, 'gray'];
  return <Badge tone={tone}>{t}</Badge>;
};
export const Loading = () => <div class="loading"><span class="spinner" /> Загрузка…</div>;
export const ErrorBox = ({ error }) => (error ? <div class="error">{error.message || String(error)}</div> : null);
export const Empty = ({ children }) => <div class="empty">{children}</div>;

export function Field({ label, hint, children }) {
  return (<label class="field"><span class="field-label">{label}</span>{children}{hint && <span class="field-hint">{hint}</span>}</label>);
}

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => { const h = (e) => e.key === 'Escape' && onClose(); addEventListener('keydown', h); return () => removeEventListener('keydown', h); }, []);
  return (
    <div class="modal-back" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div class={`modal ${wide ? 'modal-wide' : ''}`} role="dialog">
        <div class="modal-head"><h2>{title}</h2><button class="icon-btn" onClick={onClose} aria-label="Закрыть">✕</button></div>
        <div class="modal-body">{children}</div>
      </div>
    </div>
  );
}

let toastSet = null;
export function Toasts() {
  const [items, set] = useState([]);
  toastSet = set;
  return <div class="toasts">{items.map((t) => <div class={`toast toast-${t.tone}`} key={t.id}>{t.text}</div>)}</div>;
}
export function toast(text, tone = 'ok') {
  const id = Math.random();
  toastSet?.((x) => [...x, { id, text, tone }]);
  setTimeout(() => toastSet?.((x) => x.filter((t) => t.id !== id)), 3500);
}

// Мини-Markdown: заголовки, списки, жирный, курсив, ссылки, таблицы (| a | b |), картинки ![](media:ID). Весь текст экранируется.
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<i>$2</i>').replace(/\[(.+?)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
const cells = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
export function mdToHtml(md = '') {
  const out = []; let list = null; let table = null;
  const close = () => { if (list) { out.push(`</${list}>`); list = null; } };
  const closeTable = () => { if (table) { out.push('</tbody></table></div>'); table = null; } };
  for (const line of String(md).split(/\r?\n/)) {
    let m;
    if (/^\s*\|.*\|\s*$/.test(line)) {
      close();
      if (/^\s*\|[\s:|-]+\|\s*$/.test(line)) continue;
      if (!table) { table = true; out.push('<div class="md-table"><table><tbody>'); }
      out.push('<tr>' + cells(line).map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>');
      continue;
    }
    closeTable();
    if ((m = /^>\s?(.*)/.exec(line))) { close(); out.push(`<blockquote>${inline(m[1])}</blockquote>`); }
    else if ((m = /^(#{1,4})\s+(.*)/.exec(line))) { close(); const l = Math.min(m[1].length + 1, 5); out.push(`<h${l}>${inline(m[2])}</h${l}>`); }
    else if ((m = /^\s*[-*•]\s+(.*)/.exec(line))) { if (list !== 'ul') { close(); out.push('<ul>'); list = 'ul'; } out.push(`<li>${inline(m[1])}</li>`); }
    else if ((m = /^\s*\d+[.)]\s+(.*)/.exec(line))) { if (list !== 'ol') { close(); out.push('<ol>'); list = 'ol'; } out.push(`<li>${inline(m[1])}</li>`); }
    else if (!line.trim()) close();
    else { close(); out.push(`<p>${inline(line)}</p>`); }
  }
  close(); closeTable();
  return out.join('');
}
const IMG_LINE = /^\s*!\[([^\]]*)\]\(media:(\d+)\)\s*$/;
/** Markdown; строки вида ![подпись](media:123) показываются как картинки из медиатеки (по подписанной ссылке). */
export function Markdown({ text }) {
  const parts = []; let buf = [];
  for (const line of String(text || '').split(/\r?\n/)) {
    const m = IMG_LINE.exec(line);
    if (m) { if (buf.length) parts.push(buf.join('\n')); buf = []; parts.push({ id: Number(m[2]), alt: m[1] }); }
    else buf.push(line);
  }
  if (buf.length) parts.push(buf.join('\n'));
  return <div class="md">{parts.map((p, i) => (typeof p === 'string' ? <div key={i} dangerouslySetInnerHTML={{ __html: mdToHtml(p) }} /> : <figure key={i} class="md-img"><MediaImg id={p.id} alt={p.alt} />{p.alt && <figcaption>{p.alt}</figcaption>}</figure>))}</div>;
}

export function useMediaUrl(id) {
  const [url, set] = useState(null);
  useEffect(() => { let on = true; if (id) mediaUrl(id).then((u) => on && set(u)).catch(() => {}); else set(null); return () => (on = false); }, [id]);
  return url;
}
export function MediaImg({ id, alt = '', ...p }) {
  const url = useMediaUrl(id);
  return url ? <img src={url} alt={alt} loading="lazy" {...p} /> : <div class="img-ph" />;
}

/** Видео: файл с Яндекс Диска через воркер (редирект на прямую ссылку, перемотка) или внешняя ссылка (YouTube / VK / Rutube — встраиваются, прочие — кнопкой) */
export function VideoPlayer({ video }) {
  const url = useMediaUrl(video.media_id);
  const [failed, setFailed] = useState(false);
  const ext = video.external_url || '';
  const diskLink = /disk\.yandex\./.test(ext) ? <a class="small" href={ext} target="_blank" rel="noopener">Открыть на Яндекс Диске ↗</a> : null;
  if (video.media_id && !failed) return url ? <div><video class="video" src={url} controls preload="none" playsInline onError={() => setFailed(true)} />{diskLink}</div> : <div class="img-ph video" />;
  let embed = null, m;
  if ((m = /(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/.exec(ext))) embed = `https://www.youtube.com/embed/${m[1]}`;
  else if ((m = /rutube\.ru\/video\/(\w+)/.exec(ext))) embed = `https://rutube.ru/play/embed/${m[1]}`;
  else if ((m = /vk\.com\/video(-?\d+)_(\d+)/.exec(ext))) embed = `https://vk.com/video_ext.php?oid=${m[1]}&id=${m[2]}`;
  if (embed) return <iframe class="video" src={embed} allow="autoplay; encrypted-media; fullscreen" allowFullScreen />;
  if (!ext) return <div class="muted small">{failed ? 'Видео не загрузилось.' : 'Видео недоступно.'}</div>;
  return <div>{failed && <div class="muted small">Плеер не смог открыть видео.</div>}<a class="btn btn-secondary" href={ext} target="_blank" rel="noopener">{diskLink ? 'Открыть видео на Яндекс Диске ↗' : 'Открыть видео на исходной площадке ↗'}</a></div>;
}

/** Кнопка «Видео с Яндекс Диска»: публичная ссылка → запись медиатеки (воркер сам получает прямую ссылку для плеера) */
export function YadiskButton({ section, onDone }) {
  const add = async () => {
    const link = prompt('Публичная ссылка на видео на Яндекс Диске (https://disk.yandex.ru/i/… или …/d/…/файл.mp4):');
    if (!link) return;
    try { const m = await registerYadisk(link, { section }); onDone(m); toast('Видео подключено'); } catch (err) { toast(err.message, 'err'); }
  };
  return <Btn kind="secondary" type="button" onClick={add}>Ссылка с Диска</Btn>;
}

/** Выбор изображения: загрузить новое или взять из медиатеки */
export function ImagePicker({ value, onChange, section = 'design', label = 'Изображение' }) {
  const [busy, setBusy] = useState(false);
  const [lib, setLib] = useState(null);
  const ref = useRef();
  const url = useMediaUrl(value);
  const pick = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    setBusy(true);
    try { const m = await uploadFile(f, { section, visibility: section === 'design' ? 'public' : 'private' }); onChange(m.id); toast('Изображение загружено'); }
    catch (err) { toast(err.message, 'err'); } finally { setBusy(false); e.target.value = ''; }
  };
  return (
    <div class="imgpick">
      <div class="imgpick-prev">{url ? <img src={url} alt="" /> : <span>нет</span>}</div>
      <div class="imgpick-actions">
        <span class="field-label">{label}</span>
        <div class="row">
          <Btn kind="secondary" type="button" disabled={busy} onClick={() => ref.current.click()}>{busy ? 'Загрузка…' : 'Загрузить'}</Btn>
          <Btn kind="secondary" type="button" onClick={async () => setLib((await api('/api/media?kind=image&limit=100')).items)}>Из медиатеки</Btn>
          {value && <Btn kind="ghost" type="button" onClick={() => onChange(null)}>Убрать</Btn>}
        </div>
        <input ref={ref} type="file" accept="image/*" hidden onChange={pick} />
      </div>
      {lib && (
        <Modal title="Медиатека" onClose={() => setLib(null)} wide>
          <div class="media-grid">{lib.map((m) => <button class="media-cell" key={m.id} onClick={() => { onChange(m.id); setLib(null); }}><MediaImg id={m.id} /><span>{m.title || m.filename}</span></button>)}</div>
          {!lib.length && <Empty>Пока нет изображений</Empty>}
        </Modal>
      )}
    </div>
  );
}

/** Загрузка любого файла (PDF, видео) с прогрессом */
export function FileUpload({ section, accept, onDone, label = 'Загрузить файл' }) {
  const [p, setP] = useState(null);
  const ref = useRef();
  return (
    <span>
      <Btn kind="secondary" type="button" disabled={p !== null} onClick={() => ref.current.click()}>{p !== null ? `Загрузка ${Math.round(p * 100)}%` : label}</Btn>
      <input ref={ref} type="file" accept={accept} hidden onChange={async (e) => {
        const f = e.target.files[0]; if (!f) return;
        setP(0);
        try { const m = await uploadFile(f, { section, onProgress: setP }); onDone(m); toast('Файл загружен'); } catch (err) { toast(err.message, 'err'); } finally { setP(null); e.target.value = ''; }
      }} />
    </span>
  );
}

export const DIFF = { easy: 'Лёгкий', medium: 'Средний', hard: 'Сложный' };
export const ROLE_FB = { volunteer: 'Волонтёр', teamlead: 'Тимлидер', supervisor: 'Супервайзер', manager: 'Руководитель', admin: 'Администратор' };
