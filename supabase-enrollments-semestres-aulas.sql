-- Adiciona campos acadêmicos por matrícula (não por curso)
ALTER TABLE public.student_enrollments
  ADD COLUMN IF NOT EXISTS numero_semestres INTEGER,
  ADD COLUMN IF NOT EXISTS quantidade_aulas INTEGER,
  ADD COLUMN IF NOT EXISTS duracao_meses INTEGER;

COMMENT ON COLUMN public.student_enrollments.numero_semestres IS
'Número de semestres/períodos para esta matrícula.';

COMMENT ON COLUMN public.student_enrollments.quantidade_aulas IS
'Quantidade total de aulas para esta matrícula.';

COMMENT ON COLUMN public.student_enrollments.duracao_meses IS
'Duração desta matrícula em meses.';
