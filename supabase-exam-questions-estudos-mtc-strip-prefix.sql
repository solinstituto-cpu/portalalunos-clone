-- =============================================================================
-- Remove o prefixo "[Prova integrada — Estudos da MTC] " dos enunciados
-- Tabela: exam_questions
-- Execute no SQL Editor do Supabase
-- =============================================================================

UPDATE public.exam_questions
SET
  question = regexp_replace(question, '^\[Prova integrada — Estudos da MTC\] ', '', 'g'),
  updated_at = NOW()
WHERE question LIKE '[Prova integrada — Estudos da MTC]%';

-- Verificação
SELECT COUNT(*) AS ainda_com_prefixo
FROM public.exam_questions
WHERE question LIKE '[Prova integrada — Estudos da MTC]%';

SELECT eq.id, left(eq.question, 80) AS enunciado_inicio
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Estudos da Medicina Chinesa%'
ORDER BY eq.created_at DESC
LIMIT 5;
