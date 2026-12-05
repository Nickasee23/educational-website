-- ТЗ-2 (стр. 11): версии расписания движения и назначение типа дня на даты. Только добавление.
CREATE TABLE IF NOT EXISTS schedule_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  source TEXT,
  period_from TEXT NOT NULL,              -- YYYY-MM-DD
  period_to TEXT,                         -- включительно, NULL = без срока
  tz TEXT NOT NULL DEFAULT 'Asia/Yekaterinburg',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  checked_at TEXT,                        -- время сверки
  data TEXT NOT NULL,                     -- компактные дневные наборы (секунды от полуночи операционных суток)
  report TEXT,                            -- отчёт сверки
  checksum TEXT NOT NULL UNIQUE,          -- повторный импорт тех же данных не создаёт дубликат
  author_id INTEGER,
  created_at TEXT,
  published_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_schedule_versions_pub ON schedule_versions(status, period_from);
CREATE TABLE IF NOT EXISTS schedule_day_types (
  date TEXT PRIMARY KEY,
  day_type TEXT NOT NULL CHECK (day_type IN ('weekday','weekend')),
  note TEXT,
  author_id INTEGER,
  created_at TEXT
);
