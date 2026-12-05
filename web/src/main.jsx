import { render } from 'preact';
import { App } from './app.jsx';
import './styles.css';
// Высота видимой области (с учётом экранной клавиатуры на телефоне) — для окон: кнопка «Сохранить» остаётся над клавиатурой
const vv = window.visualViewport;
const setVvh = () => document.documentElement.style.setProperty('--vvh', `${Math.round(vv ? vv.height : innerHeight)}px`);
setVvh(); (vv || window).addEventListener('resize', setVvh);
// активное поле не прячется под закреплённой кнопкой
document.addEventListener('focusin', (e) => { if (matchMedia('(pointer: coarse)').matches && e.target.closest?.('.modal-body') && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) setTimeout(() => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 250); });
render(<App />, document.getElementById('app'));
