-- t22: конструктор разделов, смены и зарплата, разъяснения смен, изменения инструкций, сообщения о неточностях,
-- повтор ошибок, футбол (постоянные назначения, справочник позиции, готовность, заметки, лояльность, прогноз), версии настроек.
-- Только новые таблицы/столбцы и индексы на пустых таблицах — на существующих данных почти ничего не переписывается.

-- Версии настроек: «восстановить предыдущую версию»
CREATE TABLE settings_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  saved_by INTEGER,
  saved_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_settings_hist ON settings_history(key, id);

-- Личное оформление пользователя (тема, размер текста, декор)
ALTER TABLE users ADD COLUMN prefs TEXT;

-- ===== Конструктор разделов =====
CREATE TABLE site_nodes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  parent TEXT NOT NULL DEFAULT 'root',     -- 'root' | 'metro' | 'football' | 'admin' | 'n<id>'
  title TEXT NOT NULL,
  description TEXT,
  labels TEXT NOT NULL DEFAULT '[]',       -- [{text, node_id}]
  icon TEXT, icon_color TEXT, image_media_id INTEGER, accent TEXT,
  kind TEXT NOT NULL DEFAULT 'menu',       -- menu | page
  blocks TEXT NOT NULL DEFAULT '[]',       -- [{id,type:text|files|lessons|videos|memos|tests|links|menu, title, visible, ...}]
  roles TEXT NOT NULL DEFAULT '[]',        -- коды ролей «section:code»; пусто = только явные пользователи
  user_ids TEXT NOT NULL DEFAULT '[]',
  sort INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','hidden','archived')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT
);
CREATE INDEX idx_nodes_parent ON site_nodes(parent, sort);

-- ===== Метро: справочник смен =====
CREATE TABLE shift_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL,                      -- как текст: пробелы и ведущие нули сохраняются
  name TEXT,
  category TEXT NOT NULL DEFAULT 'day',    -- day | evening | night | cross | split
  days TEXT NOT NULL DEFAULT '["any"]',    -- any | weekday | weekend | holiday | mon..sun | fri | pair:fri-sat ...
  segments TEXT NOT NULL DEFAULT '[]',     -- [{start:'HH:MM', end:'HH:MM'}] (конец < начала = следующий день)
  breaks TEXT NOT NULL DEFAULT '[]',       -- [{start,end,type,paid}]
  extra TEXT NOT NULL DEFAULT '[]',        -- документированные поправки [{min, reason, start?, end?}]
  norm_paid_min INTEGER,                   -- нормативная оплачиваемая длительность, мин
  valid_from TEXT, valid_to TEXT,
  basis TEXT,                              -- основание (документ)
  version INTEGER NOT NULL DEFAULT 1,
  prev_id INTEGER,                         -- предыдущая редакция
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published','ended')),
  is_sample INTEGER NOT NULL DEFAULT 0,
  note TEXT,
  updated_at TEXT
);
CREATE INDEX idx_shift_code ON shift_templates(code);

-- Личный календарь машиниста (смены хранят копию интервалов на момент ввода)
CREATE TABLE shift_entries (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date TEXT NOT NULL,                      -- YYYY-MM-DD (Екатеринбург), дата начала смены
  kind TEXT NOT NULL DEFAULT 'shift' CHECK (kind IN ('shift','dayoff')),
  template_id INTEGER,
  data TEXT NOT NULL DEFAULT '{}',         -- {code, version, segments, breaks, extra, changed:{start,end,breaks}}
  updated_at TEXT,
  PRIMARY KEY (user_id, date)
);

-- Разъяснения смен (подробный план рабочего дня)
CREATE TABLE shift_explanations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL,
  template_id INTEGER,
  variant TEXT,                            -- вариант графика / дни
  valid_from TEXT, valid_to TEXT,
  title TEXT, text TEXT,
  ops TEXT NOT NULL DEFAULT '[]',          -- [{id,type,label,start,end,from,to,path_in,path_out,note,group,unclear}]
  meta TEXT NOT NULL DEFAULT '{}',         -- {printed_end, printed_total, notes, source}
  photo_media_id INTEGER,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','unpublished','unclear')),
  is_sample INTEGER NOT NULL DEFAULT 0,
  ext_key TEXT UNIQUE,
  updated_at TEXT
);
CREATE INDEX idx_shift_expl_code ON shift_explanations(code);

-- Пары разделённого рабочего дня (таблицы переходов; демонстрационные — is_sample)
CREATE TABLE shift_pairs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  days TEXT NOT NULL,                      -- 'fri-sat' | 'sat-sun' | 'sun-mon' ...
  code1 TEXT NOT NULL, start1 TEXT, end1 TEXT, place1 TEXT, hours1 TEXT,
  gap TEXT,
  code2 TEXT NOT NULL, start2 TEXT, end2 TEXT, place2 TEXT, hours2 TEXT,
  total TEXT,
  status TEXT NOT NULL DEFAULT 'published',  -- published | unclear
  is_sample INTEGER NOT NULL DEFAULT 0,
  ext_key TEXT UNIQUE
);

-- Зарплата: личные исходные данные и сверка с расчётным листком (видит сам человек и уполномоченные роли)
CREATE TABLE pay_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data TEXT NOT NULL DEFAULT '{}',         -- {salary, tariff, rate_mode, norm_hours, seniority_start, periods, bases, params}
  updated_at TEXT
);
CREATE TABLE payslips (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  month TEXT NOT NULL,                     -- YYYY-MM
  lines TEXT NOT NULL DEFAULT '{}',        -- {rule_code: amount}
  updated_at TEXT,
  PRIMARY KEY (user_id, month)
);

