-- Modalidade da matrícula: Curso livre ou Pós-graduação
-- Execute no SQL Editor do Supabase (uma vez).

ALTER TABLE student_enrollments
  ADD COLUMN IF NOT EXISTS enrollment_program_type TEXT DEFAULT 'curso_livre';

COMMENT ON COLUMN student_enrollments.enrollment_program_type IS 'curso_livre | pos_graduacao';

-- Opcional: restringir valores (descomente se quiser validação no banco)
-- ALTER TABLE student_enrollments DROP CONSTRAINT IF EXISTS student_enrollments_program_type_check;
-- ALTER TABLE student_enrollments ADD CONSTRAINT student_enrollments_program_type_check
--   CHECK (enrollment_program_type IS NULL OR enrollment_program_type IN ('curso_livre', 'pos_graduacao'));

UPDATE student_enrollments
SET enrollment_program_type = 'curso_livre'
WHERE enrollment_program_type IS NULL;
