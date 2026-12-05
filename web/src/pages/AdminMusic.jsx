// Администрирование → Сайт → Музыка (ТЗ стр. 3): тема + страница, добавить/заменить/упорядочить, прослушать, сохранить.
import { useState } from 'preact/hooks';
import { api } from '../api.js';
import { useApp } from '../app.jsx';
import { Header, Card, Btn, Field, Badge, FileUpload, toast } from '../ui.jsx';
import { MUSIC_AREAS, embedOf } from '../lib/music-core.js';

const KINDS = [['file', 'Загруженный MP3'], ['url', 'Прямая ссылка на аудио'], ['yandex', 'Яндекс Музыка (официальный плеер)'], ['youtube', 'YouTube (официальный плеер)']];
const checkAudio = (src) => new Promise((res) => { const a = new Audio(); const t = setTimeout(() => res({ ok: false, error: 'Нет ответа за 10 с' }), 10000); a.preload = 'metadata'; a.onloadedmetadata = () => { clearTimeout(t); res({ ok: true, dur: a.duration }); }; a.onerror = () => { clearTimeout(t); res({ ok: false, error: 'Файл не воспроизводится' }); }; a.src = src; });

export function AdminMusic() {
  const { settings, reloadSettings } = useApp();
  const [M, setM] = useState(() => JSON.parse(JSON.stringify(settings.music || { volume_default: 5, themes: { base: { pages: {} } } })));
  const [theme, setTheme] = useState('base'), [area, setArea] = useState('all'), [dirty, setDirty] = useState(false), [prev, setPrev] = useState(null), [check, setCheck] = useState({});
  const themes = [['base', 'Обычная тема'], ['newyear', 'Новогодняя (любая новогодняя тема)'], ...((settings.holidays?.themes || []).map((t) => [t.id, `Праздничная: ${t.title || t.id}`]))];
  const T = (M.themes ||= {})[theme] ||= { pages: {} };
  const tracks = (T.pages ||= {})[area] || [];
  const upd = (fn) => { const c = JSON.parse(JSON.stringify(M)); fn(c); setM(c); setDirty(true); };
  const setTracks = (list) => upd((c) => { ((c.themes[theme] ||= { pages: {} }).pages ||= {})[area] = list; });
  const pageOff = (T.off_areas || []).includes(area);
  const save = async () => {
    for (const t of tracks) if ((t.kind === 'yandex' || t.kind === 'youtube') && !embedOf(t.url)) { toast(`Не распознана ссылка: ${t.url}`, 'err'); return; }
    try { await api('/api/admin/settings/music', { method: 'PUT', body: M }); toast('Сохранено'); setDirty(false); reloadSettings?.(); } catch (e) { toast(e.message, 'err'); }
  };
  const verify = async (i) => { const t = tracks[i]; const src = t.kind === 'url' ? t.url : null; if (!src) return; setCheck({ ...check, [i]: { busy: true } }); setCheck((c) => ({ ...c, [i]: null })); const r = await checkAudio(src); setCheck((c) => ({ ...c, [i]: r })); };
  return (
    <div class="container wide"><Header title="Музыка" back="/admin" />
      <Card>
        <label class="row" style="gap:8px"><input type="checkbox" checked={!!M.off} onChange={(e) => upd((c) => { c.off = e.target.checked; })} /> Музыка выключена на всём сайте</label>
        <Field label="Громкость по умолчанию, %" hint="ТЗ: 5 %. Пользователь меняет громкость в шапке, выбор запоминается на устройстве"><input type="number" min="0" max="100" value={M.volume_default ?? 5} onInput={(e) => upd((c) => { c.volume_default = Math.max(0, Math.min(100, Number(e.target.value) || 0)); })} /></Field>
        <p class="small muted">Порядок выбора: плейлист страницы в активной теме → плейлист темы («Все страницы») → общий фон обычной темы. «Без музыки» на странице отключает звук на ней.</p>
      </Card>
      <Card>
        <div class="row wrap" style="gap:8px">
          <Field label="Тема"><select value={theme} onChange={(e) => setTheme(e.target.value)}>{themes.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Field>
          <Field label="Страница"><select value={area} onChange={(e) => setArea(e.target.value)}>{MUSIC_AREAS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Field>
        </div>
        {area !== 'all' && <label class="row" style="gap:8px"><input type="checkbox" checked={pageOff} onChange={(e) => upd((c) => { const t = c.themes[theme] ||= { pages: {} }; t.off_areas = (t.off_areas || []).filter((x) => x !== area).concat(e.target.checked ? [area] : []); })} /> Без музыки на этой странице</label>}
        <h3>Треки ({tracks.length})</h3>
        {tracks.map((t, i) => <div key={i} class="music-row">
          <div class="row wrap" style="gap:6px">
            <b>{i + 1}.</b>
            <input placeholder="Название" value={t.title || ''} onInput={(e) => setTracks(tracks.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} style="flex:1;min-width:140px" />
            <select value={t.kind} onChange={(e) => setTracks(tracks.map((x, j) => (j === i ? { ...x, kind: e.target.value } : x)))}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            <button class="icon-btn" disabled={!i} aria-label="Выше" onClick={() => { const c = [...tracks]; [c[i - 1], c[i]] = [c[i], c[i - 1]]; setTracks(c); }}>↑</button>
            <button class="icon-btn" disabled={i === tracks.length - 1} aria-label="Ниже" onClick={() => { const c = [...tracks]; [c[i + 1], c[i]] = [c[i], c[i + 1]]; setTracks(c); }}>↓</button>
            <button class="icon-btn" aria-label="Удалить" onClick={() => setTracks(tracks.filter((_, j) => j !== i))}>✕</button>
          </div>
          <div class="row wrap" style="gap:6px;margin-top:4px">
            {t.kind === 'file' ? <>{t.media_id ? <Badge tone="blue">файл #{t.media_id}</Badge> : <span class="small muted">файл не загружен</span>}<FileUpload section="design" accept="audio/mpeg,audio/mp3,audio/*" label={t.media_id ? 'Заменить MP3' : 'Загрузить MP3'} onDone={(m) => { if (!/^audio\//.test(m.mime || 'audio/')) { toast('Это не аудиофайл', 'err'); return; } setTracks(tracks.map((x, j) => (j === i ? { ...x, media_id: m.id, url: null, title: x.title || m.filename } : x))); }} /></>
              : <input placeholder={t.kind === 'url' ? 'https://…/track.mp3' : t.kind === 'yandex' ? 'https://music.yandex.ru/album/…/track/…' : 'https://www.youtube.com/watch?v=…'} value={t.url || ''} onInput={(e) => setTracks(tracks.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} style="flex:1;min-width:220px" class={(t.kind === 'yandex' || t.kind === 'youtube') && t.url && !embedOf(t.url) ? 'invalid' : ''} />}
            {t.kind === 'url' && <Btn kind="ghost" onClick={() => verify(i)}>Проверить</Btn>}
            <Btn kind="ghost" onClick={() => setPrev(prev === i ? null : i)}>{prev === i ? 'Скрыть' : 'Прослушать'}</Btn>
          </div>
          {check[i] && <div class={`small ${check[i].ok ? '' : 'warn-text'}`}>{check[i].ok ? `Воспроизводится${check[i].dur ? `, ${Math.round(check[i].dur / 60)} мин` : ''}` : `Недоступен: ${check[i].error}. Исправьте ссылку или загрузите MP3.`}</div>}
          {prev === i && (t.kind === 'file' || t.kind === 'url' ? ((t.kind === 'url' && t.url) || (t.kind === 'file' && t.media_id && t.url)) ? <audio controls src={t.url} style="width:100%" /> : <p class="small muted">Сохраните, чтобы прослушать загруженный файл.</p>
            : embedOf(t.url) ? <iframe src={embedOf(t.url).src} title={t.title || 'Плеер'} width="100%" height={embedOf(t.url).h} frameBorder="0" allow="autoplay; encrypted-media" /> : <p class="small warn-text">Ссылка не распознана.</p>)}
        </div>)}
        <div class="row wrap" style="gap:8px"><Btn kind="secondary" onClick={() => setTracks([...tracks, { kind: 'file', title: '' }])}>+ Добавить трек</Btn></div>
      </Card>
      <div class="row modal-actions" style="justify-content:flex-end;gap:8px"><Btn onClick={save} disabled={!dirty}>Сохранить</Btn></div>
    </div>
  );
}
