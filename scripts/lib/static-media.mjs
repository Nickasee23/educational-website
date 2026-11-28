// Публикация файлов как статики сайта (без R2): файл копируется в web/public/static/<раздел>/<хэш>.<расш>,
// попадает в сборку GitHub Pages, а в медиатеке воркера регистрируется запись storage_key = static:static/<раздел>/<файл>.
// Крупные фото (> 1,5 МБ) ужимаются до 2560 px по длинной стороне (нужен ImageMagick: magick/convert).
import { readFile, writeFile, mkdir, stat, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join, extname, basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const WEB_PUBLIC = join(dirname(fileURLToPath(import.meta.url)), '../../web/public');
export const MIME = { '.pdf': 'application/pdf', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.doc': 'application/msword', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
const MAX_FILE = 95 * 1024 * 1024; // лимит GitHub — 100 МБ на файл

function magick(args) {
  for (const bin of ['magick', 'convert']) { try { execFileSync(bin, args, { stdio: 'pipe' }); return true; } catch {} }
  return false;
}

export function staticPublisher({ api, auth }) {
  async function register(body) {
    for (let attempt = 1; ; attempt++) {
      try {
        const r = await fetch(`${api}/api/media/register?nobump=1`, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const j = await r.json();
        if (!j.media) throw new Error(j.error || r.status);
        return j.media;
      } catch (e) { if (attempt >= 3) throw e; }
    }
  }
  // Возвращает id записи медиатеки или null
  async function publish(path, { section = 'metro', title, filename, visibility } = {}) {
    let ext = extname(path).toLowerCase();
    let buf = await readFile(path);
    if (/^\.(jpe?g|png)$/.test(ext) && buf.length > 1.5 * 2 ** 20) {
      const tmp = `/tmp/static-media-${process.pid}.jpg`;
      if (magick([path, '-auto-orient', '-resize', '2560x2560>', '-strip', '-quality', '84', tmp])) { const b = await readFile(tmp); if (b.length < buf.length) { buf = b; ext = '.jpg'; } }
    }
    if (buf.length > MAX_FILE) { console.warn(`Пропуск ${path}: ${(buf.length / 2 ** 20).toFixed(0)} МБ — больше лимита GitHub; оставьте ссылку на Диск`); return null; }
    const hash = createHash('sha256').update(buf).digest('hex').slice(0, 16);
    const rel = `static/${section}/${hash}${ext}`;
    const out = join(WEB_PUBLIC, rel);
    if (!(await stat(out).catch(() => null))) { await mkdir(dirname(out), { recursive: true }); await writeFile(out, buf); }
    const fname = filename || basename(path);
    const m = await register({ storage_key: `static:${rel}`, filename: ext === extname(fname).toLowerCase() ? fname : fname.replace(/\.[^.]+$/, '') + ext, mime: MIME[ext] || 'application/octet-stream', size: buf.length, section, title: title || fname, visibility });
    return m.id;
  }
  // Видео на публичном Диске: storage_key = yadisk:<публичная ссылка>#<путь>
  async function publishYadisk({ publicKey, path, title, size, section = 'metro', mime = 'video/mp4' }) {
    const m = await register({ storage_key: `yadisk:${publicKey}#${path}`, filename: basename(path), mime, size, section, title });
    return m.id;
  }
  return { publish, publishYadisk, register };
}
