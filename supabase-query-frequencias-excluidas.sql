-- =============================================================================
-- Listar frequências (attendance) EXCLUÍDAS — tabela data_change_audit
-- =============================================================================
-- Pré-requisito: trigger de auditoria em `attendance` (supabase-audit-students-users.sql).
-- Rode no SQL Editor do Supabase.
-- =============================================================================

SELECT
  d.changed_at AS excluido_em,
  d.row_id AS id_frequencia,
  (d.old_data->>'date')::date AS data_aula,
  d.old_data->>'status' AS status,
  d.old_data->>'student_id' AS student_id,
  s.name AS nome_aluno,
  d.old_data->>'user_id' AS user_id,
  d.old_data->>'event_id' AS event_id,
  d.old_data->>'turma_id' AS turma_id,
  d.old_data->>'disciplina_id' AS disciplina_id,
  d.old_data->>'course_id' AS course_id,
  NULLIF(trim(d.old_data->>'justification'), '') AS justificativa,
  d.old_data->>'registered_by' AS registrado_por,
  d.old_data->>'registered_at' AS registrado_em,
  d.old_data->>'created_at' AS criado_em_origem
FROM public.data_change_audit d
LEFT JOIN public.students s ON s.id::text = d.old_data->>'student_id'
WHERE d.table_name = 'attendance'
  AND d.op = 'DELETE'
ORDER BY d.changed_at DESC;

-- ---------------------------------------------------------------------------
-- Opcional: só resumo, sem JOIN (descomente e rode separado se preferir)
-- ---------------------------------------------------------------------------
/*
SELECT
  d.changed_at AS excluido_em,
  d.row_id AS id_frequencia,
  (d.old_data->>'date')::date AS data_aula,
  d.old_data->>'status' AS status,
  d.old_data->>'student_id' AS student_id,
  d.old_data->>'event_id' AS event_id,
  d.old_data->>'turma_id' AS turma_id,
  d.old_data AS payload_json_completo
FROM public.data_change_audit d
WHERE d.table_name = 'attendance' AND d.op = 'DELETE'
ORDER BY d.changed_at DESC;
*/

-- ---------------------------------------------------------------------------
-- Opcional: quantas exclusões por mês (descomente para rodar)
-- ---------------------------------------------------------------------------
/*
SELECT
  date_trunc('month', d.changed_at AT TIME ZONE 'America/Sao_Paulo') AS mes,
  count(*)::int AS qtd_exclusoes
FROM public.data_change_audit d
WHERE d.table_name = 'attendance' AND d.op = 'DELETE'
GROUP BY 1
ORDER BY 1 DESC;
*/
