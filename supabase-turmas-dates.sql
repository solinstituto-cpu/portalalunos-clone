-- Datas de início e término da turma (Gestão > Turmas).
-- Execute no SQL Editor do Supabase se a tabela turmas já existir.

ALTER TABLE turmas
  ADD COLUMN IF NOT EXISTS start_date DATE,
  ADD COLUMN IF NOT EXISTS end_date DATE;

COMMENT ON COLUMN turmas.start_date IS 'Data de início da turma';
COMMENT ON COLUMN turmas.end_date IS 'Data de término da turma';
