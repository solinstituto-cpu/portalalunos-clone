-- Extensão para comparar nomes sem acento (rode uma vez se necessário)
CREATE EXTENSION IF NOT EXISTS unaccent;

-- =============================================================================
-- Migração financeira — CSV parcelas (sem turma na planilha)
--
-- Match: nome + e-mail do aluno (ou responsável financeiro).
-- Matrícula: qualquer student_enrollments do aluno (prioriza sem financeiro).
--
-- 1) CONFERÊNCIA — alunos não encontrados
-- 2) CONFERÊNCIA — qual matrícula será usada
-- 3) MIGRAÇÃO — bloco BEGIN…COMMIT (rode só este bloco para migrar)
-- =============================================================================

-- =============================================================================
-- CONFERÊNCIA: alunos do CSV não encontrados no sistema
-- (match por e-mail do aluno, e-mail do responsável financeiro ou nome similar)
-- =============================================================================
WITH csv_alunos AS (
  SELECT * FROM (VALUES
    ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br'),
    ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com'),
    ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com'),
    ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com'),
    ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com'),
    ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com'),
    ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br'),
    ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com'),
    ('JESSICA PEREIRA DOS SANTOS', 'jess.psantos1993@gmail.com'),
    ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com'),
    ('Josival Inácio da Silva', 'josivalcs@gmail.com'),
    ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com'),
    ('KARLA MACHADO', 'krl.estetica@gmail.com'),
    ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com'),
    ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com'),
    ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com'),
    ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com'),
    ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com'),
    ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com'),
    ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com'),
    ('OMAR HENRIQUE DOS REIS SILVA', NULL),
    ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com'),
    ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com'),
    ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com')
  ) AS t(csv_nome, csv_email)
),
encontrados AS (
  SELECT DISTINCT ON (c.csv_nome, c.csv_email)
    c.csv_nome,
    c.csv_email,
    s.id AS student_id,
    s.name AS student_name,
    s.email AS student_email,
    CASE
      WHEN c.csv_email <> '' AND lower(trim(coalesce(s.email, ''))) = c.csv_email THEN 'email_aluno'
      WHEN c.csv_email <> '' AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = c.csv_email THEN 'email_resp_financeiro'
      WHEN s.name ILIKE '%' || split_part(c.csv_nome, ' ', 1) || '%' THEN 'nome_parcial'
      ELSE 'outro'
    END AS match_tipo
  FROM csv_alunos c
  JOIN students s ON (
    (c.csv_email <> '' AND lower(trim(coalesce(s.email, ''))) = c.csv_email)
    OR (c.csv_email <> '' AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = c.csv_email)
    OR unaccent(lower(s.name)) = unaccent(lower(c.csv_nome))
    OR s.name ILIKE '%' || split_part(c.csv_nome, ' ', 1) || '%' AND s.name ILIKE '%' || split_part(c.csv_nome, ' ', array_length(string_to_array(trim(c.csv_nome), ' '), 1)) || '%'
  )
  ORDER BY c.csv_nome, c.csv_email,
    CASE
      WHEN c.csv_email <> '' AND lower(trim(coalesce(s.email, ''))) = c.csv_email THEN 0
      WHEN c.csv_email <> '' AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = c.csv_email THEN 1
      WHEN unaccent(lower(s.name)) = unaccent(lower(c.csv_nome)) THEN 2
      ELSE 3
    END
)
SELECT
  c.csv_nome AS nome_planilha,
  c.csv_email AS email_planilha,
  e.student_id,
  e.student_name AS nome_sistema,
  e.student_email AS email_sistema,
  e.match_tipo,
  CASE WHEN e.student_id IS NULL THEN 'PENDENTE — não encontrado' ELSE 'OK' END AS status
FROM csv_alunos c
LEFT JOIN encontrados e ON e.csv_nome = c.csv_nome AND e.csv_email IS NOT DISTINCT FROM c.csv_email
ORDER BY status DESC, c.csv_nome;

-- Somente pendentes (não encontrados no sistema):
SELECT nome_planilha, email_planilha, status
FROM (
  WITH csv_alunos AS (
    SELECT * FROM (VALUES
    ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br'),
    ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com'),
    ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com'),
    ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com'),
    ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com'),
    ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com'),
    ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br'),
    ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com'),
    ('JESSICA PEREIRA DOS SANTOS', 'jess.psantos1993@gmail.com'),
    ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com'),
    ('Josival Inácio da Silva', 'josivalcs@gmail.com'),
    ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com'),
    ('KARLA MACHADO', 'krl.estetica@gmail.com'),
    ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com'),
    ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com'),
    ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com'),
    ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com'),
    ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com'),
    ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com'),
    ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com'),
    ('OMAR HENRIQUE DOS REIS SILVA', NULL),
    ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com'),
    ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com'),
    ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com')
    ) AS t(csv_nome, csv_email)
  ),
  encontrados AS (
    SELECT DISTINCT ON (c.csv_nome, c.csv_email)
      c.csv_nome, c.csv_email, s.id AS student_id
    FROM csv_alunos c
    JOIN students s ON (
      (c.csv_email IS NOT NULL AND c.csv_email <> '' AND lower(trim(coalesce(s.email, ''))) = c.csv_email)
      OR (c.csv_email IS NOT NULL AND c.csv_email <> '' AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = c.csv_email)
      OR unaccent(lower(s.name)) = unaccent(lower(c.csv_nome))
    )
    ORDER BY c.csv_nome, c.csv_email, s.created_at NULLS LAST
  )
  SELECT
    c.csv_nome AS nome_planilha,
    coalesce(c.csv_email, '') AS email_planilha,
    CASE WHEN e.student_id IS NULL THEN 'PENDENTE' ELSE 'OK' END AS status
  FROM csv_alunos c
  LEFT JOIN encontrados e ON e.csv_nome = c.csv_nome AND e.csv_email IS NOT DISTINCT FROM c.csv_email
) sub
WHERE status = 'PENDENTE'
ORDER BY nome_planilha;

-- =============================================================================
-- CONFERÊNCIA: qual matrícula receberá o financeiro (por aluno da planilha)
-- =============================================================================
WITH csv_alunos AS (
  SELECT * FROM (VALUES
    ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br'),
    ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com'),
    ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com'),
    ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com'),
    ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com'),
    ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com'),
    ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br'),
    ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com'),
    ('JESSICA PEREIRA DOS SANTOS', 'jess.psantos1993@gmail.com'),
    ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com'),
    ('Josival Inácio da Silva', 'josivalcs@gmail.com'),
    ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com'),
    ('KARLA MACHADO', 'krl.estetica@gmail.com'),
    ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com'),
    ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com'),
    ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com'),
    ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com'),
    ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com'),
    ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com'),
    ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com'),
    ('OMAR HENRIQUE DOS REIS SILVA', NULL),
    ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com'),
    ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com'),
    ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com')
  ) AS t(csv_nome, csv_email)
),
aluno AS (
  SELECT DISTINCT ON (c.csv_nome, c.csv_email)
    c.csv_nome, c.csv_email, s.id AS student_id, s.name AS student_name
  FROM csv_alunos c
  JOIN students s ON (
    (c.csv_email IS NOT NULL AND c.csv_email <> '' AND lower(trim(coalesce(s.email, ''))) = c.csv_email)
    OR (c.csv_email IS NOT NULL AND c.csv_email <> '' AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = c.csv_email)
    OR unaccent(lower(s.name)) = unaccent(lower(c.csv_nome))
  )
  ORDER BY c.csv_nome, c.csv_email,
    CASE
      WHEN c.csv_email <> '' AND lower(trim(coalesce(s.email, ''))) = c.csv_email THEN 0
      WHEN c.csv_email <> '' AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = c.csv_email THEN 1
      ELSE 2
    END,
    s.created_at NULLS LAST
),
matricula_escolhida AS (
  SELECT DISTINCT ON (a.csv_nome, a.csv_email)
    a.csv_nome, a.csv_email, a.student_id, a.student_name,
    e.id AS enrollment_id,
    c.name AS curso,
    t.name AS turma,
    e.num_parcelas, e.data_vencimento,
    CASE
      WHEN coalesce(e.num_parcelas, 0) = 0
       AND e.data_vencimento IS NULL
       AND coalesce(e.valor_sem_desconto, 0) = 0
       AND coalesce(e.valor_com_desconto, 0) = 0
      THEN 'sem financeiro (prioridade)'
      ELSE 'já tinha financeiro (fallback)'
    END AS motivo_escolha
  FROM aluno a
  JOIN student_enrollments e ON e.student_id = a.student_id
  LEFT JOIN courses c ON c.id = e.course_id
  LEFT JOIN turmas t ON t.id = e.turma_id
  ORDER BY a.csv_nome, a.csv_email,
    CASE
      WHEN coalesce(e.num_parcelas, 0) = 0
       AND e.data_vencimento IS NULL
       AND coalesce(e.valor_sem_desconto, 0) = 0
       AND coalesce(e.valor_com_desconto, 0) = 0
      THEN 0 ELSE 1
    END,
    e.created_at NULLS LAST
),
qtd_matriculas AS (
  SELECT a.student_id, count(*)::int AS total_matriculas
  FROM aluno a
  JOIN student_enrollments e ON e.student_id = a.student_id
  GROUP BY a.student_id
)
SELECT
  c.csv_nome AS nome_planilha,
  coalesce(c.csv_email, '') AS email_planilha,
  m.student_name AS nome_sistema,
  m.enrollment_id,
  m.curso,
  m.turma,
  m.motivo_escolha,
  q.total_matriculas,
  CASE
    WHEN m.enrollment_id IS NULL THEN 'SEM MATRÍCULA'
    WHEN q.total_matriculas > 1 THEN 'ATENÇÃO — várias matrículas'
    ELSE 'OK'
  END AS aviso
