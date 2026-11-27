-- Учебный центр: базовая схема. Все даты хранятся в UTC (ISO 8601), отображаются по Asia/Yekaterinburg.
PRAGMA foreign_keys = ON;

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  login TEXT NOT NULL UNIQUE,            -- уникальный логин (может совпадать с телефоном)
  phone TEXT UNIQUE,                     -- нормализованный +7XXXXXXXXXX, тоже годится для входа
  email TEXT UNIQUE,                     -- для восстановления пароля
  full_name TEXT NOT NULL,
  birth_date TEXT,
  password_hash TEXT NOT NULL,
  is_owner INTEGER NOT NULL DEFAULT 0,   -- главный администратор: доступ везде
  active INTEGER NOT NULL DEFAULT 1,
  account_expires_at TEXT,               -- срок аккаунта
  must_change_password INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Роли принадлежат разделу: metro | football | admin
CREATE TABLE roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  section TEXT NOT NULL CHECK (section IN ('metro','football','admin')),
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  system INTEGER NOT NULL DEFAULT 0,
  UNIQUE(section, code)
);

-- Права роли. perm — строка вида 'metro.view', 'metro.edit', 'review', 'reports.export' ...
CREATE TABLE role_permissions (
  role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  perm TEXT NOT NULL,
  PRIMARY KEY (role_id, perm)
);

-- Роль пользователя = доступ к разделу (со сроком доступа к разделу)
CREATE TABLE user_roles (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  expires_at TEXT,
  PRIMARY KEY (user_id, role_id)
);

-- ===== Медиа (R2) =====
CREATE TABLE media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  r2_key TEXT NOT NULL UNIQUE,
  filename TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL DEFAULT 0,
  kind TEXT NOT NULL DEFAULT 'file',     -- image | video | pdf | file
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('public','private')),
  section TEXT,                          -- metro | football | design | NULL
  title TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- ===== Настройки и оформление =====
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL                    -- JSON
);

-- ===== Метро: документы =====
CREATE TABLE documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,             -- обозначение: ИФИ, ИДП, Э1Е22Т ...
  title TEXT NOT NULL,
  topic TEXT,
  edition TEXT,                          -- редакция / дата утверждения
  original_media_id INTEGER REFERENCES media(id),
  source_note TEXT,                      -- происхождение, нечитаемые страницы и т.п.
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','unpublished')),
  sort INTEGER NOT NULL DEFAULT 0,
  needs_review_note TEXT,                -- что пересмотреть после новой редакции
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Лекция / конспект к документу
CREATE TABLE doc_materials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  document_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('lecture','summary')),
  content TEXT NOT NULL DEFAULT '',      -- Markdown
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','unpublished')),
  ai_generated INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(document_id, kind)
);

-- Ограничение доступа к документу по ролям (если строк нет — документ доступен всем ролям метро)
CREATE TABLE doc_role_access (
  document_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  PRIMARY KEY (document_id, role_id)
);

-- Группы документов для групповых тестов (ПТЭ+ИСИ+ИДП; Э1–Э4 ...)
CREATE TABLE doc_groups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  doc_ids TEXT NOT NULL DEFAULT '[]'     -- JSON массив id
);

-- Экзаменационные билеты
CREATE TABLE tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number INTEGER NOT NULL UNIQUE,
  title TEXT NOT NULL,
  note TEXT,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published','unpublished'))
);

-- Видеотека (метро и футбол)
CREATE TABLE videos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  section TEXT NOT NULL CHECK (section IN ('metro','football')),
  title TEXT NOT NULL,
  topic TEXT,
  equipment TEXT,
  media_id INTEGER REFERENCES media(id),
  external_url TEXT,                     -- Яндекс.Диск / YouTube / VK и т.п.
  doc_ids TEXT NOT NULL DEFAULT '[]',
  match_id INTEGER,                      -- для футбола (NULL = для всех матчей)
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published','unpublished')),
  is_sample INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Памятки (JPEG для телефона)
CREATE TABLE memos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  equipment TEXT,
  text TEXT,
  media_id INTEGER REFERENCES media(id),
  doc_id INTEGER REFERENCES documents(id) ON DELETE SET NULL,
  source_ref TEXT,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published','unpublished'))
);

