-- Pool de disciplinas para provas por turma (questões de homônimos em outros cursos).
-- Execute no SQL Editor do Supabase após existir a tabela turma_exams.

ALTER TABLE turma_exams
ADD COLUMN IF NOT EXISTS question_pool_disciplina_ids uuid[] DEFAULT NULL;

COMMENT ON COLUMN turma_exams.question_pool_disciplina_ids IS
  'Opcional: união de disciplinas.id para montar o banco de questões (ex.: mesmo nome em outro curso). NULL ou vazio = apenas disciplina_id.';
