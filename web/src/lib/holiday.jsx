// Праздничное оформление поверх базовой темы: палитра (CSS-переменные), гирлянда в шапке, угловые узоры,
// иллюстрации главных экранов метро и Арены, мягкий снег (только главные экраны, если включено и пользователь не отключил движение).
// Слой не перерисовывает страницы: меняются только переменные и классы <html>, поэтому начатая попытка теста не прерывается.
// Декор — pointer-events:none и под содержимым; фото, схемы, оригиналы и JPEG-памятки не перекрашиваются.
import { useEffect, useState } from 'preact/hooks';
import { themeVars } from '../ui.jsx';
import { PRESETS, activeHoliday, areaOf, decoLevel } from './holiday-core.js';
import { VideoWall } from './look.jsx';

export const PREVIEW_KEY = 'uc_holiday_preview';
export const MOTION_KEY = 'uc_reduce_motion';
export const reduceMotion = () => localStorage.getItem(MOTION_KEY) === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;
export function previewTheme() { try { return JSON.parse(sessionStorage.getItem(PREVIEW_KEY)); } catch { return null; } }

export function paletteOf(theme, area) {
  const p = { ...(PRESETS[theme.preset]?.palette || PRESETS.custom.palette), ...(theme.palette || {}) };
  const v = area === 'metro' || area === 'football' ? { ...(PRESETS[theme.preset]?.[area] || {}), ...(theme.variants?.[area] || {}) } : {};
  return { ...p, ...v };
}

/** Применение: базовая тема сайта + (если активна) праздничная поверх. Пересчёт раз в минуту — старт/окончание по расписанию. */
export function HolidayLayer({ settings, path, authed, user = null }) {
  const [tick, setTick] = useState(0);
  useEffect(() => { const i = setInterval(() => setTick((x) => x + 1), 60_000); const s = () => setTick((x) => x + 1); addEventListener('storage', s); addEventListener('uc-holiday', s); return () => { clearInterval(i); removeEventListener('storage', s); removeEventListener('uc-holiday', s); }; }, []);
  const area = areaOf(path, authed), level = decoLevel(path, authed);
  const preview = previewTheme();
  const theme = preview || activeHoliday(settings.holidays, area, Date.now(), user);
  const pal = theme ? paletteOf(theme, area) : null;
  useEffect(() => {
    const el = document.documentElement, site = settings.site || {};
    const vars = themeVars(site);
    if (pal) {
      Object.assign(vars, { '--accent': pal.accent, '--btn': pal.btn || pal.accent, '--btn-text': pal.btnText || '#fff', '--hol-glow': pal.glow || pal.accent });
      if (level !== 'test') vars['--header'] = pal.header;
      // вход: сохраняем выбранный владельцем однотонный фон — поверх только рамка и рисунок по краям
      if (area !== 'login' && level !== 'test') { vars['--bg'] = pal.bg; vars['--text'] = pal.text; }
    }
    for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
    el.dataset.tiles = site.tile_size || 'l';
    if (theme) { el.dataset.holiday = theme.preset || 'custom'; el.dataset.deco = level; el.dataset.intensity = theme.intensity || 'normal'; if (theme.large || PRESETS[theme.preset]?.large) el.dataset.holLarge = '1'; else delete el.dataset.holLarge; }
    else { delete el.dataset.holiday; delete el.dataset.deco; delete el.dataset.intensity; delete el.dataset.holLarge; }
  }, [settings, theme?.id, theme?.preset, JSON.stringify(pal), level, area, tick]);
  if (!theme) return null;
  const snow = theme.animation !== false && (PRESETS[theme.preset]?.snow || theme.snow) && level === 'strong' && !reduceMotion();
  return (
    <>
      {preview && window.self === window.top && <div class="hol-preview-bar">Предпросмотр темы «{preview.name}» — видите только вы. <button onClick={() => { sessionStorage.removeItem(PREVIEW_KEY); dispatchEvent(new Event('uc-holiday')); }}>Выйти из предпросмотра</button></div>}
      <div class={`hol-layer hol-${theme.preset || 'custom'} hol-${level} hol-area-${area}`} aria-hidden="true">
        {level !== 'test' && <HolidayGarland theme={theme} pal={pal} />}
        {(level === 'strong' || (level === 'calm' && theme.intensity === 'high')) && <><HolidayCorner theme={theme} pal={pal} pos="tl" /><HolidayCorner theme={theme} pal={pal} pos="br" /></>}
        {level === 'calm' && theme.intensity !== 'low' && theme.intensity !== 'high' && <HolidayCorner theme={theme} pal={pal} pos="br" small />}
        {snow && <Snow />}
      </div>
      {/* фон/видеообои темы — только на главных экранах; в тестах и рабочих экранах спокойный статический фон */}
      {level === 'strong' && area !== 'login' && (theme.video_url || theme.image_urls?.bg) && <div class="hol-wall"><VideoWall wall={{ url: theme.video_url || null, poster_url: theme.image_urls?.bg || null, dim: theme.dim ?? 0.25, mobile: theme.video_mobile || 'image' }} /></div>}
      {level === 'strong' && authed && <HolidayGreeting theme={theme} user={user} />}
    </>
  );
}

