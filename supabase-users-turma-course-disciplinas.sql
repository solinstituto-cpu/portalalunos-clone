-- Garantir que a tabela users tenha course_id, turma_id e enrolled_disciplinas (fonte única para aluno).
-- Execute no SQL Editor do Supabase se essas colunas ainda não existirem.

ALTER TABLE users ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES courses(id) ON DELETE SET NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS turma_id UUID REFERENCES turmas(id) ON DELETE SET NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS enrolled_disciplinas UUID[] DEFAULT '{}';

COMMENT ON COLUMN users.course_id IS 'Curso principal do aluno (primeira matrícula)';
COMMENT ON COLUMN users.turma_id IS 'Turma principal do aluno (primeira matrícula)';
COMMENT ON COLUMN users.enrolled_disciplinas IS 'IDs das disciplinas matriculadas (da primeira turma ou principal)';
