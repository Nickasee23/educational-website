-- t22: индексы под новые выборки (лимит обращений, заметки по матчу, баллы по матчу, назначения по позиции)
CREATE INDEX IF NOT EXISTS idx_feedback_user ON feedback(user_id, id);
CREATE INDEX IF NOT EXISTS idx_fb_notes_match ON fb_notes(match_id);
CREATE INDEX IF NOT EXISTS idx_loyalty_points_match ON loyalty_points(match_id);
CREATE INDEX IF NOT EXISTS idx_fb_perm_pos ON fb_perm(position_id);
