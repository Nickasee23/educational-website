#!/usr/bin/env node
// Загрузка видео метро с публичного Яндекс.Диска в R2 через API воркера (multipart), по одному файлу.
//   IMPORT_LOGIN=... IMPORT_PASSWORD=... node scripts/upload-videos.mjs --api https://<воркер> [--dir content] [--only "часть названия"]
// Список — <dir>/metro/videos/videos.json (path на Диске, куда привязать). Результат — <dir>/metro/videos/uploaded.<host>.json
// (path → media_id); после загрузки запустите import-metro.mjs — видео в каталоге переключатся с ссылки на Диск на плеер.
// .flv перекодируется в .mp4 (нужен ffmpeg). Повторный запуск пропускает уже загруженные.
import { readFile, writeFile, stat, unlink, open } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') ? [...a, [x.slice(2), arr[i + 1]?.startsWith('--') || arr[i + 1] === undefined ? true : arr[i + 1]]] : a), []));
const API = String(args.api || 'http://localhost:8787').replace(/\/$/, '');
const DIR = args.dir || 'content';
const PUBLIC_KEY = args.key || 'https://disk.yandex.ru/d/ytXHZ7gN2zFk-g';
const PART = 50 * 1024 * 1024;
const login = process.env.IMPORT_LOGIN, password = process.env.IMPORT_PASSWORD;
if (!login || !password) { console.error('Укажите IMPORT_LOGIN и IMPORT_PASSWORD'); process.exit(1); }
const { token, error } = await (await fetch(`${API}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ login, password }) })).json();
if (!token) { console.error('Вход не удался:', error); process.exit(1); }
const auth = { Authorization: `Bearer ${token}` };
const call = async (path, opts = {}) => { const r = await fetch(API + path, { ...opts, headers: { ...auth, ...(opts.headers || {}) } }); const j = await r.json(); if (!r.ok || j.error) throw new Error(j.error || r.status); return j; };

const list = JSON.parse(await readFile(join(DIR, 'metro/videos/videos.json'), 'utf8'));
const outPath = join(DIR, `metro/videos/uploaded.${new URL(API).host}.json`);
const done = JSON.parse(await readFile(outPath, 'utf8').catch(() => '{}'));
for (const v of list) {
  if (done[v.path] || (args.only && !v.title.includes(args.only))) continue;
  const tmp = join(tmpdir(), 'video-src'), mp4 = join(tmpdir(), 'video.mp4');
  try {
    const href = (await (await fetch(`https://cloud-api.yandex.net/v1/disk/public/resources/download?public_key=${encodeURIComponent(PUBLIC_KEY)}&path=${encodeURIComponent(v.path)}`)).json()).href;
    if (!href) throw new Error('Диск не дал ссылку на скачивание');
    await pipeline(Readable.fromWeb((await fetch(href)).body), createWriteStream(tmp));
    let file = tmp;
    if (v.needs_transcode) { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-c:a', 'aac', '-movflags', '+faststart', mp4]); file = mp4; }
    const size = (await stat(file)).size;
    const filename = v.title.replace(/[\\/:*?"<>|]/g, '_') + '.mp4';
    const init = await call('/api/media/multipart/create', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ filename, mime: 'video/mp4', section: 'metro' }) });
    const fh = await open(file); const parts = [];
    for (let i = 0, n = 1; i < size; i += PART, n++) {
      const buf = Buffer.alloc(Math.min(PART, size - i)); await fh.read(buf, 0, buf.length, i);
      parts.push(await call(`/api/media/multipart/part?key=${encodeURIComponent(init.key)}&uploadId=${encodeURIComponent(init.uploadId)}&part=${n}`, { method: 'PUT', body: buf }));
    }
    await fh.close();
    const { media } = await call('/api/media/multipart/complete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...init, parts, title: v.title }) });
    done[v.path] = media.id; await writeFile(outPath, JSON.stringify(done, null, 1));
    console.log(`✓ ${v.title} (${(size / 2 ** 20).toFixed(0)} МБ) → media ${media.id}`);
  } catch (e) { console.warn(`✗ ${v.title}: ${e.message}`); }
  finally { await unlink(tmp).catch(() => {}); await unlink(mp4).catch(() => {}); }
}
console.log(`Загружено ${Object.keys(done).length} из ${list.length}. Теперь запустите import-metro.mjs, чтобы привязать видео.`);
