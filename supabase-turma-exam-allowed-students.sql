-- Liberação individual de prova por turma
-- Se não houver linhas para uma prova, ela fica liberada para toda a turma.
--
-- OBRIGATÓRIO no Supabase do projeto: Dashboard → SQL Editor → cole este arquivo e execute (Run).
-- Sem esta tabela, a Gestão de Provas retorna 404 / PGRST205 ao salvar "liberação individual por aluno".

CREATE TABLE IF NOT EXISTS turma_exam_allowed_students (
  exam_id UUID NOT NULL REFERENCES turma_exams(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (exam_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_turma_exam_allowed_students_exam
  ON turma_exam_allowed_students (exam_id);

CREATE INDEX IF NOT EXISTS idx_turma_exam_allowed_students_student
  ON turma_exam_allowed_students (student_id);

ALTER TABLE turma_exam_allowed_students ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all turma_exam_allowed_students" ON turma_exam_allowed_students;
CREATE POLICY "Allow all turma_exam_allowed_students" ON turma_exam_allowed_students
  FOR ALL USING (true) WITH CHECK (true);

COMMENT ON TABLE turma_exam_allowed_students
  IS 'Liberação individual por aluno para provas da turma (vazio = prova para turma toda).';