-- ===== Метро: изменения инструкций =====
CREATE TABLE doc_changes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  doc_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  edition TEXT,
  clause TEXT NOT NULL,
  old_text TEXT, new_text TEXT,
  effective_date TEXT,
  old_page TEXT, new_page TEXT, link TEXT,
  question_id INTEGER,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
  created_by INTEGER,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_doc_changes_doc ON doc_changes(doc_id, status);

-- Повтор ошибок: отдельные результаты (не меняют исходную попытку)
CREATE TABLE mistake_retries (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  origin_qid INTEGER NOT NULL,             -- вопрос, в котором была ошибка
  retry_qid INTEGER,
  ok INTEGER,
  answer TEXT,
  at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id, origin_qid)
);

-- Сообщения о неточностях (все разделы)
CREATE TABLE feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  kind TEXT NOT NULL,                      -- question | lecture | map | memo | shift | handbook | node | other
  ref TEXT,                                -- id материала / строки
  version TEXT,
  page TEXT,                               -- адрес страницы (#/...)
  context TEXT,
  text TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','work','done','rejected')),
  resolution TEXT, resolved_by INTEGER, resolved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_feedback_status ON feedback(status, id);

-- ===== Футбол =====
ALTER TABLE matches ADD COLUMN status TEXT NOT NULL DEFAULT 'published';
ALTER TABLE matches ADD COLUMN meta TEXT NOT NULL DEFAULT '{}';   -- {home, away, opponent, season, tournament, cup, ext_event_id, gather_at, gather_place, gather_photo, map_media_id, map_version, accent, logo, icon, tiles, lat, lon, weather_hidden, source_match_id, links}
ALTER TABLE assignments ADD COLUMN mode TEXT NOT NULL DEFAULT 'add';   -- add | replace (временное на матч)

-- Постоянные назначения (роль + позиция, без матча)
CREATE TABLE fb_perm (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  position_id INTEGER NOT NULL REFERENCES positions(id),
  starts_on TEXT NOT NULL, ends_on TEXT,
  contact TEXT,                            -- разрешённый канал связи (для карточки «Ваша команда»)
  created_by INTEGER, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_fb_perm_user ON fb_perm(user_id);
ALTER TABLE assignments ADD COLUMN contact TEXT;

-- Справочник позиции: скрипты, фото, карты, правила, обучение, FAQ, свои вкладки
CREATE TABLE fb_handbook (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tab TEXT NOT NULL,                       -- scripts | photos | maps | rules | learn | faq | <свой ключ>
  folder TEXT,
  position_id INTEGER,                     -- NULL = все позиции
  match_id INTEGER,                        -- NULL = на весь сезон; иначе дополнение/замена на одну игру
  replaces_id INTEGER,                     -- замена общего материала на этой игре
  title TEXT NOT NULL,
  situation TEXT,
  body TEXT,                               -- готовый текст (копируется) / страница
  comment TEXT,                            -- внутренний комментарий (не копируется)
  media_ids TEXT NOT NULL DEFAULT '[]',
  variants TEXT NOT NULL DEFAULT '[]',     -- [{title, body}] / [{media_id, caption}]
  roles TEXT NOT NULL DEFAULT '[]',        -- аудитория: volunteer|teamlead|supervisor|manager; пусто = организаторы
  version INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published','unpublished')),
  created_by INTEGER,
  updated_at TEXT
);
CREATE INDEX idx_fb_hb ON fb_handbook(position_id, match_id, tab);

-- Готовность позиции: открытие схемы и подтверждение сбора
CREATE TABLE fb_ready (
  match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  map_seen_at TEXT, map_version INTEGER,
  gather_ok_at TEXT, gather_version INTEGER,
  PRIMARY KEY (match_id, user_id)
);

-- Заметки «Что учесть на следующем матче»
CREATE TABLE fb_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  position_id INTEGER,
  author_id INTEGER,
  worked TEXT, confusion TEXT, change TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','work','done')),
  resolution TEXT, resolved_by INTEGER, resolved_at TEXT,
  thread TEXT NOT NULL DEFAULT '[]',       -- внутреннее обсуждение организаторов [{by, at, text}]
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_fb_notes_pos ON fb_notes(position_id, status);

-- Лояльность: ручные отметки посещения (по умолчанию — из назначений) и баллы
CREATE TABLE loyalty_marks (
  match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  value INTEGER NOT NULL,                  -- 0 | 1
  reason TEXT, by_user INTEGER, at TEXT,
  PRIMARY KEY (match_id, user_id)
);
CREATE TABLE loyalty_points (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  match_id INTEGER,
  points REAL NOT NULL,
  reason TEXT NOT NULL,
  rule TEXT,
  by_user INTEGER,
  at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_loyalty_points_user ON loyalty_points(user_id);

-- Прогноз: предматчевый снимок (один на матч)
CREATE TABLE fb_forecast (
  match_id INTEGER PRIMARY KEY REFERENCES matches(id) ON DELETE CASCADE,
  data TEXT NOT NULL,
  taken_at TEXT NOT NULL
);

-- Новые права
INSERT INTO role_permissions (role_id, perm) SELECT id, 'pay.view' FROM roles WHERE section='admin' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'loyalty.manage' FROM roles WHERE section='admin' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'football.handbook' FROM roles WHERE section='admin' AND code='admin';
INSERT INTO role_permissions (role_id, perm) SELECT id, 'site.structure' FROM roles WHERE section='admin' AND code='admin';
