#!/usr/bin/env node
// Импорт материалов метро через API воркера.
//   IMPORT_LOGIN=<телефон-владельца> IMPORT_PASSWORD=... node scripts/import-metro.mjs --api http://localhost:8787 [--dir content] [--only КОД,КОД] [--chunk 8]
// Формат каталога описан в docs/SETUP.md («Формат импорта»). Пакет отправляется частями (по документу / по N вопросов),
// чтобы один запрос укладывался в лимит запросов к D1 на вызов воркера (50 на бесплатном тарифе).
// Картинки и оригиналы копируются в web/public/static/metro/<хэш>.* (одинаковые файлы не дублируются), видео — ссылки на Диск.
import { readFile, readdir, stat } from 'node:fs/promises';
import { join, extname, basename } from 'node:path';
import { staticPublisher } from './lib/static-media.mjs';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') ? [...a, [x.slice(2), arr[i + 1]?.startsWith('--') || arr[i + 1] === undefined ? true : arr[i + 1]]] : a), []));
const API = String(args.api || process.env.API_URL || 'http://localhost:8787').replace(/\/$/, '');
const DIR = args.dir || 'content';
const CHUNK = Number(args.chunk || 8);
const ONLY = args.only ? String(args.only).split(',') : null;
const login = args.login || process.env.IMPORT_LOGIN;
const password = process.env.IMPORT_PASSWORD;
if (!login || !password) { console.error('Укажите IMPORT_LOGIN и IMPORT_PASSWORD (переменные окружения)'); process.exit(1); }

const exists = async (p) => !!(await stat(p).catch(() => null));
const readJson = async (p, d) => ((await exists(p)) ? JSON.parse(await readFile(p, 'utf8')) : d);
const readText = async (p) => ((await exists(p)) ? readFile(p, 'utf8') : undefined);

