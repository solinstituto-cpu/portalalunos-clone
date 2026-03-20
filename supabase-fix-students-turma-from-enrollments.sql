-- =============================================================================
-- Corrigir turma_id / turma_ids em students (e opcionalmente users).
-- Execute no SQL Editor do Supabase.
--
-- IMPORTANTE: NÃO rode este arquivo INTEIRO de uma vez.
-- Rode um bloco por vez (SELECT antes de cada UPDATE) e descomente só o que
-- combina com o seu caso.
--
-- Qual caminho usar?
--   A) Tem matrícula em student_enrollments com turma_id? → seções 1 e 2.
--   B) Aluno já está no array turmas.student_ids mas students.turma_id vazio?
--      → seção 7 (melhor que “nome”, quando isso existir).
--   C) Só tem o NOME da turma em algum lugar? → seção 8 (precisa de coluna
--      ou tabela temporária com esse nome).
--   D) Depois de corrigir students → seção 5 (users).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1) DIAGNÓSTICO: alunos SEM turma_id mas COM matrícula em student_enrollments
-- -----------------------------------------------------------------------------
SELECT
  s.id AS student_id,
  s.name,
  s.email,
  s.turma_id,
  s.turma_ids,
  s.course_id,
  s.course_ids,
  s.user_id,
  COUNT(se.id) AS qtd_matriculas,
  ARRAY_AGG(se.turma_id ORDER BY se.created_at) AS turmas_nas_matriculas,
  ARRAY_AGG(se.course_id ORDER BY se.created_at) AS cursos_nas_matriculas
FROM students s
INNER JOIN student_enrollments se
  ON se.student_id = s.id
WHERE s.turma_id IS NULL
GROUP BY s.id, s.name, s.email, s.turma_id, s.turma_ids, s.course_id, s.course_ids, s.user_id
ORDER BY s.name;

-- Matrículas ligadas só por user_id (student_id nulo) — ajuste se aparecerem linhas
SELECT se.id, se.user_id, se.student_id, se.turma_id, se.course_id, u.email
FROM student_enrollments se
LEFT JOIN students s ON s.id = se.student_id
LEFT JOIN users u ON u.id = se.user_id
WHERE se.student_id IS NULL AND se.user_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- 2) ATUALIZAR students a partir de student_enrollments (por student_id)
--     Preenche turma_ids / course_ids com TODAS as matrículas (ordem: created_at)
--     e turma_id / course_id com a PRIMEIRA matrícula (igual ao app: “principal”).
--     Só altera quem está com turma_id nulo E (turma_ids vazio ou nulo).
-- -----------------------------------------------------------------------------

-- Descomente para executar:
/*
WITH agg AS (
  SELECT
    se.student_id,
    array_agg(se.course_id ORDER BY se.created_at ASC) AS new_course_ids,
    array_agg(se.turma_id ORDER BY se.created_at ASC) AS new_turma_ids
  FROM student_enrollments se
  INNER JOIN students s ON s.id = se.student_id
  WHERE s.turma_id IS NULL
    AND (s.turma_ids IS NULL OR s.turma_ids = '{}'::uuid[])
  GROUP BY se.student_id
)
UPDATE students s
SET
  course_ids = agg.new_course_ids,
  turma_ids = agg.new_turma_ids,
  course_id = agg.new_course_ids[1],
  turma_id = agg.new_turma_ids[1],
  updated_at = NOW()
FROM agg
WHERE s.id = agg.student_id;
*/

-- -----------------------------------------------------------------------------
-- 3) Caso: turma_ids já preenchido mas turma_id ainda nulo (só sincroniza principal)
-- -----------------------------------------------------------------------------
/*
UPDATE students s
SET
  turma_id = s.turma_ids[1],
  course_id = CASE
    WHEN s.course_ids IS NOT NULL AND cardinality(s.course_ids) > 0 THEN s.course_ids[1]
    ELSE s.course_id
  END,
  updated_at = NOW()
WHERE s.turma_id IS NULL
  AND s.turma_ids IS NOT NULL
  AND cardinality(s.turma_ids) > 0;
*/

-- -----------------------------------------------------------------------------
-- 4) Matrículas sem student_id: preencher student_id pelo user_id (se existir aluno)
--     Rode ANTES do passo 2 se o diagnóstico (1b) mostrar linhas.
-- -----------------------------------------------------------------------------
/*
UPDATE student_enrollments se
SET student_id = s.id
FROM students s
WHERE se.student_id IS NULL
  AND se.user_id IS NOT NULL
  AND s.user_id = se.user_id;
*/

-- -----------------------------------------------------------------------------
-- 5) Sincronizar users (portal login) com students — mesma turma/curso principal
-- -----------------------------------------------------------------------------
/*
UPDATE users u
SET
  turma_id = s.turma_id,
  course_id = s.course_id
FROM students s
WHERE s.user_id = u.id
  AND s.turma_id IS NOT NULL
  AND (
    u.turma_id IS DISTINCT FROM s.turma_id
    OR u.course_id IS DISTINCT FROM s.course_id
  );
-- Se sua tabela users tiver turma_ids, course_ids e updated_at, acrescente no SET acima.
*/

