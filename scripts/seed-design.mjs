#!/usr/bin/env node
// Фото оформления по умолчанию (метро и Арена, Wikimedia Commons) → медиатека + слоты «Оформления».
//   IMPORT_LOGIN=... IMPORT_PASSWORD=... node scripts/seed-design.mjs --api <адрес API> --dir ../media/design [--force]
// В папке: design.json ({"slots": {"home_bg": "файл.jpg", "tile_metro_library": "...", ...}}) и credits.json.
// Заполняются только пустые слоты (то, что владелец уже поменял в админке, не трогается); --force — перезаписать все.
// Список авторов и лицензий записывается в настройку site.photo_credits (страница «Источники фото»).
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') ? [...a, [x.slice(2), arr[i + 1]?.startsWith('--') || arr[i + 1] === undefined ? true : arr[i + 1]]] : a), []));
const API = String(args.api || 'http://localhost:8787').replace(/\/$/, '');
const DIR = args.dir || 'design';
const login = process.env.IMPORT_LOGIN, password = process.env.IMPORT_PASSWORD;
if (!login || !password) { console.error('Укажите IMPORT_LOGIN и IMPORT_PASSWORD'); process.exit(1); }
const { token, error } = await (await fetch(`${API}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ login, password }) })).json();
if (!token) { console.error('Вход не удался:', error); process.exit(1); }
const auth = { Authorization: `Bearer ${token}` };

const { slots } = JSON.parse(await readFile(join(DIR, 'design.json'), 'utf8'));
const credits = JSON.parse(await readFile(join(DIR, 'credits.json'), 'utf8'));
const settings = await (await fetch(`${API}/api/settings`, { headers: auth })).json();
const ids = {};
async function mediaId(file) {
  if (ids[file]) return ids[file];
  const c = credits.find((x) => x.file === file);
  const r = await fetch(`${API}/api/media?section=design&filename=${encodeURIComponent(file)}&title=${encodeURIComponent(c ? `${c.title.replace(/^File:/, '')} — ${c.author}, ${c.license}` : file)}`, { method: 'POST', headers: { ...auth, 'Content-Type': 'image/jpeg' }, body: await readFile(join(DIR, file)) });
  const j = await r.json();
  if (!j.media) throw new Error(`${file}: ${j.error}`);
  return (ids[file] = j.media.id);
}
const images = { ...(settings.images || {}) };
const tiles = JSON.parse(JSON.stringify(settings.tiles || {}));
let changed = 0;
for (const [slot, file] of Object.entries(slots)) {
  const t = /^tile_(\w+?)_(\w+)$/.exec(slot);
  if (t) {
    const tile = (tiles[t[1]] || []).find((x) => x.id === t[2]);
    if (tile && (args.force || !tile.image)) { tile.image = await mediaId(file); changed++; }
  } else if (args.force || !images[slot]) { images[slot] = await mediaId(file); changed++; }
}
const put = async (key, value) => { const r = await fetch(`${API}/api/admin/settings/${key}`, { method: 'PUT', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify(value) }); const j = await r.json(); if (j.error) throw new Error(j.error); };
await put('images', images);
await put('tiles', tiles);
const md = ['Фото оформления — Wikimedia Commons, свободные лицензии. Владелец сайта может заменить любое фото в разделе «Администрирование → Оформление».', '',
  ...credits.map((c) => `- ${c.title.replace(/^File:/, '')} — автор: ${c.author || 'см. страницу файла'}; лицензия: [${c.license}](${c.license_url || c.source}); [источник](${c.source})`)].join('\n');
const site = { ...(settings.site || {}), photo_credits: md };
delete site.image_urls;
await put('site', site);
console.log(`Готово: заполнено слотов ${changed}, загружено фото ${Object.keys(ids).length}.`);
