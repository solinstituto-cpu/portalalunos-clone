-- Coluna para controle de primeiro acesso do aluno (senha padrão migração + endereço).
-- Execute no Supabase (SQL Editor) se você já tem address/zip_code na tabela users.
-- Alunos migrados com senha Sol2026! terão first_login_completed = false até concluírem o fluxo.

ALTER TABLE users ADD COLUMN IF NOT EXISTS first_login_completed BOOLEAN DEFAULT FALSE;
COMMENT ON COLUMN users.first_login_completed IS 'Se true, o aluno já concluiu o primeiro acesso (CPF como senha + endereço).';
