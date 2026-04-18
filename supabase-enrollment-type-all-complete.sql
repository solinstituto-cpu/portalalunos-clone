-- =============================================================================
-- Marcar todas as matrículas (por índice) como "Completo" no cadastro do aluno
-- =============================================================================
-- O app usa `students.enrollments_extra` alinhado a `turma_ids` / `course_ids`:
--   cada elemento pode ter:
--     - disciplina_ids (permanecem como estão — liberação progressiva, etc.)
--     - enrollment_type: 'complete' | 'by_disciplina'
--
-- Na tela de Turmas / perfil, se `enrollment_type` = 'complete', a matrícula
-- entra em "Completo" mesmo com disciplinas listadas.
--
-- Rode no SQL Editor do Supabase. Faça backup ou teste em SELECT antes.
-- =============================================================================

-- Prévia: quantos alunos têm turma_ids e vão ser afetados
-- SELECT id, name, turma_ids, enrollments_extra FROM students
-- WHERE turma_ids IS NOT NULL AND cardinality(turma_ids) > 0;

-- -----------------------------------------------------------------------------
-- 1) Principal: alunos com `turma_ids` (matrículas múltiplas / ordem oficial)
--    Reconstrói `enrollments_extra` com o MESMO número de posições que turmas,
--    preservando cada objeto antigo na mesma posição e forçando enrollment_type.
-- -----------------------------------------------------------------------------
UPDATE students s
SET enrollments_extra = sub.new_extra
FROM (
  SELECT
    s2.id,
    (
      SELECT jsonb_agg(
        (
          COALESCE(s2.enrollments_extra->(g.idx - 1), '{}'::jsonb)
          || jsonb_build_object('enrollment_type', 'complete')
        )
        ORDER BY g.idx
      )
      FROM generate_subscripts(COALESCE(s2.turma_ids, ARRAY[]::uuid[]), 1) AS g(idx)
    ) AS new_extra
  FROM students s2
  WHERE COALESCE(cardinality(s2.turma_ids), 0) > 0
) sub
WHERE s.id = sub.id
  AND sub.new_extra IS NOT NULL;

-- -----------------------------------------------------------------------------
-- 2) Fallback: quem NÃO tem turma_ids preenchido mas ainda tem array em
--    enrollments_extra (dados antigos / import). Só mescla enrollment_type.
-- -----------------------------------------------------------------------------
UPDATE students
SET enrollments_extra = (
  SELECT jsonb_agg(elem || jsonb_build_object('enrollment_type', 'complete'))
  FROM jsonb_array_elements(COALESCE(enrollments_extra, '[]'::jsonb)) AS elem
)
WHERE (turma_ids IS NULL OR cardinality(turma_ids) = 0)
  AND enrollments_extra IS NOT NULL
  AND jsonb_typeof(enrollments_extra) = 'array'
  AND jsonb_array_length(enrollments_extra) > 0;

-- =============================================================================
-- Observação
-- =============================================================================
-- Não altera `student_enrollments.disciplina_ids` (nada é "desmarcado" no banco).
-- Se algum caso raro ainda aparecer como "Por disciplina", pode ser aluno só
-- em `student_enrollments` sem linha alinhada em `students.turma_ids` /
-- `enrollments_extra` — alinhe o cadastro pelo sistema (Usuários) ou use o
-- script supabase-sync-aluno-turma-disciplinas-UM-SO-RUN.sql se aplicável.
-- =============================================================================
