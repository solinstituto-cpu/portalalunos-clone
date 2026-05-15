-- =============================================================================
-- Clonar questões de exam_questions para disciplinas com o MESMO NOME em
-- OUTRO CURSO (novas linhas com novo id — cada curso passa a ter cópia própria).
-- Útil se você prefere dados duplicados em vez do pool na prova (turma_exams).
--
-- ANTES: faça backup. Revise o nome da disciplina (ex.: 'Florais de Bach').
-- Rode uma vez; repetição pode duplicar de novo (o NOT EXISTS evita mesmo texto).
-- =============================================================================

-- Disciplina de origem: ajuste o nome EXATO como está em disciplinas.name
DO $$
DECLARE
  v_nome text := 'Florais de Bach';
BEGIN
  INSERT INTO exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT
    d_alvo.id,
    q.question,
    q.options,
    q.correct_answer,
    q.difficulty
  FROM exam_questions q
  JOIN disciplinas d_orig ON d_orig.id = q.disciplina_id
  JOIN disciplinas d_alvo
    ON trim(lower(d_alvo.name)) = trim(lower(d_orig.name))
   AND d_alvo.id <> d_orig.id
   AND (d_alvo.course_id IS DISTINCT FROM d_orig.course_id OR d_orig.course_id IS NULL OR d_alvo.course_id IS NULL)
  WHERE trim(lower(d_orig.name)) = trim(lower(v_nome))
    AND NOT EXISTS (
      SELECT 1
      FROM exam_questions q2
      WHERE q2.disciplina_id = d_alvo.id
        AND q2.question = q.question
    );
END $$;

-- Ver totais por disciplina (mesmo nome):
-- SELECT d.name, d.course_id, COUNT(q.id)
-- FROM disciplinas d
-- LEFT JOIN exam_questions q ON q.disciplina_id = d.id
-- WHERE trim(lower(d.name)) = trim(lower('Florais de Bach'))
-- GROUP BY d.id, d.name, d.course_id
-- ORDER BY d.name, d.course_id;
