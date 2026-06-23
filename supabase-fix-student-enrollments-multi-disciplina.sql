-- =============================================================================
-- Permite várias matrículas do mesmo aluno na mesma turma com disciplinas diferentes.
-- Execute no SQL Editor do Supabase (uma vez).
-- =============================================================================

-- Remove restrição antiga: 1 matrícula por turma
ALTER TABLE public.student_enrollments
  DROP CONSTRAINT IF EXISTS student_enrollments_user_id_turma_id_key;

ALTER TABLE public.student_enrollments
  DROP CONSTRAINT IF EXISTS student_enrollments_student_id_turma_id_key;

-- Nova regra: não duplicar o mesmo conjunto de disciplinas na mesma turma
CREATE UNIQUE INDEX IF NOT EXISTS idx_student_enrollments_student_turma_disciplinas
  ON public.student_enrollments (student_id, turma_id, disciplina_ids)
  WHERE student_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_student_enrollments_user_turma_disciplinas
  ON public.student_enrollments (user_id, turma_id, disciplina_ids)
  WHERE user_id IS NOT NULL;
