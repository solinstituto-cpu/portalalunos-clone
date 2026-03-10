-- Adiciona coluna de cor ao curso (para identificar na agenda).
-- Execute no SQL Editor do Supabase.

ALTER TABLE courses ADD COLUMN IF NOT EXISTS color VARCHAR(7) DEFAULT NULL;

COMMENT ON COLUMN courses.color IS 'Cor em hex (ex: #6366f1) para o card do curso na agenda';
