-- Индексы под частые WHERE / ORDER BY (проверено EXPLAIN QUERY PLAN на горячих запросах).
-- Вопросы: счётчики по документам, выборка для тестов, банк футбола, список в админке
CREATE INDEX IF NOT EXISTS idx_questions_doc_pub ON questions(document_id, status, ticket_id);
CREATE INDEX IF NOT EXISTS idx_questions_ticket_status ON questions(ticket_id, status);
CREATE INDEX IF NOT EXISTS idx_questions_section ON questions(section, status, difficulty);
-- Попытки: «мои», отчёты по разделу, крон закрытия просроченных, продолжение начатого теста
CREATE INDEX IF NOT EXISTS idx_attempts_user_id ON attempts(user_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_attempts_section ON attempts(section, id DESC);
CREATE INDEX IF NOT EXISTS idx_attempts_open ON attempts(deadline_at) WHERE status='in_progress';
CREATE INDEX IF NOT EXISTS idx_attempts_resume ON attempts(test_id, user_id, status);
-- Очередь ручной проверки
CREATE INDEX IF NOT EXISTS idx_items_review ON attempt_items(attempt_id) WHERE needs_review=1 AND manual_points IS NULL;
CREATE INDEX IF NOT EXISTS idx_items_version ON attempt_items(question_version_id);
-- Справочники метро
CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status, sort, code);
CREATE INDEX IF NOT EXISTS idx_documents_original ON documents(original_media_id);
CREATE INDEX IF NOT EXISTS idx_videos_section ON videos(section, status, topic, title);
CREATE INDEX IF NOT EXISTS idx_memos_status ON memos(status, doc_id);
CREATE INDEX IF NOT EXISTS idx_memos_doc ON memos(doc_id);
-- Медиатека
CREATE INDEX IF NOT EXISTS idx_media_kind ON media(kind, id DESC);
-- Футбол: назначения, публикации, уроки, вопросы-ответы
CREATE INDEX IF NOT EXISTS idx_assign_user ON assignments(user_id, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_assign_match ON assignments(match_id, position_id);
CREATE INDEX IF NOT EXISTS idx_ann_match ON announcements(match_id, status);
CREATE INDEX IF NOT EXISTS idx_lessons_match ON lessons(match_id, status);
CREATE INDEX IF NOT EXISTS idx_faq_match ON faq(match_id);
-- Вход по логину / e-mail без учёта регистра
CREATE INDEX IF NOT EXISTS idx_users_login_nc ON users(login COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS idx_users_email_nc ON users(email COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS idx_users_name ON users(full_name);
-- Журнал аудита и сессии ролей
CREATE INDEX IF NOT EXISTS idx_audit_id ON audit_log(id DESC);
