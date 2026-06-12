-- Liberação individual de alunos por conjunto de exercícios.
-- Vazio = todos os alunos das turmas elegíveis do conjunto.
-- Execute no SQL Editor do Supabase após existir exercise_sets.

CREATE TABLE IF NOT EXISTS exercise_set_allowed_students (
  exercise_set_id UUID NOT NULL REFERENCES exercise_sets(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (exercise_set_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_exercise_set_allowed_students_set
  ON exercise_set_allowed_students (exercise_set_id);

CREATE INDEX IF NOT EXISTS idx_exercise_set_allowed_students_student
  ON exercise_set_allowed_students (student_id);

ALTER TABLE exercise_set_allowed_students ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all exercise_set_allowed_students" ON exercise_set_allowed_students;
CREATE POLICY "Allow all exercise_set_allowed_students" ON exercise_set_allowed_students
  FOR ALL USING (true) WITH CHECK (true);

COMMENT ON TABLE exercise_set_allowed_students
  IS 'Liberação individual por aluno para conjuntos (vazio = turmas inteiras elegíveis).';
