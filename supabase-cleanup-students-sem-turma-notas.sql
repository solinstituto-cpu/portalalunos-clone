-- =============================================================================
-- Limpeza: alunos SEM turma E SEM notas (cadastros órfãos / importação)
-- =============================================================================
-- Execute no SQL Editor do Supabase.
--
-- IMPORTANTE:
--   1) Rode só o BLOCO 1 e confira a lista.
--   2) Rode o BLOCO 2 inteiro de uma vez (um único clique em Run).
--   3) Exclusão IRREVERSÍVEL — faça backup antes.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- BLOCO 1 — DIAGNÓSTICO (somente leitura)
-- -----------------------------------------------------------------------------
WITH aluno AS (
  SELECT
    s.id,
    s.user_id,
    COALESCE(s.user_id, s.id) AS login_id,
    s.name,
    s.email,
    s.turma_ids,
    s.course_ids,
    s.created_at
  FROM public.students s
),
sem_turma AS (
  SELECT a.*
  FROM aluno a
  WHERE COALESCE(cardinality(a.turma_ids), 0) = 0
    AND COALESCE(cardinality(a.course_ids), 0) = 0
    AND NOT EXISTS (
      SELECT 1 FROM public.student_enrollments se
      WHERE se.student_id = a.id
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.turmas t
      WHERE a.id = ANY (COALESCE(t.student_ids, ARRAY[]::uuid[]))
    )
),
sem_notas AS (
  SELECT a.id
  FROM aluno a
  WHERE NOT EXISTS (
      SELECT 1 FROM public.grades g
      WHERE g.student_id IN (a.id, a.login_id)
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.practical_grades pg
      WHERE pg.student_id IN (a.id, a.login_id)
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.student_exam_attempts ea
      WHERE ea.student_id = a.id
    )
),
candidatos AS (
  SELECT st.*
  FROM sem_turma st
  INNER JOIN sem_notas sn ON sn.id = st.id
)
SELECT
  c.id,
  c.user_id,
  c.login_id,
  c.name,
  c.email,
  c.created_at,
  (SELECT count(*) FROM public.attendance att
   WHERE att.student_id IN (c.id, c.login_id) OR att.user_id IN (c.id, c.login_id)) AS qtd_frequencia,
  (SELECT count(*) FROM public.student_finance_payments p WHERE p.student_id = c.id) AS qtd_financeiro
FROM candidatos c
ORDER BY c.name;


-- -----------------------------------------------------------------------------
-- BLOCO 2 — EXCLUSÃO (um único Run; não execute linha a linha)
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  v_student_ids uuid[] := ARRAY[]::uuid[];
  v_login_ids uuid[] := ARRAY[]::uuid[];
  v_n int;
BEGIN
  SELECT
    COALESCE(array_agg(st.id), ARRAY[]::uuid[]),
    COALESCE(array_agg(st.login_id), ARRAY[]::uuid[])
  INTO v_student_ids, v_login_ids
  FROM (
    WITH aluno AS (
      SELECT
        s.id,
        COALESCE(s.user_id, s.id) AS login_id,
        s.turma_ids,
        s.course_ids
      FROM public.students s
    ),
    sem_turma AS (
      SELECT a.id, a.login_id
      FROM aluno a
      WHERE COALESCE(cardinality(a.turma_ids), 0) = 0
        AND COALESCE(cardinality(a.course_ids), 0) = 0
        AND NOT EXISTS (
          SELECT 1 FROM public.student_enrollments se WHERE se.student_id = a.id
        )
        AND NOT EXISTS (
          SELECT 1 FROM public.turmas t
          WHERE a.id = ANY (COALESCE(t.student_ids, ARRAY[]::uuid[]))
        )
    ),
    sem_notas AS (
      SELECT a.id
      FROM aluno a
      WHERE NOT EXISTS (
          SELECT 1 FROM public.grades g
          WHERE g.student_id IN (a.id, a.login_id)
        )
        AND NOT EXISTS (
          SELECT 1 FROM public.practical_grades pg
          WHERE pg.student_id IN (a.id, a.login_id)
        )
        AND NOT EXISTS (
          SELECT 1 FROM public.student_exam_attempts ea
          WHERE ea.student_id = a.id
        )
    )
    SELECT st.id, st.login_id
    FROM sem_turma st
    INNER JOIN sem_notas sn ON sn.id = st.id
  ) st;

  v_n := COALESCE(array_length(v_student_ids, 1), 0);
  RAISE NOTICE 'Alunos a excluir: %', v_n;

  IF v_n = 0 THEN
    RAISE NOTICE 'Nenhum aluno no critério. Nada foi apagado.';
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'turmas' AND column_name = 'student_ids'
  ) THEN
    UPDATE public.turmas t
       SET student_ids = COALESCE(
         (
           SELECT array_agg(x ORDER BY x)
           FROM unnest(COALESCE(t.student_ids, '{}')) AS x
           WHERE NOT (x = ANY (v_student_ids))
         ),
         '{}'
       )
     WHERE COALESCE(t.student_ids, '{}') && v_student_ids;
  END IF;

  DELETE FROM public.attendance att
   WHERE att.student_id = ANY (v_student_ids)
      OR att.user_id = ANY (v_login_ids);

  DELETE FROM public.grades g
   WHERE g.student_id = ANY (v_student_ids)
      OR g.student_id = ANY (v_login_ids);

  DELETE FROM public.practical_grades pg
   WHERE pg.student_id = ANY (v_student_ids)
      OR pg.student_id = ANY (v_login_ids);

  DELETE FROM public.student_enrollments se
   WHERE se.student_id = ANY (v_student_ids);

  DELETE FROM public.student_exam_attempts ea
   WHERE ea.student_id = ANY (v_student_ids);

  DELETE FROM public.students s
   WHERE s.id = ANY (v_student_ids);

  DELETE FROM public.users u
   WHERE u.id = ANY (v_login_ids)
     AND COALESCE(u.role, 'student') IN ('student', 'aluno', '');

  RAISE NOTICE 'Concluído. % aluno(s) removido(s).', v_n;
END $$;
