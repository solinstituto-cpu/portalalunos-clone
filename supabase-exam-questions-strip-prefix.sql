-- =============================================================================
-- Remove prefixos de identificação no início das perguntas (ex.: [M3-Q35] )
-- Tabela: exam_questions.question
-- =============================================================================
-- Como rodar: SQL Editor do Supabase → executar este script.
-- Seguro para rodar mais de uma vez (só altera linhas que ainda têm o prefixo).
-- =============================================================================

-- Prévia (opcional): quantas questões serão alteradas
-- SELECT COUNT(*) FROM exam_questions WHERE question ~ '^\[M[0-9]+-Q[0-9]+\]';

UPDATE public.exam_questions
SET
  question = trim(regexp_replace(question, '^\[M[0-9]+-Q[0-9]+\]\s*', '', 'i')),
  updated_at = now()
WHERE question ~ '^\[M[0-9]+-Q[0-9]+\]';

-- Amostra após a limpeza:
-- SELECT id, left(question, 80) AS pergunta FROM exam_questions
-- WHERE question ILIKE '%alongamento%'
-- ORDER BY updated_at DESC NULLS LAST
-- LIMIT 10;

DO $$
DECLARE
  v_remaining int;
BEGIN
  SELECT COUNT(*) INTO v_remaining
  FROM public.exam_questions
  WHERE question ~ '^\[M[0-9]+-Q[0-9]+\]';

  IF v_remaining > 0 THEN
    RAISE NOTICE 'Ainda restam % questão(ões) com prefixo [Mx-Qy]. Revise manualmente.', v_remaining;
  ELSE
    RAISE NOTICE 'Prefixos [M#-Q#] removidos com sucesso de exam_questions.';
  END IF;
END $$;
