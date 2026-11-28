import { useEffect, useState } from 'preact/hooks';
import { api } from '../api.js';
import { useApp } from '../app.jsx';
import { Badge, Icon } from '../ui.jsx';

const FMT_ICON = { text: 'book', photo: 'image', video: 'play' };
export const mins = (c) => (c.format === 'video' && c.video?.duration_sec ? `${Math.max(1, Math.round(c.video.duration_sec / 60))} мин видео` : `${c.read_min || 2} мин`);

/** Карточка-приглашение (до открытия: тема, формат и примерное время) */
export function RepeatTeaser() {
  const { user } = useApp();
  const [d, setD] = useState(null);
  const metro = (user.sections || []).includes('metro');
  useEffect(() => { if (metro) api('/api/metro/review').then(setD).catch(() => setD(null)); }, []);
  if (!metro || !d || !d.available) return null;
  if (d.empty) return (
    <div class="repeat-teaser glass"><div class="repeat-label">{d.label}</div><div class="repeat-title">{d.message}</div>
      {d.owner_reason && <div class="small muted">{d.owner_reason} <a href={`#${d.editor_link}`}>Открыть редактор</a></div>}</div>
  );
  const c = d.card, p = d.progress;
  return (
    <a class="repeat-teaser glass" href="#/metro/repeat">
      <div class="repeat-label"><Icon name={FMT_ICON[c.format] || 'doc'} size={18} /> {d.label}{p.finished ? <Badge tone="green">{p.score} из {p.max_score}</Badge> : p.viewed ? <Badge tone="green">Повторено</Badge> : <Badge tone="blue">Новое</Badge>}</div>
      <div class="repeat-title">{c.title}</div>
      <div class="repeat-meta">{c.topic} · {d.format_label} · {mins(c)}</div>
    </a>
  );
}