/** Поздравление/подпись темы (день рождения — редактируемый текст; независимость — страна и название) на главных экранах */
function HolidayGreeting({ theme, user }) {
  const k = `uc_hol_greet_${theme.id}_${new Date().getFullYear()}`;
  const [hidden, setHidden] = useState(() => localStorage.getItem(k) === '1');
  let text = theme.greeting || '';
  if (theme.preset === 'birthday') text = (text || (theme.mode === 'personal' ? 'С днём рождения, {имя}! Спасибо, что вы с нами.' : 'Учебному центру — {лет}! Спасибо всем, кто учится и учит.')).replace('{имя}', user?.first_name || (user?.full_name || '').split(' ')[1] || '').replace('{лет}', theme.age || '').replace(/\s+!/, '!');
  if (theme.preset === 'independence' && !text && theme.title) text = `${theme.title}${theme.country ? ` — ${theme.country}` : ''}`;
  if (!text || hidden) return null;
  return <div class="hol-greet" role="status"><span>{theme.preset === 'birthday' ? '🎉 ' : ''}{text}</span><button aria-label="Скрыть поздравление" onClick={() => { localStorage.setItem(k, '1'); setHidden(true); }}>×</button></div>;
}

function Snow() {
  return <div class="hol-snow">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 0.73) % 9}s`, animationDuration: `${8 + (i % 7)}s`, width: `${3 + (i % 4)}px`, height: `${3 + (i % 4)}px` }} />)}</div>;
}

/** Тонкая полоса под шапкой: гирлянда / ленты / паутинка / триколор */
export function HolidayGarland({ theme, pal }) {
  const img = theme.image_urls?.header;
  if (img) return <div class="hol-garland" style={{ backgroundImage: `url("${img}")` }} />;
  const p = theme.preset;
  const W = 1200, H = 22;
  let body = null;
  if (p === 'newyear') {
    const cols = ['#ffd27a', '#ff6b6b', '#7bd389', '#6ab0ff'];
    body = <><path d={`M0 4 ${Array.from({ length: 24 }, (_, i) => `Q ${i * 50 + 25} 16 ${(i + 1) * 50} 4`).join(' ')}`} stroke="#2b3b52" stroke-width="1.2" fill="none" />
      {Array.from({ length: 24 }, (_, i) => <circle key={i} cx={i * 50 + 25} cy="12" r="4" fill={cols[i % 4]} class="bulb" style={{ animationDelay: `${(i % 4) * 0.5}s` }} />)}</>;
  } else if (p === 'halloween') {
    body = <><path d={`M0 3 ${Array.from({ length: 30 }, (_, i) => `Q ${i * 40 + 20} 10 ${(i + 1) * 40} 3`).join(' ')}`} stroke="#c9c2d6" stroke-width="1" fill="none" />
      {Array.from({ length: 10 }, (_, i) => <g key={i} transform={`translate(${i * 120 + 60} 11)`}><ellipse rx="6" ry="5" fill="none" stroke={pal.btn} stroke-width="1.4" /><path d="M0 -5 v-3" stroke="#6b8f3a" stroke-width="1.4" /></g>)}</>;
  } else if (p === 'feb23') {
    body = <>{Array.from({ length: 40 }, (_, i) => <path key={i} d={`M${i * 30} 2 l15 9 l-15 9`} stroke={i % 2 ? pal.accent : '#9fb3d9'} stroke-width="2" fill="none" />)}</>;
  } else if (p === 'mar8') {
    body = <><path d="M0 11 C 150 2, 300 20, 450 11 S 750 2, 900 11 S 1100 20, 1200 11" stroke="#7aa95c" stroke-width="1.3" fill="none" />
      {Array.from({ length: 16 }, (_, i) => <Flower key={i} x={i * 76 + 30} y={11} r={4} c={i % 2 ? pal.accent : '#f3a6c8'} />)}</>;
  } else if (p === 'victory') {
    body = <><rect x="0" y="8" width={W} height="2" fill={pal.accent} /><rect x="0" y="12" width={W} height="2" fill="#f2a541" />
      {Array.from({ length: 8 }, (_, i) => <Carnation key={i} x={i * 160 + 80} y={11} s={0.8} c={pal.accent} />)}</>;
  } else if (p === 'russia') {
    body = <><rect y="5" width={W} height="4" fill="#ffffff" /><rect y="9" width={W} height="4" fill="#1c57b5" /><rect y="13" width={W} height="4" fill="#d52b1e" /></>;
  } else if (p === 'ekb') {
    body = <Skyline w={W} h={H} c={pal.accent} />;
  } else if (p === 'metroday') {
    body = <><rect y="15" width={W} height="2" fill="#8892a6" /><rect y="19" width={W} height="2" fill="#8892a6" />{Array.from({ length: 60 }, (_, i) => <rect key={i} x={i * 20} y="14" width="4" height="8" fill="#5b6475" />)}{Array.from({ length: 6 }, (_, i) => <circle key={'l' + i} cx={i * 200 + 100} cy="6" r="3.5" fill={pal.glow} />)}</>;
  } else if (p === 'transport') {
    const c = ['#d52b1e', '#1f7a4d', '#e07b00', '#2a6fdb'];
    body = <>{c.map((col, k) => <path key={k} d={`M0 ${4 + k * 4} C 300 ${k * 4}, 600 ${8 + k * 4}, 1200 ${4 + k * 4}`} stroke={col} stroke-width="2" fill="none" />)}{Array.from({ length: 10 }, (_, i) => <circle key={i} cx={i * 120 + 60} cy={4 + (i % 4) * 4} r="3" fill="#fff" stroke={c[i % 4]} stroke-width="1.5" />)}</>;
  } else if (p === 'volunteer') {
    body = <>{Array.from({ length: 30 }, (_, i) => <path key={i} d={`M${i * 40 + 20} 15 c-6 -6 -6 -11 0 -8 c6 -3 6 2 0 8z`} fill={i % 2 ? pal.accent : pal.glow} />)}</>;
  } else if (p === 'footballday') {
    body = <><rect width={W} height={H} fill="#2f8f4e" />{Array.from({ length: 12 }, (_, i) => <rect key={i} x={i * 100} width="50" height={H} fill="#3aa35c" />)}<rect y="10" width={W} height="1.5" fill="#fff" />{Array.from({ length: 6 }, (_, i) => <circle key={'b' + i} cx={i * 200 + 100} cy="11" r="6" fill="#fff" stroke="#222" stroke-width="1" />)}</>;
  } else if (p === 'independence') {
    const f = theme.flag || [pal.accent, '#ffffff', pal.glow];
    body = <>{f.map((c, k) => <rect key={k} y={5 + k * 4} width={W} height="4" fill={c} />)}</>;
  } else if (p === 'may1') {
    body = <><path d="M0 8 C 200 16, 400 0, 600 8 S 1000 16, 1200 8" stroke="#5c8a3a" stroke-width="1.5" fill="none" />{Array.from({ length: 30 }, (_, i) => <ellipse key={i} cx={i * 40 + 20} cy={8 + (i % 2 ? 5 : -2)} rx="7" ry="3.5" fill={i % 3 ? '#7cc36a' : '#b6e388'} transform={`rotate(${i % 2 ? 25 : -25} ${i * 40 + 20} ${8 + (i % 2 ? 5 : -2)})`} />)}</>;
  } else if (p === 'jun1') {
    const c = ['#ef6c00', '#2b59c3', '#43a047', '#e53935', '#fbc02d', '#8e24aa'];
    body = <><path d={`M0 3 ${Array.from({ length: 24 }, (_, i) => `Q ${i * 50 + 25} 9 ${(i + 1) * 50} 3`).join(' ')}`} stroke="#9aa5b8" stroke-width="1" fill="none" />{Array.from({ length: 24 }, (_, i) => <path key={i} d={`M${i * 50 + 15} 5 l10 0 l-5 13z`} fill={c[i % 6]} />)}</>;
  } else if (p === 'birthday') {
    const c = ['#ffd43b', '#e8590c', '#5f3dc4', '#12b886', '#f06595'];
    body = <>{Array.from({ length: 70 }, (_, i) => <rect key={i} x={(i * 17) % W} y={(i * 7) % 18} width="5" height="3" fill={c[i % 5]} transform={`rotate(${(i * 37) % 90} ${(i * 17) % W} ${(i * 7) % 18})`} />)}</>;
  } else if (p === 'fatherday') {
    body = <><rect y="9" width={W} height="4" fill={pal.btn} />{Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${i * 100 + 50} 4 l3 6 h6 l-5 4 l2 6 l-6 -4 l-6 4 l2 -6 l-5 -4 h6z`} fill={pal.accent} />)}</>;
  } else if (p === 'motherday') {
    body = <><path d="M0 11 C 150 4, 300 18, 450 11 S 750 4, 900 11 S 1100 18, 1200 11" stroke="#8fb174" stroke-width="1.2" fill="none" />{Array.from({ length: 16 }, (_, i) => <Flower key={i} x={i * 76 + 30} y={11} r={4} c={i % 2 ? pal.accent : '#f9c6d5'} />)}</>;
  } else if (p === 'elderly') {
    const c = ['#d9822b', '#b5651d', '#e9b949', '#a0522d'];
    body = <>{Array.from({ length: 24 }, (_, i) => <Leaf key={i} x={i * 50 + 25} y={11} s={0.6} c={c[i % 4]} r={(i * 47) % 360} />)}</>;
  } else if (p === 'easter') {
    body = <><path d={`M0 11 ${Array.from({ length: 40 }, (_, i) => `L ${i * 30 + 15} ${i % 2 ? 4 : 18} L ${(i + 1) * 30} 11`).join(' ')}`} stroke={pal.accent} stroke-width="1.5" fill="none" />{Array.from({ length: 10 }, (_, i) => <ellipse key={i} cx={i * 120 + 60} cy="11" rx="5" ry="7" fill={i % 2 ? pal.btn : pal.glow} stroke={pal.accent} />)}</>;
  } else if (p === 'christmas') {
    body = <>{Array.from({ length: 40 }, (_, i) => <circle key={i} cx={i * 30 + 15} cy={6 + (i % 3) * 5} r={i % 5 ? 1.2 : 2.2} fill={pal.glow} opacity=".9" />)}<path d="M600 2 l3 7 h7 l-6 4 l2 7 l-6 -4 l-6 4 l2 -7 l-6 -4 h7z" fill={pal.glow} /></>;
  } else body = <rect y="9" width={W} height="3" fill={pal.accent} />;
  return <svg class="hol-garland" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">{body}</svg>;
}

