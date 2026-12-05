-- Поиск инструкций (ТЗ «Личный кабинет», стр. 8): пункты лекций опубликованных документов + словарь для исправления опечаток.
-- Обычные таблицы (без FTS5): выгрузка D1 и резервные копии работают как прежде. Только добавление.
CREATE TABLE IF NOT EXISTS doc_passages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  doc_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'lecture',
  anchor TEXT, heading TEXT, path TEXT, clause TEXT, part INTEGER NOT NULL DEFAULT 0,
  body TEXT NOT NULL,
  norm TEXT NOT NULL,           -- нормализованные заголовки пункта + текст (регистр, ё→е, без разметки)
  hn TEXT NOT NULL DEFAULT ''   -- нормализованный заголовок
);
CREATE INDEX IF NOT EXISTS idx_doc_passages_doc ON doc_passages(doc_id);
CREATE TABLE IF NOT EXISTS doc_index_meta (
  doc_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'lecture',
  src_updated_at TEXT,          -- updated_at материала, по которому построен индекс
  indexed_at TEXT, attempted_at TEXT,
  passages INTEGER NOT NULL DEFAULT 0,
  vocab TEXT NOT NULL DEFAULT '', -- уникальные слова через пробел
  PRIMARY KEY (doc_id, kind)
);

-- Исходные фото и ведомости путей (ТЗ стр. 6–7): комплект фото + строки (вводятся/сверяются вручную), версии с публикацией.
-- Строки хранятся одним JSON на комплект — мало записей в D1; история версий сохраняется (status archived).
CREATE TABLE IF NOT EXISTS shift_sheets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  doc_type TEXT NOT NULL DEFAULT 'track_sheet' CHECK (doc_type IN ('track_sheet','explain','transitions','graph','other')),
  day_type TEXT CHECK (day_type IN ('weekday','weekend')),
  track TEXT,
  station TEXT,
  period_from TEXT, period_to TEXT,
  media_ids TEXT NOT NULL DEFAULT '[]',
  rows TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  version INTEGER NOT NULL DEFAULT 1,
  prev_id INTEGER,
  checksum TEXT,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  published_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_shift_sheets_status ON shift_sheets(status, doc_type, day_type);
