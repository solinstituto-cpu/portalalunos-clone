-- Fonte única: tabela STUDENTS para matrículas, "Ver como aluno" e portal do aluno.
-- Adicionar colunas de array na tabela students (múltiplas matrículas).
-- No Supabase: tipo uuid e marque "Define as Array" para course_ids e turma_ids.

-- 1) course_ids: array de UUIDs (um por matrícula)
ALTER TABLE students
ADD COLUMN IF NOT EXISTS course_ids uuid[] DEFAULT '{}';

-- 2) turma_ids: array de UUIDs (mesma ordem que course_ids)
ALTER TABLE students
ADD COLUMN IF NOT EXISTS turma_ids uuid[] DEFAULT '{}';

-- 3) Opcional: disciplinas por matrícula. JSON: [ {"disciplina_ids": ["id1"]}, ... ]
ALTER TABLE students
ADD COLUMN IF NOT EXISTS enrollments_extra jsonb DEFAULT '[]';

COMMENT ON COLUMN students.course_ids IS 'IDs dos cursos (múltiplas matrículas); mesma ordem que turma_ids';
COMMENT ON COLUMN students.turma_ids IS 'IDs das turmas (múltiplas matrículas); mesma ordem que course_ids';
COMMENT ON COLUMN students.enrollments_extra IS 'Por matrícula: [ {"disciplina_ids": ["id1","id2"]}, ... ] na mesma ordem';
