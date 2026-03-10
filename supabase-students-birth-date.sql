-- Adiciona coluna de data de nascimento para notificação de aniversário
-- Execute no SQL Editor do Supabase

ALTER TABLE students ADD COLUMN IF NOT EXISTS birth_date DATE;

COMMENT ON COLUMN students.birth_date IS 'Data de nascimento do aluno para notificação de aniversário (Notificadores)';
