// Разделы, созданные владельцем в конструкторе: плитки (в меню направлений и на главной) и страница раздела из блоков.
import { useEffect, useState } from 'preact/hooks';
import { api } from '../api.js';
import { useApp } from '../app.jsx';
import { Header, Card, Btn, Loading, ErrorBox, Empty, Icon, Markdown, Tiles, navigate, useAsync, Badge, Cover } from '../ui.jsx';

/** Плитки подразделов, созданных владельцем, внутри направления (parent = metro | football | n<id>) */
export function NodeTiles({ parent, layout, size }) {
  const [items, setItems] = useState([]);
  useEffect(() => { api('/api/nodes/menu?parent=' + parent).then((r) => setItems(r.items)).catch(() => {}); }, [parent]);
  if (!items.length) return null;
  return <Tiles tiles={items.map((n) => ({ id: n.id, title: n.title, caption: n.description || (n.labels || []).map((l) => l.text).join(' · '), icon: n.icon || 'tb:folder', icon_color: n.icon_color, icon_bg: n.icon_bg, image_url: n.image_url, visible: true, draft: n.status !== 'published' }))} layout={layout} size={size} onOpen={(t) => navigate('/s/' + t.id)} />;
}

const BLOCK_ICON = { text: 'doc', files: 'folder', links: 'link', lessons: 'book', videos: 'play', memos: 'note', tests: 'check', menu: 'grid' };
export function NodeBlocks({ data, preview }) {
  const { node, children, media, tests, videos, memos } = data;
  return node.blocks.map((b) => {
    if (b.visible === false && !preview) return null;
    const head = b.title && <h2 class="nb-title"><Icon name={BLOCK_ICON[b.type] || 'info'} size={20} /> {b.title}{b.visible === false && <Badge tone="gray">скрыт</Badge>}</h2>;
    switch (b.type) {
      case 'text': return <Card key={b.id}>{head}<Markdown text={b.md || ''} /></Card>;
      case 'files': return <Card key={b.id}>{head}<div class="list">{(b.files || []).map((f) => { const m = media?.[f.media_id]; return <a key={f.media_id} class="list-item" href={m?.url} target="_blank" rel="noopener"><Icon name={m?.kind === 'image' ? 'image' : m?.kind === 'video' ? 'play' : 'doc'} /><span class="grow"><b>{f.title || m?.filename || 'Файл'}</b>{m?.size ? <span class="muted small"> · {Math.max(1, Math.round(m.size / 1024))} КБ</span> : null}</span><span class="muted">Открыть</span></a>; })}{!(b.files || []).length && <Empty>Файлов пока нет</Empty>}</div></Card>;
      case 'links': return <Card key={b.id}>{head}<div class="list">{(b.links || []).map((l, i) => <a key={i} class="list-item" href={l.url} target="_blank" rel="noopener"><Icon name="link" /><span class="grow">{l.title || l.url}</span></a>)}</div></Card>;
      case 'lessons': return <div key={b.id}>{head}{(b.items || []).map((l, i) => <Card key={i}><h3>{l.title}</h3><Markdown text={l.md || ''} />{(l.files || []).map((f) => { const m = media?.[f.media_id]; return m?.kind === 'image' ? <img key={f.media_id} class="nb-img keep-colors" src={m.url} alt={f.title || ''} loading="lazy" /> : m?.kind === 'video' ? <video key={f.media_id} class="video" src={m.url} controls preload="none" playsInline /> : <a key={f.media_id} class="btn btn-secondary" href={m?.url} target="_blank" rel="noopener"><Icon name="doc" size={18} /> {f.title || m?.filename}</a>; })}</Card>)}</div>;
      case 'videos': return <Card key={b.id}>{head}<div class="vgrid">{(b.video_ids || []).map((id) => videos?.[id] && <a key={id} class="vcard" href={`#/metro/video/${id}`}><Cover id={videos[id].cover_media_id} title={videos[id].title} /><b>{videos[id].title}</b><span class="vwatch">Смотреть</span></a>)}</div></Card>;
      case 'memos': return <Card key={b.id}>{head}<div class="list">{(b.memo_ids || []).map((id) => memos?.[id] && <a key={id} class="list-item" href={`#/metro/memo/${id}`}><Icon name="note" /><span class="grow"><b>{memos[id].title}</b><br /><span class="muted small">{memos[id].source_ref}</span></span></a>)}</div></Card>;
      case 'tests': return <Card key={b.id}>{head}<div class="list">{(b.test_ids || []).map((id) => tests?.[id] && <a key={id} class="list-item" href={`#/metro/test/${id}`}><Icon name="check" /><span class="grow"><b>{tests[id].title}</b><br /><span class="muted small">{tests[id].count ? `${tests[id].count} вопр.` : ''}{tests[id].duration_min ? ` · ${tests[id].duration_min} мин` : ''}</span></span>{tests[id].status !== 'published' && <Badge tone="gray">черновик</Badge>}</a>)}{!(b.test_ids || []).length && <Empty>Тестов пока нет</Empty>}</div></Card>;
      case 'menu': return <div key={b.id}>{head}{children.length ? <Tiles tiles={children.map((n) => ({ id: n.id, title: n.title, caption: n.description, icon: n.icon || 'tb:folder', icon_color: n.icon_color, icon_bg: n.icon_bg, image_url: n.image_url, visible: true }))} onOpen={(t) => !preview && navigate('/s/' + t.id)} /> : <Empty>Подразделов пока нет</Empty>}</div>;
      default: return null;
    }
  });
}

export function NodePage({ id }) {
  const r = useAsync(() => api('/api/nodes/' + id), [id]);
  if (r.loading) return <Loading />;
  if (r.error) return <div class="container"><Header title="Раздел" back="/" /><ErrorBox error={r.error} /></div>;
  const { node, trail, children, can_edit } = r.data;
  const back = trail.length ? '/s/' + trail[trail.length - 1].id : node.parent === 'metro' || node.parent === 'football' ? '/' + node.parent : '/';
  const hasMenu = node.blocks.some((b) => b.type === 'menu');
  return (
    <div class="container node-page" style={node.accent ? { '--accent': node.accent } : null}>
      <Header title={node.title} back={back} right={can_edit && <a class="btn btn-ghost" href={`#/admin/structure?node=${node.id}`}><Icon name="edit" size={18} /> Изменить</a>} />
      {trail.length > 0 && <div class="crumbs small muted">{trail.map((t) => <a key={t.id} href={`#/s/${t.id}`}>{t.title}</a>).reduce((a, x) => (a.length ? [...a, ' › ', x] : [x]), [])}</div>}
      {node.status !== 'published' && <Card class="warn">Раздел не опубликован — его видите только вы.</Card>}
      {node.description && <p class="muted">{node.description}</p>}
      {(node.labels || []).length > 0 && <div class="chips">{node.labels.map((l) => (l.node_id && children.some((c) => c.id === l.node_id) ? <a class="chip" key={l.text} href={`#/s/${l.node_id}`}>{l.text}</a> : <span class="chip" key={l.text}>{l.text}</span>))}</div>}
      <NodeBlocks data={r.data} />
      {!hasMenu && children.length > 0 && <Tiles tiles={children.map((n) => ({ id: n.id, title: n.title, caption: n.description, icon: n.icon || 'tb:folder', icon_color: n.icon_color, icon_bg: n.icon_bg, image_url: n.image_url, visible: true }))} onOpen={(t) => navigate('/s/' + t.id)} />}
      {!node.blocks.length && !children.length && <Empty>Раздел пока пуст</Empty>}
    </div>
  );
}
