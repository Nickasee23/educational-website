-- Доработка по замечаниям (28.11.2026): личный кабинет, темы и связи, обложки видео, памятки-ситуации,
-- многоадресные публикации футбола, версия теста, общий бюджет времени попытки.

-- Личный кабинет: поля, которые человек заполняет сам (роли, логин и права здесь не меняются)
ALTER TABLE users ADD COLUMN first_name TEXT;        -- как обращаться (для приветствия)
ALTER TABLE users ADD COLUMN position TEXT;          -- кто вы: должность или роль (машинист, волонтёр…)
ALTER TABLE users ADD COLUMN org TEXT;               -- подразделение / организация
ALTER TABLE users ADD COLUMN city TEXT;
ALTER TABLE users ADD COLUMN about TEXT;
ALTER TABLE users ADD COLUMN avatar_media_id INTEGER;

-- Темы и подтемы (папки) каталога; к теме можно привязать любой материал
CREATE TABLE topics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  section TEXT NOT NULL DEFAULT 'metro' CHECK (section IN ('metro','football')),
  parent_id INTEGER REFERENCES topics(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  missing_sources TEXT,                -- каких исходников не хватает (для тем без вопросов)
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_topics_parent ON topics(section, parent_id, sort);
CREATE TABLE topic_items (
  topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('document','video','memo','ticket','question','lesson')),
  item_id INTEGER NOT NULL,
  PRIMARY KEY (topic_id, kind, item_id)
);
CREATE INDEX idx_topic_items_item ON topic_items(kind, item_id);

-- Ручные связи между материалами (редактор видит обе стороны и может удалить)
CREATE TABLE relations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  a_kind TEXT NOT NULL, a_id INTEGER NOT NULL,
  b_kind TEXT NOT NULL, b_id INTEGER NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (a_kind, a_id, b_kind, b_id)
);
CREATE INDEX idx_rel_a ON relations(a_kind, a_id);
CREATE INDEX idx_rel_b ON relations(b_kind, b_id);

-- Документы: оборудование / серия вагона для фильтров
ALTER TABLE documents ADD COLUMN equipment TEXT;

-- Видео: обложка, описание, подтема
ALTER TABLE videos ADD COLUMN cover_media_id INTEGER;
ALTER TABLE videos ADD COLUMN description TEXT;
ALTER TABLE videos ADD COLUMN subtopic TEXT;

-- Памятки-ситуации: глава, пункт, редакция, тема, признак
ALTER TABLE memos ADD COLUMN chapter TEXT;
ALTER TABLE memos ADD COLUMN topic TEXT;
ALTER TABLE memos ADD COLUMN sign TEXT;
ALTER TABLE memos ADD COLUMN edition TEXT;
ALTER TABLE memos ADD COLUMN sort INTEGER NOT NULL DEFAULT 0;
ALTER TABLE memos ADD COLUMN updated_at TEXT;

-- Футбол: аудитория публикации — пары «матч × позиция» (position_id = 0 — все позиции матча)
CREATE TABLE fb_audience (
  kind TEXT NOT NULL CHECK (kind IN ('announcement','lesson','video')),
  item_id INTEGER NOT NULL,
  match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  position_id INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (kind, item_id, match_id, position_id)
);
CREATE INDEX idx_fb_aud_match ON fb_audience(match_id, position_id, kind);
-- перенос прежних привязок
INSERT OR IGNORE INTO fb_audience (kind, item_id, match_id, position_id)
  SELECT 'announcement', a.id, a.match_id, 0 FROM announcements a WHERE a.match_id IS NOT NULL AND a.all_positions=1;
INSERT OR IGNORE INTO fb_audience (kind, item_id, match_id, position_id)
  SELECT 'announcement', a.id, a.match_id, ap.position_id FROM announcements a JOIN announcement_positions ap ON ap.announcement_id=a.id WHERE a.match_id IS NOT NULL AND a.all_positions=0;
INSERT OR IGNORE INTO fb_audience (kind, item_id, match_id, position_id)
  SELECT 'lesson', l.id, l.match_id, 0 FROM lessons l WHERE l.match_id IS NOT NULL;
INSERT OR IGNORE INTO fb_audience (kind, item_id, match_id, position_id)
  SELECT 'lesson', l.id, m.id, 0 FROM lessons l, matches m WHERE l.match_id IS NULL;
INSERT OR IGNORE INTO fb_audience (kind, item_id, match_id, position_id)
  SELECT 'video', v.id, v.match_id, 0 FROM videos v WHERE v.section='football' AND v.match_id IS NOT NULL;
INSERT OR IGNORE INTO fb_audience (kind, item_id, match_id, position_id)
  SELECT 'video', v.id, m.id, 0 FROM videos v, matches m WHERE v.section='football' AND v.match_id IS NULL;

-- Урок: вложения и обновление
ALTER TABLE lessons ADD COLUMN media_ids TEXT NOT NULL DEFAULT '[]';
ALTER TABLE lessons ADD COLUMN updated_at TEXT;
ALTER TABLE announcements ADD COLUMN updated_at TEXT;

-- Версия теста (растёт при изменении настроек) и бюджет времени попытки
ALTER TABLE tests ADD COLUMN version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE attempts ADD COLUMN test_version INTEGER;
ALTER TABLE attempts ADD COLUMN time_limit_sec INTEGER;

