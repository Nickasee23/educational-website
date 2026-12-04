-- Восстановление пароля БЕЗ почты: человек оставляет запрос, главный администратор задаёт временный пароль.
-- Только добавление (безопасно для боевой БД): новый столбец, две новые таблицы и индексы. Существующие данные не меняются.

-- Сессии пользователя, выданные РАНЬШЕ этого момента, считаются недействительными (выход со всех устройств после сброса пароля).
ALTER TABLE users ADD COLUMN sessions_valid_after TEXT;

-- Запросы на сброс. Одна открытая заявка на учётную запись (частичный уникальный индекс).
CREATE TABLE IF NOT EXISTS password_reset_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  login TEXT NOT NULL,                                   -- логин на момент запроса (для списка)
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','done','dismissed')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  resolved_at TEXT,
  resolved_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_pwreq_one_open ON password_reset_requests(user_id) WHERE status = 'open';
CREATE INDEX IF NOT EXISTS idx_pwreq_status ON password_reset_requests(status, created_at);

-- Ограничение частоты публичной кнопки «Забыли пароль?» без записей в KV: хэш адреса + время попытки (хранится сутки).
CREATE TABLE IF NOT EXISTS reset_attempts (
  ip_hash TEXT NOT NULL,
  at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reset_attempts_ip ON reset_attempts(ip_hash, at);
CREATE INDEX IF NOT EXISTS idx_reset_attempts_at ON reset_attempts(at);