FROM csv_alunos c
LEFT JOIN matricula_escolhida m ON m.csv_nome = c.csv_nome AND m.csv_email IS NOT DISTINCT FROM c.csv_email
LEFT JOIN qtd_matriculas q ON q.student_id = m.student_id
ORDER BY aviso DESC, c.csv_nome;

-- =============================================================================
-- MIGRAÇÃO (SQL puro — selecione e rode APENAS da linha BEGIN até COMMIT)
-- Não use bloco DO $$: o Supabase quebra em ; e causa erro v_student_id.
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
  data_inicio_prevista date
);

INSERT INTO mig_contrato (
  csv_nome, csv_email, num_parcelas, data_vencimento, dia_vencimento_parcelas,
  valor_sem_desconto, valor_com_desconto, valor_matricula, data_inicio_prevista
) VALUES
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 30, '2026-04-17'::date, 17, 513.66, 398.09, NULL, NULL),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 25, '2026-05-11'::date, 11, 616.40, 308.20, NULL, NULL),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 25, '2026-05-11'::date, 11, 616.40, 308.20, 198.00, '2026-04-30'::date),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 25, '2026-02-09'::date, 9, 616.40, 493.12, 120.00, '2026-01-28'::date),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 25, '2025-10-08'::date, 8, 614.10, 491.28, 89.99, '2025-09-22'::date),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 25, '2026-01-20'::date, 20, 555.00, 388.50, 198.00, '2025-11-21'::date),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 25, '2026-01-12'::date, 12, 616.40, 523.94, NULL, NULL),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 28, '2025-11-07'::date, 7, 495.54, 346.88, 109.90, '2025-10-20'::date),
  ('JESSICA PEREIRA DOS SANTOS', 'jess.psantos1993@gmail.com', 29, '2025-11-07'::date, 7, 478.45, 334.92, 89.90, '2025-10-14'::date),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 25, '2025-08-08'::date, 8, 555.00, 360.75, 198.00, '2025-07-24'::date),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 25, '2026-02-09'::date, 9, 616.40, 462.30, 79.00, '2025-12-30'::date),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 25, '2025-10-08'::date, 8, 555.00, 388.50, 99.90, '2025-09-30'::date),
  ('KARLA MACHADO', 'krl.estetica@gmail.com', 25, '2025-09-30'::date, 30, 8700.00, 8700.00, 198.00, '2025-07-01'::date),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 25, '2025-09-08'::date, 8, 616.40, 493.12, 198.00, '2025-06-25'::date),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 25, '2025-05-08'::date, 8, 619.00, 433.30, 109.90, '2025-04-24'::date),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 25, '2025-07-25'::date, 25, 555.00, 360.75, 198.00, '2025-06-13'::date),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 24, '2026-05-05'::date, 5, 642.08, 385.25, NULL, NULL),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 25, '2025-08-08'::date, 8, 616.40, 493.12, 109.99, '2025-07-25'::date),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 28, '2025-05-08'::date, 8, 481.15, 336.81, 89.99, '2025-04-22'::date),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 25, '2025-08-08'::date, 8, 616.40, 493.12, 198.00, '2025-06-25'::date),
  ('OMAR HENRIQUE DOS REIS SILVA', NULL, 16, '2026-02-18'::date, 18, 619.00, 433.30, 504.99, '2026-01-27'::date),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 25, '2025-10-08'::date, 8, 555.00, 360.75, 198.00, '2025-07-01'::date),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 28, '2025-11-06'::date, 6, 550.35, 412.76, 89.90, '2025-09-10'::date),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 25, '2025-05-27'::date, 27, 619.00, 464.25, 109.99, '2025-05-19'::date);

