-- Campos de valores do curso / contrato na tabela students (vínculo com documento de contrato).
-- Execute no SQL Editor do Supabase se a tabela students já existir.

ALTER TABLE students
  ADD COLUMN IF NOT EXISTS num_parcelas INTEGER,
  ADD COLUMN IF NOT EXISTS valor_sem_desconto NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS valor_com_desconto NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS data_vencimento DATE,
  ADD COLUMN IF NOT EXISTS vendido_por TEXT;

COMMENT ON COLUMN students.num_parcelas IS 'Número de parcelas do curso (contrato)';
COMMENT ON COLUMN students.valor_sem_desconto IS 'Valor sem desconto (contrato)';
COMMENT ON COLUMN students.valor_com_desconto IS 'Valor com desconto (contrato)';
COMMENT ON COLUMN students.data_vencimento IS 'Data de vencimento (ex.: 1ª parcela)';
COMMENT ON COLUMN students.vendido_por IS 'Vendido por (contrato)';
