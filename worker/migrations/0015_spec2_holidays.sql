-- ТЗ-2 (стр. 4): ручные отметки праздника главного администратора поверх импортированного календаря.
-- Только добавление таблиц; существующие данные не меняются.
CREATE TABLE IF NOT EXISTS holiday_overrides (
  date TEXT PRIMARY KEY,                  -- YYYY-MM-DD
  is_holiday INTEGER NOT NULL,            -- 1 = праздник, 0 = снять праздник источника
  name TEXT,
  reason TEXT,
  author_id INTEGER,
  author_name TEXT,
  created_at TEXT
);
CREATE TABLE IF NOT EXISTS holiday_override_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  action TEXT NOT NULL,                   -- set | unset | remove
  is_holiday INTEGER,
  name TEXT,
  reason TEXT,
  author_id INTEGER,
  author_name TEXT,
  at TEXT
);
