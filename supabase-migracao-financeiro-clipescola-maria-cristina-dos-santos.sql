-- =============================================================================
-- Migração financeira — Planilha Base 15.06.2026 ClipEscola (Maria Cristina dos Santos)
--
-- Regras:
--   • Identificador: nome + e-mail (ambos quando houver e-mail)
--   • Não cria alunos; não cria matrículas/contratos novos
--   • Vincula ao PRIMEIRO contrato (matrícula mais antiga do aluno)
--   • Insere SOMENTE as linhas presentes na planilha (sem completar 1/N)
--
-- Ordem:
--   1) Relatório de alunos NÃO encontrados
--   2) Conferência: primeiro contrato que receberá o financeiro
--   3) Migração: rode só o bloco BEGIN … COMMIT
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS unaccent;

-- =============================================================================
-- 1) RELATÓRIO — alunos da planilha NÃO encontrados no sistema
-- =============================================================================
WITH csv_alunos AS (
  SELECT * FROM (VALUES
    ('Maria Cristina dos Santos', 'somentecris0320@gmail.com')
  ) AS t(csv_nome, csv_email)
),
encontrados AS (
  SELECT DISTINCT ON (c.csv_nome, c.csv_email)
    c.csv_nome, c.csv_email, s.id AS student_id, s.name AS student_name, s.email AS student_email
  FROM csv_alunos c
  JOIN students s ON (
    (
      c.csv_email IS NOT NULL AND c.csv_email <> ''
      AND lower(trim(coalesce(s.email, ''))) = c.csv_email
      AND unaccent(lower(s.name)) = unaccent(lower(c.csv_nome))
    )
    OR (
      c.csv_email IS NOT NULL AND c.csv_email <> ''
      AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = c.csv_email
      AND unaccent(lower(s.name)) = unaccent(lower(c.csv_nome))
    )
    OR (
      (c.csv_email IS NULL OR c.csv_email = '')
      AND unaccent(lower(s.name)) = unaccent(lower(c.csv_nome))
    )
  )
  ORDER BY c.csv_nome, c.csv_email, s.created_at NULLS LAST
)
SELECT
  c.csv_nome AS nome_planilha,
  coalesce(c.csv_email, '') AS email_planilha,
  e.student_id,
  e.student_name AS nome_sistema,
  e.student_email AS email_sistema,
  CASE WHEN e.student_id IS NULL THEN 'NÃO ENCONTRADO' ELSE 'ENCONTRADO' END AS status
FROM csv_alunos c
LEFT JOIN encontrados e
  ON e.csv_nome = c.csv_nome AND e.csv_email IS NOT DISTINCT FROM c.csv_email
ORDER BY status DESC, c.csv_nome;

-- Somente NÃO encontrados:
SELECT nome_planilha, email_planilha
FROM (
  WITH csv_alunos AS (
    SELECT * FROM (VALUES
    ('Maria Cristina dos Santos', 'somentecris0320@gmail.com')
    ) AS t(csv_nome, csv_email)
  ),
  encontrados AS (
    SELECT DISTINCT ON (c.csv_nome, c.csv_email) c.csv_nome, c.csv_email, s.id AS student_id
    FROM csv_alunos c
    JOIN students s ON (
    (
      c.csv_email IS NOT NULL AND c.csv_email <> ''
      AND lower(trim(coalesce(s.email, ''))) = c.csv_email
      AND unaccent(lower(s.name)) = unaccent(lower(c.csv_nome))
    )
    OR (
      c.csv_email IS NOT NULL AND c.csv_email <> ''
      AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = c.csv_email
      AND unaccent(lower(s.name)) = unaccent(lower(c.csv_nome))
    )
    OR (
      (c.csv_email IS NULL OR c.csv_email = '')
      AND unaccent(lower(s.name)) = unaccent(lower(c.csv_nome))
    )
  )
    ORDER BY c.csv_nome, c.csv_email, s.created_at NULLS LAST
  )
  SELECT c.csv_nome AS nome_planilha, coalesce(c.csv_email, '') AS email_planilha, e.student_id
  FROM csv_alunos c
  LEFT JOIN encontrados e ON e.csv_nome = c.csv_nome AND e.csv_email IS NOT DISTINCT FROM c.csv_email
) sub WHERE student_id IS NULL ORDER BY nome_planilha;

