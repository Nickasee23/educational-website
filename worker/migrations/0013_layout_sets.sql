-- Наборы раскладок с периодом действия (раскладки 2026 — до 31.12.2026; с 01.01.2027 — новый набор без изменения кода).
-- Только добавление столбцов; существующие данные не меняются.
ALTER TABLE shift_templates ADD COLUMN layout_set TEXT;
ALTER TABLE shift_explanations ADD COLUMN layout_set TEXT;
ALTER TABLE shift_transitions ADD COLUMN layout_set TEXT;
CREATE INDEX IF NOT EXISTS idx_shift_tpl_layout ON shift_templates(layout_set);
CREATE INDEX IF NOT EXISTS idx_shift_expl_layout ON shift_explanations(layout_set);
CREATE INDEX IF NOT EXISTS idx_shift_trans_layout ON shift_transitions(layout_set);
