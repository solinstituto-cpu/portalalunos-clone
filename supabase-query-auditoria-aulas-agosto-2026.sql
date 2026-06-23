-- =============================================================================
-- Auditoria de aulas/eventos — AGOSTO/2026
-- Execute UMA query por vez no SQL Editor do Supabase.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- A) RESUMO (contagens)
-- -----------------------------------------------------------------------------
WITH periodo AS (
  SELECT
    timestamptz '2026-08-01 00:00:00' AT TIME ZONE 'America/Sao_Paulo' AS inicio,
    timestamptz '2026-09-01 00:00:00' AT TIME ZONE 'America/Sao_Paulo' AS fim
),
aulas AS (
  SELECT e.*
  FROM public.events e
  CROSS JOIN periodo p
  WHERE e.start_time >= p.inicio
    AND e.start_time < p.fim
),
auditoria AS (
  SELECT al.*
  FROM public.access_logs al
  CROSS JOIN periodo p
  WHERE al.created_at >= p.inicio
    AND al.created_at < p.fim
    AND al.resource ILIKE 'Agenda%'
    AND al.action IN ('Criação', 'Edição', 'Exclusão')
    AND al.resource NOT ILIKE '%frequência%'
)
SELECT
  (SELECT COUNT(*) FROM aulas) AS aulas_existentes_em_agosto_2026,
  (SELECT COUNT(*) FROM aulas WHERE created_at >= (SELECT inicio FROM periodo) AND created_at < (SELECT fim FROM periodo))
    AS aulas_com_created_at_em_agosto_2026,
  (SELECT COUNT(*) FROM auditoria WHERE action = 'Criação') AS registros_log_criacao_em_agosto,
  (SELECT COALESCE(SUM(
    CASE
      WHEN resource ~ 'Criou [0-9]+ evento' THEN (regexp_match(resource, 'Criou ([0-9]+) evento'))[1]::int
      WHEN action = 'Criação' THEN 1
      ELSE 0
    END
  ), 0) FROM auditoria WHERE action = 'Criação') AS eventos_criados_estimados_pelo_log,
  (SELECT COUNT(*) FROM auditoria WHERE action = 'Edição') AS registros_log_edicao_em_agosto,
  (SELECT COUNT(*) FROM auditoria WHERE action = 'Exclusão') AS registros_log_exclusao_em_agosto,
  (SELECT COALESCE(SUM(
    CASE
      WHEN resource ~ 'Excluiu [0-9]+ evento' THEN (regexp_match(resource, 'Excluiu ([0-9]+) evento'))[1]::int
      WHEN action = 'Exclusão' THEN 1
      ELSE 0
    END
  ), 0) FROM auditoria WHERE action = 'Exclusão') AS eventos_excluidos_estimados_pelo_log;


-- -----------------------------------------------------------------------------
-- B) AULAS QUE EXISTEM HOJE em agosto/2026 (as 5 do diagnóstico)
-- -----------------------------------------------------------------------------
WITH periodo AS (
  SELECT
    timestamptz '2026-08-01 00:00:00' AT TIME ZONE 'America/Sao_Paulo' AS inicio,
    timestamptz '2026-09-01 00:00:00' AT TIME ZONE 'America/Sao_Paulo' AS fim
)
SELECT
  e.id AS evento_id,
  e.title AS titulo,
  e.start_time AT TIME ZONE 'America/Sao_Paulo' AS inicio_aula_brt,
  e.end_time AT TIME ZONE 'America/Sao_Paulo' AS fim_aula_brt,
  e.status,
  e.type AS modalidade,
  t.name AS turma,
  d.name AS disciplina,
  te.name AS professor,
  e.created_at AT TIME ZONE 'America/Sao_Paulo' AS criada_no_banco_em,
  e.updated_at AT TIME ZONE 'America/Sao_Paulo' AS alterada_no_banco_em,
  CASE
    WHEN e.updated_at > e.created_at + interval '3 seconds' THEN 'Sim'
    ELSE 'Não'
  END AS foi_alterada_no_banco
FROM public.events e
CROSS JOIN periodo p
LEFT JOIN public.turmas t ON t.id = e.turma_id
LEFT JOIN public.disciplinas d ON d.id = e.disciplina_id
LEFT JOIN public.teachers te ON te.id = e.teacher_id
WHERE e.start_time >= p.inicio
  AND e.start_time < p.fim
ORDER BY e.start_time;


-- -----------------------------------------------------------------------------
-- C) TODAS as ações na Agenda em agosto/2026 — QUEM fez O QUÊ e QUANDO
-- -----------------------------------------------------------------------------
WITH periodo AS (
  SELECT
    timestamptz '2026-08-01 00:00:00' AT TIME ZONE 'America/Sao_Paulo' AS inicio,
    timestamptz '2026-09-01 00:00:00' AT TIME ZONE 'America/Sao_Paulo' AS fim
)
SELECT
  al.created_at AT TIME ZONE 'America/Sao_Paulo' AS data_hora_brt,
  al.action AS acao,
  al.user_name AS responsavel,
  al.user_role AS perfil,
  u.email AS email_responsavel,
  al.resource AS detalhe_completo,
  CASE
    WHEN al.resource ~ 'Criou [0-9]+ evento' THEN (regexp_match(al.resource, 'Criou ([0-9]+) evento'))[1]::int
    WHEN al.action = 'Criação' THEN 1
    ELSE NULL
  END AS qtd_eventos_no_log,
  CASE
    WHEN al.resource ~ '"[^"]+"' THEN (regexp_match(al.resource, '"([^"]+)"'))[1]
    ELSE NULL
  END AS titulo_extraido_do_log
FROM public.access_logs al
CROSS JOIN periodo p
LEFT JOIN public.users u ON u.id::text = al.user_id
WHERE al.created_at >= p.inicio
  AND al.created_at < p.fim
  AND al.resource ILIKE 'Agenda%'
  AND al.action IN ('Criação', 'Edição', 'Exclusão')
  AND al.resource NOT ILIKE '%frequência%'
ORDER BY al.created_at DESC;


-- -----------------------------------------------------------------------------
-- D) Histórico de QUEM criou/alterou/excluiu as 5 aulas de agosto/2026
--     (busca em access_logs de QUALQUER mês, pelo título da aula)
-- -----------------------------------------------------------------------------
WITH periodo AS (
  SELECT
    timestamptz '2026-08-01 00:00:00' AT TIME ZONE 'America/Sao_Paulo' AS inicio,
    timestamptz '2026-09-01 00:00:00' AT TIME ZONE 'America/Sao_Paulo' AS fim
),
aulas AS (
  SELECT e.id, e.title, e.start_time, e.created_at, e.updated_at
  FROM public.events e
  CROSS JOIN periodo p
  WHERE e.start_time >= p.inicio
    AND e.start_time < p.fim
)
SELECT
  a.title AS titulo_aula,
  a.start_time AT TIME ZONE 'America/Sao_Paulo' AS inicio_aula_brt,
  al.created_at AT TIME ZONE 'America/Sao_Paulo' AS acao_em_brt,
  al.action AS acao,
  al.user_name AS responsavel,
  al.user_role AS perfil,
  al.resource AS detalhe
FROM aulas a
LEFT JOIN public.access_logs al
  ON al.resource ILIKE 'Agenda%'
 AND al.action IN ('Criação', 'Edição', 'Exclusão')
 AND al.resource NOT ILIKE '%frequência%'
 AND al.resource ILIKE ('%' || a.title || '%')
ORDER BY a.start_time, al.created_at;