const res = await fetch(`${API}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ login, password }) });
const { token, error } = await res.json();
if (!token) { console.error('Вход не удался:', error); process.exit(1); }
const auth = { Authorization: `Bearer ${token}` };

// Файлы публикуются как статика сайта (web/public/static/...), в медиатеке — ссылка static:...; R2 не нужен.
// После импорта закоммитьте web/public/static — GitHub Pages начнёт отдавать файлы.
const pub = staticPublisher({ api: API, auth });
async function upload(path, { title, section = 'metro', filename } = {}) {
  try { return await pub.publish(path, { title, section, filename }); }
  catch (e) { console.warn(`Не загружен ${path}:`, e.message); return null; }
}
const total = { documents: 0, materials: 0, questions: 0, tickets: 0, groups: 0, memos: 0, videos: 0, archived: 0, drafts: [], warnings: [] };
async function send(bundle) {
  for (let attempt = 1; ; attempt++) {
    const r = await fetch(`${API}/api/metro/admin/import?nobump=1`, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify(bundle) });
    const j = await r.json().catch(() => ({ error: `HTTP ${r.status}` }));
    if (r.ok && !j.error) { for (const k of Object.keys(total)) if (Array.isArray(total[k])) total[k].push(...(j[k] || [])); else total[k] += j[k] || 0; return j; }
    if (attempt >= 3) { total.warnings.push(`Пакет не принят: ${j.error || r.status}`); return j; }
  }
}
// ![подпись](img/файл) -> ![подпись](media:ID)
async function linkImages(md, dir, title) {
  if (!md) return md;
  const re = /!\[([^\]]*)\]\((img\/[^)\s]+)\)/g;
  const found = [...md.matchAll(re)];
  for (const m of found) {
    const id = await upload(join(dir, m[2]), { title: `${title}: ${basename(m[2])}` });
    md = md.replace(m[0], id ? `![${m[1]}](media:${id})` : `*[рисунок ${basename(m[2])} не загружен]*`);
  }
  return md;
}
async function prepQuestions(qs, dir) {
  for (const q of qs) if (q.image) { q.body = { ...q.body, image_media_id: await upload(join(dir, q.image)) }; delete q.image; }
  return qs;
}

// ---- документы
const docsDir = join(DIR, 'metro/documents');
const names = (await exists(docsDir)) ? (await readdir(docsDir)).sort() : [];
for (const name of names) {
  const d = join(docsDir, name);
  const doc = await readJson(join(d, 'document.json'), null);
  if (!doc) { console.warn(`Пропуск ${name}: нет document.json`); continue; }
  if (ONLY && !ONLY.includes(doc.code) && !ONLY.includes(name)) continue;
  const head = { ...doc };
  head.lecture = await linkImages(await readText(join(d, 'lecture.md')), d, doc.title);
  head.summary = await linkImages(await readText(join(d, 'summary.md')), d, doc.title);
  const orig = (await readdir(d)).find((f) => f.startsWith('original.'));
  if (orig) head.original_media_id = await upload(join(d, orig), { title: doc.title, filename: doc.original_filename || `${doc.code}${extname(orig)}` });
  await send({ documents: [{ ...head, questions: [] }] });
  const qs = await prepQuestions(await readJson(join(d, 'questions.json'), []), d);
  const slim = { code: doc.code, title: doc.title, topic: doc.topic, edition: doc.edition, status: doc.status, sort: doc.sort, source_note: doc.source_note, original_media_id: head.original_media_id };
  for (let i = 0; i < qs.length; i += CHUNK) await send({ documents: [{ ...slim, questions: qs.slice(i, i + CHUNK) }] });
  total.documents -= Math.ceil(qs.length / CHUNK); // считаем документ один раз
  await send({ prune: [{ code: doc.code, keys: qs.map((q, j) => q.key || `${doc.code}#${j + 1}`) }] });
  console.log(`✓ ${doc.code}: вопросов ${qs.length}`);
}
// ---- группы
const groups = await readJson(join(DIR, 'metro/groups.json'), []);
if (groups.length && !ONLY) await send({ groups });
// ---- билеты
if (!ONLY) {
  for (const t of await readJson(join(DIR, 'tickets/tickets.json'), [])) {
    const qs = t.questions || [];
    for (let i = 0; i < Math.max(qs.length, 1); i += CHUNK) await send({ tickets: [{ ...t, questions: qs.slice(i, i + CHUNK) }] });
    total.tickets -= Math.max(Math.ceil(qs.length / CHUNK), 1) - 1;
  }
  console.log('✓ билеты');
}
// ---- памятки
const memoDir = join(DIR, 'metro/memos');
if (!ONLY && (await exists(join(memoDir, 'memos.json')))) {
  const memos = await readJson(join(memoDir, 'memos.json'), []);
  for (const m of memos) if (m.image) { m.media_id = await upload(join(memoDir, m.image), { title: m.title }); delete m.image; }
  for (let i = 0; i < memos.length; i += 10) await send({ memos: memos.slice(i, i + 10) });
  console.log(`✓ памятки: ${memos.length}`);
}
// ---- видео: файлы остаются на публичном Яндекс Диске; воркер выдаёт прямую ссылку (scripts нигде не качают видео)
const vidDir = join(DIR, 'metro/videos');
if (!ONLY && (await exists(join(vidDir, 'videos.json')))) {
  const vids = await readJson(join(vidDir, 'videos.json'), []);
  const list = [];
  for (const v of vids) {
    const publicKey = (/^(https:\/\/disk\.yandex\.\w+\/d\/[^/]+)/.exec(v.external_url || '') || [])[1] || args.key;
    // .flv браузер не воспроизводит — такие видео остаются ссылкой «Открыть на Диске»
    const playable = publicKey && v.path && /\.mp4$/i.test(v.path) && !v.needs_transcode;
    let media_id = null;
    if (playable) { try { media_id = await pub.publishYadisk({ publicKey, path: v.path, title: v.title, size: v.size }); } catch (e) { total.warnings.push(`Видео ${v.title}: ${e.message}`); } }
    list.push({ title: v.title, topic: v.topic, equipment: v.equipment, external_url: v.external_url, doc_codes: v.doc_codes, media_id });
  }
  for (let i = 0; i < list.length; i += 10) await send({ videos: list.slice(i, i + 10) });
  console.log(`✓ видео: ${list.length} (с плеером: ${list.filter((v) => v.media_id).length}, только ссылка на Диск: ${list.filter((v) => !v.media_id).length})`);
}
// пакеты шли с ?nobump=1 (чтобы не тратить записи KV на каждый пакет) — один раз обновляем версию контента, и кэш на сервере сбрасывается
await fetch(`${API}/api/admin/cache/bump`, { method: 'POST', headers: auth }).catch(() => {});
console.log(JSON.stringify({ ...total, drafts: total.drafts.length, drafts_list: total.drafts.slice(0, 50) }, null, 2));
