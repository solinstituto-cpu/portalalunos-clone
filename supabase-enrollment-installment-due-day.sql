-- Campo específico para dia de vencimento das parcelas
-- (pode ser diferente da data de vencimento da 1a parcela)

ALTER TABLE public.student_enrollments
ADD COLUMN IF NOT EXISTS dia_vencimento_parcelas INTEGER;

COMMENT ON COLUMN public.student_enrollments.dia_vencimento_parcelas IS
'Dia (1-31) de vencimento das parcelas recorrentes.';

-- Backfill opcional: quando existir data_vencimento e o novo campo estiver vazio,
-- usa o dia da data_vencimento como valor inicial.
UPDATE public.student_enrollments
SET dia_vencimento_parcelas = EXTRACT(DAY FROM data_vencimento)::INTEGER
WHERE dia_vencimento_parcelas IS NULL
  AND data_vencimento IS NOT NULL;
