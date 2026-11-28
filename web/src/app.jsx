import { createContext } from 'preact';
import { useEffect, useState, useContext } from 'preact/hooks';
import { api, setToken, getToken, setUnauthorizedHandler } from './api.js';
import { Icon, Toasts, navigate, Loading, Markdown } from './ui.jsx';
import { Login, Forgot, Reset } from './pages/Login.jsx';
import { Home, Profile } from './pages/Home.jsx';
import { MetroHome, Library, DocPage, Testing, Tickets, TicketPage, MetroVideos, Memos, MemoPage } from './pages/Metro.jsx';
import { AttemptPage } from './pages/Attempt.jsx';
import { FootballHome, MatchPage } from './pages/Football.jsx';
import { ReviewPage } from './pages/Review.jsx';
import { AdminHome, AdminUsers, AdminRoles, AdminMedia, AdminDesign } from './pages/AdminCore.jsx';
import { AdminMetro, AdminDoc, AdminQuestions, AdminAI, AdminResults } from './pages/AdminMetro.jsx';
import { AdminFootball } from './pages/AdminFootball.jsx';

export const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);
export const can = (user, perm) => !!user && (user.perms.includes('*') || user.perms.includes(perm));

const ROUTES = [
  ['/', Home], ['/profile', Profile], ['/review', ReviewPage],
  ['/metro', MetroHome], ['/metro/library', Library], ['/metro/doc/:id', DocPage], ['/metro/testing', Testing],
  ['/metro/tickets', Tickets], ['/metro/ticket/:id', TicketPage], ['/metro/videos', MetroVideos], ['/metro/videos/:q', MetroVideos], ['/metro/memos', Memos], ['/metro/memo/:id', MemoPage],
  ['/attempt/:id', AttemptPage],
  ['/football', FootballHome], ['/football/match/:id', MatchPage], ['/football/match/:id/:tab', MatchPage],
  ['/admin', AdminHome], ['/admin/users', AdminUsers], ['/admin/roles', AdminRoles], ['/admin/media', AdminMedia], ['/admin/design', AdminDesign],
  ['/admin/metro', AdminMetro], ['/admin/metro/doc/:id', AdminDoc], ['/admin/questions/:section', AdminQuestions], ['/admin/ai', AdminAI], ['/admin/results', AdminResults],
  ['/admin/football', AdminFootball], ['/admin/football/:tab', AdminFootball],
];
const Credits = () => {
  const { settings } = useApp();
  return <div class="container"><h1>Источники фото</h1><Markdown text={settings.site?.photo_credits || 'Список источников пока не заполнен.'} /><a href="#/">На главную</a></div>;
};
const PUBLIC = [['/login', Login], ['/forgot', Forgot], ['/reset/:token', Reset], ['/credits', Credits]];

function match(routes, path) {
  for (const [pattern, C] of routes) {
    const pp = pattern.split('/'), xs = path.split('/');
    if (pp.length !== xs.length) continue;
    const params = {};
    if (pp.every((p, i) => (p.startsWith(':') ? ((params[p.slice(1)] = decodeURIComponent(xs[i])), true) : p === xs[i]))) return [C, params];
  }
  return null;
}

const parseHash = () => {
  const h = location.hash.slice(1) || '/';
  const [path, qs] = h.split('?');
  return { path: path.replace(/\/$/, '') || '/', query: Object.fromEntries(new URLSearchParams(qs || '')) };
};

export function App() {
  const [route, setRoute] = useState(parseHash());
  const [user, setUser] = useState(undefined);
  const [settings, setSettings] = useState(null);

  const loadSettings = () => api('/api/settings').then(setSettings).catch(() => setSettings({ site: { title: 'Учебный центр' }, images: {}, image_urls: {}, tiles: {} }));
  useEffect(() => {
    const on = () => { setRoute(parseHash()); window.scrollTo(0, 0); };
    addEventListener('hashchange', on);
    setUnauthorizedHandler(() => { setToken(null); setUser(null); navigate('/login'); });
    loadSettings();
    if (getToken()) api('/api/auth/me').then((r) => setUser(r.user)).catch(() => { setToken(null); setUser(null); });
    else setUser(null);
    return () => removeEventListener('hashchange', on);
  }, []);
  useEffect(() => { if (settings?.site?.accent) document.documentElement.style.setProperty('--accent', settings.site.accent); if (settings?.site?.header_bg) document.documentElement.style.setProperty('--header', settings.site.header_bg); }, [settings]);

  if (user === undefined || !settings) return <Loading />;
  const ctx = { user, setUser, settings, reloadSettings: loadSettings, query: route.query, logout: async () => { try { await api('/api/auth/logout', { method: 'POST' }); } catch {} setToken(null); setUser(null); navigate('/login'); } };

  const pub = match(PUBLIC, route.path);
  if (!user) {
    const [C, params] = pub || [Login, {}];
    return <Ctx.Provider value={ctx}><C {...params} /><Toasts /></Ctx.Provider>;
  }
  if (pub && route.path !== '/login') { const [C, params] = pub; return <Ctx.Provider value={ctx}><C {...params} /><Toasts /></Ctx.Provider>; }
  const m = match(ROUTES, route.path === '/login' ? '/' : route.path);
  const [C, params] = m || [NotFound, {}];
  return (
    <Ctx.Provider value={ctx}>
      <TopBar />
      <main class="main"><C {...params} key={route.path} />{settings.site?.photo_credits && <a class="credits-link" href="#/credits">Источники фото</a>}</main>
      <Toasts />
    </Ctx.Provider>
  );
}

function TopBar() {
  const { user, settings, logout } = useApp();
  const reviewer = can(user, 'metro.review') || can(user, 'football.review') || can(user, 'football.scoped_review');
  return (
    <header class="topbar">
      <a class="brand" href="#/">{settings.image_urls?.logo && <img src={settings.image_urls.logo} alt="" />}{settings.site?.title || 'Учебный центр'}</a>
      <div class="grow" />
      {reviewer && <a class="top-link" href="#/review" title="Проверка"><Icon name="review" size={20} /><span>Проверка</span></a>}
      <a class="top-link" href="#/profile" title="Профиль"><Icon name="user" size={20} /><span>{user.full_name.split(' ')[0]}</span></a>
      <button class="top-link" onClick={logout} title="Выйти"><Icon name="logout" size={20} /></button>
    </header>
  );
}

const NotFound = () => <div class="container"><h1>Страница не найдена</h1><a href="#/">На главную</a></div>;
