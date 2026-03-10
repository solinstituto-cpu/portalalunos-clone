-- Adicionar colunas de array na tabela users para múltiplas matrículas (curso/turma)
-- Execute no SQL Editor do Supabase.
-- No editor de coluna, tipo = uuid e marque "Define as Array" para cada uma.

-- 1) course_ids: array de UUIDs (um por matrícula)
ALTER TABLE users
ADD COLUMN IF NOT EXISTS course_ids uuid[] DEFAULT '{}';

-- 2) turma_ids: array de UUIDs (mesma ordem que course_ids: course_ids[i] com turma_ids[i])
ALTER TABLE users
ADD COLUMN IF NOT EXISTS turma_ids uuid[] DEFAULT '{}';

-- 3) Opcional: disciplinas por matrícula (mesma ordem). JSON array de arrays: [ ["disc_id1"], ["disc_id2","disc_id3"] ]
ALTER TABLE users
ADD COLUMN IF NOT EXISTS enrollments_extra jsonb DEFAULT '[]';

-- Comentários (opcional)
COMMENT ON COLUMN users.course_ids IS 'IDs dos cursos (múltiplas matrículas); mesma ordem que turma_ids';
COMMENT ON COLUMN users.turma_ids IS 'IDs das turmas (múltiplas matrículas); mesma ordem que course_ids';
COMMENT ON COLUMN users.enrollments_extra IS 'Por matrícula: array de { "disciplina_ids": ["id1","id2"] } na mesma ordem de course_ids/turma_ids';
