#!/usr/bin/env node
// Импорт материалов метро через API воркера.
//   IMPORT_LOGIN=+79002042747 IMPORT_PASSWORD=... node scripts/import-metro.mjs --api http://localhost:8787 [--dir content]
// Формат каталога описан в README («Формат импорта»).
import { readFile, readdir, stat } from 'node:fs/promises';
import { join, extname } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') ? [...a, [x.slice(2), arr[i + 1]?.startsWith('--') || arr[i + 1] === undefined ? true : arr[i + 1]]] : a), []));
const API = String(args.api || process.env.API_URL || 'http://localhost:8787').replace(/\/$/, '');
const DIR = args.dir || 'content';
const login = args.login || process.env.IMPORT_LOGIN;
const password = process.env.IMPORT_PASSWORD;
if (!login || !password) { console.error('Укажите IMPORT_LOGIN и IMPORT_PASSWORD (переменные окружения)'); process.exit(1); }

const exists = async (p) => !!(await stat(p).catch(() => null));
const readJson = async (p, d) => ((await exists(p)) ? JSON.parse(await readFile(p, 'utf8')) : d);
const readText = async (p) => ((await exists(p)) ? readFile(p, 'utf8') : undefined);
const MIME = { '.pdf': 'application/pdf', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.doc': 'application/msword', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };

const res = await fetch(`${API}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ login, password }) });
const { token, error } = await res.json();
if (!token) { console.error('Вход не удался:', error); process.exit(1); }
const auth = { Authorization: `Bearer ${token}` };

const bundle = { documents: [], tickets: await readJson(join(DIR, 'tickets/tickets.json'), []), groups: await readJson(join(DIR, 'metro/groups.json'), []) };
const docsDir = join(DIR, 'metro/documents');
for (const name of (await exists(docsDir)) ? (await readdir(docsDir)).sort() : []) {
  const d = join(docsDir, name);
  const doc = await readJson(join(d, 'document.json'), null);
  if (!doc) { console.warn(`Пропуск ${name}: нет document.json`); continue; }
  doc.lecture = await readText(join(d, 'lecture.md'));
  doc.summary = await readText(join(d, 'summary.md'));
  doc.questions = await readJson(join(d, 'questions.json'), []);
  const orig = (await readdir(d)).find((f) => f.startsWith('original.'));
  if (orig) {
    const buf = await readFile(join(d, orig));
    const fname = doc.original_filename || `${doc.code}${extname(orig)}`;
    const up = await fetch(`${API}/api/media?section=metro&filename=${encodeURIComponent(fname)}&title=${encodeURIComponent(doc.title)}`, { method: 'POST', headers: { ...auth, 'Content-Type': MIME[extname(orig).toLowerCase()] || 'application/octet-stream' }, body: buf });
    const j = await up.json();
    if (j.media) doc.original_media_id = j.media.id; else console.warn(`Оригинал ${name} не загружен:`, j.error);
  }
  bundle.documents.push(doc);
}
const r = await fetch(`${API}/api/metro/admin/import`, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify(bundle) });
console.log(JSON.stringify(await r.json(), null, 2));