CREATE TEMP TABLE mig_csv_parcelas (
  csv_nome text NOT NULL,
  csv_email text,
  parcela_numero int NOT NULL,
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
  csv_nome, csv_email, parcela_numero, plano_total, valor_cheio, valor_desc,
  data_vencimento, data_pagamento, status_csv, valor_pago, linha_tipo
) VALUES
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 1, 30, 513.66, 398.09, '2026-04-17'::date, '2026-04-29'::date, 'Recebido', 398.09, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 2, 30, 513.66, 398.09, '2026-05-11'::date, '2026-06-10'::date, 'Recebido', 529.03, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 3, 30, 513.66, 398.09, '2026-06-10'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 4, 30, 513.66, 398.09, '2026-07-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 5, 30, 513.66, 398.09, '2026-08-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 6, 30, 513.66, 398.09, '2026-09-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 7, 30, 513.66, 398.09, '2026-10-13'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 8, 30, 513.66, 398.09, '2026-11-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 9, 30, 513.66, 398.09, '2026-12-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 10, 30, 513.66, 398.09, '2027-01-11'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 11, 30, 513.66, 398.09, '2027-02-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 12, 30, 513.66, 398.09, '2027-03-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 13, 30, 513.66, 398.09, '2027-04-12'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 14, 30, 513.66, 398.09, '2027-05-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 15, 30, 513.66, 398.09, '2027-06-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 16, 30, 513.66, 398.09, '2027-07-12'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 17, 30, 513.66, 398.09, '2027-08-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 18, 30, 513.66, 398.09, '2027-09-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 19, 30, 513.66, 398.09, '2027-10-11'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 20, 30, 513.66, 398.09, '2027-11-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 21, 30, 513.66, 398.09, '2027-12-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 22, 30, 513.66, 398.09, '2028-01-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 23, 30, 513.66, 398.09, '2028-02-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 24, 30, 513.66, 398.09, '2028-03-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 25, 30, 513.66, 398.09, '2028-04-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 26, 30, 513.66, 398.09, '2028-05-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 27, 30, 513.66, 398.09, '2028-06-12'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 28, 30, 513.66, 398.09, '2028-07-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 29, 30, 513.66, 398.09, '2028-08-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Andreia Aparecida Gorgonha da Silva', 'deiaesp@yahoo.com.br', 30, 30, 513.66, 398.09, '2028-09-11'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 1, 25, 616.40, 308.20, '2026-05-11'::date, '2026-05-11'::date, 'Recebido', 308.20, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 2, 25, 616.40, 308.20, '2026-06-10'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 3, 25, 616.40, 308.20, '2026-07-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 4, 25, 616.40, 308.20, '2026-08-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 5, 25, 616.40, 308.20, '2026-09-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 6, 25, 616.40, 308.20, '2026-10-13'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 7, 25, 616.40, 308.20, '2026-11-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 8, 25, 616.40, 308.20, '2026-12-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 9, 25, 616.40, 308.20, '2027-01-11'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 10, 25, 616.40, 308.20, '2027-02-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 11, 25, 616.40, 308.20, '2027-03-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 12, 25, 616.40, 308.20, '2027-04-12'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 13, 25, 616.40, 308.20, '2027-05-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 14, 25, 616.40, 308.20, '2027-06-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 15, 25, 616.40, 308.20, '2027-07-12'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 16, 25, 616.40, 308.20, '2027-08-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 17, 25, 616.40, 308.20, '2027-09-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 18, 25, 616.40, 308.20, '2027-10-11'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 19, 25, 616.40, 308.20, '2027-11-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 20, 25, 616.40, 308.20, '2027-12-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 21, 25, 616.40, 308.20, '2028-01-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 22, 25, 616.40, 308.20, '2028-02-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 23, 25, 616.40, 308.20, '2028-03-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 24, 25, 616.40, 308.20, '2028-04-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camila de Lima Cardoso', 'camilavicardoso@hotmail.com', 25, 25, 616.40, 308.20, '2028-05-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 1, 25, 616.40, 308.20, '2026-05-11'::date, '2026-05-11'::date, 'Recebido', 308.20, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 2, 25, 616.40, 308.20, '2026-06-10'::date, '2026-06-10'::date, 'Recebido', 308.20, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 3, 25, 616.40, 308.20, '2026-07-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 4, 25, 616.40, 308.20, '2026-08-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 5, 25, 616.40, 308.20, '2026-09-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 6, 25, 616.40, 308.20, '2026-10-13'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 7, 25, 616.40, 308.20, '2026-11-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 8, 25, 616.40, 308.20, '2026-12-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 9, 25, 616.40, 308.20, '2027-01-11'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 10, 25, 616.40, 308.20, '2027-02-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 11, 25, 616.40, 308.20, '2027-03-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 12, 25, 616.40, 308.20, '2027-04-12'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 13, 25, 616.40, 308.20, '2027-05-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 14, 25, 616.40, 308.20, '2027-06-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 15, 25, 616.40, 308.20, '2027-07-12'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 16, 25, 616.40, 308.20, '2027-08-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 17, 25, 616.40, 308.20, '2027-09-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 18, 25, 616.40, 308.20, '2027-10-11'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 19, 25, 616.40, 308.20, '2027-11-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 20, 25, 616.40, 308.20, '2027-12-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 21, 25, 616.40, 308.20, '2028-01-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 22, 25, 616.40, 308.20, '2028-02-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 23, 25, 616.40, 308.20, '2028-03-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 24, 25, 616.40, 308.20, '2028-04-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 25, 25, 616.40, 308.20, '2028-05-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Camilla Quero Monteiro', 'kaca_monteiro@hotmail.com', 0, 1, 198.00, 198.00, '2026-04-30'::date, '2026-04-27'::date, 'Recebido', 198.00, 'taxa'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 1, 25, 616.40, 493.12, '2026-02-09'::date, '2026-02-06'::date, 'Recebido', 493.12, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 2, 25, 616.40, 493.12, '2026-03-09'::date, '2026-03-09'::date, 'Recebido', 493.12, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 3, 25, 616.40, 493.12, '2026-04-09'::date, '2026-04-09'::date, 'Recebido', 493.12, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 4, 25, 616.40, 493.12, '2026-05-11'::date, '2026-05-11'::date, 'Recebido', 493.12, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 5, 25, 616.40, 493.12, '2026-06-09'::date, '2026-06-09'::date, 'Recebido', 493.12, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 6, 25, 616.40, 493.12, '2026-07-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 7, 25, 616.40, 493.12, '2026-08-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 8, 25, 616.40, 493.12, '2026-09-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 9, 25, 616.40, 493.12, '2026-10-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 10, 25, 616.40, 493.12, '2026-11-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 11, 25, 616.40, 493.12, '2026-12-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 12, 25, 616.40, 493.12, '2027-01-11'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 13, 25, 616.40, 493.12, '2027-02-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 14, 25, 616.40, 493.12, '2027-03-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 15, 25, 616.40, 493.12, '2027-04-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 16, 25, 616.40, 493.12, '2027-05-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 17, 25, 616.40, 493.12, '2027-06-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 18, 25, 616.40, 493.12, '2027-07-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 19, 25, 616.40, 493.12, '2027-08-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 20, 25, 616.40, 493.12, '2027-09-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 21, 25, 616.40, 493.12, '2027-10-11'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 22, 25, 616.40, 493.12, '2027-11-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 23, 25, 616.40, 493.12, '2027-12-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 24, 25, 616.40, 493.12, '2028-01-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 25, 25, 616.40, 493.12, '2028-02-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('DANIELLE REGINA DE OLIVEIRA CARDIA', 'ortodontistaideal@gmail.com', 0, 1, 120.00, 120.00, '2026-01-28'::date, '2026-01-28'::date, 'Recebido', 120.00, 'taxa'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 1, 25, 614.10, 491.28, '2025-10-08'::date, '2025-10-08'::date, 'Recebido', 491.28, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 2, 25, 614.10, 491.28, '2025-11-10'::date, '2025-11-06'::date, 'Recebido', 491.28, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 3, 25, 614.10, 491.28, '2025-12-08'::date, '2025-12-05'::date, 'Recebido', 491.28, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 4, 25, 614.10, 491.28, '2026-01-08'::date, '2026-01-07'::date, 'Recebido', 491.28, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 5, 25, 614.10, 491.28, '2026-02-09'::date, '2026-02-06'::date, 'Recebido', 491.28, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 6, 25, 614.10, 491.28, '2026-03-09'::date, '2026-03-06'::date, 'Recebido', 491.28, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 7, 25, 614.10, 491.28, '2026-04-08'::date, '2026-04-07'::date, 'Recebido', 491.28, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 8, 25, 614.10, 491.28, '2026-05-08'::date, '2026-05-07'::date, 'Recebido', 491.28, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 9, 25, 614.10, 491.28, '2026-06-08'::date, '2026-06-05'::date, 'Recebido', 491.28, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 10, 25, 614.10, 491.28, '2026-07-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 11, 25, 614.10, 491.28, '2026-08-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 12, 25, 614.10, 491.28, '2026-09-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 13, 25, 614.10, 491.28, '2026-10-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 14, 25, 614.10, 491.28, '2026-11-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 15, 25, 614.10, 491.28, '2026-12-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 16, 25, 614.10, 491.28, '2027-01-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 17, 25, 614.10, 491.28, '2027-02-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 18, 25, 614.10, 491.28, '2027-03-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 19, 25, 614.10, 491.28, '2027-04-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 20, 25, 614.10, 491.28, '2027-05-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 21, 25, 614.10, 491.28, '2027-06-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 22, 25, 614.10, 491.28, '2027-07-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 23, 25, 614.10, 491.28, '2027-08-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 24, 25, 614.10, 491.28, '2027-09-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 25, 25, 614.10, 491.28, '2027-10-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Deise Sucena Garrido Aleto', 'deisesucena@gmail.com', 0, 1, 89.99, 89.99, '2025-09-22'::date, '2025-09-25'::date, 'Recebido', 91.88, 'taxa'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 1, 25, 555.00, 388.50, '2026-01-20'::date, '2026-01-02'::date, 'Recebido', 388.50, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 2, 25, 555.00, 388.50, '2026-02-20'::date, '2026-02-14'::date, 'Recebido', 388.50, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 3, 25, 555.00, 388.50, '2026-03-20'::date, '2026-03-17'::date, 'Recebido', 388.50, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 4, 25, 555.00, 388.50, '2026-04-20'::date, '2026-04-03'::date, 'Recebido', 388.50, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 5, 25, 555.00, 388.50, '2026-05-20'::date, '2026-05-06'::date, 'Recebido', 388.50, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 6, 25, 555.00, 388.50, '2026-06-22'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 7, 25, 555.00, 388.50, '2026-07-20'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 8, 25, 555.00, 388.50, '2026-08-20'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 9, 25, 555.00, 388.50, '2026-09-21'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 10, 25, 555.00, 388.50, '2026-10-20'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 11, 25, 555.00, 388.50, '2026-11-23'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 12, 25, 555.00, 388.50, '2026-12-21'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 13, 25, 555.00, 388.50, '2027-01-20'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 14, 25, 555.00, 388.50, '2027-02-22'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 15, 25, 555.00, 388.50, '2027-03-22'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 16, 25, 555.00, 388.50, '2027-04-20'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 17, 25, 555.00, 388.50, '2027-05-20'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 18, 25, 555.00, 388.50, '2027-06-21'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 19, 25, 555.00, 388.50, '2027-07-20'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 20, 25, 555.00, 388.50, '2027-08-20'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 21, 25, 555.00, 388.50, '2027-09-20'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 22, 25, 555.00, 388.50, '2027-10-20'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 23, 25, 555.00, 388.50, '2027-11-22'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 24, 25, 555.00, 388.50, '2027-12-20'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 25, 25, 555.00, 388.50, '2028-01-20'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('FABIANA BANCI FERREIRA', 'fabiana.banci@gmail.com', 0, 1, 198.00, 198.00, '2025-11-21'::date, '2025-11-18'::date, 'Recebido', 198.00, 'taxa'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 1, 25, 52.19, 52.19, '2026-01-12'::date, '2026-01-12'::date, 'Recebido', 52.19, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 2, 25, 616.40, 523.94, '2026-02-12'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 3, 25, 616.40, 523.94, '2026-03-12'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 4, 25, 616.40, 523.94, '2026-04-13'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 5, 25, 616.40, 523.94, '2026-05-12'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 6, 25, 616.40, 523.94, '2026-06-12'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 7, 25, 616.40, 523.94, '2026-07-13'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 8, 25, 616.40, 523.94, '2026-08-12'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 9, 25, 616.40, 523.94, '2026-09-14'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 10, 25, 616.40, 523.94, '2026-10-13'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 11, 25, 616.40, 523.94, '2026-11-12'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 12, 25, 616.40, 523.94, '2026-12-14'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 13, 25, 616.40, 523.94, '2027-01-12'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 14, 25, 616.40, 523.94, '2027-02-12'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 15, 25, 616.40, 523.94, '2027-03-12'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 16, 25, 616.40, 523.94, '2027-04-12'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 17, 25, 616.40, 523.94, '2027-05-12'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 18, 25, 616.40, 523.94, '2027-06-14'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 19, 25, 616.40, 523.94, '2027-07-12'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 20, 25, 616.40, 523.94, '2027-08-12'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 21, 25, 616.40, 523.94, '2027-09-13'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 22, 25, 616.40, 523.94, '2027-10-13'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 23, 25, 616.40, 523.94, '2027-11-12'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 24, 25, 616.40, 523.94, '2027-12-13'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('GABRIEL GARCIA BRAZ', 'gabrielgarciabraz@yahoo.com.br', 25, 25, 616.40, 523.94, '2028-01-12'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 1, 28, 495.54, 346.88, '2025-11-07'::date, '2025-11-07'::date, 'Recebido', 346.88, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 2, 28, 495.54, 346.88, '2025-12-10'::date, '2025-12-10'::date, 'Recebido', 346.88, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 3, 28, 495.54, 346.88, '2026-01-07'::date, '2026-01-04'::date, 'Recebido', 346.88, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 4, 28, 495.54, 346.88, '2026-02-09'::date, '2026-02-09'::date, 'Recebido', 346.88, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 5, 28, 495.54, 346.88, '2026-03-09'::date, '2026-03-04'::date, 'Recebido', 346.88, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 6, 28, 495.54, 346.88, '2026-04-07'::date, '2026-04-07'::date, 'Recebido', 346.88, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 7, 28, 495.54, 346.88, '2026-05-07'::date, '2026-05-07'::date, 'Recebido', 346.88, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 8, 28, 495.54, 346.88, '2026-06-08'::date, '2026-06-06'::date, 'Recebido', 346.88, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 9, 28, 495.54, 346.88, '2026-07-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 10, 28, 495.54, 346.88, '2026-08-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 11, 28, 495.54, 346.88, '2026-09-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 12, 28, 495.54, 346.88, '2026-10-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 13, 28, 495.54, 346.88, '2026-11-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 14, 28, 495.54, 346.88, '2026-12-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 15, 28, 495.54, 346.88, '2027-01-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 16, 28, 495.54, 346.88, '2027-02-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 17, 28, 495.54, 346.88, '2027-03-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 18, 28, 495.54, 346.88, '2027-04-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 19, 28, 495.54, 346.88, '2027-05-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 20, 28, 495.54, 346.88, '2027-06-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 21, 28, 495.54, 346.88, '2027-07-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 22, 28, 495.54, 346.88, '2027-08-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 23, 28, 495.54, 346.88, '2027-09-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 24, 28, 495.54, 346.88, '2027-10-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 25, 28, 495.54, 346.88, '2027-11-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 26, 28, 495.54, 346.88, '2027-12-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 27, 28, 495.54, 346.88, '2028-01-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 28, 28, 495.54, 346.88, '2028-02-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('ITAMAR BRITO CARNEIRO', 'itamarcarneiro.biomedico@gmail.com', 0, 1, 109.90, 109.90, '2025-10-20'::date, '2025-10-17'::date, 'Recebido', 109.90, 'taxa'),
  ('JESSICA PEREIRA DOS SANTOS', 'jess.psantos1993@gmail.com', 1, 29, 478.45, 334.92, '2025-11-07'::date, '2025-11-04'::date, 'Recebido', 334.92, 'mensal'),
  ('JESSICA PEREIRA DOS SANTOS', 'jess.psantos1993@gmail.com', 2, 29, 478.45, 334.92, '2025-12-08'::date, '2025-12-05'::date, 'Recebido', 334.92, 'mensal'),
  ('JESSICA PEREIRA DOS SANTOS', 'jess.psantos1993@gmail.com', 3, 29, 478.45, 334.92, '2026-01-07'::date, '2026-01-05'::date, 'Recebido', 334.92, 'mensal'),
  ('JESSICA PEREIRA DOS SANTOS', 'jess.psantos1993@gmail.com', 4, 29, 478.45, 334.92, '2026-02-09'::date, '2026-02-02'::date, 'Recebido', 334.92, 'mensal'),
  ('JESSICA PEREIRA DOS SANTOS', 'jess.psantos1993@gmail.com', 5, 29, 478.45, 334.92, '2026-03-09'::date, '2026-03-07'::date, 'Recebido', 334.92, 'mensal'),
  ('JESSICA PEREIRA DOS SANTOS', 'jess.psantos1993@gmail.com', 6, 29, 478.45, 334.92, '2026-04-07'::date, '2026-04-07'::date, 'Recebido', 334.92, 'mensal'),
  ('JESSICA PEREIRA DOS SANTOS', 'jess.psantos1993@gmail.com', 7, 29, 478.45, 334.92, '2026-05-07'::date, '2026-05-04'::date, 'Recebido', 334.92, 'mensal'),
  ('JESSICA PEREIRA DOS SANTOS', 'jess.psantos1993@gmail.com', 0, 1, 89.90, 89.90, '2025-10-14'::date, '2025-10-14'::date, 'Recebido', 89.90, 'taxa'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 1, 25, 555.00, 360.75, '2025-08-08'::date, '2025-08-08'::date, 'Recebido', 360.75, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 2, 25, 555.00, 360.75, '2025-09-05'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 3, 25, 555.00, 360.75, '2025-10-06'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 4, 25, 555.00, 360.75, '2025-11-05'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 5, 25, 555.00, 360.75, '2025-12-05'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 6, 25, 555.00, 360.75, '2026-01-05'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 7, 25, 555.00, 360.75, '2026-02-05'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 8, 25, 555.00, 360.75, '2026-03-05'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 9, 25, 555.00, 360.75, '2026-04-06'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 10, 25, 555.00, 360.75, '2026-05-05'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 11, 25, 555.00, 360.75, '2026-06-05'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 12, 25, 555.00, 360.75, '2026-07-06'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 13, 25, 555.00, 360.75, '2026-08-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 14, 25, 555.00, 360.75, '2026-09-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 15, 25, 555.00, 360.75, '2026-10-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 16, 25, 555.00, 360.75, '2026-11-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 17, 25, 555.00, 360.75, '2026-12-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 18, 25, 555.00, 360.75, '2027-01-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 19, 25, 555.00, 360.75, '2027-02-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 20, 25, 555.00, 360.75, '2027-03-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 21, 25, 555.00, 360.75, '2027-04-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 22, 25, 555.00, 360.75, '2027-05-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 23, 25, 555.00, 360.75, '2027-06-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 24, 25, 555.00, 360.75, '2027-07-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 25, 25, 555.00, 360.75, '2027-08-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Jeniffer Jacqueline Clemente Costa', 'jeniffer260314@gmail.com', 0, 1, 198.00, 198.00, '2025-07-24'::date, '2025-07-23'::date, 'Recebido', 198.00, 'taxa'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 1, 25, 616.40, 462.30, '2026-02-09'::date, '2026-02-16'::date, 'Recebido', 630.20, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 2, 25, 616.40, 462.30, '2026-03-09'::date, '2026-02-10'::date, 'Recebido', 462.30, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 3, 25, 616.40, 462.30, '2026-05-08'::date, '2026-05-04'::date, 'Recebido', 462.30, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 4, 25, 616.40, 462.30, '2026-05-08'::date, '2026-04-07'::date, 'Recebido', 462.30, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 5, 25, 616.40, 462.30, '2026-06-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 6, 25, 616.40, 462.30, '2026-07-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 7, 25, 616.40, 462.30, '2026-08-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 8, 25, 616.40, 462.30, '2026-09-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 9, 25, 616.40, 462.30, '2026-10-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 10, 25, 616.40, 462.30, '2026-11-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 11, 25, 616.40, 462.30, '2026-12-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 12, 25, 616.40, 462.30, '2027-01-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 13, 25, 616.40, 462.30, '2027-02-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 14, 25, 616.40, 462.30, '2027-03-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 15, 25, 616.40, 462.30, '2027-04-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 16, 25, 616.40, 462.30, '2027-05-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 17, 25, 616.40, 462.30, '2027-06-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 18, 25, 616.40, 462.30, '2027-07-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 19, 25, 616.40, 462.30, '2027-08-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 20, 25, 616.40, 462.30, '2027-09-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 21, 25, 616.40, 462.30, '2027-10-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 22, 25, 616.40, 462.30, '2027-11-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 23, 25, 616.40, 462.30, '2027-12-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 24, 25, 616.40, 462.30, '2028-01-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 25, 25, 616.40, 462.30, '2028-02-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Josival Inácio da Silva', 'josivalcs@gmail.com', 0, 1, 79.00, 79.00, '2025-12-30'::date, '2025-12-30'::date, 'Recebido', 79.00, 'taxa'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 1, 25, 555.00, 388.50, '2025-10-08'::date, '2025-10-02'::date, 'Recebido', 388.50, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 2, 25, 555.00, 388.50, '2025-11-10'::date, '2025-11-05'::date, 'Recebido', 388.50, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 3, 25, 555.00, 388.50, '2025-12-08'::date, '2025-12-02'::date, 'Recebido', 388.50, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 4, 25, 555.00, 388.50, '2026-01-08'::date, '2026-01-08'::date, 'Recebido', 388.50, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 5, 25, 555.00, 388.50, '2026-02-09'::date, '2026-02-02'::date, 'Recebido', 388.50, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 6, 25, 555.00, 388.50, '2026-03-09'::date, '2026-03-02'::date, 'Recebido', 388.50, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 7, 25, 555.00, 388.50, '2026-04-08'::date, '2026-03-31'::date, 'Recebido', 388.50, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 8, 25, 555.00, 388.50, '2026-05-08'::date, '2026-05-01'::date, 'Recebido', 388.50, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 9, 25, 555.00, 388.50, '2026-06-08'::date, '2026-06-08'::date, 'Recebido', 388.50, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 10, 25, 555.00, 388.50, '2026-07-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 11, 25, 555.00, 388.50, '2026-08-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 12, 25, 555.00, 388.50, '2026-09-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 13, 25, 555.00, 388.50, '2026-10-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 14, 25, 555.00, 388.50, '2026-11-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 15, 25, 555.00, 388.50, '2026-12-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 16, 25, 555.00, 388.50, '2027-01-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 17, 25, 555.00, 388.50, '2027-02-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 18, 25, 555.00, 388.50, '2027-03-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 19, 25, 555.00, 388.50, '2027-04-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 20, 25, 555.00, 388.50, '2027-05-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 21, 25, 555.00, 388.50, '2027-06-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 22, 25, 555.00, 388.50, '2027-07-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 23, 25, 555.00, 388.50, '2027-08-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 24, 25, 555.00, 388.50, '2027-09-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 25, 25, 555.00, 388.50, '2027-10-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('KARINA TERUMI UEHARA', 'karinaterumiuehara@gmail.com', 0, 1, 99.90, 99.90, '2025-09-30'::date, '2025-09-30'::date, 'Recebido', 99.90, 'taxa'),
  ('KARLA MACHADO', 'krl.estetica@gmail.com', 1, 25, 8700.00, 8700.00, '2025-09-30'::date, '2025-09-30'::date, 'Recebido', 8700.00, 'mensal'),
  ('KARLA MACHADO', 'krl.estetica@gmail.com', 0, 1, 198.00, 198.00, '2025-07-01'::date, '2025-06-30'::date, 'Recebido', 198.00, 'taxa'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 1, 25, 616.40, 493.12, '2025-09-08'::date, '2025-09-08'::date, 'Recebido', 493.12, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 2, 25, 616.40, 493.12, '2025-09-08'::date, '2025-08-02'::date, 'Recebido', 493.12, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 3, 25, 616.40, 493.12, '2025-11-10'::date, '2025-11-07'::date, 'Recebido', 493.12, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 4, 25, 616.40, 493.12, '2025-11-10'::date, '2025-10-06'::date, 'Recebido', 493.12, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 5, 25, 616.40, 493.12, '2025-12-08'::date, '2025-12-06'::date, 'Recebido', 493.12, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 6, 25, 616.40, 493.12, '2026-01-08'::date, '2026-01-07'::date, 'Recebido', 493.12, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 7, 25, 616.40, 493.12, '2026-02-09'::date, '2026-02-08'::date, 'Recebido', 493.12, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 8, 25, 616.40, 493.12, '2026-03-09'::date, '2026-03-09'::date, 'Recebido', 493.12, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 9, 25, 616.40, 493.12, '2026-04-08'::date, '2026-04-08'::date, 'Recebido', 493.12, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 10, 25, 616.40, 493.12, '2026-05-08'::date, '2026-05-09'::date, 'Recebido', 628.94, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 11, 25, 616.40, 493.12, '2026-07-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 12, 25, 616.40, 493.12, '2026-07-08'::date, '2026-06-08'::date, 'Recebido', 493.12, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 13, 25, 616.40, 493.12, '2026-08-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 14, 25, 616.40, 493.12, '2026-09-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 15, 25, 616.40, 493.12, '2026-10-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 16, 25, 616.40, 493.12, '2026-11-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 17, 25, 616.40, 493.12, '2026-12-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 18, 25, 616.40, 493.12, '2027-01-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 19, 25, 616.40, 493.12, '2027-02-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 20, 25, 616.40, 493.12, '2027-03-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 21, 25, 616.40, 493.12, '2027-04-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 22, 25, 616.40, 493.12, '2027-05-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 23, 25, 616.40, 493.12, '2027-06-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 24, 25, 616.40, 493.12, '2027-07-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 25, 25, 616.40, 493.12, '2027-08-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LARA GOIS EVANGELISTA', 'laragoise@gmail.com', 0, 1, 198.00, 198.00, '2025-06-25'::date, '2025-06-25'::date, 'Recebido', 198.00, 'taxa'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 1, 25, 619.00, 433.30, '2025-05-08'::date, '2025-05-08'::date, 'Recebido', 433.30, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 2, 25, 619.00, 433.30, '2025-06-09'::date, '2025-05-30'::date, 'Recebido', 433.30, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 3, 25, 619.00, 433.30, '2025-07-08'::date, '2025-06-22'::date, 'Recebido', 433.30, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 4, 25, 619.00, 433.30, '2025-08-08'::date, '2025-08-01'::date, 'Recebido', 433.30, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 5, 25, 619.00, 433.30, '2025-09-08'::date, '2025-08-20'::date, 'Recebido', 433.30, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 6, 25, 619.00, 433.30, '2025-10-08'::date, '2025-08-20'::date, 'Recebido', 433.30, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 7, 25, 619.00, 433.30, '2025-11-10'::date, '2025-10-14'::date, 'Recebido', 433.30, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 8, 25, 619.00, 433.30, '2025-12-08'::date, '2025-11-17'::date, 'Recebido', 433.30, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 9, 25, 619.00, 433.30, '2026-01-08'::date, '2025-12-02'::date, 'Recebido', 433.30, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 10, 25, 619.00, 433.30, '2026-02-09'::date, '2025-12-05'::date, 'Recebido', 433.30, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 11, 25, 619.00, 433.30, '2026-03-09'::date, '2026-02-03'::date, 'Recebido', 433.30, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 12, 25, 619.00, 433.30, '2026-04-08'::date, '2026-04-05'::date, 'Recebido', 433.30, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 13, 25, 619.00, 433.30, '2026-05-08'::date, '2026-05-05'::date, 'Recebido', 433.30, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 14, 25, 619.00, 433.30, '2026-06-08'::date, '2026-05-11'::date, 'Recebido', 433.30, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 15, 25, 619.00, 433.30, '2026-07-08'::date, '2026-06-13'::date, 'Recebido', 433.30, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 16, 25, 619.00, 433.30, '2026-08-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 17, 25, 619.00, 433.30, '2026-09-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 18, 25, 619.00, 433.30, '2026-10-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 19, 25, 619.00, 433.30, '2026-11-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 20, 25, 619.00, 433.30, '2026-12-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 21, 25, 619.00, 433.30, '2027-01-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 22, 25, 619.00, 433.30, '2027-02-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 23, 25, 619.00, 433.30, '2027-03-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 24, 25, 619.00, 433.30, '2027-04-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 25, 25, 619.00, 433.30, '2027-05-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('LORAINE CAROLINE PEZZO SILVA', 'loraine_pezzo@hotmail.com', 0, 1, 109.90, 109.90, '2025-04-24'::date, '2025-04-24'::date, 'Recebido', 109.90, 'taxa'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 1, 25, 555.00, 360.75, '2025-07-25'::date, '2025-07-24'::date, 'Recebido', 360.75, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 2, 25, 555.00, 360.75, '2025-08-25'::date, '2025-08-22'::date, 'Recebido', 360.75, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 3, 25, 555.00, 360.75, '2025-09-25'::date, '2025-09-24'::date, 'Recebido', 360.75, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 4, 25, 555.00, 360.75, '2025-11-25'::date, '2025-11-22'::date, 'Recebido', 360.75, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 5, 25, 555.00, 360.75, '2025-11-25'::date, '2025-10-21'::date, 'Recebido', 360.75, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 6, 25, 555.00, 360.75, '2025-12-26'::date, '2025-12-23'::date, 'Recebido', 360.75, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 7, 25, 555.00, 360.75, '2026-01-26'::date, '2025-12-13'::date, 'Recebido', 360.75, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 8, 25, 555.00, 360.75, '2026-02-25'::date, '2026-01-23'::date, 'Recebido', 360.75, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 9, 25, 555.00, 360.75, '2026-03-25'::date, '2026-02-23'::date, 'Recebido', 360.75, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 10, 25, 555.00, 360.75, '2026-04-27'::date, '2026-03-24'::date, 'Recebido', 360.75, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 11, 25, 555.00, 360.75, '2026-05-25'::date, '2026-04-20'::date, 'Recebido', 360.75, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 12, 25, 555.00, 360.75, '2026-06-25'::date, '2026-05-26'::date, 'Recebido', 360.75, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 13, 25, 555.00, 360.75, '2026-07-27'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 14, 25, 555.00, 360.75, '2026-08-25'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 15, 25, 555.00, 360.75, '2026-09-25'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 16, 25, 555.00, 360.75, '2026-10-26'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 17, 25, 555.00, 360.75, '2026-11-25'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 18, 25, 555.00, 360.75, '2026-12-28'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 19, 25, 555.00, 360.75, '2027-01-25'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 20, 25, 555.00, 360.75, '2027-02-25'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 21, 25, 555.00, 360.75, '2027-03-25'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 22, 25, 555.00, 360.75, '2027-04-26'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 23, 25, 555.00, 360.75, '2027-05-25'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 24, 25, 555.00, 360.75, '2027-06-25'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 25, 25, 555.00, 360.75, '2027-07-26'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARCELA DE OLIVEIRA', 'oliveiramarcela58@gmail.com', 0, 1, 198.00, 198.00, '2025-06-13'::date, '2025-06-13'::date, 'Recebido', 198.00, 'taxa'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 1, 24, 642.08, 385.25, '2026-05-05'::date, '2026-05-04'::date, 'Recebido', 385.25, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 2, 24, 642.08, 385.25, '2026-06-05'::date, '2026-06-05'::date, 'Recebido', 385.25, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 3, 24, 642.08, 385.25, '2026-07-06'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 4, 24, 642.08, 385.25, '2026-08-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 5, 24, 642.08, 385.25, '2026-09-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 6, 24, 642.08, 385.25, '2026-10-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 7, 24, 642.08, 385.25, '2026-11-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 8, 24, 642.08, 385.25, '2026-12-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 9, 24, 642.08, 385.25, '2027-01-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 10, 24, 642.08, 385.25, '2027-02-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 11, 24, 642.08, 385.25, '2027-03-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 12, 24, 642.08, 385.25, '2027-04-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 13, 24, 642.08, 385.25, '2027-05-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 14, 24, 642.08, 385.25, '2027-06-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 15, 24, 642.08, 385.25, '2027-07-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 16, 24, 642.08, 385.25, '2027-08-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 17, 24, 642.08, 385.25, '2027-09-06'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 18, 24, 642.08, 385.25, '2027-10-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 19, 24, 642.08, 385.25, '2027-11-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 20, 24, 642.08, 385.25, '2027-12-06'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 21, 24, 642.08, 385.25, '2028-01-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 22, 24, 642.08, 385.25, '2028-02-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 23, 24, 642.08, 385.25, '2028-03-06'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MARIA ARACI DE PAULO ALMEIDA', 'araci.almeida@gmail.com', 24, 24, 642.08, 385.25, '2028-04-05'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 1, 25, 616.40, 493.12, '2025-08-08'::date, '2025-08-08'::date, 'Recebido', 493.12, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 2, 25, 616.40, 493.12, '2025-09-08'::date, '2025-09-08'::date, 'Recebido', 493.12, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 3, 25, 616.40, 493.12, '2025-10-08'::date, '2025-10-08'::date, 'Recebido', 493.12, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 4, 25, 616.40, 493.12, '2025-11-10'::date, '2025-11-10'::date, 'Recebido', 493.12, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 5, 25, 616.40, 493.12, '2025-12-08'::date, '2025-12-08'::date, 'Recebido', 493.12, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 6, 25, 616.40, 493.12, '2026-01-08'::date, '2026-01-08'::date, 'Recebido', 493.12, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 7, 25, 616.40, 493.12, '2026-02-09'::date, '2026-02-09'::date, 'Recebido', 493.12, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 8, 25, 616.40, 493.12, '2026-03-09'::date, '2026-03-06'::date, 'Recebido', 493.12, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 9, 25, 616.40, 493.12, '2026-04-08'::date, '2026-04-08'::date, 'Recebido', 493.12, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 10, 25, 616.40, 493.12, '2026-05-08'::date, '2026-05-07'::date, 'Recebido', 493.12, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 11, 25, 616.40, 493.12, '2026-06-08'::date, '2026-06-08'::date, 'Recebido', 493.12, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 12, 25, 616.40, 493.12, '2026-07-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 13, 25, 616.40, 493.12, '2026-08-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 14, 25, 616.40, 493.12, '2026-09-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 15, 25, 616.40, 493.12, '2026-10-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 16, 25, 616.40, 493.12, '2026-11-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 17, 25, 616.40, 493.12, '2026-12-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 18, 25, 616.40, 493.12, '2027-01-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 19, 25, 616.40, 493.12, '2027-02-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 20, 25, 616.40, 493.12, '2027-03-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 21, 25, 616.40, 493.12, '2027-04-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 22, 25, 616.40, 493.12, '2027-05-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 23, 25, 616.40, 493.12, '2027-06-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 24, 25, 616.40, 493.12, '2027-07-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 25, 25, 616.40, 493.12, '2027-08-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('MICHELLE CUENCA GUARESCHI', 'michellejcuenca@hotmail.com', 0, 1, 109.99, 109.99, '2025-07-25'::date, '2025-07-29'::date, 'Recebido', 112.35, 'taxa'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 1, 28, 481.20, 336.84, '2025-05-08'::date, '2025-05-08'::date, 'Recebido', 336.84, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 2, 28, 481.15, 336.81, '2025-06-09'::date, '2025-06-09'::date, 'Recebido', 336.81, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 3, 28, 481.15, 336.81, '2025-07-08'::date, '2025-07-07'::date, 'Recebido', 336.81, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 4, 28, 481.15, 336.81, '2025-08-08'::date, '2025-08-04'::date, 'Recebido', 336.81, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 5, 28, 481.15, 336.81, '2025-09-08'::date, '2025-09-03'::date, 'Recebido', 336.81, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 6, 28, 481.15, 336.81, '2025-10-08'::date, '2025-10-07'::date, 'Recebido', 336.81, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 7, 28, 481.15, 336.81, '2025-11-10'::date, '2025-11-07'::date, 'Recebido', 336.81, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 8, 28, 481.15, 336.81, '2025-12-08'::date, '2025-12-08'::date, 'Recebido', 336.81, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 9, 28, 481.15, 336.81, '2026-01-08'::date, '2026-01-05'::date, 'Recebido', 336.81, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 10, 28, 481.15, 336.81, '2026-02-09'::date, '2026-02-09'::date, 'Recebido', 336.81, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 11, 28, 481.15, 336.81, '2026-03-09'::date, '2026-03-09'::date, 'Recebido', 336.81, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 12, 28, 481.15, 336.81, '2026-04-08'::date, '2026-04-08'::date, 'Recebido', 336.81, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 13, 28, 481.15, 336.81, '2026-05-08'::date, '2026-05-08'::date, 'Recebido', 336.81, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 14, 28, 481.15, 336.81, '2026-06-09'::date, '2026-06-09'::date, 'Recebido', 336.81, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 15, 28, 481.15, 336.81, '2026-07-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 16, 28, 481.15, 336.81, '2026-08-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 17, 28, 481.15, 336.81, '2026-09-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 18, 28, 481.15, 336.81, '2026-10-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 19, 28, 481.15, 336.81, '2026-11-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 20, 28, 481.15, 336.81, '2026-12-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 21, 28, 481.15, 336.81, '2027-01-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 22, 28, 481.15, 336.81, '2027-02-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 23, 28, 481.15, 336.81, '2027-03-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 24, 28, 481.15, 336.81, '2027-04-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 25, 28, 481.15, 336.81, '2027-05-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 26, 28, 481.15, 336.81, '2027-06-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 27, 28, 481.15, 336.81, '2027-07-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 28, 28, 481.15, 336.81, '2027-08-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NEUZA BERTOZZI BORGES RESENDE', 'neuzab.bertozzi@gmail.com', 0, 1, 89.99, 89.99, '2025-04-22'::date, '2025-04-22'::date, 'Recebido', 89.99, 'taxa'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 1, 25, 616.40, 493.12, '2025-08-08'::date, '2025-08-07'::date, 'Recebido', 493.12, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 2, 25, 616.40, 493.12, '2025-09-08'::date, '2025-09-06'::date, 'Recebido', 493.12, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 3, 25, 616.40, 493.12, '2025-10-08'::date, '2025-10-08'::date, 'Recebido', 493.12, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 4, 25, 616.40, 493.12, '2025-11-10'::date, '2025-11-07'::date, 'Recebido', 493.12, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 5, 25, 616.40, 493.12, '2025-12-08'::date, '2025-12-06'::date, 'Recebido', 493.12, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 6, 25, 616.40, 493.12, '2026-01-08'::date, '2026-01-08'::date, 'Recebido', 493.12, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 7, 25, 616.40, 493.12, '2026-02-09'::date, '2026-02-09'::date, 'Recebido', 493.12, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 8, 25, 616.40, 493.12, '2026-03-09'::date, '2026-03-08'::date, 'Recebido', 493.12, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 9, 25, 616.40, 493.12, '2026-04-08'::date, '2026-04-08'::date, 'Recebido', 493.12, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 10, 25, 616.40, 493.12, '2026-05-08'::date, '2026-05-09'::date, 'Recebido', 628.94, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 11, 25, 616.40, 493.12, '2026-06-08'::date, '2026-06-08'::date, 'Recebido', 493.12, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 12, 25, 616.40, 493.12, '2026-07-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 13, 25, 616.40, 493.12, '2026-08-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 14, 25, 616.40, 493.12, '2026-09-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 15, 25, 616.40, 493.12, '2026-10-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 16, 25, 616.40, 493.12, '2026-11-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 17, 25, 616.40, 493.12, '2026-12-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 18, 25, 616.40, 493.12, '2027-01-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 19, 25, 616.40, 493.12, '2027-02-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 20, 25, 616.40, 493.12, '2027-03-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 21, 25, 616.40, 493.12, '2027-04-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 22, 25, 616.40, 493.12, '2027-05-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 23, 25, 616.40, 493.12, '2027-06-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 24, 25, 616.40, 493.12, '2027-07-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 25, 25, 616.40, 493.12, '2027-08-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('NOEMI EVANGELISTA MARTINS', 'noemigois@hotmail.com', 0, 1, 198.00, 198.00, '2025-06-25'::date, '2025-06-25'::date, 'Recebido', 198.00, 'taxa'),
  ('OMAR HENRIQUE DOS REIS SILVA', NULL, 1, 16, 619.00, 433.30, '2026-02-18'::date, '2026-02-12'::date, 'Recebido', 433.30, 'mensal'),
  ('OMAR HENRIQUE DOS REIS SILVA', NULL, 2, 16, 619.00, 433.30, '2026-03-16'::date, '2026-03-16'::date, 'Recebido', 433.30, 'mensal'),
  ('OMAR HENRIQUE DOS REIS SILVA', NULL, 3, 16, 619.00, 433.30, '2026-04-15'::date, '2026-04-10'::date, 'Recebido', 433.30, 'mensal'),
  ('OMAR HENRIQUE DOS REIS SILVA', NULL, 4, 16, 619.00, 433.30, '2026-05-15'::date, '2026-05-21'::date, 'Recebido', 632.64, 'mensal'),
  ('OMAR HENRIQUE DOS REIS SILVA', NULL, 5, 16, 619.00, 433.30, '2026-06-15'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('OMAR HENRIQUE DOS REIS SILVA', NULL, 6, 16, 619.00, 433.30, '2026-07-15'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('OMAR HENRIQUE DOS REIS SILVA', NULL, 7, 16, 619.00, 433.30, '2026-08-17'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('OMAR HENRIQUE DOS REIS SILVA', NULL, 8, 16, 619.00, 433.30, '2026-09-15'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('OMAR HENRIQUE DOS REIS SILVA', NULL, 9, 16, 619.00, 433.30, '2026-10-15'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('OMAR HENRIQUE DOS REIS SILVA', NULL, 10, 16, 619.00, 433.30, '2026-11-16'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('OMAR HENRIQUE DOS REIS SILVA', NULL, 11, 16, 619.00, 433.30, '2026-12-15'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('OMAR HENRIQUE DOS REIS SILVA', NULL, 12, 16, 619.00, 433.30, '2027-01-15'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('OMAR HENRIQUE DOS REIS SILVA', NULL, 13, 16, 619.00, 433.30, '2027-02-15'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('OMAR HENRIQUE DOS REIS SILVA', NULL, 14, 16, 619.00, 433.30, '2027-03-15'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('OMAR HENRIQUE DOS REIS SILVA', NULL, 15, 16, 619.00, 433.30, '2027-04-15'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('OMAR HENRIQUE DOS REIS SILVA', NULL, 16, 16, 619.00, 433.30, '2027-05-17'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('OMAR HENRIQUE DOS REIS SILVA', NULL, 0, 1, 504.99, 504.99, '2026-01-27'::date, '2026-01-27'::date, 'Recebido', 504.99, 'taxa'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 1, 25, 555.00, 360.75, '2025-10-08'::date, '2025-10-06'::date, 'Recebido', 360.75, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 2, 25, 555.00, 360.75, '2025-11-10'::date, '2025-11-10'::date, 'Recebido', 360.75, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 3, 25, 555.00, 360.75, '2025-12-08'::date, '2025-12-08'::date, 'Recebido', 360.75, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 4, 25, 555.00, 360.75, '2026-01-08'::date, '2026-01-08'::date, 'Recebido', 360.75, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 5, 25, 555.00, 360.75, '2026-02-09'::date, '2026-02-09'::date, 'Recebido', 360.75, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 6, 25, 555.00, 360.75, '2026-03-09'::date, '2026-03-08'::date, 'Recebido', 360.75, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 7, 25, 555.00, 360.75, '2026-04-08'::date, '2026-04-08'::date, 'Recebido', 360.75, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 8, 25, 555.00, 360.75, '2026-05-08'::date, '2026-05-08'::date, 'Recebido', 360.75, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 9, 25, 555.00, 360.75, '2026-06-08'::date, '2026-06-08'::date, 'Recebido', 360.75, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 10, 25, 555.00, 360.75, '2026-07-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 11, 25, 555.00, 360.75, '2026-08-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 12, 25, 555.00, 360.75, '2026-09-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 13, 25, 555.00, 360.75, '2026-10-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 14, 25, 555.00, 360.75, '2026-11-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 15, 25, 555.00, 360.75, '2026-12-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 16, 25, 555.00, 360.75, '2027-01-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 17, 25, 555.00, 360.75, '2027-02-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 18, 25, 555.00, 360.75, '2027-03-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 19, 25, 555.00, 360.75, '2027-04-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 20, 25, 555.00, 360.75, '2027-05-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 21, 25, 555.00, 360.75, '2027-06-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 22, 25, 555.00, 360.75, '2027-07-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 23, 25, 555.00, 360.75, '2027-08-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 24, 25, 555.00, 360.75, '2027-09-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 25, 25, 555.00, 360.75, '2027-10-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('PAULA PRADO LIPARI', 'paulaplipari@gmail.com', 0, 1, 198.00, 198.00, '2025-07-01'::date, '2025-06-30'::date, 'Recebido', 198.00, 'taxa'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 1, 28, 550.35, 412.76, '2025-11-06'::date, '2025-11-05'::date, 'Recebido', 412.76, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 2, 28, 550.35, 412.76, '2025-12-08'::date, '2025-12-07'::date, 'Recebido', 412.76, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 3, 28, 550.35, 412.76, '2026-01-06'::date, '2026-01-04'::date, 'Recebido', 412.76, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 4, 28, 550.35, 412.76, '2026-02-06'::date, '2026-02-06'::date, 'Recebido', 412.76, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 5, 28, 550.35, 412.76, '2026-03-06'::date, '2026-03-06'::date, 'Recebido', 412.76, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 6, 28, 550.35, 412.76, '2026-04-06'::date, '2026-04-06'::date, 'Recebido', 412.76, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 7, 28, 550.35, 412.76, '2026-05-06'::date, '2026-05-06'::date, 'Recebido', 412.76, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 8, 28, 550.35, 412.76, '2026-06-08'::date, '2026-06-08'::date, 'Recebido', 412.76, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 9, 28, 550.35, 412.76, '2026-07-06'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 10, 28, 550.35, 412.76, '2026-08-06'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 11, 28, 550.35, 412.76, '2026-09-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 12, 28, 550.35, 412.76, '2026-10-06'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 13, 28, 550.35, 412.76, '2026-11-06'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 14, 28, 550.35, 412.76, '2026-12-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 15, 28, 550.35, 412.76, '2027-01-06'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 16, 28, 550.35, 412.76, '2027-02-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 17, 28, 550.35, 412.76, '2027-03-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 18, 28, 550.35, 412.76, '2027-04-06'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 19, 28, 550.35, 412.76, '2027-05-06'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 20, 28, 550.35, 412.76, '2027-06-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 21, 28, 550.35, 412.76, '2027-07-06'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 22, 28, 550.35, 412.76, '2027-08-06'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 23, 28, 550.35, 412.76, '2027-09-06'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 24, 28, 550.35, 412.76, '2027-10-06'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 25, 28, 550.35, 412.76, '2027-11-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 26, 28, 550.35, 412.76, '2027-12-06'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 27, 28, 550.35, 412.76, '2028-01-06'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 28, 28, 550.35, 412.76, '2028-02-07'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Roselina Boccia Cadima', 'rosalina.boccia@gmail.com', 0, 1, 89.90, 89.90, '2025-09-10'::date, '2025-09-10'::date, 'Recebido', 89.90, 'taxa'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 1, 25, 619.00, 464.25, '2025-05-27'::date, '2025-05-26'::date, 'Recebido', 464.25, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 2, 25, 619.00, 464.25, '2025-06-30'::date, '2025-06-05'::date, 'Recebido', 464.25, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 3, 25, 619.00, 464.25, '2025-07-30'::date, '2025-07-08'::date, 'Recebido', 464.25, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 4, 25, 619.00, 464.25, '2025-09-01'::date, '2025-09-09'::date, 'Recebido', 633.06, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 5, 25, 619.00, 464.25, '2025-09-30'::date, '2025-10-06'::date, 'Recebido', 632.64, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 6, 25, 619.00, 464.25, '2025-10-30'::date, '2025-11-06'::date, 'Recebido', 632.85, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 7, 25, 619.00, 464.25, '2025-12-01'::date, '2025-12-01'::date, 'Recebido', 464.25, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 8, 25, 619.00, 464.25, '2025-12-30'::date, '2026-01-07'::date, 'Recebido', 633.06, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 9, 25, 619.00, 464.25, '2026-01-30'::date, '2026-01-30'::date, 'Recebido', 464.25, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 10, 25, 619.00, 464.25, '2026-03-02'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 11, 25, 619.00, 464.25, '2026-03-30'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 12, 25, 619.00, 464.25, '2026-04-30'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 13, 25, 619.00, 464.25, '2026-06-01'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 14, 25, 619.00, 464.25, '2026-06-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 15, 25, 619.00, 464.25, '2026-07-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 16, 25, 619.00, 464.25, '2026-08-31'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 17, 25, 619.00, 464.25, '2026-09-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 18, 25, 619.00, 464.25, '2026-10-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 19, 25, 619.00, 464.25, '2026-11-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 20, 25, 619.00, 464.25, '2026-12-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 21, 25, 619.00, 464.25, '2027-02-01'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 22, 25, 619.00, 464.25, '2027-03-01'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 23, 25, 619.00, 464.25, '2027-03-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 24, 25, 619.00, 464.25, '2027-04-30'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 25, 25, 619.00, 464.25, '2027-05-31'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Rosângela Soares Lins Lima', 'rosangela.sll@outlook.com', 0, 1, 109.99, 109.99, '2025-05-19'::date, '2025-05-19'::date, 'Recebido', 109.99, 'taxa');

CREATE TEMP TABLE mig_resolve AS
WITH alunos_csv AS (
  SELECT csv_nome, csv_email FROM mig_contrato
),
aluno_match AS (
  SELECT DISTINCT ON (c.csv_nome, c.csv_email)
    c.csv_nome,
    c.csv_email,
    s.id AS student_id,
    s.name AS student_name
  FROM alunos_csv c
  JOIN students s ON (
    (c.csv_email IS NOT NULL AND c.csv_email <> '' AND lower(trim(coalesce(s.email, ''))) = c.csv_email)
    OR (c.csv_email IS NOT NULL AND c.csv_email <> '' AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = c.csv_email)
    OR unaccent(lower(s.name)) = unaccent(lower(c.csv_nome))
  )
  ORDER BY c.csv_nome, c.csv_email,
    CASE
      WHEN c.csv_email IS NOT NULL AND c.csv_email <> '' AND lower(trim(coalesce(s.email, ''))) = c.csv_email THEN 0
      WHEN c.csv_email IS NOT NULL AND c.csv_email <> '' AND lower(trim(coalesce(s.resp_financeiro_email, ''))) = c.csv_email THEN 1
      ELSE 2
    END,
    s.created_at NULLS LAST
),
enrollment_pick AS (
  SELECT DISTINCT ON (a.csv_nome, a.csv_email)
    a.csv_nome,
    a.csv_email,
    a.student_id,
    a.student_name,
    e.id AS enrollment_id
  FROM aluno_match a
  LEFT JOIN student_enrollments e ON e.student_id = a.student_id
  ORDER BY a.csv_nome, a.csv_email,
    CASE
      WHEN coalesce(e.num_parcelas, 0) = 0
       AND e.data_vencimento IS NULL
       AND coalesce(e.valor_sem_desconto, 0) = 0
       AND coalesce(e.valor_com_desconto, 0) = 0
      THEN 0 ELSE 1
    END,
    e.created_at NULLS LAST
)
SELECT * FROM enrollment_pick;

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
  ON c.csv_nome = r.csv_nome
 AND c.csv_email IS NOT DISTINCT FROM r.csv_email
WHERE e.id = r.enrollment_id;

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
  'Migração CSV parcelas'
FROM mig_csv_parcelas p
JOIN mig_resolve r
  ON r.csv_nome = p.csv_nome
 AND r.csv_email IS NOT DISTINCT FROM p.csv_email
ON CONFLICT (enrollment_id, parcela_numero) DO UPDATE SET
  data_vencimento_override = EXCLUDED.data_vencimento_override,
  valor_override = EXCLUDED.valor_override,
  valor_sem_desconto_override = EXCLUDED.valor_sem_desconto_override,
  motivo = EXCLUDED.motivo;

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
FROM mig_csv_parcelas p
JOIN mig_resolve r
  ON r.csv_nome = p.csv_nome
 AND r.csv_email IS NOT DISTINCT FROM p.csv_email
WHERE p.status_csv = 'Recebido'
  AND p.valor_pago > 0
ON CONFLICT (student_id, enrollment_id, parcela_numero) DO UPDATE SET
  valor_parcela = EXCLUDED.valor_parcela,
  valor_pago = EXCLUDED.valor_pago,
  data_vencimento = EXCLUDED.data_vencimento,
  data_pagamento = EXCLUDED.data_pagamento;

SELECT
  c.csv_nome AS nome_planilha,
  coalesce(c.csv_email, '') AS email_planilha,
  r.student_name AS nome_sistema,
  r.enrollment_id,
  CASE
    WHEN r.student_id IS NULL THEN 'PENDENTE — aluno não encontrado'
    WHEN r.enrollment_id IS NULL THEN 'PENDENTE — sem matrícula'
    ELSE 'MIGRADO'
  END AS status
FROM mig_contrato c
LEFT JOIN mig_resolve r
  ON r.csv_nome = c.csv_nome
 AND r.csv_email IS NOT DISTINCT FROM c.csv_email
ORDER BY status, c.csv_nome;

COMMIT;

-- ATENÇÃO manual: JESSICA PEREIRA DOS SANTOS tem plano extra 3x na planilha (renegociação).