-- =============================================================================
-- 2) CONFERÊNCIA — primeiro contrato (matrícula) que receberá o financeiro
-- =============================================================================
WITH csv_alunos AS (
  SELECT * FROM (VALUES
    ('Maria Cristina dos Santos', 'somentecris0320@gmail.com')
  ) AS t(csv_nome, csv_email)
),
aluno AS (
  SELECT DISTINCT ON (c.csv_nome, c.csv_email)
    c.csv_nome, c.csv_email, s.id AS student_id, s.name AS student_name
  FROM csv_alunos c
  JOIN students s ON (
    (
      c.csv_email IS NOT NULL AND c.csv_email <> ''
      AND lower(trim(coalesce(s.email, ''))) = c.csv_email
      AND unaccent(lower(s.name)) = unaccent(lower(c.csv_nome))
    )
    OR (
      c.csv_email IS NOT NULL AND c.csv_email <> ''
      AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = c.csv_email
      AND unaccent(lower(s.name)) = unaccent(lower(c.csv_nome))
    )
    OR (
      (c.csv_email IS NULL OR c.csv_email = '')
      AND unaccent(lower(s.name)) = unaccent(lower(c.csv_nome))
    )
  )
  ORDER BY c.csv_nome, c.csv_email, s.created_at NULLS LAST
),
primeiro_contrato AS (
  SELECT DISTINCT ON (a.csv_nome, a.csv_email)
    a.csv_nome, a.csv_email, a.student_id, a.student_name,
    e.id AS enrollment_id,
    co.name AS curso,
    t.name AS turma,
    e.created_at AS matricula_desde
  FROM aluno a
  LEFT JOIN student_enrollments e ON e.student_id = a.student_id
  LEFT JOIN courses co ON co.id = e.course_id
  LEFT JOIN turmas t ON t.id = e.turma_id
  ORDER BY a.csv_nome, a.csv_email, e.created_at ASC NULLS LAST
)
SELECT
  c.csv_nome AS nome_planilha,
  coalesce(c.csv_email, '') AS email_planilha,
  p.student_name AS nome_sistema,
  p.enrollment_id,
  p.curso,
  p.turma,
  p.matricula_desde,
  CASE
    WHEN p.student_id IS NULL THEN 'PENDENTE — aluno não encontrado'
    WHEN p.enrollment_id IS NULL THEN 'PENDENTE — sem matrícula/contrato'
    ELSE 'OK — primeiro contrato'
  END AS aviso
FROM csv_alunos c
LEFT JOIN primeiro_contrato p
  ON p.csv_nome = c.csv_nome AND p.csv_email IS NOT DISTINCT FROM c.csv_email
ORDER BY aviso DESC, c.csv_nome;

-- =============================================================================
-- 3) MIGRAÇÃO — selecione e execute APENAS da linha BEGIN até COMMIT
-- =============================================================================
BEGIN;

CREATE TEMP TABLE mig_contrato (
  csv_nome text NOT NULL,
  csv_email text,
  num_parcelas int NOT NULL,
  data_vencimento date NOT NULL,
  dia_vencimento_parcelas int NOT NULL,
  valor_sem_desconto numeric(10,2) NOT NULL,
  valor_com_desconto numeric(10,2) NOT NULL,
  valor_matricula numeric(10,2),
  data_inicio_prevista date,
  linhas_planilha int NOT NULL
);

INSERT INTO mig_contrato (
  csv_nome, csv_email, num_parcelas, data_vencimento, dia_vencimento_parcelas,
  valor_sem_desconto, valor_com_desconto, valor_matricula, data_inicio_prevista, linhas_planilha
) VALUES
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 25, '2026-06-01'::date, 1, 616.40, 308.20, NULL, NULL, 25);

CREATE TEMP TABLE mig_csv_parcelas (
  csv_nome text NOT NULL,
  csv_email text,
  parcela_numero int NOT NULL,
  parcela_planilha int,
  plano_total int,
  valor_cheio numeric(10,2) NOT NULL,
  valor_desc numeric(10,2) NOT NULL,
  data_vencimento date NOT NULL,
  data_pagamento date,
  status_csv text,
  valor_pago numeric(10,2) NOT NULL,
  linha_tipo text NOT NULL
);

