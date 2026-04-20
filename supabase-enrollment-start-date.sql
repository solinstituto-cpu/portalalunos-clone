-- Campo de data prevista de início por matrícula
-- Usado no contrato em "Data prevista de início"

ALTER TABLE public.student_enrollments
ADD COLUMN IF NOT EXISTS data_inicio_prevista DATE;

COMMENT ON COLUMN public.student_enrollments.data_inicio_prevista IS
'Data prevista de início do aluno para esta matrícula.';

-- Backfill inicial:
-- se ainda não houver data de início, usa a data de vencimento já existente.
UPDATE public.student_enrollments
SET data_inicio_prevista = data_vencimento
WHERE data_inicio_prevista IS NULL
  AND data_vencimento IS NOT NULL;
