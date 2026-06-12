-- Pool de disciplinas para exercícios (questões de homônimos em outros cursos)
-- e liberação individual por aluno.
-- Execute no SQL Editor do Supabase após existir a tabela exercises.

ALTER TABLE exercises
ADD COLUMN IF NOT EXISTS question_pool_disciplina_ids uuid[] DEFAULT NULL;

COMMENT ON COLUMN exercises.question_pool_disciplina_ids IS
  'Opcional: união de disciplinas.id para montar o banco de questões (ex.: mesmo nome em outro curso). NULL ou vazio = apenas disciplina_id.';

-- Se não houver linhas para um exercício, ele fica liberado para toda a turma (quando turma_id estiver definida).
CREATE TABLE IF NOT EXISTS exercise_allowed_students (
  exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (exercise_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_exercise_allowed_students_exercise
  ON exercise_allowed_students (exercise_id);

CREATE INDEX IF NOT EXISTS idx_exercise_allowed_students_student
  ON exercise_allowed_students (student_id);

ALTER TABLE exercise_allowed_students ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all exercise_allowed_students" ON exercise_allowed_students;
CREATE POLICY "Allow all exercise_allowed_students" ON exercise_allowed_students
  FOR ALL USING (true) WITH CHECK (true);

COMMENT ON TABLE exercise_allowed_students
  IS 'Liberação individual por aluno para exercícios (vazio = exercício para turma toda).';