INSERT INTO mig_csv_parcelas (
  csv_nome, csv_email, parcela_numero, parcela_planilha, plano_total,
  valor_cheio, valor_desc, data_vencimento, data_pagamento, status_csv, valor_pago, linha_tipo
) VALUES
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 1, 1, 25, 616.40, 308.20, '2026-06-01'::date, '2026-06-01'::date, 'Recebido', 308.20, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 2, 2, 25, 616.40, 308.20, '2026-06-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 3, 3, 25, 616.40, 308.20, '2026-07-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 4, 4, 25, 616.40, 308.20, '2026-08-31'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 5, 5, 25, 616.40, 308.20, '2026-09-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 6, 6, 25, 616.40, 308.20, '2026-10-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 7, 7, 25, 616.40, 308.20, '2026-11-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 8, 8, 25, 616.40, 308.20, '2026-12-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 9, 9, 25, 616.40, 308.20, '2027-02-01'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 10, 10, 25, 616.40, 308.20, '2027-03-01'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 11, 11, 25, 616.40, 308.20, '2027-03-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 12, 12, 25, 616.40, 308.20, '2027-04-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 13, 13, 25, 616.40, 308.20, '2027-05-31'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 14, 14, 25, 616.40, 308.20, '2027-06-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 15, 15, 25, 616.40, 308.20, '2027-07-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 16, 16, 25, 616.40, 308.20, '2027-08-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 17, 17, 25, 616.40, 308.20, '2027-09-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 18, 18, 25, 616.40, 308.20, '2027-11-01'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 19, 19, 25, 616.40, 308.20, '2027-11-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 20, 20, 25, 616.40, 308.20, '2027-12-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 21, 21, 25, 616.40, 308.20, '2028-01-31'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 22, 22, 25, 616.40, 308.20, '2028-03-01'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 23, 23, 25, 616.40, 308.20, '2028-03-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 24, 24, 25, 616.40, 308.20, '2028-05-02'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Maria Cristina dos Santos', 'somentecris0320@gmail.com', 25, 25, 25, 616.40, 308.20, '2028-05-30'::date, NULL, 'Em Aberto', 0.00, 'mensal');

-- Remove duplicatas (mesmo aluno + mesmo nº parcela): prioriza plano maior
CREATE TEMP TABLE mig_parcelas_unicas AS
SELECT DISTINCT ON (csv_nome, csv_email, parcela_numero)
  csv_nome, csv_email, parcela_numero, parcela_planilha, plano_total,
  valor_cheio, valor_desc, data_vencimento, data_pagamento, status_csv, valor_pago, linha_tipo
FROM mig_csv_parcelas
ORDER BY csv_nome, csv_email, parcela_numero, plano_total DESC, data_vencimento DESC;

CREATE TEMP TABLE mig_resolve AS
WITH alunos_csv AS (
  SELECT csv_nome, csv_email FROM mig_contrato
),
aluno_match AS (
  SELECT DISTINCT ON (c.csv_nome, c.csv_email)
    c.csv_nome, c.csv_email, s.id AS student_id, s.name AS student_name
  FROM alunos_csv c
  JOIN students s ON (
    (
      c.csv_email IS NOT NULL AND c.csv_email <> ''
      AND lower(trim(coalesce(s.email, ''))) = c.csv_email
      AND unaccent(lower(s.name)) = unaccent(lower(c.csv_nome))
    )
    OR (
      c.csv_email IS NOT NULL AND c.csv_email <> ''
      AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = c.csv_email
      AND unaccent(lower(s.name)) = unaccent(lower(c.csv_nome))
    )
    OR (
      (c.csv_email IS NULL OR c.csv_email = '')
      AND unaccent(lower(s.name)) = unaccent(lower(c.csv_nome))
    )
  )
  ORDER BY c.csv_nome, c.csv_email, s.created_at NULLS LAST
),
primeiro_contrato AS (
  SELECT DISTINCT ON (a.csv_nome, a.csv_email)
    a.csv_nome, a.csv_email, a.student_id, a.student_name, e.id AS enrollment_id
  FROM aluno_match a
  LEFT JOIN student_enrollments e ON e.student_id = a.student_id
  ORDER BY a.csv_nome, a.csv_email, e.created_at ASC NULLS LAST
)
SELECT * FROM primeiro_contrato;

