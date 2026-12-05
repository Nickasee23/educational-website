// Фоновая музыка: один источник на весь сайт, громкость по умолчанию 5 %, выбор запоминается на устройстве.
// Автозапуск запрещён браузером → кнопка «Включить музыку». Пауза при учебном видео. Плавная смена трека.
import { useEffect, useState } from 'preact/hooks';
import { Icon, toast } from '../ui.jsx';
import { activeHoliday } from './holiday-core.js';
import { areaOf, pickPlaylist, embedOf, isAudioTrack, srcOf } from './music-core.js';

const KEY = 'lk.music';
const prefs = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const savePrefs = (p) => { try { localStorage.setItem(KEY, JSON.stringify({ ...prefs(), ...p })); } catch {} };
let audio = null, list = [], idx = 0, fadeT = null, byVideo = false, blocked = false;
const listeners = new Set();
const emit = () => listeners.forEach((f) => f());
const el = () => {
  if (audio) return audio;
  audio = new Audio(); audio.preload = 'none';
  audio.addEventListener('ended', () => next());
  audio.addEventListener('error', () => { if (!audio.src) return; console.warn('music: источник недоступен', audio.src); if (list.length > 1) next(); else emit(); });
  ['play', 'pause'].forEach((e) => audio.addEventListener(e, emit));
  // учебное видео — музыка на паузе, после остановки видео — продолжение
  document.addEventListener('play', (e) => { if (e.target !== audio && e.target instanceof HTMLMediaElement && !audio.paused) { byVideo = true; audio.pause(); } }, true);
  const resume = (e) => { if (e.target !== audio && e.target instanceof HTMLMediaElement && byVideo) { byVideo = false; if (prefs().on !== false) play(); } };
  document.addEventListener('pause', resume, true); document.addEventListener('ended', resume, true);
  return audio;
};
const targetVol = (def) => Math.max(0, Math.min(1, prefs().vol ?? def ?? 0.05));
function fadeTo(v, ms, done) {
  clearInterval(fadeT); const a = el(), from = a.volume, steps = Math.max(1, Math.round(ms / 40)); let i = 0;
  fadeT = setInterval(() => { i++; a.volume = Math.max(0, Math.min(1, from + ((v - from) * i) / steps)); if (i >= steps) { clearInterval(fadeT); done?.(); } }, 40);
}
async function play() {
  const a = el(); if (!a.src) return;
  try { a.volume = 0; await a.play(); blocked = false; fadeTo(targetVol(window.__musicDef), 800); } catch { blocked = true; }
  emit();
}
function load(i, autoplay) {
  const a = el(); idx = (i + list.length) % list.length;
  const go = () => { a.src = srcOf(list[idx]); if (autoplay) play(); else emit(); };
  if (!a.paused && a.src) fadeTo(0, 600, go); else go();
}
const next = () => list.length && load(idx + 1, true);
/** Новый плейлист страницы: тот же трек продолжает звучать; иначе — плавная смена */
function setList(tracks) {
  const audioT = tracks.filter(isAudioTrack);
  const same = audio?.src && audioT.findIndex((t) => new URL(srcOf(t), location.href).href === audio.src);
  list = audioT;
  if (!list.length) { if (audio && !audio.paused) fadeTo(0, 600, () => audio.pause()); emit(); return; }
  if (same != null && same >= 0) { idx = same; if (audio.paused && prefs().on !== false && !byVideo) play(); return; }
  load(0, prefs().on !== false);
}

export function MusicDock({ settings, path, authed, user }) {
  const music = settings?.music;
  const [, force] = useState(0), [open, setOpen] = useState(false);
  useEffect(() => { const f = () => force((x) => x + 1); listeners.add(f); return () => listeners.delete(f); }, []);
  const area = areaOf(path, authed);
  const hArea = area === 'admin' || area === 'home' ? 'other' : area;
  const th = activeHoliday(settings?.holidays, hArea, Date.now(), user);
  const keys = th ? [th.id, th.preset].filter(Boolean) : [];
  const pl = pickPlaylist(music, keys, area);
  window.__musicDef = (music?.volume_default ?? 5) / 100;
  const sig = pl.tracks.map((t) => srcOf(t) || t.url).join('|');
  useEffect(() => { setList(pl.tracks); }, [sig]);
  const embeds = pl.tracks.filter((t) => t.kind === 'yandex' || t.kind === 'youtube');
  if (!pl.tracks.length) return null;
  const a = audio, on = prefs().on !== false, playing = a && !a.paused;
  const vol = Math.round(targetVol(window.__musicDef) * 100);
  const toggle = () => { if (playing) { savePrefs({ on: false }); fadeTo(0, 400, () => a.pause()); } else { savePrefs({ on: true }); if (list.length) { if (!a?.src) load(idx, true); else play(); } else setOpen(true); } };
  return (
    <div class="music-dock">
      {blocked && on && list.length > 0 && !playing && <button class="music-pill" onClick={() => play()}><Icon name="volume" size={16} /> Включить музыку</button>}
      <button class="top-link" onClick={() => setOpen(!open)} aria-expanded={open} title="Музыка" aria-label="Музыка"><Icon name={playing ? 'volume' : 'pause'} size={22} /></button>
      {open && <div class="music-pop glass" role="dialog" aria-label="Музыка">
        <div class="row" style="gap:8px"><button class="btn btn-secondary" onClick={toggle}>{playing ? 'Выключить' : 'Включить'}</button>
          <input type="range" min="0" max="100" value={vol} aria-label="Громкость" onInput={(e) => { const v = Number(e.target.value) / 100; savePrefs({ vol: v }); if (a) a.volume = v; force((x) => x + 1); }} /><span class="small">{vol}%</span></div>
        {list[idx] && <div class="small muted">Сейчас: {list[idx].title || 'без названия'}{list.length > 1 && <> · <a href="javascript:void 0" onClick={() => next()}>следующий</a></>}</div>}
        {embeds.length > 0 && <div class="small" style="margin-top:6px"><b>Официальный плеер</b> (запуск вручную):{embeds.map((t, i) => { const e = embedOf(t.url); return e ? <iframe key={i} src={e.src} title={t.title || 'Плеер'} width="100%" height={Math.min(e.h, 200)} frameBorder="0" allow="autoplay; encrypted-media" loading="lazy" onLoad={() => { /* при запуске встроенного плеера наша дорожка не должна звучать одновременно */ }} onFocus={() => a && !a.paused && a.pause()} /> : null; })}</div>}
        <button class="icon-btn" style="position:absolute;top:6px;right:6px" aria-label="Закрыть" onClick={() => setOpen(false)}>✕</button>
      </div>}
    </div>
  );
}
// Встроенный плеер получил фокус (нажатие внутри iframe) — наша дорожка ставится на паузу: одновременно звучит один источник
if (typeof window !== 'undefined') window.addEventListener('blur', () => { setTimeout(() => { if (document.activeElement?.tagName === 'IFRAME' && audio && !audio.paused) { audio.pause(); } }, 0); });
