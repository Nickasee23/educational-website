-- Счётчик обращений к ИИ-подсказке по расчётному листку (лимит в сутки на пользователя). Только добавление.
CREATE TABLE IF NOT EXISTS ai_hint_usage (user_id INTEGER NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, day));
