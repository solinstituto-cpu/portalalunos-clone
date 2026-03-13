-- Tabela de ajustes/renegociação de parcelas
-- Permite alterar data de vencimento e valor de parcelas específicas
-- Executar no Supabase SQL Editor

CREATE TABLE IF NOT EXISTS enrollment_parcela_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID NOT NULL REFERENCES student_enrollments(id) ON DELETE CASCADE,
  parcela_numero INTEGER NOT NULL,
  data_vencimento_override DATE NOT NULL,
  valor_override DECIMAL(10,2) NOT NULL,
  motivo TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID,
  UNIQUE(enrollment_id, parcela_numero)
);

CREATE INDEX IF NOT EXISTS idx_parcela_overrides_enrollment ON enrollment_parcela_overrides(enrollment_id);

COMMENT ON TABLE enrollment_parcela_overrides IS 'Ajustes de renegociação: nova data e valor para parcelas específicas de uma matrícula.';

-- RLS: permitir leitura e escrita para usuários autenticados (ajuste conforme suas políticas)
ALTER TABLE enrollment_parcela_overrides ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all enrollment_parcela_overrides" ON enrollment_parcela_overrides;
CREATE POLICY "Allow all enrollment_parcela_overrides" ON enrollment_parcela_overrides FOR ALL USING (true) WITH CHECK (true);
