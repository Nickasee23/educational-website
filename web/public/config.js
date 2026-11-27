// Адрес API (Cloudflare Worker). Меняется без пересборки сайта.
// В GitHub Actions этот файл перезаписывается значением переменной репозитория API_BASE.
window.APP_CONFIG = { apiBase: 'http://localhost:8787' };
