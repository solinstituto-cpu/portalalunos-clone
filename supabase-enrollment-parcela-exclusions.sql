-- Parcelas do plano excluídas manualmente (cadastro do aluno / ajuste financeiro)
-- Executar no SQL Editor do Supabase.

CREATE TABLE IF NOT EXISTS enrollment_parcela_exclusions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID NOT NULL REFERENCES student_enrollments(id) ON DELETE CASCADE,
  parcela_numero INTEGER NOT NULL,
  motivo TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(enrollment_id, parcela_numero)
);

CREATE INDEX IF NOT EXISTS idx_parcela_exclusions_enrollment ON enrollment_parcela_exclusions(enrollment_id);

COMMENT ON TABLE enrollment_parcela_exclusions IS
  'Parcelas do plano removidas do financeiro sem apagar pagamentos já registrados.';

ALTER TABLE enrollment_parcela_exclusions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all enrollment_parcela_exclusions" ON enrollment_parcela_exclusions;
CREATE POLICY "Allow all enrollment_parcela_exclusions" ON enrollment_parcela_exclusions
  FOR ALL USING (true) WITH CHECK (true);
