-- =============================================================================
-- UM ÚNICO SCRIPT: alinhar students + users com student_enrollments
-- (turma, curso, listas e disciplinas por matrícula)
--
-- Como usar: copie TUDO abaixo (da linha BEGIN até COMMIT) e rode UMA vez
-- no SQL Editor do Supabase.
--
-- O que faz:
--   1) Preenche student_id nas matrículas que só tinham user_id
--   2) Para cada aluno que TEM linha em student_enrollments, atualiza students:
--      turma_id, course_id, turma_ids[], course_ids[], enrollments_extra (disciplinas)
--   3) Copia isso para users (login) + enrolled_disciplinas da 1ª matrícula
--   4) Quem AINDA ficar sem turma_id mas estiver em turmas.student_ids → preenche
--
-- Se der erro:
--   - "column disciplina_ids does not exist" → student_enrollments antiga.
--   - "enrolled_disciplinas" não existe em users → rode supabase-users-turma-course-disciplinas.sql
--   - Quiser users.turma_ids / course_ids (arrays) → mesmo arquivo acima (ALTER TABLE).
-- =============================================================================

BEGIN;

-- 1) Matrícula sem student_id: ligar pelo user_id do aluno
UPDATE student_enrollments se
SET student_id = s.id
FROM students s
WHERE se.student_id IS NULL
  AND se.user_id IS NOT NULL
  AND s.user_id = se.user_id;

-- 2) students: turma/curso/listas + enrollments_extra (disciplina_ids por matrícula)
WITH agg AS (
  SELECT
    se.student_id,
    array_agg(se.course_id ORDER BY se.created_at ASC) AS new_course_ids,
    array_agg(se.turma_id ORDER BY se.created_at ASC) AS new_turma_ids,
    jsonb_agg(
      jsonb_build_object(
        'disciplina_ids',
        COALESCE(
          to_jsonb(se.disciplina_ids),
          '[]'::jsonb
        )
      )
      ORDER BY se.created_at ASC
    ) AS new_enrollments_extra
  FROM student_enrollments se
  WHERE se.student_id IS NOT NULL
  GROUP BY se.student_id
)
UPDATE students s
SET
  course_ids = agg.new_course_ids,
  turma_ids = agg.new_turma_ids,
  course_id = agg.new_course_ids[1],
  turma_id = agg.new_turma_ids[1],
  enrollments_extra = COALESCE(agg.new_enrollments_extra, '[]'::jsonb)
FROM agg
WHERE s.id = agg.student_id;

-- 3) users: turma/curso principal + disciplinas (só colunas que existem na sua users)
--    Muitas bases NÃO têm users.turma_ids nem users.course_ids — só turma_id e course_id.
UPDATE users u
SET
  turma_id = s.turma_id,
  course_id = s.course_id,
  enrolled_disciplinas = CASE
    WHEN EXISTS (SELECT 1 FROM student_enrollments se WHERE se.student_id = s.id)
    THEN COALESCE(sub.disciplina_ids::uuid[], '{}'::uuid[])
    ELSE COALESCE(u.enrolled_disciplinas, '{}'::uuid[])
  END
FROM students s
LEFT JOIN LATERAL (
  SELECT se.disciplina_ids
  FROM student_enrollments se
  WHERE se.student_id = s.id
  ORDER BY se.created_at ASC
  LIMIT 1
) sub ON true
WHERE s.user_id IS NOT NULL
  AND u.id = s.user_id
  AND s.turma_id IS NOT NULL;

-- Se der erro de cast (disciplina_ids é só texto), troque a linha do CASE por:
-- THEN COALESCE(ARRAY(SELECT x::uuid FROM unnest(sub.disciplina_ids::text[]) AS x), '{}'::uuid[])

-- 4) Ainda sem turma_id? Só se o aluno aparece em UMA turma em student_ids
WITH uma_turma AS (
  SELECT
    s.id AS student_id,
    (array_agg(t.id))[1] AS turma_id,
    (array_agg(t.course_id))[1] AS course_id
  FROM students s
  JOIN turmas t ON s.id = ANY (COALESCE(t.student_ids, '{}'::uuid[]))
  WHERE s.turma_id IS NULL
  GROUP BY s.id
  HAVING COUNT(DISTINCT t.id) = 1
)
UPDATE students s
SET
  turma_id = u.turma_id,
  course_id = COALESCE(s.course_id, u.course_id),
  turma_ids = ARRAY[u.turma_id],
  course_ids = CASE
    WHEN u.course_id IS NOT NULL THEN ARRAY[u.course_id]
    ELSE COALESCE(s.course_ids, '{}'::uuid[])
  END
FROM uma_turma u
WHERE s.id = u.student_id;

-- 5) De novo users para quem foi corrigido no passo 4
UPDATE users u
SET
  turma_id = s.turma_id,
  course_id = s.course_id
FROM students s
WHERE s.user_id IS NOT NULL
  AND u.id = s.user_id
  AND s.turma_id IS NOT NULL
  AND u.turma_id IS DISTINCT FROM s.turma_id;

COMMIT;

-- =============================================================================
-- Depois de rodar: confira no Table Editor se turma_id / course_id / arrays
-- e enrolled_disciplinas preencheram. Quem continuar NULL não tem matrícula
-- nem está em turmas.student_ids — aí precisa cadastrar matrícula ou coluna
-- turma_nome_correcao (veja supabase-fix-students-turma-from-enrollments.sql).
-- =============================================================================
