-- Valor cheio (s/ desconto) por parcela no ajuste financeiro
-- Execute no SQL Editor do Supabase.

ALTER TABLE enrollment_parcela_overrides
  ADD COLUMN IF NOT EXISTS valor_sem_desconto_override DECIMAL(10,2);

COMMENT ON COLUMN enrollment_parcela_overrides.valor_sem_desconto_override IS
  'Valor cheio da parcela no ajuste financeiro; valor_override é o valor cobrado (c/ desconto).';
