-- Texto do curso para contratos (por matrícula), placeholder {{MATRICULA_CURSO}}
-- Execute no SQL Editor do Supabase.

ALTER TABLE public.student_enrollments
  ADD COLUMN IF NOT EXISTS matricula_curso text;

COMMENT ON COLUMN public.student_enrollments.matricula_curso IS
  'Nome ou descrição do curso no contrato (ex.: plano comercial). Documentos: {{MATRICULA_CURSO}}. Se vazio, usa o nome do curso cadastrado.';
