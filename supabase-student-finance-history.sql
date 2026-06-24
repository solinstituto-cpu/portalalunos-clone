-- Histórico financeiro por aluno (extornos, exclusões de parcelas, etc.)
-- Executar no SQL Editor do Supabase.

CREATE TABLE IF NOT EXISTS student_finance_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  enrollment_id UUID REFERENCES student_enrollments(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  parcela_numero INTEGER,
  valor NUMERIC(12, 2),
  detalhes TEXT,
  actor_user_id UUID,
  actor_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_finance_history_student ON student_finance_history(student_id);
CREATE INDEX IF NOT EXISTS idx_student_finance_history_enrollment ON student_finance_history(enrollment_id);
CREATE INDEX IF NOT EXISTS idx_student_finance_history_created ON student_finance_history(created_at DESC);

COMMENT ON TABLE student_finance_history IS
  'Eventos financeiros por aluno: extorno, exclusão de parcela, baixa manual, etc.';

ALTER TABLE student_finance_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all student_finance_history" ON student_finance_history;
CREATE POLICY "Allow all student_finance_history" ON student_finance_history
  FOR ALL USING (true) WITH CHECK (true);
