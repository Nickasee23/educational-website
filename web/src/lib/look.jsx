// Личное оформление (тема, размер текста, декор), подсветка карточек, значок вкладки, видеообои по ссылке.
import { useEffect, useRef, useState } from 'preact/hooks';
import { api } from '../api.js';
import { bgSrc } from './bgsrc.js';
import { Icon, Modal, Btn, toast } from '../ui.jsx';

export const THEMES = [['light', 'Светлая'], ['dark', 'Тёмная'], ['contrast', 'Контрастная'], ['calm', 'Спокойная']];
export const TEXTS = [['s', 'Мелкий'], ['m', 'Обычный'], ['l', 'Крупный'], ['xl', 'Очень крупный']];
export const DECORS = [['off', 'Без эффектов'], ['low', 'Слабые'], ['normal', 'Обычные'], ['high', 'Яркие']];

/** Применяет личные настройки и общую подсветку к <html> (атрибуты читает styles.css) */
export function applyLook(prefs = {}, site = {}) {
  const el = document.documentElement;
  el.dataset.theme = prefs.theme || 'light';
  el.dataset.text = prefs.text || 'm';
  el.dataset.decor = prefs.decor || 'normal';
  if (prefs.motion === 'off') el.dataset.motion = 'off'; else delete el.dataset.motion;
  // подсветка: интенсивность из оформления владельца; личное «без эффектов» её отключает
  const glow = prefs.decor === 'off' ? 'off' : (site.glow || 'normal');
  el.dataset.glow = glow;
  el.style.setProperty('--glow', site.glow_color || '#e3b341');
}

/** Значок вкладки: заменённый владельцем файл с версией в адресе (иначе — встроенная цветная книга) */
export function applyFavicon(settings) {
  const f = settings?.favicon || {};
  const url = f.url; // файл из медиатеки (media_id → url)
  if (!url) return;
  const v = f.version || 1;
  document.querySelectorAll('link[rel="icon"],link[rel="apple-touch-icon"]').forEach((l) => l.remove());
  const l = document.createElement('link'); l.rel = 'icon'; l.href = url + (url.includes('?') ? '&' : '?') + 'v=' + v; document.head.appendChild(l);
}

/** Кнопка «Оформление» (профиль, экран теста): выбор сохраняется в аккаунте, не сбрасывая текущую страницу */
export function AppearanceButton({ user, setUser, compact }) {
  const [open, setOpen] = useState(false);
  return (<>
    <button class={compact ? 'icon-btn' : 'btn btn-ghost'} onClick={() => setOpen(true)} aria-label="Оформление" title="Оформление"><Icon name="palette" size={20} />{!compact && <span>Оформление</span>}</button>
    {open && <AppearanceModal user={user} setUser={setUser} onClose={() => setOpen(false)} />}
  </>);
}
export function AppearanceModal({ user, setUser, onClose }) {
  const p = user.prefs || {};
  const save = async (patch) => {
    const next = { ...p, ...patch };
    setUser({ ...user, prefs: next }); // мгновенно (таймер и ответы попытки не трогаются — меняются только атрибуты <html>)
    try { const r = await api('/api/auth/prefs', { method: 'PUT', body: patch }); setUser((u) => ({ ...u, prefs: r.prefs })); } catch (e) { toast(e.message, 'err'); }
  };
  const Seg = ({ label, list, k }) => (
    <div class="seg-field"><div class="seg-label">{label}</div>
      <div class="seg" role="radiogroup" aria-label={label}>{list.map(([v, t]) => <button key={v} role="radio" aria-checked={(p[k] || list[k === 'text' ? 1 : k === 'decor' ? 2 : 0][0]) === v} class={(p[k] || (k === 'text' ? 'm' : k === 'decor' ? 'normal' : 'light')) === v ? 'on' : ''} onClick={() => save({ [k]: v })}>{t}</button>)}</div></div>
  );
  return (
    <Modal title="Оформление" onClose={onClose}>
      <p class="muted small">Выбор сохраняется в вашем аккаунте и действует на всех устройствах. Схемы и фотографии оборудования сохраняют собственные цвета.</p>
      <Seg label="Тема" list={THEMES} k="theme" />
      <Seg label="Размер текста" list={TEXTS} k="text" />
      <Seg label="Декоративные эффекты" list={DECORS} k="decor" />
      <label class="row" style="margin-top:10px"><input type="checkbox" checked={p.motion === 'off'} onChange={(e) => save({ motion: e.target.checked ? 'off' : 'on' })} /> Уменьшить движение (без анимаций и видеофона)</label>
      <div class="row" style="justify-content:flex-end;margin-top:12px"><Btn onClick={onClose}>Готово</Btn></div>
    </Modal>
  );
}

