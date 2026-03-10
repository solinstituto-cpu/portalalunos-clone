-- Data de nascimento para Notificador de aniversário (alunos e todos os usuários)
-- Execute no SQL Editor do Supabase (uma vez)

-- 1) Tabela students (alunos)
ALTER TABLE students ADD COLUMN IF NOT EXISTS birth_date DATE;
COMMENT ON COLUMN students.birth_date IS 'Data de nascimento do aluno para notificação de aniversário (Notificadores)';

-- 2) Tabela users (todos os perfis: admin, coordenador, funcionário, professor, aluno)
ALTER TABLE users ADD COLUMN IF NOT EXISTS birth_date DATE;
COMMENT ON COLUMN users.birth_date IS 'Data de nascimento para notificação de aniversário (Notificadores) — usado para todos os perfis';