-- -----------------------------------------------------------------------------
-- 6) OPCIONAL: aluno sem matrícula mas em turmas.student_ids (uuid[] no Postgres)
--     Pode retornar mais de uma turma por aluno — revise antes de atualizar.
-- -----------------------------------------------------------------------------
/*
SELECT s.id, s.name, t.id AS turma_id_sugerida, t.name AS turma_nome, t.course_id
FROM students s
JOIN turmas t ON s.id = ANY (t.student_ids)
WHERE s.turma_id IS NULL;
*/

-- -----------------------------------------------------------------------------
-- 7) Alunos já “estão na turma” via turmas.student_ids, mas students.turma_id vazio
--     (não usa nome; usa o UUID já listado na turma)
-- -----------------------------------------------------------------------------
-- 7a) DIAGNÓSTICO: quem está em student_ids de alguma turma mas sem turma_id
SELECT
  s.id,
  s.name,
  s.turma_id,
  t.id AS turma_encontrada,
  t.name AS nome_da_turma,
  t.course_id
FROM students s
JOIN turmas t ON s.id = ANY (COALESCE(t.student_ids, '{}'::uuid[]))
WHERE s.turma_id IS NULL;

-- 7b) Alunos que aparecem em MAIS de uma turma (student_ids) — decida na mão antes de atualizar
SELECT s.id, s.name, COUNT(*) AS qtd_turmas
FROM students s
JOIN turmas t ON s.id = ANY (COALESCE(t.student_ids, '{}'::uuid[]))
WHERE s.turma_id IS NULL
GROUP BY s.id, s.name
HAVING COUNT(*) > 1;

-- 7c) ATUALIZAR só quem aparece em UMA turma nesse array (seguro)
/*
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
*/

-- -----------------------------------------------------------------------------
-- 8) Atualizar pelo NOME da turma (cadastro em students não tem turma_id)
--     O sistema padrão NÃO guarda nome da turma em students — você precisa de UMA
--     destas opções:
--
--     Opção 8.1 — Coluna temporária (recomendado para import/correção em massa):
--       ALTER TABLE students ADD COLUMN IF NOT EXISTS turma_nome_correcao text;
--       Preencha turma_nome_correcao igual ao nome da turma em turmas.name
--       (copiar/colar ou planilha → CSV no Table Editor).
--
--     Opção 8.2 — Ajuste o JOIN abaixo se sua coluna tiver outro nome.
--
--     Use comparação exata (trim + lower). Se nomes não batem 100%, corrija o
--     texto na coluna ou use ilike com cuidado (pode errar com nomes parecidos).
-- -----------------------------------------------------------------------------

-- 8a) PRÉVIA: aluno sem turma_id, com nome preenchido, turma encontrada
/*
SELECT
  s.id,
  s.name,
  s.turma_nome_correcao,
  t.id AS turma_id,
  t.name AS nome_cadastrado_em_turmas
FROM students s
JOIN turmas t
  ON trim(lower(t.name)) = trim(lower(s.turma_nome_correcao))
WHERE s.turma_id IS NULL
  AND s.turma_nome_correcao IS NOT NULL
  AND trim(s.turma_nome_correcao) <> '';
*/

-- 8b) Mesma coisa, mas avisa se o nome bate com MAIS de uma turma (nome duplicado)
/*
SELECT trim(lower(s.turma_nome_correcao)) AS nome_norm, COUNT(DISTINCT t.id) AS qtd
FROM students s
JOIN turmas t ON trim(lower(t.name)) = trim(lower(s.turma_nome_correcao))
WHERE s.turma_id IS NULL AND s.turma_nome_correcao IS NOT NULL
GROUP BY 1
HAVING COUNT(DISTINCT t.id) > 1;
*/

-- 8c) UPDATE (descomente só depois de conferir 8a e 8b)
/*
UPDATE students s
SET
  turma_id = t.id,
  course_id = COALESCE(s.course_id, t.course_id),
  turma_ids = ARRAY[t.id],
  course_ids = CASE
    WHEN t.course_id IS NOT NULL THEN ARRAY[t.course_id]
    ELSE COALESCE(s.course_ids, '{}'::uuid[])
  END
FROM turmas t
WHERE s.turma_id IS NULL
  AND s.turma_nome_correcao IS NOT NULL
  AND trim(s.turma_nome_correcao) <> ''
  AND trim(lower(t.name)) = trim(lower(s.turma_nome_correcao));
*/

-- -----------------------------------------------------------------------------
-- 9) OPCIONAL: inferir turma pela frequência (evento com turma_id mais frequente)
--     Útil se não tem student_ids nem nome em coluna, mas tem attendance + events.
-- -----------------------------------------------------------------------------
/*
SELECT
  a.student_id,
  e.turma_id,
  t.name AS turma_nome,
  COUNT(*) AS registros
FROM attendance a
JOIN events e ON e.id = a.event_id AND e.turma_id IS NOT NULL
JOIN turmas t ON t.id = e.turma_id
JOIN students s ON s.id = a.student_id
WHERE s.turma_id IS NULL
GROUP BY a.student_id, e.turma_id, t.name
ORDER BY a.student_id, COUNT(*) DESC;
-- Se por aluno só existir uma turma dominante, pode montar UPDATE com DISTINCT ON
-- (avançado); em caso de empate, ajuste na mão.
*/
