-- Migração: separar classificações da matrícula em 2 dimensões
-- Execute no SQL Editor do Supabase.
--
-- 1) Tipo de curso contratado (comercial/contratual)
--    - school_settings.enrollment_program_types
--    - student_enrollments.enrollment_program_type
--
-- 2) Formato de realização do curso (operacional)
--    - school_settings.enrollment_attendance_types
--    - student_enrollments.enrollment_attendance_type

-- =========================
-- Colunas
-- =========================
ALTER TABLE school_settings
  ADD COLUMN IF NOT EXISTS enrollment_program_types TEXT;

ALTER TABLE school_settings
  ADD COLUMN IF NOT EXISTS enrollment_attendance_types TEXT;

ALTER TABLE student_enrollments
  ADD COLUMN IF NOT EXISTS enrollment_program_type TEXT;

ALTER TABLE student_enrollments
  ADD COLUMN IF NOT EXISTS enrollment_attendance_type TEXT;

COMMENT ON COLUMN school_settings.enrollment_program_types IS
'JSON em texto: [{ "id", "name", "color" }, ...] para tipo de curso contratado (ex.: curso_livre, pos_graduacao).';

COMMENT ON COLUMN school_settings.enrollment_attendance_types IS
'JSON em texto: [{ "id", "name", "color" }, ...] para formato de realização (ex.: presencial, online, hibrido).';

COMMENT ON COLUMN student_enrollments.enrollment_program_type IS
'ID do tipo de curso contratado por matrícula (ex.: curso_livre, pos_graduacao).';

COMMENT ON COLUMN student_enrollments.enrollment_attendance_type IS
'ID do formato de realização por matrícula (ex.: presencial, online, hibrido).';

-- =========================
-- Defaults (novas matrículas)
-- =========================
ALTER TABLE student_enrollments
  ALTER COLUMN enrollment_program_type SET DEFAULT 'curso_livre';

ALTER TABLE student_enrollments
  ALTER COLUMN enrollment_attendance_type SET DEFAULT 'presencial';

-- =========================
-- Seed de configurações (somente quando vazio)
-- =========================
UPDATE school_settings
SET enrollment_program_types = '[
  {"id":"curso_livre","name":"Curso livre","color":"#64748b"},
  {"id":"pos_graduacao","name":"Pós-graduação","color":"#a855f7"}
]'
WHERE enrollment_program_types IS NULL
   OR btrim(enrollment_program_types) = ''
   OR enrollment_program_types = '[]';

UPDATE school_settings
SET enrollment_attendance_types = '[
  {"id":"presencial","name":"Presencial","color":"#16a34a"},
  {"id":"online","name":"Online","color":"#2563eb"},
  {"id":"hibrido","name":"Híbrido","color":"#7c3aed"}
]'
WHERE enrollment_attendance_types IS NULL
   OR btrim(enrollment_attendance_types) = ''
   OR enrollment_attendance_types = '[]';

-- =========================
-- Backfill mínimo (dados existentes)
-- =========================
UPDATE student_enrollments
SET enrollment_program_type = 'curso_livre'
WHERE enrollment_program_type IS NULL
   OR btrim(enrollment_program_type) = '';

UPDATE student_enrollments
SET enrollment_attendance_type = 'presencial'
WHERE enrollment_attendance_type IS NULL
   OR btrim(enrollment_attendance_type) = '';