/** Видеообои по ссылке: только прямые HTTPS-ссылки на видеофайл (mp4, webm, mov). Без звука, по кругу, с паузой.
 *  При ограничении движения, экономии трафика или ошибке показывается статическая обложка. */
export const VIDEO_HOSTS_NOTE = 'Поддерживаются прямые HTTPS-ссылки на файл .mp4 / .webm / .mov (в том числе файл из медиатеки сайта). Страницы YouTube, VK Видео и RuTube не подходят для фона: они не отдают сам видеофайл и не разрешают фоновое воспроизведение без своего плеера.';
export function checkVideoUrl(url) {
  if (!url) return 'Вставьте ссылку';
  if (!/^https:\/\//i.test(url)) return 'Нужна ссылка, начинающаяся с https://';
  if (/youtu\.?be|vk\.com|vkvideo|rutube|dzen\.ru/i.test(url)) return 'Это страница видеохостинга, а не видеофайл. ' + VIDEO_HOSTS_NOTE;
  return null;
}
export function wallFor(settings, screen, now = new Date()) {
  const list = settings?.wallpapers?.items || [];
  const d = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Yekaterinburg' }).format(now);
  return list.find((w) => w.enabled !== false && w.url && (w.screen === screen || w.screen === 'all') && (!w.from || w.from <= d) && (!w.to || d <= w.to)) || null;
}
export function VideoWall({ wall, preview }) {
  const ref = useRef(); const [paused, setPaused] = useState(false), [failed, setFailed] = useState(false), [ready, setReady] = useState(false);
  const mobile = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 700px)').matches;
  const reduce = (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches) || document.documentElement.dataset.motion === 'off' || navigator.connection?.saveData;
  const url = mobile && wall.mobile === 'image' ? null : (mobile && wall.mobile_url) || wall.url;
  const poster = wall.poster_url;
  useEffect(() => { setFailed(false); setReady(false); }, [url]);
  const showVideo = url && !reduce && !failed && !(mobile && wall.mobile === 'off');
  return (
    <div class="video-wall" aria-hidden={preview ? 'true' : undefined}>
      {poster && <img class="video-wall-media" src={poster} {...bgSrc(poster)} alt="" decoding="async" />}
      {showVideo && <video ref={ref} class={`video-wall-media ${ready ? 'ready' : ''}`} src={url} poster={poster} autoPlay muted loop={wall.loop !== false} playsInline preload="metadata" onCanPlay={() => setReady(true)} onError={() => setFailed(true)} />}
      <div class="video-wall-dim" style={{ background: `rgba(0,0,0,${wall.dim ?? 0.35})` }} />
      {showVideo && !preview && <button class="bg-pause" onClick={() => { const v = ref.current; if (!v) return; if (v.paused) { v.play(); setPaused(false); } else { v.pause(); setPaused(true); } }} aria-label={paused ? 'Воспроизвести фон' : 'Пауза фона'}><Icon name={paused ? 'play' : 'pause'} size={18} /><span>{paused ? 'Фон' : 'Пауза'}</span></button>}
    </div>
  );
}
