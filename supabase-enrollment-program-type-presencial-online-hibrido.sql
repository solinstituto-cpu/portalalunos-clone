-- Migração: tipos de matrícula do aluno (Presencial / Online / Híbrido)
-- Execute no SQL Editor do Supabase.
--
-- Objetivo:
-- 1) Garantir colunas usadas pelo sistema:
--    - school_settings.enrollment_program_types (JSON em texto)
--    - student_enrollments.enrollment_program_type (id do tipo por matrícula)
-- 2) Definir default de novas matrículas como "presencial"
-- 3) Popular school_settings.enrollment_program_types apenas quando estiver vazio
--    (não sobrescreve configuração já existente)

-- 1) Colunas
ALTER TABLE school_settings
  ADD COLUMN IF NOT EXISTS enrollment_program_types TEXT;

ALTER TABLE student_enrollments
  ADD COLUMN IF NOT EXISTS enrollment_program_type TEXT;

COMMENT ON COLUMN school_settings.enrollment_program_types IS
'JSON em texto: [{ "id", "name", "color" }, ...] para tipos de matrícula do aluno (ex.: presencial, online, hibrido).';

COMMENT ON COLUMN student_enrollments.enrollment_program_type IS
'ID do tipo da matrícula por aluno/turma (ex.: presencial, online, hibrido).';

-- 2) Default de novas matrículas
ALTER TABLE student_enrollments
  ALTER COLUMN enrollment_program_type SET DEFAULT 'presencial';

-- 3) Popular configurações da escola quando vazio
UPDATE school_settings
SET enrollment_program_types = '[
  {"id":"presencial","name":"Presencial","color":"#16a34a"},
  {"id":"online","name":"Online","color":"#2563eb"},
  {"id":"hibrido","name":"Híbrido","color":"#7c3aed"},
  {"id":"curso_livre","name":"Curso livre","color":"#64748b"},
  {"id":"pos_graduacao","name":"Pós-graduação","color":"#a855f7"}
]'
WHERE enrollment_program_types IS NULL
   OR btrim(enrollment_program_types) = ''
   OR enrollment_program_types = '[]';

-- 4) Backfill mínimo: matrículas sem tipo recebem "presencial"
UPDATE student_enrollments
SET enrollment_program_type = 'presencial'
WHERE enrollment_program_type IS NULL
   OR btrim(enrollment_program_type) = '';

-- Opcional (descomente se quiser migrar tudo de "curso_livre" para "presencial"):
-- UPDATE student_enrollments
-- SET enrollment_program_type = 'presencial'
-- WHERE enrollment_program_type = 'curso_livre';