const Flower = ({ x, y, r, c }) => <g transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos(a * Math.PI / 180) * r} cy={Math.sin(a * Math.PI / 180) * r} r={r * 0.75} fill={c} />)}<circle r={r * 0.5} fill="#ffe08a" /></g>;
const Carnation = ({ x, y, s = 1, c }) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M0 0 v14" stroke="#4f7a3a" stroke-width="1.6" /><path d="M-6 -2 q2 -6 6 -3 q4 -3 6 3 q-3 4 -6 2 q-3 2 -6 -2z" fill={c} /></g>;
function Skyline({ w, h, c }) {
  const b = []; let x = 0, i = 0;
  while (x < w) { const bw = 18 + ((i * 37) % 30), bh = 6 + ((i * 53) % 14); b.push(<rect key={i} x={x} y={h - bh} width={bw - 3} height={bh} fill={c} opacity=".75" />); x += bw; i++; }
  return <>{b}</>;
}

/** Угловой узор: ветка ели и снежинки / паутинка / ленты / цветы / гвоздики / триколор / набережная */
export function HolidayCorner({ theme, pal, pos, small }) {
  const img = theme.image_urls?.corner;
  const cls = `hol-corner hol-corner-${pos}${small ? ' small' : ''}`;
  if (img) return <img class={cls} src={img} alt="" />;
  const p = theme.preset;
  let g;
  if (p === 'newyear') g = <><path d="M0 0 L120 120" stroke="#2f6b3c" stroke-width="5" />{Array.from({ length: 9 }, (_, i) => <g key={i}><path d={`M${i * 13} ${i * 13} l-18 ${8 + i}`} stroke="#3c8a4c" stroke-width="3" /><path d={`M${i * 13} ${i * 13} l${8 + i} -18`} stroke="#3c8a4c" stroke-width="3" /></g>)}
    <circle cx="70" cy="58" r="7" fill="#ff6b6b" /><circle cx="40" cy="52" r="6" fill={pal.glow} />{[[100, 30], [130, 70], [30, 110]].map(([x, y], k) => <Snowflake key={k} x={x} y={y} c="#9cc3ff" />)}<path d="M0 6 Q 60 18 150 4" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".9" /></>;
  else if (p === 'halloween') g = <>{[0, 20, 40, 60, 80].map((a) => <path key={a} d={`M0 0 L${150 * Math.cos(a * Math.PI / 180)} ${150 * Math.sin(a * Math.PI / 180)}`} stroke="#b9b1c9" stroke-width="1" />)}{[40, 75, 110, 145].map((r) => <path key={r} d={`M${r} 0 Q ${r * 0.8} ${r * 0.35} ${r * 0.94} ${r * 0.34} Q ${r * 0.62} ${r * 0.62} ${r * 0.77} ${r * 0.64} Q ${r * 0.35} ${r * 0.8} ${r * 0.34} ${r * 0.94} Q ${r * 0.1} ${r * 0.9} 0 ${r}`} stroke="#b9b1c9" stroke-width="1" fill="none" />)}
    <g transform="translate(118 112)"><ellipse rx="16" ry="13" fill="none" stroke={pal.btn} stroke-width="2.5" /><path d="M-6 -12 q6 4 12 0 M0 -13 v-7" stroke="#6b8f3a" stroke-width="2.5" fill="none" /><path d="M-7 -2 l3 -3 l3 3z M4 -2 l3 -3 l3 3z M-7 5 q7 5 14 0" stroke={pal.btn} stroke-width="1.6" fill="none" /></g></>;
  else if (p === 'feb23') g = <>{[0, 1, 2, 3].map((k) => <path key={k} d={`M0 ${30 + k * 22} L${30 + k * 22} 0`} stroke={k % 2 ? pal.accent : pal.header} stroke-width="9" />)}<path d="M20 140 l14 -26 l14 26 l-28 -16 h28z" fill={pal.accent} /></>;
  else if (p === 'mar8') g = <><path d="M0 120 C 30 80, 60 70, 110 20" stroke="#7aa95c" stroke-width="2" fill="none" />{[[110, 20, 10], [70, 62, 8], [36, 94, 9], [92, 44, 6]].map(([x, y, r], k) => <Flower key={k} x={x} y={y} r={r} c={k % 2 ? '#f3a6c8' : pal.accent} />)}</>;
  else if (p === 'victory') g = <><Carnation x={40} y={40} s={2.2} c={pal.accent} /><Carnation x={78} y={30} s={1.8} c={pal.accent} /><Carnation x={60} y={70} s={1.6} c={pal.accent} /><path d="M0 120 L120 0" stroke="#f2a541" stroke-width="6" /><path d="M0 132 L132 0" stroke="#222" stroke-width="5" /></>;
  else if (p === 'russia') g = <><path d="M0 40 C 50 30, 90 60, 150 20" stroke="#fff" stroke-width="10" fill="none" /><path d="M0 52 C 50 42, 90 72, 150 32" stroke="#1c57b5" stroke-width="10" fill="none" /><path d="M0 64 C 50 54, 90 84, 150 44" stroke="#d52b1e" stroke-width="10" fill="none" /></>;
  else if (p === 'ekb') g = <><Skyline w={150} h={150} c={pal.accent} /><path d="M0 135 Q 75 120 150 135" stroke={pal.glow} stroke-width="4" fill="none" /></>;
  else if (p === 'metroday') g = <><path d="M0 150 L150 0" stroke="#8892a6" stroke-width="4" /><path d="M20 150 L150 20" stroke="#8892a6" stroke-width="4" /><g transform="translate(18 96) rotate(-45)"><rect width="90" height="34" rx="14" fill={pal.btn} /><rect x="62" y="7" width="20" height="12" rx="3" fill="#cfe3ff" /><circle cx="80" cy="27" r="3" fill={pal.glow} /></g><circle cx="120" cy="20" r="18" fill={pal.glow} opacity=".35" /></>;
  else if (p === 'transport') g = <>{['#d52b1e', '#1f7a4d', '#e07b00'].map((c, k) => <path key={k} d={`M0 ${40 + k * 25} Q 60 ${20 + k * 25} 150 ${10 + k * 30}`} stroke={c} stroke-width="5" fill="none" />)}<g transform="translate(26 26)"><rect width="34" height="22" rx="5" fill="#1f7a4d" /><rect x="4" y="4" width="26" height="8" fill="#e6f4ea" /></g><g transform="translate(80 70)"><rect width="40" height="22" rx="4" fill="#e07b00" /><rect x="4" y="4" width="32" height="8" fill="#fff3e0" /><circle cx="9" cy="24" r="4" fill="#333" /><circle cx="31" cy="24" r="4" fill="#333" /></g></>;
  else if (p === 'volunteer') g = <>{[[40, 40, 22], [86, 30, 16], [64, 78, 18]].map(([x, y, r], k) => <path key={k} transform={`translate(${x} ${y}) scale(${r / 10})`} d="M0 8 C -12 -2, -6 -12, 0 -5 C 6 -12, 12 -2, 0 8z" fill={k % 2 ? pal.glow : pal.accent} />)}<text x="10" y="135" font-size="20" font-weight="800" fill={pal.header}>EVS TEAM</text></>;
  else if (p === 'footballday') g = <><path d="M0 0 H150 V150" stroke="#fff" stroke-width="3" fill="none" opacity=".8" /><circle cx="150" cy="0" r="40" stroke="#2f8f4e" stroke-width="3" fill="none" /><g transform="translate(55 60)"><circle r="26" fill="#fff" stroke="#222" stroke-width="2" /><path d="M0 -10 l9.5 7 -3.6 11 h-11.8 l-3.6 -11z" fill="#222" /></g>{[100, 125].map((x) => <circle key={x} cx={x} cy="120" r="10" fill={pal.glow} opacity=".7" />)}</>;
  else if (p === 'independence') g = <>{(theme.flag || [pal.accent, '#ffffff', pal.glow]).map((c, k) => <path key={k} d={`M0 ${30 + k * 14} C 50 ${20 + k * 14}, 90 ${50 + k * 14}, 150 ${10 + k * 14}`} stroke={c} stroke-width="12" fill="none" />)}</>;
  else if (p === 'may1') g = <><circle cx="40" cy="40" r="26" fill={pal.glow} opacity=".8" /><path d="M0 120 C 40 100, 80 70, 150 60" stroke="#5c8a3a" stroke-width="3" fill="none" />{[[40, 108], [70, 92], [100, 76], [128, 64]].map(([x, y], k) => <ellipse key={k} cx={x} cy={y - 8} rx="12" ry="6" fill={k % 2 ? '#7cc36a' : '#b6e388'} transform={`rotate(-30 ${x} ${y - 8})`} />)}</>;
  else if (p === 'jun1') g = <>{[[30, 30, '#ef6c00', 0], [80, 50, '#2b59c3', 1], [40, 95, '#43a047', 2], [110, 100, '#e53935', 0], [120, 30, '#fbc02d', 1]].map(([x, y, c, t], k) => t === 0 ? <circle key={k} cx={x} cy={y} r="14" fill={c} /> : t === 1 ? <rect key={k} x={x - 12} y={y - 12} width="24" height="24" fill={c} transform={`rotate(20 ${x} ${y})`} /> : <path key={k} d={`M${x} ${y - 16} l14 26 h-28z`} fill={c} />)}</>;
  else if (p === 'birthday') g = <>{Array.from({ length: 26 }, (_, i) => <rect key={i} x={(i * 41) % 150} y={(i * 23) % 150} width="8" height="4" fill={['#ffd43b', '#e8590c', '#5f3dc4', '#12b886', '#f06595'][i % 5]} transform={`rotate(${(i * 53) % 180} ${(i * 41) % 150} ${(i * 23) % 150})`} />)}<g transform="translate(40 60)"><ellipse rx="14" ry="18" fill={pal.accent} /><path d="M0 18 q4 20 -4 40" stroke="#888" fill="none" /></g></>;
  else if (p === 'fatherday') g = <><circle cx="110" cy="40" r="26" fill={pal.accent} opacity=".25" /><g fill={pal.btn}><circle cx="50" cy="60" r="12" /><path d="M32 120 q18 -50 36 0z" /><circle cx="85" cy="82" r="8" /><path d="M73 122 q12 -34 24 0z" /></g><Star x={120} y={30} r={9} c={pal.accent} /></>;
  else if (p === 'motherday') g = <><path d="M0 120 C 30 80, 60 70, 110 20" stroke="#8fb174" stroke-width="2" fill="none" />{[[110, 20, 10], [70, 62, 8], [36, 94, 9], [92, 44, 6]].map(([x, y, r], k) => <Flower key={k} x={x} y={y} r={r} c={k % 2 ? pal.accent : '#f9c6d5'} />)}</>;
  else if (p === 'elderly') g = <>{[[30, 30, 0], [70, 22, 40], [44, 70, 90], [100, 56, 140], [26, 110, 200], [120, 100, 260]].map(([x, y, r], k) => <Leaf key={k} x={x} y={y} s={1.4} c={['#d9822b', '#b5651d', '#e9b949', '#a0522d'][k % 4]} r={r} />)}</>;
  else if (p === 'easter') g = <><path d="M0 130 C 40 110, 80 110, 150 130" stroke="#7aa05f" stroke-width="3" fill="none" />{[[40, 100, pal.glow], [75, 96, pal.btn], [110, 102, '#f4c2c2']].map(([x, y, c], k) => <g key={k}><ellipse cx={x} cy={y} rx="14" ry="19" fill={c} stroke={pal.accent} stroke-width="1.5" /><path d={`M${x - 13} ${y} q6 -6 13 0 q6 6 13 0`} stroke={pal.accent} fill="none" /></g>)}</>;
  else if (p === 'christmas') g = <><circle cx="40" cy="40" r="34" fill={pal.glow} opacity=".18" /><Star x={40} y={40} r={18} c={pal.glow} />{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={(i * 47) % 150} cy={(i * 31) % 150} r={i % 3 ? 1.4 : 2.4} fill="#fff" opacity=".8" />)}</>;
  else g = <circle cx="40" cy="40" r="30" fill={pal.accent} opacity=".3" />;
  return <svg class={cls} viewBox="0 0 150 150">{g}</svg>;
}
const Leaf = ({ x, y, s = 1, c, r = 0 }) => <path transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} d="M0 -12 C 8 -6, 8 6, 0 12 C -8 6, -8 -6, 0 -12z M0 -12 V12" fill={c} stroke="#7a4a1f" stroke-width=".8" />;
const Star = ({ x, y, r = 10, c }) => <path transform={`translate(${x} ${y}) scale(${r / 10})`} d="M0 -10 l2.9 6 6.6 .9 -4.8 4.6 1.2 6.5 -5.9 -3.1 -5.9 3.1 1.2 -6.5 -4.8 -4.6 6.6 -.9z" fill={c} />;
const Snowflake = ({ x, y, c }) => <g transform={`translate(${x} ${y})`} stroke={c} stroke-width="2">{[0, 60, 120].map((a) => <path key={a} d="M-9 0 H9" transform={`rotate(${a})`} />)}</g>;

