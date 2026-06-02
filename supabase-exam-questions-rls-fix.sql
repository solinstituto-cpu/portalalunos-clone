-- =============================================================================
-- Fix RLS: exam_questions (e student_exam_attempts)
-- =============================================================================
-- Sintoma:
--   "Erro ao atualizar questão: PGRST116 — The result contains 0 rows"
--   ou 406 Not Acceptable ao salvar/editar/excluir questões / anexar imagem.
--
-- Causa:
--   A policy original era apenas FOR SELECT. UPDATE/INSERT/DELETE eram
--   bloqueados em silêncio (UPDATE retornava 0 linhas e o .single() do
--   PostgREST disparava o erro).
--
-- Solução:
--   Substituir a policy "Allow exam_questions read" por uma FOR ALL.
-- =============================================================================

ALTER TABLE public.exam_questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow exam_questions read" ON public.exam_questions;
DROP POLICY IF EXISTS "Allow exam_questions all" ON public.exam_questions;
DROP POLICY IF EXISTS "Allow all for anon" ON public.exam_questions;

CREATE POLICY "Allow exam_questions all"
  ON public.exam_questions
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- Garantir policies completas em student_exam_attempts também.
ALTER TABLE public.student_exam_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow student_exam_attempts all" ON public.student_exam_attempts;
DROP POLICY IF EXISTS "Allow all for anon" ON public.student_exam_attempts;

CREATE POLICY "Allow student_exam_attempts all"
  ON public.student_exam_attempts
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);
