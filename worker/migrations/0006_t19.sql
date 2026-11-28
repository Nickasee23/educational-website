-- t19: «Повторение дня» (карточки, вопросы к ним, личная история повторения отдельно от экзаменов),
-- стабильный ключ памяток для выкладки «только изменений». Праздничные темы хранятся в settings (ключ holidays),
-- базовое оформление (ключ site) не трогается — после праздника сайт возвращается к нему автоматически.

ALTER TABLE memos ADD COLUMN ext_key TEXT;
CREATE UNIQUE INDEX idx_memos_ext ON memos(ext_key);

CREATE TABLE review_cards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  topic TEXT,                              -- тема (показывается до открытия)
  format TEXT NOT NULL DEFAULT 'text' CHECK (format IN ('text','photo','video')),
  body TEXT,                               -- несколько предложений (Markdown)
  conditions TEXT,                         -- условия, без которых меняется смысл фрагмента
  media_id INTEGER REFERENCES media(id) ON DELETE SET NULL,  -- фото, загруженное вручную
  image_url TEXT,                          -- иллюстрация, извлечённая из лекции
  caption TEXT,                            -- подпись к фото/видео
  video_id INTEGER REFERENCES videos(id) ON DELETE SET NULL,
  duration_sec INTEGER,                    -- длительность видео
  read_min INTEGER NOT NULL DEFAULT 2,     -- примерное время изучения, мин
  source_kind TEXT CHECK (source_kind IN ('document','lecture','memo','video')),
  source_id INTEGER,
  doc_id INTEGER REFERENCES documents(id) ON DELETE SET NULL,  -- исходный документ
  doc_edition TEXT,                        -- редакция документа, по которой сделана карточка
  source_ref TEXT,                         -- пункт или страница
  link TEXT,                               -- ссылка на полный материал (маршрут сайта)
  roles TEXT NOT NULL DEFAULT '[]',        -- коды ролей; [] — роли из настройки «Повторение»
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','review','unpublished')),
  review_note TEXT,                        -- причина сверки (новая редакция источника и т. п.)
  ai_generated INTEGER NOT NULL DEFAULT 0,
  ext_key TEXT UNIQUE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT
);
CREATE INDEX idx_review_cards_status ON review_cards(status);
CREATE INDEX idx_review_cards_doc ON review_cards(doc_id);

CREATE TABLE review_card_questions (
  card_id INTEGER NOT NULL REFERENCES review_cards(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  sort INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (card_id, question_id)
);

-- Личная история повторения: одна строка на пользователя и период (день или неделя по Екатеринбургу).
-- Экзаменационные попытки (attempts) не затрагиваются. Мини-тест хранится здесь же: состав, ответы, итог.
CREATE TABLE review_log (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  period TEXT NOT NULL,                    -- 'D2026-11-28' или 'W2026-11-23' (понедельник)
  card_id INTEGER NOT NULL,
  assigned_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  viewed_at TEXT,
  question_ids TEXT,                       -- состав мини-теста (фиксируется на попытку)
  started_at TEXT,
  deadline_at TEXT,
  answers TEXT,
  score REAL,
  max_score REAL,
  finished_at TEXT,
  PRIMARY KEY (user_id, period)
);
CREATE INDEX idx_review_log_user_card ON review_log(user_id, card_id);
