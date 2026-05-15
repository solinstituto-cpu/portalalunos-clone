-- Corrige vinculo das questoes para a disciplina com acento:
-- "Massagem Terapêutica Integrativa Profissional"
-- Execute no SQL Editor do Supabase.

DO $$
DECLARE
  v_disciplina_correta UUID;
  v_disciplina_sem_acento UUID;
BEGIN
  -- Busca a disciplina correta (com acento)
  SELECT id
  INTO v_disciplina_correta
  FROM disciplinas
  WHERE name = 'Massagem Terapêutica Integrativa Profissional'
  ORDER BY created_at NULLS LAST
  LIMIT 1;

  IF v_disciplina_correta IS NULL THEN
    RAISE EXCEPTION 'Disciplina com acento nao encontrada: %', 'Massagem Terapêutica Integrativa Profissional';
  END IF;

  -- Busca a disciplina criada sem acento (se existir)
  SELECT id
  INTO v_disciplina_sem_acento
  FROM disciplinas
  WHERE name = 'Massagem Terapeutica Integrativa Profissional'
  ORDER BY created_at NULLS LAST
  LIMIT 1;

  IF v_disciplina_sem_acento IS NOT NULL THEN
    -- Re-vincula questoes
    UPDATE exam_questions
    SET disciplina_id = v_disciplina_correta
    WHERE disciplina_id = v_disciplina_sem_acento;

    -- Remove automaticamente a disciplina duplicada sem acento
    -- somente se nao restar nenhum vinculo.
    IF NOT EXISTS (
      SELECT 1 FROM exam_questions WHERE disciplina_id = v_disciplina_sem_acento
    ) AND NOT EXISTS (
      SELECT 1 FROM turma_exams WHERE disciplina_id = v_disciplina_sem_acento
    ) THEN
      DELETE FROM disciplinas WHERE id = v_disciplina_sem_acento;
    ELSE
      RAISE NOTICE 'Disciplina sem acento nao removida: ainda existem vinculos em exam_questions ou turma_exams.';
    END IF;
  END IF;
END $$;

-- Validacao:
-- SELECT id, name FROM disciplinas
-- WHERE name ILIKE '%Massagem%Terap%Integrativa%Profissional%';
--
-- SELECT d.name, COUNT(*) AS total_questoes
-- FROM exam_questions q
-- JOIN disciplinas d ON d.id = q.disciplina_id
-- WHERE d.name ILIKE '%Massagem%Terap%Integrativa%Profissional%'
-- GROUP BY d.name;

