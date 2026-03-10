-- Adicionar coluna question_ids na tabela student_exam_attempts
-- Execute no SQL Editor do Supabase (Table Editor > SQL Editor > New query).
-- Com essa coluna, o aluno consegue ver a "prova corrigida" (quais questões acertou e errou).

ALTER TABLE student_exam_attempts
ADD COLUMN IF NOT EXISTS question_ids UUID[];

COMMENT ON COLUMN student_exam_attempts.question_ids IS 'IDs das questões na ordem em que apareceram na prova (para exibir prova corrigida)';
