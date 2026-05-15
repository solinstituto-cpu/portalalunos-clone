-- Duração da matrícula: permitir texto livre (ex.: "18", "18 meses", "Exc 4")
-- Execute no SQL Editor do Supabase (uma vez).

ALTER TABLE public.student_enrollments
  ALTER COLUMN duracao_meses DROP DEFAULT;

ALTER TABLE public.student_enrollments
  ALTER COLUMN duracao_meses TYPE text
  USING (CASE WHEN duracao_meses IS NULL THEN NULL ELSE duracao_meses::text END);

COMMENT ON COLUMN public.student_enrollments.duracao_meses IS
  'Duração do contrato/matrícula: número ou texto livre (ex.: meses, exceção, observação).';
