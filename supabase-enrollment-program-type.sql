-- Modalidade da matrícula: Curso livre ou Pós-graduação
-- Execute no SQL Editor do Supabase (uma vez).

ALTER TABLE student_enrollments
  ADD COLUMN IF NOT EXISTS enrollment_program_type TEXT DEFAULT 'curso_livre';

COMMENT ON COLUMN student_enrollments.enrollment_program_type IS 'ID da modalidade (texto livre; padrões: curso_livre, pos_graduacao; demais em school_settings.enrollment_program_types).';

-- Opcional: restringir valores (descomente se quiser validação no banco)
-- ALTER TABLE student_enrollments DROP CONSTRAINT IF EXISTS student_enrollments_program_type_check;
-- ALTER TABLE student_enrollments ADD CONSTRAINT student_enrollments_program_type_check
--   CHECK (enrollment_program_type IS NULL OR enrollment_program_type IN ('curso_livre', 'pos_graduacao'));

UPDATE student_enrollments
SET enrollment_program_type = 'curso_livre'
WHERE enrollment_program_type IS NULL;

-- Modalidades configuráveis (nome + cor) em Configurações da Escola — JSON texto no app.
ALTER TABLE school_settings
  ADD COLUMN IF NOT EXISTS enrollment_program_types TEXT;

COMMENT ON COLUMN school_settings.enrollment_program_types IS 'JSON: [{ "id", "name", "color" }, ...] — modalidades de matrícula (ex.: curso_livre, pos_graduacao).';