-- ===== Футбол =====
CREATE TABLE matches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  teams TEXT,
  starts_at TEXT NOT NULL,
  venue TEXT,
  hero_media_id INTEGER REFERENCES media(id),
  is_sample INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE positions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL UNIQUE,
  sort INTEGER NOT NULL DEFAULT 0
);

-- Назначение = пользователь + роль + матч + позиция + срок
CREATE TABLE assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  position_id INTEGER NOT NULL REFERENCES positions(id),
  role TEXT NOT NULL CHECK (role IN ('volunteer','teamlead','supervisor','manager','admin')),
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  UNIQUE(user_id, match_id, position_id)
);

-- Публикации «Информация»
CREATE TABLE announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id INTEGER REFERENCES matches(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  all_positions INTEGER NOT NULL DEFAULT 0,
  media_ids TEXT NOT NULL DEFAULT '[]',
  links TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','unpublished')),
  is_sample INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE announcement_positions (
  announcement_id INTEGER NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
  position_id INTEGER NOT NULL REFERENCES positions(id) ON DELETE CASCADE,
  PRIMARY KEY (announcement_id, position_id)
);

CREATE TABLE lessons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id INTEGER REFERENCES matches(id) ON DELETE CASCADE, -- NULL = для всех матчей
  title TEXT NOT NULL,
  goal TEXT,
  body TEXT NOT NULL DEFAULT '',
  video_id INTEGER REFERENCES videos(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published','unpublished')),
  is_sample INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE faq (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id INTEGER REFERENCES matches(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  is_sample INTEGER NOT NULL DEFAULT 0
);

-- ===== Конструктор вопросов (общий) =====
CREATE TABLE questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  section TEXT NOT NULL CHECK (section IN ('metro','football')),
  document_id INTEGER REFERENCES documents(id) ON DELETE SET NULL,
  ticket_id INTEGER REFERENCES tickets(id) ON DELETE SET NULL,
  topic TEXT,
  difficulty TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy','medium','hard')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','unpublished')),
  current_version_id INTEGER,
  is_sample INTEGER NOT NULL DEFAULT 0,
  ai_generated INTEGER NOT NULL DEFAULT 0,
  ext_key TEXT UNIQUE,                   -- ключ из файла импорта (повторный импорт обновляет, а не дублирует)
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_questions_doc ON questions(document_id);
CREATE INDEX idx_questions_ticket ON questions(ticket_id);

-- Неизменяемые версии вопроса: смена ключа создаёт новую версию, старые попытки ссылаются на старую
CREATE TABLE question_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  type TEXT NOT NULL,
  body TEXT NOT NULL,                    -- JSON (см. worker/src/grading.js)
  max_points REAL NOT NULL DEFAULT 1,
  source_ref TEXT,                       -- документ, часть, пункт / заголовок и страница
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(question_id, version)
);

-- ===== Тесты =====
-- kind: metro_doc | metro_group | metro_all | metro_custom | ticket | football
CREATE TABLE tests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  section TEXT NOT NULL CHECK (section IN ('metro','football')),
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  config TEXT NOT NULL DEFAULT '{}',     -- JSON: doc_ids, ticket_id, count, pass_pct, difficulty, level, match_id, position_ids, opens_at, closes_at, manual
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','unpublished','closed')),
  is_sample INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  test_id INTEGER REFERENCES tests(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  section TEXT NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  match_id INTEGER,
  position_id INTEGER,
  pass_pct REAL NOT NULL DEFAULT 70,
  deadline_at TEXT,                      -- для футбольных тестов с окном
  started_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  submitted_at TEXT,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','pending_review','graded')),
  score REAL,
  max_score REAL,
  mode TEXT                              -- exam | check | practice
);
CREATE INDEX idx_attempts_user ON attempts(user_id);
CREATE INDEX idx_attempts_test ON attempts(test_id);

CREATE TABLE attempt_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  attempt_id INTEGER NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  idx INTEGER NOT NULL,
  question_version_id INTEGER NOT NULL REFERENCES question_versions(id),
  max_points REAL NOT NULL,
  answer TEXT,                           -- JSON
  auto_points REAL,
  manual_points REAL,
  needs_review INTEGER NOT NULL DEFAULT 0,
  reviewed_by INTEGER REFERENCES users(id),
  review_comment TEXT,
  skipped INTEGER NOT NULL DEFAULT 0,
  UNIQUE(attempt_id, idx)
);

CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  action TEXT NOT NULL,
  details TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
