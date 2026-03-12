-- Responsável financeiro do aluno (quem paga o curso: pais, terceiros, etc.).
-- Execute no SQL Editor do Supabase.

ALTER TABLE students
  ADD COLUMN IF NOT EXISTS resp_financeiro_nome TEXT,
  ADD COLUMN IF NOT EXISTS resp_financeiro_cpf TEXT,
  ADD COLUMN IF NOT EXISTS resp_financeiro_phone TEXT,
  ADD COLUMN IF NOT EXISTS resp_financeiro_email TEXT,
  ADD COLUMN IF NOT EXISTS resp_financeiro_parentesco TEXT;

COMMENT ON COLUMN students.resp_financeiro_nome IS 'Nome do responsável financeiro pelo aluno';
COMMENT ON COLUMN students.resp_financeiro_cpf IS 'CPF do responsável financeiro';
COMMENT ON COLUMN students.resp_financeiro_phone IS 'Telefone do responsável financeiro';
COMMENT ON COLUMN students.resp_financeiro_email IS 'E-mail do responsável financeiro';
COMMENT ON COLUMN students.resp_financeiro_parentesco IS 'Parentesco/relacionamento (ex.: Pai, Mãe, Responsável legal)';