/** Иллюстрация главного экрана: зимний город с поездом (метро) / Арена с подсветкой (футбол) — в палитре праздника */
export function HolidayScene({ settings, section, path = '/' }) {
  const theme = previewTheme() || activeHoliday(settings.holidays, section);
  if (!theme || theme.intensity === 'low') return null;
  const img = theme.image_urls?.[section];
  if (img) return <div class="hol-scene keep-colors"><img src={img} alt="" /></div>;
  const pal = paletteOf(theme, section), p = theme.preset;
  const sky = p === 'halloween' ? '#2b2b33' : p === 'newyear' ? '#0f2a5c' : pal.header;
  return (
    <div class="hol-scene" aria-hidden="true">
      <svg viewBox="0 0 600 120" preserveAspectRatio="xMidYMid slice">
        <rect width="600" height="120" fill={sky} />
        {p === 'halloween' && <circle cx="520" cy="30" r="16" fill="#ffcf73" />}
        {p === 'newyear' && Array.from({ length: 30 }, (_, i) => <circle key={i} cx={(i * 47) % 600} cy={(i * 29) % 70} r={i % 3 ? 1.2 : 2} fill="#fff" opacity=".8" />)}
        {p === 'russia' && <><rect x="20" y="16" width="60" height="10" fill="#fff" /><rect x="20" y="26" width="60" height="10" fill="#1c57b5" /><rect x="20" y="36" width="60" height="10" fill="#d52b1e" /></>}
        {p === 'victory' && <text x="580" y="34" text-anchor="end" fill="#f2a541" font-size="22" font-weight="700">{PRESETS.victory.date}</text>}
        {section === 'metro' ? <>
          <Skyline w={600} h={92} c={p === 'newyear' ? '#2a4a7f' : pal.accent} />
          {p === 'newyear' && <path d="M0 92 Q 300 80 600 92 V120 H0z" fill="#f4f8ff" />}
          <rect x="0" y="96" width="600" height="3" fill="#8892a6" />
          <g transform="translate(120 70)"><rect width="300" height="26" rx="8" fill={pal.btn} /><rect x="8" y="6" width="40" height="10" rx="2" fill={pal.glow} />{[60, 110, 160, 210, 250].map((x) => <rect key={x} x={x} y="6" width="30" height="10" rx="2" fill="#e8eef9" />)}<circle cx="40" cy="27" r="4" fill="#333" /><circle cx="260" cy="27" r="4" fill="#333" /></g>
        </> : <>
          <ellipse cx="300" cy="104" rx="210" ry="30" fill={pal.accent} opacity=".9" />
          <ellipse cx="300" cy="100" rx="170" ry="18" fill="#2f8f4e" />
          {[110, 200, 400, 490].map((x) => <g key={x}><rect x={x} y="40" width="4" height="50" fill="#c9d1de" /><circle cx={x + 2} cy="38" r="7" fill={pal.glow} opacity=".9" /></g>)}
        </>}
        {p === 'mar8' && [80, 520].map((x) => <Flower key={x} x={x} y={30} r={10} c={pal.accent} />)}
        {p === 'christmas' && <><Star x={520} y={30} r={14} c={pal.glow} />{Array.from({ length: 24 }, (_, i) => <circle key={i} cx={(i * 53) % 600} cy={(i * 17) % 60} r="1.3" fill="#fff" opacity=".8" />)}</>}
        {p === 'russia' && <Skyline w={600} h={70} c="#ffffff33" />}
        {p === 'birthday' && Array.from({ length: 30 }, (_, i) => <rect key={i} x={(i * 41) % 600} y={(i * 13) % 60} width="6" height="3" fill={['#ffd43b', '#e8590c', '#12b886', '#f06595'][i % 4]} />)}
        {(p === 'may1' || p === 'easter') && <circle cx="520" cy="30" r="16" fill="#ffe066" />}
        {p === 'elderly' && [60, 140, 470, 540].map((x, k) => <Leaf key={x} x={x} y={30 + (k % 2) * 14} s={1.2} c={['#d9822b', '#e9b949'][k % 2]} r={k * 60} />)}
      </svg>
    </div>
  );
}
