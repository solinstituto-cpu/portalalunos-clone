-- =========================================================
-- MIGRACOES UNIFICADAS (rodar de uma vez no Supabase)
-- Projeto: Portal Sol Alunos
-- =========================================================

-- ---------------------------------------------------------
-- 1) TURMAS - turno/status flexiveis em formato tokenizado
-- ---------------------------------------------------------
ALTER TABLE turmas
  DROP CONSTRAINT IF EXISTS turmas_shift_check;

ALTER TABLE turmas
  ADD CONSTRAINT turmas_shift_check
  CHECK (
    shift IS NULL
    OR (
      btrim(shift) <> ''
      AND shift ~ '^[a-z0-9_]+$'
    )
  );

ALTER TABLE turmas
  DROP CONSTRAINT IF EXISTS turmas_status_check;

ALTER TABLE turmas
  ADD CONSTRAINT turmas_status_check
  CHECK (
    status IS NULL
    OR (
      btrim(status) <> ''
      AND status ~ '^[a-z0-9_]+$'
    )
  );

COMMENT ON CONSTRAINT turmas_shift_check ON turmas
  IS 'Turno aceito em formato tokenizado (ex.: manha, final_de_semana, sabado, noite_pos).';

COMMENT ON CONSTRAINT turmas_status_check ON turmas
  IS 'Status aceito em formato tokenizado configuravel (ex.: ativa, pausa_temporaria, em_recesso).';

-- ---------------------------------------------------------
-- 2) AGENDA - status configuraveis por escola
-- ---------------------------------------------------------
ALTER TABLE school_settings
  ADD COLUMN IF NOT EXISTS agenda_event_statuses text;

ALTER TABLE events
  DROP CONSTRAINT IF EXISTS events_status_check;

ALTER TABLE events
  ADD CONSTRAINT events_status_check
  CHECK (status IS NOT NULL AND btrim(status) <> '');

ALTER TABLE events
  ALTER COLUMN status SET DEFAULT 'agendado';

-- ---------------------------------------------------------
-- 3) PROVAS POR TURMA - liberacao individual por aluno
-- ---------------------------------------------------------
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
  IS 'Liberacao individual por aluno para provas da turma (vazio = prova para turma toda).';