-- Atualiza cabeçalho do PRIMEIRO contrato
UPDATE student_enrollments e
SET
  num_parcelas = c.num_parcelas,
  data_vencimento = c.data_vencimento,
  dia_vencimento_parcelas = c.dia_vencimento_parcelas,
  valor_sem_desconto = c.valor_sem_desconto,
  valor_com_desconto = c.valor_com_desconto,
  valor_matricula = coalesce(c.valor_matricula, e.valor_matricula),
  data_inicio_prevista = coalesce(e.data_inicio_prevista, c.data_inicio_prevista),
  updated_at = NOW()
FROM mig_resolve r
JOIN mig_contrato c
  ON c.csv_nome = r.csv_nome AND c.csv_email IS NOT DISTINCT FROM r.csv_email
WHERE e.id = r.enrollment_id
  AND r.student_id IS NOT NULL
  AND r.enrollment_id IS NOT NULL;

-- Overrides: somente linhas da planilha
INSERT INTO enrollment_parcela_overrides (
  enrollment_id, parcela_numero, data_vencimento_override, valor_override,
  valor_sem_desconto_override, motivo
)
SELECT
  r.enrollment_id,
  p.parcela_numero,
  p.data_vencimento,
  p.valor_desc,
  p.valor_cheio,
  'Migração ClipEscola Maria Cristina dos Santos — parcela ' || p.parcela_planilha || '/' || p.plano_total
FROM mig_parcelas_unicas p
JOIN mig_resolve r
  ON r.csv_nome = p.csv_nome AND r.csv_email IS NOT DISTINCT FROM p.csv_email
WHERE r.enrollment_id IS NOT NULL
ON CONFLICT (enrollment_id, parcela_numero) DO UPDATE SET
  data_vencimento_override = EXCLUDED.data_vencimento_override,
  valor_override = EXCLUDED.valor_override,
  valor_sem_desconto_override = EXCLUDED.valor_sem_desconto_override,
  motivo = EXCLUDED.motivo;

-- Baixas: somente linhas Recebido na planilha
INSERT INTO student_finance_payments (
  student_id, enrollment_id, parcela_numero, valor_parcela, valor_pago,
  data_vencimento, data_pagamento
)
SELECT
  r.student_id,
  r.enrollment_id,
  p.parcela_numero,
  p.valor_desc,
  p.valor_pago,
  p.data_vencimento,
  coalesce(p.data_pagamento, p.data_vencimento)
FROM mig_parcelas_unicas p
JOIN mig_resolve r
  ON r.csv_nome = p.csv_nome AND r.csv_email IS NOT DISTINCT FROM p.csv_email
WHERE r.enrollment_id IS NOT NULL
  AND p.status_csv = 'Recebido'
  AND p.valor_pago > 0
ON CONFLICT (student_id, enrollment_id, parcela_numero) DO UPDATE SET
  valor_parcela = EXCLUDED.valor_parcela,
  valor_pago = EXCLUDED.valor_pago,
  data_vencimento = EXCLUDED.data_vencimento,
  data_pagamento = EXCLUDED.data_pagamento;

-- Resultado da migração
SELECT
  c.csv_nome AS nome_planilha,
  coalesce(c.csv_email, '') AS email_planilha,
  r.student_name AS nome_sistema,
  r.enrollment_id,
  c.linhas_planilha AS parcelas_na_planilha,
  c.num_parcelas AS num_parcelas_contrato,
  CASE
    WHEN r.student_id IS NULL THEN 'NÃO MIGRADO — aluno não encontrado'
    WHEN r.enrollment_id IS NULL THEN 'NÃO MIGRADO — sem contrato/matrícula'
    ELSE 'MIGRADO'
  END AS status
FROM mig_contrato c
LEFT JOIN mig_resolve r
  ON r.csv_nome = c.csv_nome AND r.csv_email IS NOT DISTINCT FROM c.csv_email
ORDER BY status, c.csv_nome;

COMMIT;
