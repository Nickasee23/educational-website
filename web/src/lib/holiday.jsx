// Праздничное оформление поверх базовой темы: палитра (CSS-переменные), гирлянда в шапке, угловые узоры,
// иллюстрации главных экранов метро и Арены, мягкий снег (только главные экраны, если включено и пользователь не отключил движение).
// Слой не перерисовывает страницы: меняются только переменные и классы <html>, поэтому начатая попытка теста не прерывается.
// Декор — pointer-events:none и под содержимым; фото, схемы, оригиналы и JPEG-памятки не перекрашиваются.
import { useEffect, useState } from 'preact/hooks';
import { themeVars } from '../ui.jsx';
import { PRESETS, activeHoliday, areaOf, decoLevel } from './holiday-core.js';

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
export function HolidayLayer({ settings, path, authed }) {
  const [tick, setTick] = useState(0);
  useEffect(() => { const i = setInterval(() => setTick((x) => x + 1), 60_000); const s = () => setTick((x) => x + 1); addEventListener('storage', s); addEventListener('uc-holiday', s); return () => { clearInterval(i); removeEventListener('storage', s); removeEventListener('uc-holiday', s); }; }, []);
  const area = areaOf(path, authed), level = decoLevel(path, authed);
  const preview = previewTheme();
  const theme = preview || activeHoliday(settings.holidays, area);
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
    if (theme) { el.dataset.holiday = theme.preset || 'custom'; el.dataset.deco = level; el.dataset.intensity = theme.intensity || 'normal'; }
    else { delete el.dataset.holiday; delete el.dataset.deco; delete el.dataset.intensity; }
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
    </>
  );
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
  else g = <circle cx="40" cy="40" r="30" fill={pal.accent} opacity=".3" />;
  return <svg class={cls} viewBox="0 0 150 150">{g}</svg>;
}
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
      </svg>
    </div>
  );
}
