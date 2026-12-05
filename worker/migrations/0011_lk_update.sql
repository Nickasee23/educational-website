-- «Личный кабинет» (ТЗ 05.12.2026). Только добавление: новые таблицы, столбцы и индексы. Существующие данные не меняются.

-- Заявки на восстановление доступа по логину ИЛИ телефону. Видны главному администратору, даже если учётная запись не найдена.
-- Повторная заявка с тем же идентификатором, пока первая открыта, не создаётся (уникальный индекс).
CREATE TABLE IF NOT EXISTS access_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  identifier TEXT NOT NULL,                 -- что ввёл человек (обрезано до 200 символов)
  ident_norm TEXT NOT NULL,                 -- телефон в виде +7…, иначе логин в нижнем регистре
  kind TEXT NOT NULL DEFAULT 'login' CHECK (kind IN ('login','phone')),
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,  -- совпавшая учётная запись (если найдена)
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','done','dismissed')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  resolved_at TEXT,
  resolved_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_accreq_open ON access_requests(ident_norm) WHERE status = 'open';
CREATE INDEX IF NOT EXISTS idx_accreq_status ON access_requests(status, created_at);

-- «Часы в табель»: ручное значение у каждой смены справочника (десятичная строка «3.6»; NULL — не задано, «0» — ноль)
ALTER TABLE shift_templates ADD COLUMN tabel_hours TEXT;
-- Подтверждённый признак разрывной работы (доплата 161/162): 1 — да, 0 — нет, NULL — по прежней категории «Разделённая»
ALTER TABLE shift_templates ADD COLUMN split_work INTEGER;

-- Переходы «ночная → утренняя на следующий календарный день» (утверждённая таблица переходов)
CREATE TABLE IF NOT EXISTS shift_transitions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  night_code TEXT NOT NULL,                 -- номер ночной смены как текст (ведущие нули сохраняются)
  morning_code TEXT NOT NULL,               -- номер утренней смены следующего дня
  days TEXT NOT NULL DEFAULT '["any"]',     -- применимость по дню НОЧНОЙ смены: any | weekday | weekend | mon..sun | fri …
  next_days TEXT NOT NULL DEFAULT '["any"]',-- тип дня УТРА (следующей даты): any | weekday | weekend …
  valid_from TEXT, valid_to TEXT,
  status TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('approved','draft','ended')),
  source TEXT, note TEXT,
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_shift_trans_night ON shift_transitions(night_code);

-- Производственные календари РФ по годам (кэш проверенных версий; расчёт хранит версию, по которой закрыт)
CREATE TABLE IF NOT EXISTS work_calendars (
  year INTEGER NOT NULL,
  version INTEGER NOT NULL,
  data TEXT NOT NULL,                       -- {months:[{m, norm, days_work, short}], quarters, year_total, holidays, short_days, transfers}
  source TEXT,                              -- адрес источника
  fetched_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','draft')),
  checksum TEXT,
  PRIMARY KEY (year, version)
);
