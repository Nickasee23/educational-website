import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// Политика безопасности страницы (CSP) добавляется только в БОЕВУЮ сборку: в режиме разработки Vite сам вставляет
// встроенные скрипты, и политика мешала бы им. Скрипты разрешены только свои ('self'); стили, картинки, видео и
// запросы к API оставлены широкими (https:), потому что адрес API задаётся в config.js, а видео/картинки приходят
// с внешних адресов. Если что-то сломается — удалите плагин cspMeta ниже, остальное сайт не затрагивает.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https: http://localhost:* http://127.0.0.1:*",
  "frame-src 'self' https:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');
const cspMeta = {
  name: 'csp-meta',
  apply: 'build',
  transformIndexHtml: (html) => html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
};

// base './' — сайт работает из подпапки GitHub Pages (/educational-website/)
export default defineConfig({ plugins: [preact(), cspMeta], base: './', build: { outDir: 'dist', sourcemap: false } });
