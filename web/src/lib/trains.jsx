// Коллекция «маски поездов»: стилизованные силуэты головной части метровагонов в едином масштабе (вид спереди).
// Отличаются очертания кабины, окна, фары и полосы. Индекс показывается как «проверенный» только после сверки владельцем
// (поле checked); остальные подписаны «уточнить» — по ТЗ неполные обозначения сверяются по фото и архиву.
export const TRAINS = [
  { id: '717', name: '81-717 «Номерной»', idx: '81-717', checked: true, body: 'round', win: 'split', lights: 'low2', c: '#3f6fb5', s: '#d9dde3', note: 'Основное семейство, в т.ч. Екатеринбург' },
  { id: '7175', name: '81-717.5М', idx: '81-717.5М', checked: true, body: 'round', win: 'split', lights: 'low4', c: '#2f5fa8', s: '#f0c419' },
  { id: '7176', name: '81-717.6', idx: '81-717.6', checked: false, body: 'square', win: 'split', lights: 'low4', c: '#4b78c2', s: '#e8eef6' },
  { id: '714', name: '81-714 (промежуточный)', idx: '81-714', checked: true, body: 'end', win: 'end', lights: 'none', c: '#3f6fb5', s: '#d9dde3', note: 'Без кабины — торцевая стена' },
  { id: '765', name: '81-765 «Москва»', idx: '81-765', checked: true, body: 'wedge', win: 'wrap', lights: 'strip', c: '#2b2f36', s: '#e53935' },
  { id: '7654', name: '81-765.4 «Москва»', idx: '81-765.4', checked: false, body: 'wedge', win: 'wrap', lights: 'strip', c: '#d7dbe1', s: '#1e88e5' },
  { id: '775', name: '81-775 «Москва-2020»', idx: '81-775', checked: true, body: 'capsule', win: 'pano', lights: 'ring', c: '#e9ecef', s: '#1565c0' },
  { id: '740', name: '81-740 «Русич»', idx: '81-740/741', checked: true, body: 'slope', win: 'pano', lights: 'side', c: '#cfd5dc', s: '#2e7d32' },
  { id: '760', name: '81-760 «Ока»', idx: '81-760/761', checked: true, body: 'slope', win: 'wide', lights: 'low4', c: '#dfe3e8', s: '#1e88e5' },
  { id: '720', name: '81-720 «Яуза»', idx: '81-720/721', checked: true, body: 'square', win: 'wide', lights: 'low2', c: '#c5ccd4', s: '#3949ab' },
  { id: '722', name: '81-722 «Юбилейный»', idx: '81-722/723/724', checked: true, body: 'slope', win: 'wrap', lights: 'side', c: '#e0e4ea', s: '#0277bd' },
  { id: '718', name: '81-718/719', idx: '81-718', checked: false, body: 'square', win: 'split', lights: 'low4', c: '#5b7fb8', s: '#d0d6de' },
  { id: '540', name: '81-540 «Славутич»', idx: '81-540', checked: false, body: 'square', win: 'wide', lights: 'low2', c: '#b0bac6', s: '#c62828' },
  { id: '556', name: '81-556 «Нева»', idx: '81-556', checked: false, body: 'slope', win: 'wide', lights: 'side', c: '#e6e9ee', s: '#c62828' },
  { id: 'E', name: 'Е', idx: 'Е', checked: true, body: 'oval', win: 'split', lights: 'top', c: '#2f6e4f', s: '#e5d3a0' },
  { id: 'Em', name: 'Ем', idx: 'Ем-508/509', checked: false, body: 'oval', win: 'split', lights: 'top', c: '#3a6a96', s: '#e5d3a0' },
  { id: 'Ezh3', name: 'Еж3', idx: 'Еж3', checked: true, body: 'round', win: 'split', lights: 'low2', c: '#33618f', s: '#e5d3a0' },
  { id: 'D', name: 'Д', idx: 'Д', checked: true, body: 'oval', win: 'three', lights: 'top', c: '#566c41', s: '#d7c48f' },
  { id: '817', name: '«817» (уточнить)', idx: '—', checked: false, body: 'round', win: 'split', lights: 'low4', c: '#7a8796', s: '#f0c419', note: 'Прозвучавшее обозначение — уточнить по фото' },
  { id: '704', name: '«704» (уточнить)', idx: '—', checked: false, body: 'square', win: 'split', lights: 'low2', c: '#7a8796', s: '#d0d6de', note: 'Прозвучавшее обозначение — уточнить по фото' },
];
const BODY = {
  round: 'M10 58V16Q10 6 22 6H42Q54 6 54 16V58Z',
  square: 'M9 58V10Q9 6 13 6H51Q55 6 55 10V58Z',
  end: 'M9 58V8H55V58Z',
  wedge: 'M8 58V22Q10 7 26 5H38Q54 7 56 22V58Z',
  capsule: 'M8 58V24Q8 4 32 4Q56 4 56 24V58Z',
  slope: 'M8 58V18Q9 7 20 5H44Q55 7 56 18V58Z',
  oval: 'M11 58V20Q11 5 32 5Q53 5 53 20V58Z',
};
function Windows({ t }) {
  const g = '#bfe3ff', fr = '#1c2733';
  switch (t.win) {
    case 'split': return <><rect x="14" y="13" width="15" height="15" rx="2" fill={g} stroke={fr} /><rect x="35" y="13" width="15" height="15" rx="2" fill={g} stroke={fr} /></>;
    case 'three': return <><rect x="14" y="13" width="10" height="14" rx="2" fill={g} stroke={fr} /><rect x="27" y="11" width="10" height="20" rx="2" fill={g} stroke={fr} /><rect x="40" y="13" width="10" height="14" rx="2" fill={g} stroke={fr} /></>;
    case 'wide': return <rect x="13" y="12" width="38" height="16" rx="3" fill={g} stroke={fr} />;
    case 'wrap': return <path d="M12 26Q12 11 32 10Q52 11 52 26Z" fill={g} stroke={fr} />;
    case 'pano': return <path d="M12 30Q12 9 32 8Q52 9 52 30Z" fill={g} stroke={fr} />;
    case 'end': return <><rect x="25" y="12" width="14" height="40" rx="1" fill="#9aa5b1" stroke={fr} /><rect x="27" y="15" width="10" height="12" fill={g} /></>;
    default: return null;
  }
}
function Lights({ t }) {
  const y = 44, L = '#fff6c2', R = '#ff5252';
  switch (t.lights) {
    case 'low2': return <><circle cx="17" cy={y} r="3" fill={L} /><circle cx="47" cy={y} r="3" fill={L} /></>;
    case 'low4': return <><circle cx="16" cy={y} r="2.6" fill={L} /><circle cx="23" cy={y} r="2" fill={R} /><circle cx="41" cy={y} r="2" fill={R} /><circle cx="48" cy={y} r="2.6" fill={L} /></>;
    case 'strip': return <><rect x="12" y={y - 2} width="12" height="4" rx="2" fill={L} /><rect x="40" y={y - 2} width="12" height="4" rx="2" fill={L} /></>;
    case 'ring': return <><path d={`M12 ${y}h10M42 ${y}h10`} stroke={L} stroke-width="4" stroke-linecap="round" /><circle cx="32" cy="38" r="2" fill={L} /></>;
    case 'side': return <><path d={`M11 ${y - 4}l8 2v4l-8-1z`} fill={L} /><path d={`M53 ${y - 4}l-8 2v4l8-1z`} fill={L} /></>;
    case 'top': return <circle cx="32" cy="8.5" r="2.4" fill={L} />;
    default: return null;
  }
}
export function TrainMask({ t, size = 64 }) {
  if (!t) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={t.name}>
      <path d={BODY[t.body] || BODY.round} fill={t.c} stroke="#111a24" stroke-width="1.6" />
      <rect x="9" y="33" width="46" height="4" fill={t.s} opacity=".95" />
      <Windows t={t} /><Lights t={t} />
      <rect x="14" y="52" width="36" height="4" rx="1" fill="#1c2733" opacity=".55" />
    </svg>
  );
}
export const TrainIcon = ({ id, size = 34 }) => <TrainMask t={TRAINS.find((x) => x.id === id)} size={size} />;
