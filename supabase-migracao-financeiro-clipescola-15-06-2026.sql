-- =============================================================================
-- Migração financeira — Planilha Base 15.06.2026 ClipEscola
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
    ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com'),
    ('Adilson Miranda de Souza', 'adilsonsouza.unopar@yahoo.com'),
    ('Adriana Barriento Rocha', 'abarriento.ab@gmail.com'),
    ('Adriana de Almeida Cordeiro', 'adriana.cordeiro@icloud.com'),
    ('Alessandra Yumi Bordigoni', 'ale.yumi30@gmail.com'),
    ('Alexandre Ferreira De Andrade', 'afandradespti@gmail.com'),
    ('Andrea Cunha Tobisawa', 'cunha.andrea2010@gmail.com'),
    ('Anna Lúcia Rak', 'rak_a@hotmail.com'),
    ('Ariadne Ferreira Merensio', 'afmsio@live.com'),
    ('Carla Scagliuzo', 'cscagliuzzo@hotmail.com'),
    ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com'),
    ('Deni Rodrigues de Morais', 'deni.morais777@gmail.com'),
    ('Denise Aparecida Requena', 'd.requenafarma@gmail.com'),
    ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com'),
    ('Elaine Cristina Batista da Silva', 'enfermeiraelaine.ec@gmail.com'),
    ('Gabrielle Woan Hua Seifert Wu', 'seigabiwu@gmail.com'),
    ('Joice Pedrosa Gomes', 'joicepg@hotmail.com'),
    ('Jonathan Borges De Castro', 'superterapias@yahoo.com.br'),
    ('José Raimundo De Paiva Vasconcelos', 'hayvasconcelos50@gmail.com'),
    ('Karina Martins de Andrade', 'karinaelfos@gmail.com'),
    ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com'),
    ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br'),
    ('Marcia Soares De Souza', 'marciasoares_enf@hotmail.com'),
    ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com'),
    ('Maria Sebastiana Da Silva Varges', 'mariavarges73@gmail.com'),
    ('Mariana Marques Smidt', 'marysmidt@gmail.com'),
    ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com'),
    ('Odair Silva De Andrade', 'odair.camamu@icloud.com'),
    ('RAMIRO LUIS PEREDA', 'ramiropereda@hotmail.com'),
    ('RAQUEL SAYURI FREDIANI', 'queladm2014@gmail.com'),
    ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com'),
    ('Rossana Santos Villani', 'santosvillanirossana@gmail.com'),
    ('Sandra Trujillo De Souza', 'sandratrujillo@hotmail.com.br'),
    ('Simone Aparecida Gueifao', 'simonegueifao@hotmail.com'),
    ('Stefany Freeman', 'freemanstefany69@gmail.com'),
    ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com'),
    ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com'),
    ('VIVIANE APARECIDA CARVALHO SAKAI', 'psicologia.vivianesakai@hotmail.com'),
    ('VIVIANE REGINA NUNES TRINDADE', 'vivianetrindade2013@gmail.com'),
    ('Vanilda Rosa De Azevedo Costa', 'nilda.r.azevedo@hotmail.com'),
    ('Vera Nubia Da Silvera Lima', 'nubiannelima@gmail.com')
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
    ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com'),
    ('Adilson Miranda de Souza', 'adilsonsouza.unopar@yahoo.com'),
    ('Adriana Barriento Rocha', 'abarriento.ab@gmail.com'),
    ('Adriana de Almeida Cordeiro', 'adriana.cordeiro@icloud.com'),
    ('Alessandra Yumi Bordigoni', 'ale.yumi30@gmail.com'),
    ('Alexandre Ferreira De Andrade', 'afandradespti@gmail.com'),
    ('Andrea Cunha Tobisawa', 'cunha.andrea2010@gmail.com'),
    ('Anna Lúcia Rak', 'rak_a@hotmail.com'),
    ('Ariadne Ferreira Merensio', 'afmsio@live.com'),
    ('Carla Scagliuzo', 'cscagliuzzo@hotmail.com'),
    ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com'),
    ('Deni Rodrigues de Morais', 'deni.morais777@gmail.com'),
    ('Denise Aparecida Requena', 'd.requenafarma@gmail.com'),
    ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com'),
    ('Elaine Cristina Batista da Silva', 'enfermeiraelaine.ec@gmail.com'),
    ('Gabrielle Woan Hua Seifert Wu', 'seigabiwu@gmail.com'),
    ('Joice Pedrosa Gomes', 'joicepg@hotmail.com'),
    ('Jonathan Borges De Castro', 'superterapias@yahoo.com.br'),
    ('José Raimundo De Paiva Vasconcelos', 'hayvasconcelos50@gmail.com'),
    ('Karina Martins de Andrade', 'karinaelfos@gmail.com'),
    ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com'),
    ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br'),
    ('Marcia Soares De Souza', 'marciasoares_enf@hotmail.com'),
    ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com'),
    ('Maria Sebastiana Da Silva Varges', 'mariavarges73@gmail.com'),
    ('Mariana Marques Smidt', 'marysmidt@gmail.com'),
    ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com'),
    ('Odair Silva De Andrade', 'odair.camamu@icloud.com'),
    ('RAMIRO LUIS PEREDA', 'ramiropereda@hotmail.com'),
    ('RAQUEL SAYURI FREDIANI', 'queladm2014@gmail.com'),
    ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com'),
    ('Rossana Santos Villani', 'santosvillanirossana@gmail.com'),
    ('Sandra Trujillo De Souza', 'sandratrujillo@hotmail.com.br'),
    ('Simone Aparecida Gueifao', 'simonegueifao@hotmail.com'),
    ('Stefany Freeman', 'freemanstefany69@gmail.com'),
    ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com'),
    ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com'),
    ('VIVIANE APARECIDA CARVALHO SAKAI', 'psicologia.vivianesakai@hotmail.com'),
    ('VIVIANE REGINA NUNES TRINDADE', 'vivianetrindade2013@gmail.com'),
    ('Vanilda Rosa De Azevedo Costa', 'nilda.r.azevedo@hotmail.com'),
    ('Vera Nubia Da Silvera Lima', 'nubiannelima@gmail.com')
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
    ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com'),
    ('Adilson Miranda de Souza', 'adilsonsouza.unopar@yahoo.com'),
    ('Adriana Barriento Rocha', 'abarriento.ab@gmail.com'),
    ('Adriana de Almeida Cordeiro', 'adriana.cordeiro@icloud.com'),
    ('Alessandra Yumi Bordigoni', 'ale.yumi30@gmail.com'),
    ('Alexandre Ferreira De Andrade', 'afandradespti@gmail.com'),
    ('Andrea Cunha Tobisawa', 'cunha.andrea2010@gmail.com'),
    ('Anna Lúcia Rak', 'rak_a@hotmail.com'),
    ('Ariadne Ferreira Merensio', 'afmsio@live.com'),
    ('Carla Scagliuzo', 'cscagliuzzo@hotmail.com'),
    ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com'),
    ('Deni Rodrigues de Morais', 'deni.morais777@gmail.com'),
    ('Denise Aparecida Requena', 'd.requenafarma@gmail.com'),
    ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com'),
    ('Elaine Cristina Batista da Silva', 'enfermeiraelaine.ec@gmail.com'),
    ('Gabrielle Woan Hua Seifert Wu', 'seigabiwu@gmail.com'),
    ('Joice Pedrosa Gomes', 'joicepg@hotmail.com'),
    ('Jonathan Borges De Castro', 'superterapias@yahoo.com.br'),
    ('José Raimundo De Paiva Vasconcelos', 'hayvasconcelos50@gmail.com'),
    ('Karina Martins de Andrade', 'karinaelfos@gmail.com'),
    ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com'),
    ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br'),
    ('Marcia Soares De Souza', 'marciasoares_enf@hotmail.com'),
    ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com'),
    ('Maria Sebastiana Da Silva Varges', 'mariavarges73@gmail.com'),
    ('Mariana Marques Smidt', 'marysmidt@gmail.com'),
    ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com'),
    ('Odair Silva De Andrade', 'odair.camamu@icloud.com'),
    ('RAMIRO LUIS PEREDA', 'ramiropereda@hotmail.com'),
    ('RAQUEL SAYURI FREDIANI', 'queladm2014@gmail.com'),
    ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com'),
    ('Rossana Santos Villani', 'santosvillanirossana@gmail.com'),
    ('Sandra Trujillo De Souza', 'sandratrujillo@hotmail.com.br'),
    ('Simone Aparecida Gueifao', 'simonegueifao@hotmail.com'),
    ('Stefany Freeman', 'freemanstefany69@gmail.com'),
    ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com'),
    ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com'),
    ('VIVIANE APARECIDA CARVALHO SAKAI', 'psicologia.vivianesakai@hotmail.com'),
    ('VIVIANE REGINA NUNES TRINDADE', 'vivianetrindade2013@gmail.com'),
    ('Vanilda Rosa De Azevedo Costa', 'nilda.r.azevedo@hotmail.com'),
    ('Vera Nubia Da Silvera Lima', 'nubiannelima@gmail.com')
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
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 24, '2024-05-14'::date, 14, 560.00, 448.00, 132.00, '2024-05-14'::date, 25),
  ('Adilson Miranda de Souza', 'adilsonsouza.unopar@yahoo.com', 14, '2025-03-20'::date, 20, 544.00, 432.21, NULL, NULL, 14),
  ('Adriana Barriento Rocha', 'abarriento.ab@gmail.com', 1, '2024-06-10'::date, 10, 430.00, 344.00, NULL, NULL, 1),
  ('Adriana de Almeida Cordeiro', 'adriana.cordeiro@icloud.com', 10, '2024-05-17'::date, 17, 315.00, 315.00, 66.00, '2024-04-30'::date, 11),
  ('Alessandra Yumi Bordigoni', 'ale.yumi30@gmail.com', 8, '2024-06-17'::date, 17, 315.55, 284.56, NULL, NULL, 8),
  ('Alexandre Ferreira De Andrade', 'afandradespti@gmail.com', 1, '2024-06-10'::date, 10, 382.00, 362.90, NULL, NULL, 1),
  ('Andrea Cunha Tobisawa', 'cunha.andrea2010@gmail.com', 12, '2024-05-08'::date, 8, 450.00, 405.00, 132.00, '2024-05-07'::date, 13),
  ('Anna Lúcia Rak', 'rak_a@hotmail.com', 14, '2024-06-10'::date, 10, 469.00, 375.20, NULL, NULL, 13),
  ('Ariadne Ferreira Merensio', 'afmsio@live.com', 1, '2024-06-10'::date, 10, 400.00, 308.00, NULL, NULL, 1),
  ('Carla Scagliuzo', 'cscagliuzzo@hotmail.com', 12, '2024-05-07'::date, 7, 345.00, 345.00, 132.00, '2024-05-07'::date, 13),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 24, '2024-03-28'::date, 28, 475.00, 317.02, NULL, NULL, 24),
  ('Deni Rodrigues de Morais', 'deni.morais777@gmail.com', 1, '2024-05-08'::date, 8, 2.00, 2.00, NULL, NULL, 1),
  ('Denise Aparecida Requena', 'd.requenafarma@gmail.com', 5, '2024-03-15'::date, 15, 630.00, 504.00, NULL, NULL, 5),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 24, '2024-05-08'::date, 8, 593.75, 475.00, 132.00, '2024-05-08'::date, 25),
  ('Elaine Cristina Batista da Silva', 'enfermeiraelaine.ec@gmail.com', 4, '2024-07-01'::date, 1, 593.75, 475.00, NULL, NULL, 4),
  ('Gabrielle Woan Hua Seifert Wu', 'seigabiwu@gmail.com', 11, '2024-06-24'::date, 24, 593.75, 434.39, NULL, NULL, 11),
  ('Joice Pedrosa Gomes', 'joicepg@hotmail.com', 16, '2024-06-20'::date, 20, 411.69, 329.35, NULL, NULL, 16),
  ('Jonathan Borges De Castro', 'superterapias@yahoo.com.br', 14, '2024-06-10'::date, 10, 497.50, 398.00, NULL, NULL, 14),
  ('José Raimundo De Paiva Vasconcelos', 'hayvasconcelos50@gmail.com', 5, '2024-06-10'::date, 10, 280.00, 252.00, NULL, NULL, 5),
  ('Karina Martins de Andrade', 'karinaelfos@gmail.com', 4, '2024-05-20'::date, 20, 315.00, 299.25, 92.40, '2024-05-20'::date, 5),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 24, '2024-06-10'::date, 10, 593.75, 415.63, NULL, NULL, 24),
  ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br', 19, '2024-06-10'::date, 10, 577.00, 432.75, NULL, NULL, 19),
  ('Marcia Soares De Souza', 'marciasoares_enf@hotmail.com', 14, '2024-06-10'::date, 10, 497.50, 398.00, NULL, NULL, 14),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 23, '2024-06-10'::date, 10, 355.00, 284.00, NULL, NULL, 23),
  ('Maria Sebastiana Da Silva Varges', 'mariavarges73@gmail.com', 1, '2024-06-10'::date, 10, 436.37, 436.37, NULL, NULL, 1),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 24, '2024-05-22'::date, 22, 538.96, 429.98, NULL, NULL, 24),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 30, '2024-06-10'::date, 10, 454.55, 363.73, NULL, NULL, 30),
  ('Odair Silva De Andrade', 'odair.camamu@icloud.com', 5, '2024-06-10'::date, 10, 280.00, 252.00, NULL, NULL, 5),
  ('RAMIRO LUIS PEREDA', 'ramiropereda@hotmail.com', 1, '2024-05-20'::date, 20, 560.00, 448.00, NULL, NULL, 1),
  ('RAQUEL SAYURI FREDIANI', 'queladm2014@gmail.com', 1, '2024-06-10'::date, 10, 458.00, 435.10, NULL, NULL, 1),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 24, '2024-05-14'::date, 14, 568.83, 455.06, 66.00, '2024-05-13'::date, 25),
  ('Rossana Santos Villani', 'santosvillanirossana@gmail.com', 2, '2024-05-20'::date, 20, 252.50, 252.50, NULL, NULL, 2),
  ('Sandra Trujillo De Souza', 'sandratrujillo@hotmail.com.br', 6, '2024-06-10'::date, 10, 400.00, 308.00, NULL, NULL, 6),
  ('Simone Aparecida Gueifao', 'simonegueifao@hotmail.com', 14, '2024-06-10'::date, 10, 497.50, 373.13, NULL, NULL, 14),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 23, '2024-06-24'::date, 24, 593.75, 415.63, NULL, NULL, 23),
  ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com', 18, '2024-05-10'::date, 10, 316.67, 300.84, 132.00, '2024-05-10'::date, 19),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 23, '2024-06-10'::date, 10, 593.75, 475.00, NULL, NULL, 23),
  ('VIVIANE APARECIDA CARVALHO SAKAI', 'psicologia.vivianesakai@hotmail.com', 1, '2024-06-10'::date, 10, 485.00, 242.50, NULL, NULL, 1),
  ('VIVIANE REGINA NUNES TRINDADE', 'vivianetrindade2013@gmail.com', 10, '2024-06-10'::date, 10, 450.00, 427.50, NULL, NULL, 10),
  ('Vanilda Rosa De Azevedo Costa', 'nilda.r.azevedo@hotmail.com', 9, '2024-06-10'::date, 10, 351.11, 316.00, 362.60, '2025-04-08'::date, 10),
  ('Vera Nubia Da Silvera Lima', 'nubiannelima@gmail.com', 3, '2024-06-10'::date, 10, 335.00, 318.25, NULL, NULL, 3);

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
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 0, 1, 1, 132.00, 132.00, '2024-05-14'::date, '2024-05-14'::date, 'Recebido', 132.00, 'taxa'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 1, 1, 24, 560.00, 448.00, '2024-05-14'::date, '2024-05-14'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 2, 2, 24, 560.00, 448.00, '2024-06-14'::date, '2024-06-05'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 3, 3, 24, 560.00, 448.00, '2024-07-15'::date, '2024-07-02'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 4, 4, 24, 560.00, 448.00, '2024-08-14'::date, '2024-08-02'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 5, 5, 24, 560.00, 448.00, '2024-09-16'::date, '2024-09-02'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 6, 6, 24, 560.00, 448.00, '2024-10-14'::date, '2024-10-01'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 7, 7, 24, 560.00, 448.00, '2024-11-14'::date, '2024-11-04'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 8, 8, 24, 560.00, 448.00, '2024-12-16'::date, '2024-12-02'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 9, 9, 24, 560.00, 448.00, '2025-01-14'::date, '2025-01-02'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 10, 10, 24, 560.00, 448.00, '2025-02-14'::date, '2025-02-03'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 11, 11, 24, 560.00, 448.00, '2025-03-14'::date, '2025-03-06'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 12, 12, 24, 560.00, 448.00, '2025-04-14'::date, '2025-04-01'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 13, 13, 24, 560.00, 448.00, '2025-05-14'::date, '2025-05-02'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 14, 14, 24, 560.00, 448.00, '2025-06-16'::date, '2025-06-02'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 15, 15, 24, 560.00, 448.00, '2025-07-14'::date, '2025-07-01'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 16, 16, 24, 560.00, 448.00, '2025-08-14'::date, '2025-08-04'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 17, 17, 24, 560.00, 448.00, '2025-09-15'::date, '2025-09-01'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 18, 18, 24, 560.00, 448.00, '2025-10-14'::date, '2025-10-01'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 19, 19, 24, 560.00, 448.00, '2025-11-14'::date, '2025-11-03'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 20, 20, 24, 560.00, 448.00, '2025-12-15'::date, '2025-12-01'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 21, 21, 24, 560.00, 448.00, '2026-01-14'::date, '2026-01-02'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 22, 22, 24, 560.00, 448.00, '2026-02-18'::date, '2026-02-02'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 23, 23, 24, 560.00, 448.00, '2026-03-16'::date, '2026-03-02'::date, 'Recebido', 448.00, 'mensal'),
  ('ANA CAROLINE SACCHETTI DA COSTA', 'ana_sacchetti@hotmail.com', 24, 24, 24, 560.00, 448.00, '2026-04-14'::date, '2026-04-01'::date, 'Recebido', 448.00, 'mensal'),
  ('Adilson Miranda de Souza', 'adilsonsouza.unopar@yahoo.com', 1, 1, 14, 544.00, 432.21, '2025-03-20'::date, '2025-03-07'::date, 'Recebido', 432.21, 'mensal'),
  ('Adilson Miranda de Souza', 'adilsonsouza.unopar@yahoo.com', 2, 2, 14, 544.00, 432.21, '2025-04-22'::date, '2025-04-05'::date, 'Recebido', 432.21, 'mensal'),
  ('Adilson Miranda de Souza', 'adilsonsouza.unopar@yahoo.com', 3, 3, 14, 544.00, 432.21, '2025-05-20'::date, '2025-05-08'::date, 'Recebido', 432.21, 'mensal'),
  ('Adilson Miranda de Souza', 'adilsonsouza.unopar@yahoo.com', 4, 4, 14, 544.00, 432.21, '2025-06-20'::date, '2025-05-08'::date, 'Recebido', 432.21, 'mensal'),
  ('Adilson Miranda de Souza', 'adilsonsouza.unopar@yahoo.com', 5, 5, 14, 544.00, 432.21, '2025-07-21'::date, '2025-05-08'::date, 'Recebido', 432.21, 'mensal'),
  ('Adilson Miranda de Souza', 'adilsonsouza.unopar@yahoo.com', 6, 6, 14, 544.00, 432.21, '2025-08-20'::date, '2025-06-06'::date, 'Recebido', 432.21, 'mensal'),
  ('Adilson Miranda de Souza', 'adilsonsouza.unopar@yahoo.com', 7, 7, 14, 544.00, 432.21, '2025-09-22'::date, '2025-07-05'::date, 'Recebido', 432.21, 'mensal'),
  ('Adilson Miranda de Souza', 'adilsonsouza.unopar@yahoo.com', 8, 8, 14, 544.00, 432.21, '2025-10-20'::date, '2025-07-31'::date, 'Recebido', 432.21, 'mensal'),
  ('Adilson Miranda de Souza', 'adilsonsouza.unopar@yahoo.com', 9, 9, 14, 544.00, 432.21, '2025-11-20'::date, '2025-09-05'::date, 'Recebido', 432.21, 'mensal'),
  ('Adilson Miranda de Souza', 'adilsonsouza.unopar@yahoo.com', 10, 10, 14, 544.00, 432.21, '2025-12-22'::date, '2025-10-07'::date, 'Recebido', 432.21, 'mensal'),
  ('Adilson Miranda de Souza', 'adilsonsouza.unopar@yahoo.com', 11, 11, 14, 544.00, 432.21, '2026-01-20'::date, '2026-01-08'::date, 'Recebido', 432.21, 'mensal'),
  ('Adilson Miranda de Souza', 'adilsonsouza.unopar@yahoo.com', 12, 12, 14, 544.00, 432.21, '2026-02-20'::date, '2026-02-06'::date, 'Recebido', 432.21, 'mensal'),
  ('Adilson Miranda de Souza', 'adilsonsouza.unopar@yahoo.com', 13, 13, 14, 544.00, 432.21, '2026-03-20'::date, '2026-03-06'::date, 'Recebido', 432.21, 'mensal'),
  ('Adilson Miranda de Souza', 'adilsonsouza.unopar@yahoo.com', 14, 14, 14, 544.00, 432.21, '2026-04-20'::date, '2026-04-08'::date, 'Recebido', 432.21, 'mensal'),
  ('Adriana Barriento Rocha', 'abarriento.ab@gmail.com', 1, 1, 4, 430.00, 344.00, '2024-06-10'::date, '2024-06-11'::date, 'Recebido', 344.00, 'mensal'),
  ('Adriana de Almeida Cordeiro', 'adriana.cordeiro@icloud.com', 0, 1, 1, 66.00, 66.00, '2024-04-30'::date, '2024-04-29'::date, 'Recebido', 66.00, 'taxa'),
  ('Adriana de Almeida Cordeiro', 'adriana.cordeiro@icloud.com', 1, 1, 10, 315.00, 315.00, '2024-05-17'::date, '2024-05-14'::date, 'Recebido', 315.00, 'mensal'),
  ('Adriana de Almeida Cordeiro', 'adriana.cordeiro@icloud.com', 2, 2, 10, 315.00, 315.00, '2024-06-17'::date, '2024-06-05'::date, 'Recebido', 315.00, 'mensal'),
  ('Adriana de Almeida Cordeiro', 'adriana.cordeiro@icloud.com', 3, 3, 10, 315.00, 315.00, '2024-07-17'::date, '2024-07-16'::date, 'Recebido', 315.00, 'mensal'),
  ('Adriana de Almeida Cordeiro', 'adriana.cordeiro@icloud.com', 4, 4, 10, 315.00, 315.00, '2024-08-19'::date, '2024-08-20'::date, 'Recebido', 321.40, 'mensal'),
  ('Adriana de Almeida Cordeiro', 'adriana.cordeiro@icloud.com', 5, 5, 10, 315.00, 315.00, '2024-09-17'::date, '2024-09-09'::date, 'Recebido', 315.00, 'mensal'),
  ('Adriana de Almeida Cordeiro', 'adriana.cordeiro@icloud.com', 6, 6, 10, 315.00, 315.00, '2024-10-17'::date, '2024-10-16'::date, 'Recebido', 315.00, 'mensal'),
  ('Adriana de Almeida Cordeiro', 'adriana.cordeiro@icloud.com', 7, 7, 10, 315.00, 315.00, '2024-11-18'::date, '2024-11-21'::date, 'Recebido', 321.60, 'mensal'),
  ('Adriana de Almeida Cordeiro', 'adriana.cordeiro@icloud.com', 8, 8, 10, 315.00, 315.00, '2024-12-17'::date, '2024-12-18'::date, 'Recebido', 321.40, 'mensal'),
  ('Adriana de Almeida Cordeiro', 'adriana.cordeiro@icloud.com', 9, 9, 10, 315.00, 315.00, '2025-01-17'::date, '2025-01-20'::date, 'Recebido', 321.60, 'mensal'),
  ('Adriana de Almeida Cordeiro', 'adriana.cordeiro@icloud.com', 10, 10, 10, 315.00, 315.00, '2025-02-17'::date, '2025-02-17'::date, 'Recebido', 315.00, 'mensal'),
  ('Alessandra Yumi Bordigoni', 'ale.yumi30@gmail.com', 1, 1, 8, 315.55, 284.56, '2024-06-17'::date, '2024-06-17'::date, 'Recebido', 284.56, 'mensal'),
  ('Alessandra Yumi Bordigoni', 'ale.yumi30@gmail.com', 2, 2, 8, 315.55, 284.56, '2024-07-15'::date, '2024-07-15'::date, 'Recebido', 284.56, 'mensal'),
  ('Alessandra Yumi Bordigoni', 'ale.yumi30@gmail.com', 3, 3, 8, 315.55, 284.56, '2024-08-15'::date, '2024-08-15'::date, 'Recebido', 284.56, 'mensal'),
  ('Alessandra Yumi Bordigoni', 'ale.yumi30@gmail.com', 4, 4, 8, 315.55, 284.56, '2024-09-16'::date, '2024-09-16'::date, 'Recebido', 284.56, 'mensal'),
  ('Alessandra Yumi Bordigoni', 'ale.yumi30@gmail.com', 5, 5, 8, 315.55, 284.56, '2024-10-15'::date, '2024-10-16'::date, 'Recebido', 321.97, 'mensal'),
  ('Alessandra Yumi Bordigoni', 'ale.yumi30@gmail.com', 6, 6, 8, 315.55, 284.56, '2024-11-18'::date, '2024-11-18'::date, 'Recebido', 284.56, 'mensal'),
  ('Alessandra Yumi Bordigoni', 'ale.yumi30@gmail.com', 7, 7, 8, 315.55, 284.56, '2024-12-16'::date, '2024-12-16'::date, 'Recebido', 284.56, 'mensal'),
  ('Alessandra Yumi Bordigoni', 'ale.yumi30@gmail.com', 8, 8, 8, 315.55, 284.56, '2025-01-15'::date, '2025-01-15'::date, 'Recebido', 284.56, 'mensal'),
  ('Alexandre Ferreira De Andrade', 'afandradespti@gmail.com', 1, 1, 11, 382.00, 362.90, '2024-06-10'::date, '2024-06-21'::date, 'Recebido', 362.90, 'mensal'),
  ('Andrea Cunha Tobisawa', 'cunha.andrea2010@gmail.com', 0, 1, 1, 132.00, 132.00, '2024-05-07'::date, '2024-05-06'::date, 'Recebido', 132.00, 'taxa'),
  ('Andrea Cunha Tobisawa', 'cunha.andrea2010@gmail.com', 1, 1, 12, 450.00, 405.00, '2024-05-08'::date, '2024-05-06'::date, 'Recebido', 405.00, 'mensal'),
  ('Andrea Cunha Tobisawa', 'cunha.andrea2010@gmail.com', 2, 2, 12, 450.00, 405.00, '2024-06-10'::date, '2024-06-07'::date, 'Recebido', 405.00, 'mensal'),
  ('Andrea Cunha Tobisawa', 'cunha.andrea2010@gmail.com', 3, 3, 12, 450.00, 405.00, '2024-07-08'::date, '2024-07-05'::date, 'Recebido', 405.00, 'mensal'),
  ('Andrea Cunha Tobisawa', 'cunha.andrea2010@gmail.com', 4, 4, 12, 450.00, 405.00, '2024-08-08'::date, '2024-08-04'::date, 'Recebido', 405.00, 'mensal'),
  ('Andrea Cunha Tobisawa', 'cunha.andrea2010@gmail.com', 5, 5, 12, 450.00, 405.00, '2024-09-09'::date, '2024-09-07'::date, 'Recebido', 405.00, 'mensal'),
  ('Andrea Cunha Tobisawa', 'cunha.andrea2010@gmail.com', 6, 6, 12, 450.00, 405.00, '2024-10-08'::date, '2024-10-06'::date, 'Recebido', 405.00, 'mensal'),
  ('Andrea Cunha Tobisawa', 'cunha.andrea2010@gmail.com', 7, 7, 12, 450.00, 405.00, '2024-11-08'::date, '2024-11-06'::date, 'Recebido', 405.00, 'mensal'),
  ('Andrea Cunha Tobisawa', 'cunha.andrea2010@gmail.com', 8, 8, 12, 450.00, 405.00, '2024-12-09'::date, '2024-12-12'::date, 'Recebido', 459.45, 'mensal'),
  ('Andrea Cunha Tobisawa', 'cunha.andrea2010@gmail.com', 9, 9, 12, 450.00, 405.00, '2025-01-08'::date, '2025-01-08'::date, 'Recebido', 405.00, 'mensal'),
  ('Andrea Cunha Tobisawa', 'cunha.andrea2010@gmail.com', 10, 10, 12, 450.00, 405.00, '2025-02-10'::date, '2025-02-13'::date, 'Recebido', 459.45, 'mensal'),
  ('Andrea Cunha Tobisawa', 'cunha.andrea2010@gmail.com', 11, 11, 12, 450.00, 405.00, '2025-03-10'::date, '2025-03-06'::date, 'Recebido', 405.00, 'mensal'),
  ('Andrea Cunha Tobisawa', 'cunha.andrea2010@gmail.com', 12, 12, 12, 450.00, 405.00, '2025-04-08'::date, '2025-04-08'::date, 'Recebido', 405.00, 'mensal'),
  ('Anna Lúcia Rak', 'rak_a@hotmail.com', 1, 1, 14, 469.00, 375.20, '2024-06-10'::date, '2024-06-04'::date, 'Recebido', 375.20, 'mensal'),
  ('Anna Lúcia Rak', 'rak_a@hotmail.com', 3, 3, 14, 469.00, 375.20, '2024-08-08'::date, '2024-08-06'::date, 'Recebido', 375.20, 'mensal'),
  ('Anna Lúcia Rak', 'rak_a@hotmail.com', 4, 4, 14, 469.00, 375.20, '2024-09-09'::date, '2024-09-02'::date, 'Recebido', 375.20, 'mensal'),
  ('Anna Lúcia Rak', 'rak_a@hotmail.com', 5, 5, 14, 469.00, 375.20, '2024-10-08'::date, '2024-10-07'::date, 'Recebido', 375.20, 'mensal'),
  ('Anna Lúcia Rak', 'rak_a@hotmail.com', 6, 6, 14, 469.00, 375.20, '2024-11-08'::date, '2024-11-07'::date, 'Recebido', 375.20, 'mensal'),
  ('Anna Lúcia Rak', 'rak_a@hotmail.com', 7, 7, 14, 469.00, 375.20, '2024-12-09'::date, '2024-12-07'::date, 'Recebido', 375.20, 'mensal'),
  ('Anna Lúcia Rak', 'rak_a@hotmail.com', 8, 8, 14, 469.00, 375.20, '2025-01-08'::date, '2025-01-08'::date, 'Recebido', 375.20, 'mensal'),
  ('Anna Lúcia Rak', 'rak_a@hotmail.com', 9, 9, 14, 469.00, 375.20, '2025-02-10'::date, '2025-02-10'::date, 'Recebido', 375.20, 'mensal'),
  ('Anna Lúcia Rak', 'rak_a@hotmail.com', 10, 10, 14, 469.00, 375.20, '2025-03-10'::date, '2025-03-10'::date, 'Recebido', 375.20, 'mensal'),
  ('Anna Lúcia Rak', 'rak_a@hotmail.com', 11, 11, 14, 469.00, 375.20, '2025-04-08'::date, '2025-04-07'::date, 'Recebido', 375.20, 'mensal'),
  ('Anna Lúcia Rak', 'rak_a@hotmail.com', 12, 12, 14, 469.00, 375.20, '2025-05-08'::date, '2025-05-08'::date, 'Recebido', 375.20, 'mensal'),
  ('Anna Lúcia Rak', 'rak_a@hotmail.com', 13, 13, 14, 469.00, 375.20, '2025-06-09'::date, '2025-05-30'::date, 'Recebido', 375.20, 'mensal'),
  ('Anna Lúcia Rak', 'rak_a@hotmail.com', 14, 14, 14, 469.00, 375.20, '2025-07-15'::date, '2025-07-16'::date, 'Recebido', 478.54, 'mensal'),
  ('Ariadne Ferreira Merensio', 'afmsio@live.com', 1, 1, 5, 400.00, 308.00, '2024-06-10'::date, '2024-06-07'::date, 'Recebido', 308.00, 'mensal'),
  ('Carla Scagliuzo', 'cscagliuzzo@hotmail.com', 0, 1, 1, 132.00, 132.00, '2024-05-07'::date, '2024-05-06'::date, 'Recebido', 132.00, 'taxa'),
  ('Carla Scagliuzo', 'cscagliuzzo@hotmail.com', 1, 1, 12, 345.00, 345.00, '2024-05-07'::date, '2024-05-06'::date, 'Recebido', 345.00, 'mensal'),
  ('Carla Scagliuzo', 'cscagliuzzo@hotmail.com', 2, 2, 12, 345.00, 327.75, '2024-06-07'::date, '2024-06-06'::date, 'Recebido', 327.75, 'mensal'),
  ('Carla Scagliuzo', 'cscagliuzzo@hotmail.com', 3, 3, 12, 345.00, 327.75, '2024-07-08'::date, '2024-07-05'::date, 'Recebido', 327.75, 'mensal'),
  ('Carla Scagliuzo', 'cscagliuzzo@hotmail.com', 4, 4, 12, 345.00, 327.75, '2024-08-07'::date, '2024-08-04'::date, 'Recebido', 327.75, 'mensal'),
  ('Carla Scagliuzo', 'cscagliuzzo@hotmail.com', 5, 5, 12, 345.00, 327.75, '2024-09-09'::date, '2024-09-06'::date, 'Recebido', 327.75, 'mensal'),
  ('Carla Scagliuzo', 'cscagliuzzo@hotmail.com', 6, 6, 12, 345.00, 327.75, '2024-10-07'::date, '2024-10-04'::date, 'Recebido', 327.75, 'mensal'),
  ('Carla Scagliuzo', 'cscagliuzzo@hotmail.com', 7, 7, 12, 345.00, 327.75, '2024-11-07'::date, '2024-11-06'::date, 'Recebido', 327.75, 'mensal'),
  ('Carla Scagliuzo', 'cscagliuzzo@hotmail.com', 8, 8, 12, 345.00, 327.75, '2024-12-09'::date, '2024-12-06'::date, 'Recebido', 327.75, 'mensal'),
  ('Carla Scagliuzo', 'cscagliuzzo@hotmail.com', 9, 9, 12, 345.00, 327.75, '2025-01-07'::date, '2025-01-03'::date, 'Recebido', 327.75, 'mensal'),
  ('Carla Scagliuzo', 'cscagliuzzo@hotmail.com', 10, 10, 12, 345.00, 327.75, '2025-02-07'::date, '2025-02-05'::date, 'Recebido', 327.75, 'mensal'),
  ('Carla Scagliuzo', 'cscagliuzzo@hotmail.com', 11, 11, 12, 345.00, 327.75, '2025-03-07'::date, '2025-03-06'::date, 'Recebido', 327.75, 'mensal'),
  ('Carla Scagliuzo', 'cscagliuzzo@hotmail.com', 12, 12, 12, 345.00, 327.75, '2025-04-07'::date, '2025-04-05'::date, 'Recebido', 327.75, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 1, 1, 24, 475.00, 317.02, '2024-03-28'::date, '2024-04-01'::date, 'Recebido', 317.00, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 2, 2, 24, 475.00, 317.02, '2024-06-28'::date, '2024-07-01'::date, 'Recebido', 317.00, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 3, 3, 24, 475.00, 317.02, '2024-07-31'::date, '2024-07-31'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 4, 4, 24, 475.00, 317.02, '2024-09-02'::date, '2024-09-02'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 5, 5, 24, 475.00, 317.02, '2024-09-30'::date, '2024-09-30'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 6, 6, 24, 475.00, 317.02, '2024-10-31'::date, '2024-10-31'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 7, 7, 24, 475.00, 317.02, '2025-01-02'::date, '2025-01-02'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 8, 8, 24, 475.00, 317.02, '2025-01-02'::date, '2024-12-02'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 9, 9, 24, 475.00, 317.02, '2025-01-31'::date, '2025-01-31'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 10, 10, 24, 475.00, 317.02, '2025-02-28'::date, '2025-02-28'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 11, 11, 24, 475.00, 317.02, '2025-03-31'::date, '2025-03-31'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 12, 12, 24, 475.00, 317.02, '2025-04-30'::date, '2025-04-30'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 13, 13, 24, 475.00, 317.02, '2025-06-02'::date, '2025-05-30'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 14, 14, 24, 475.00, 317.02, '2025-06-30'::date, '2025-06-30'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 15, 15, 24, 475.00, 317.02, '2025-07-31'::date, '2025-07-31'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 16, 16, 24, 475.00, 317.02, '2025-09-02'::date, '2025-09-02'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 17, 17, 24, 475.00, 317.02, '2025-09-30'::date, '2025-09-30'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 18, 18, 24, 475.00, 317.02, '2025-10-31'::date, '2025-10-31'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 19, 19, 24, 475.00, 317.02, '2025-12-01'::date, '2025-11-30'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 20, 20, 24, 475.00, 317.02, '2026-01-02'::date, '2026-01-02'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 21, 21, 24, 475.00, 317.02, '2026-02-02'::date, '2026-02-02'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 22, 22, 24, 475.00, 317.02, '2026-03-02'::date, '2026-03-02'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 23, 23, 24, 475.00, 317.02, '2026-03-31'::date, '2026-03-31'::date, 'Recebido', 317.02, 'mensal'),
  ('Carolina Sant''ana Dos Santos', 'carolinasantana@hotmail.com', 24, 24, 24, 475.00, 317.02, '2026-04-30'::date, '2026-04-30'::date, 'Recebido', 317.02, 'mensal'),
  ('Deni Rodrigues de Morais', 'deni.morais777@gmail.com', 1, 1, 2, 2.00, 2.00, '2024-05-08'::date, '2024-04-19'::date, 'Recebido', 2.00, 'mensal'),
  ('Denise Aparecida Requena', 'd.requenafarma@gmail.com', 1, 1, 18, 630.00, 504.00, '2024-03-15'::date, '2024-03-15'::date, 'Recebido', 504.00, 'mensal'),
  ('Denise Aparecida Requena', 'd.requenafarma@gmail.com', 2, 2, 18, 630.00, 504.00, '2024-05-08'::date, '2024-05-06'::date, 'Recebido', 504.00, 'mensal'),
  ('Denise Aparecida Requena', 'd.requenafarma@gmail.com', 3, 3, 18, 630.00, 504.00, '2024-06-10'::date, '2024-06-04'::date, 'Recebido', 504.00, 'mensal'),
  ('Denise Aparecida Requena', 'd.requenafarma@gmail.com', 4, 4, 18, 630.00, 504.00, '2024-07-08'::date, '2024-07-03'::date, 'Recebido', 504.00, 'mensal'),
  ('Denise Aparecida Requena', 'd.requenafarma@gmail.com', 5, 5, 18, 630.00, 504.00, '2024-08-08'::date, '2024-08-01'::date, 'Recebido', 504.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 0, 1, 1, 132.00, 132.00, '2024-05-08'::date, '2024-05-08'::date, 'Recebido', 132.00, 'taxa'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 1, 1, 24, 593.75, 475.00, '2024-05-08'::date, '2024-05-08'::date, 'Recebido', 475.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 2, 2, 24, 593.75, 475.00, '2024-06-10'::date, '2024-06-10'::date, 'Recebido', 475.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 3, 3, 24, 593.75, 475.00, '2024-07-08'::date, '2024-07-08'::date, 'Recebido', 475.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 4, 4, 24, 593.75, 475.00, '2024-08-08'::date, '2024-08-08'::date, 'Recebido', 475.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 5, 5, 24, 593.75, 475.00, '2024-09-09'::date, '2024-09-09'::date, 'Recebido', 475.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 6, 6, 24, 593.75, 475.00, '2024-10-08'::date, '2024-10-09'::date, 'Recebido', 605.82, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 7, 7, 24, 593.75, 475.00, '2024-11-08'::date, '2024-11-08'::date, 'Recebido', 475.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 8, 8, 24, 593.75, 475.00, '2024-12-09'::date, '2024-12-09'::date, 'Recebido', 475.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 9, 9, 24, 593.75, 475.00, '2025-01-08'::date, '2025-01-08'::date, 'Recebido', 475.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 10, 10, 24, 593.75, 475.00, '2025-02-10'::date, '2025-02-10'::date, 'Recebido', 475.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 11, 11, 24, 593.75, 475.00, '2025-03-10'::date, '2025-03-10'::date, 'Recebido', 475.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 12, 12, 24, 593.75, 475.00, '2025-04-08'::date, '2025-04-08'::date, 'Recebido', 475.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 13, 13, 24, 593.75, 475.00, '2025-05-08'::date, '2025-05-08'::date, 'Recebido', 475.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 14, 14, 24, 593.75, 475.00, '2025-06-09'::date, '2025-06-09'::date, 'Recebido', 475.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 15, 15, 24, 593.75, 475.00, '2025-07-08'::date, '2025-07-08'::date, 'Recebido', 475.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 16, 16, 24, 593.75, 475.00, '2025-08-08'::date, '2025-08-08'::date, 'Recebido', 475.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 17, 17, 24, 593.75, 475.00, '2025-09-08'::date, '2025-09-08'::date, 'Recebido', 475.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 18, 18, 24, 593.75, 475.00, '2025-10-08'::date, '2025-10-07'::date, 'Recebido', 475.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 19, 19, 24, 593.75, 475.00, '2025-11-10'::date, '2025-11-17'::date, 'Recebido', 475.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 20, 20, 24, 593.75, 475.00, '2025-12-08'::date, '2025-12-10'::date, 'Recebido', 606.02, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 21, 21, 24, 593.75, 475.00, '2026-01-08'::date, '2026-01-06'::date, 'Recebido', 475.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 22, 22, 24, 593.75, 475.00, '2026-02-09'::date, '2026-02-12'::date, 'Recebido', 606.22, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 23, 23, 24, 593.75, 475.00, '2026-03-09'::date, '2026-03-09'::date, 'Recebido', 475.00, 'mensal'),
  ('EMANUELLY SAMIRA LIMA NACUR', 'emanuellysamira36@gmail.com', 24, 24, 24, 593.75, 475.00, '2026-04-08'::date, '2026-04-08'::date, 'Recebido', 475.00, 'mensal'),
  ('Elaine Cristina Batista da Silva', 'enfermeiraelaine.ec@gmail.com', 1, 1, 22, 593.75, 475.00, '2024-07-01'::date, '2024-06-27'::date, 'Recebido', 475.00, 'mensal'),
  ('Elaine Cristina Batista da Silva', 'enfermeiraelaine.ec@gmail.com', 2, 2, 22, 593.75, 475.00, '2024-07-30'::date, '2024-07-25'::date, 'Recebido', 475.00, 'mensal'),
  ('Elaine Cristina Batista da Silva', 'enfermeiraelaine.ec@gmail.com', 3, 3, 22, 593.75, 475.00, '2024-08-30'::date, '2024-08-30'::date, 'Recebido', 475.00, 'mensal'),
  ('Elaine Cristina Batista da Silva', 'enfermeiraelaine.ec@gmail.com', 4, 4, 22, 593.75, 475.00, '2024-09-30'::date, '2024-09-30'::date, 'Recebido', 475.00, 'mensal'),
  ('Gabrielle Woan Hua Seifert Wu', 'seigabiwu@gmail.com', 1, 1, 23, 593.75, 434.39, '2024-06-24'::date, '2024-06-24'::date, 'Recebido', 434.39, 'mensal'),
  ('Gabrielle Woan Hua Seifert Wu', 'seigabiwu@gmail.com', 2, 2, 23, 593.75, 434.39, '2024-07-22'::date, '2024-07-22'::date, 'Recebido', 434.39, 'mensal'),
  ('Gabrielle Woan Hua Seifert Wu', 'seigabiwu@gmail.com', 3, 3, 23, 593.75, 434.39, '2024-08-22'::date, '2024-08-22'::date, 'Recebido', 434.39, 'mensal'),
  ('Gabrielle Woan Hua Seifert Wu', 'seigabiwu@gmail.com', 4, 4, 23, 593.75, 434.39, '2024-09-23'::date, '2024-09-23'::date, 'Recebido', 434.39, 'mensal'),
  ('Gabrielle Woan Hua Seifert Wu', 'seigabiwu@gmail.com', 5, 5, 23, 593.75, 434.39, '2024-10-22'::date, '2024-10-21'::date, 'Recebido', 434.39, 'mensal'),
  ('Gabrielle Woan Hua Seifert Wu', 'seigabiwu@gmail.com', 6, 6, 23, 593.75, 434.39, '2024-11-22'::date, '2024-11-20'::date, 'Recebido', 434.39, 'mensal'),
  ('Gabrielle Woan Hua Seifert Wu', 'seigabiwu@gmail.com', 7, 7, 23, 593.75, 434.39, '2024-12-23'::date, '2024-12-23'::date, 'Recebido', 434.39, 'mensal'),
  ('Gabrielle Woan Hua Seifert Wu', 'seigabiwu@gmail.com', 8, 8, 23, 593.75, 434.39, '2025-01-22'::date, '2025-01-22'::date, 'Recebido', 434.39, 'mensal'),
  ('Gabrielle Woan Hua Seifert Wu', 'seigabiwu@gmail.com', 9, 9, 23, 593.75, 434.39, '2025-02-24'::date, '2025-02-24'::date, 'Recebido', 434.39, 'mensal'),
  ('Gabrielle Woan Hua Seifert Wu', 'seigabiwu@gmail.com', 10, 10, 23, 593.75, 434.39, '2025-03-24'::date, '2025-03-24'::date, 'Recebido', 434.39, 'mensal'),
  ('Gabrielle Woan Hua Seifert Wu', 'seigabiwu@gmail.com', 11, 11, 23, 593.75, 434.39, '2025-04-22'::date, '2025-04-22'::date, 'Recebido', 434.39, 'mensal'),
  ('Joice Pedrosa Gomes', 'joicepg@hotmail.com', 1, 1, 16, 411.69, 329.35, '2024-06-20'::date, '2024-06-17'::date, 'Recebido', 329.35, 'mensal'),
  ('Joice Pedrosa Gomes', 'joicepg@hotmail.com', 2, 2, 16, 411.69, 329.35, '2024-07-22'::date, '2024-07-20'::date, 'Recebido', 329.35, 'mensal'),
  ('Joice Pedrosa Gomes', 'joicepg@hotmail.com', 3, 3, 16, 411.69, 329.35, '2024-08-20'::date, '2024-08-15'::date, 'Recebido', 329.35, 'mensal'),
  ('Joice Pedrosa Gomes', 'joicepg@hotmail.com', 4, 4, 16, 411.69, 329.35, '2024-09-20'::date, '2024-09-16'::date, 'Recebido', 329.35, 'mensal'),
  ('Joice Pedrosa Gomes', 'joicepg@hotmail.com', 5, 5, 16, 411.69, 329.35, '2024-10-21'::date, '2024-10-21'::date, 'Recebido', 329.35, 'mensal'),
  ('Joice Pedrosa Gomes', 'joicepg@hotmail.com', 6, 6, 16, 411.69, 329.35, '2024-11-21'::date, '2024-11-20'::date, 'Recebido', 329.35, 'mensal'),
  ('Joice Pedrosa Gomes', 'joicepg@hotmail.com', 7, 7, 16, 411.69, 329.35, '2024-12-20'::date, '2024-12-22'::date, 'Recebido', 420.20, 'mensal'),
  ('Joice Pedrosa Gomes', 'joicepg@hotmail.com', 8, 8, 16, 411.69, 329.35, '2025-01-20'::date, '2025-01-16'::date, 'Recebido', 329.35, 'mensal'),
  ('Joice Pedrosa Gomes', 'joicepg@hotmail.com', 9, 9, 16, 411.69, 329.35, '2025-02-20'::date, '2025-02-14'::date, 'Recebido', 329.35, 'mensal'),
  ('Joice Pedrosa Gomes', 'joicepg@hotmail.com', 10, 10, 16, 411.69, 329.35, '2025-03-20'::date, '2025-03-18'::date, 'Recebido', 329.35, 'mensal'),
  ('Joice Pedrosa Gomes', 'joicepg@hotmail.com', 11, 11, 16, 411.69, 329.35, '2025-04-22'::date, '2025-04-14'::date, 'Recebido', 329.35, 'mensal'),
  ('Joice Pedrosa Gomes', 'joicepg@hotmail.com', 12, 12, 16, 411.69, 329.35, '2025-05-20'::date, '2025-05-17'::date, 'Recebido', 329.35, 'mensal'),
  ('Joice Pedrosa Gomes', 'joicepg@hotmail.com', 13, 13, 16, 411.69, 329.35, '2025-06-20'::date, '2025-06-20'::date, 'Recebido', 329.35, 'mensal'),
  ('Joice Pedrosa Gomes', 'joicepg@hotmail.com', 14, 14, 16, 411.69, 329.35, '2025-07-21'::date, '2025-07-20'::date, 'Recebido', 329.35, 'mensal'),
  ('Joice Pedrosa Gomes', 'joicepg@hotmail.com', 15, 15, 16, 411.69, 329.35, '2025-08-20'::date, '2025-08-15'::date, 'Recebido', 329.35, 'mensal'),
  ('Joice Pedrosa Gomes', 'joicepg@hotmail.com', 16, 16, 16, 411.69, 329.35, '2025-09-22'::date, '2025-09-22'::date, 'Recebido', 329.35, 'mensal'),
  ('Jonathan Borges De Castro', 'superterapias@yahoo.com.br', 1, 1, 14, 497.50, 398.00, '2024-06-10'::date, '2024-06-04'::date, 'Recebido', 398.00, 'mensal'),
  ('Jonathan Borges De Castro', 'superterapias@yahoo.com.br', 2, 2, 14, 497.50, 398.00, '2024-07-08'::date, '2024-06-28'::date, 'Recebido', 398.00, 'mensal'),
  ('Jonathan Borges De Castro', 'superterapias@yahoo.com.br', 3, 3, 14, 497.50, 398.00, '2024-08-08'::date, '2024-08-01'::date, 'Recebido', 398.00, 'mensal'),
  ('Jonathan Borges De Castro', 'superterapias@yahoo.com.br', 4, 4, 14, 497.50, 398.00, '2024-09-09'::date, '2024-08-30'::date, 'Recebido', 398.00, 'mensal'),
  ('Jonathan Borges De Castro', 'superterapias@yahoo.com.br', 5, 5, 14, 497.50, 398.00, '2024-10-08'::date, '2024-10-02'::date, 'Recebido', 398.00, 'mensal'),
  ('Jonathan Borges De Castro', 'superterapias@yahoo.com.br', 6, 6, 14, 497.50, 398.00, '2024-11-08'::date, '2024-11-02'::date, 'Recebido', 398.00, 'mensal'),
  ('Jonathan Borges De Castro', 'superterapias@yahoo.com.br', 7, 7, 14, 497.50, 398.00, '2024-12-09'::date, '2024-12-02'::date, 'Recebido', 398.00, 'mensal'),
  ('Jonathan Borges De Castro', 'superterapias@yahoo.com.br', 8, 8, 14, 497.50, 398.00, '2025-01-08'::date, '2024-12-30'::date, 'Recebido', 398.00, 'mensal'),
  ('Jonathan Borges De Castro', 'superterapias@yahoo.com.br', 9, 9, 14, 497.50, 398.00, '2025-02-10'::date, '2025-02-01'::date, 'Recebido', 398.00, 'mensal'),
  ('Jonathan Borges De Castro', 'superterapias@yahoo.com.br', 10, 10, 14, 497.50, 398.00, '2025-03-10'::date, '2025-02-27'::date, 'Recebido', 398.00, 'mensal'),
  ('Jonathan Borges De Castro', 'superterapias@yahoo.com.br', 11, 11, 14, 497.50, 398.00, '2025-04-08'::date, '2025-04-01'::date, 'Recebido', 398.00, 'mensal'),
  ('Jonathan Borges De Castro', 'superterapias@yahoo.com.br', 12, 12, 14, 497.50, 398.00, '2025-05-08'::date, '2025-05-05'::date, 'Recebido', 398.00, 'mensal'),
  ('Jonathan Borges De Castro', 'superterapias@yahoo.com.br', 13, 13, 14, 497.50, 398.00, '2025-06-09'::date, '2025-06-04'::date, 'Recebido', 398.00, 'mensal'),
  ('Jonathan Borges De Castro', 'superterapias@yahoo.com.br', 14, 14, 14, 497.50, 398.00, '2025-07-08'::date, '2025-07-02'::date, 'Recebido', 398.00, 'mensal'),
  ('José Raimundo De Paiva Vasconcelos', 'hayvasconcelos50@gmail.com', 1, 1, 5, 280.00, 252.00, '2024-06-10'::date, '2024-06-07'::date, 'Recebido', 252.00, 'mensal'),
  ('José Raimundo De Paiva Vasconcelos', 'hayvasconcelos50@gmail.com', 2, 2, 5, 280.00, 252.00, '2024-07-08'::date, '2024-07-23'::date, 'Recebido', 286.86, 'mensal'),
  ('José Raimundo De Paiva Vasconcelos', 'hayvasconcelos50@gmail.com', 3, 3, 5, 280.00, 252.00, '2024-08-08'::date, '2024-08-05'::date, 'Recebido', 252.00, 'mensal'),
  ('José Raimundo De Paiva Vasconcelos', 'hayvasconcelos50@gmail.com', 4, 4, 5, 280.00, 252.00, '2024-09-09'::date, '2024-09-05'::date, 'Recebido', 252.00, 'mensal'),
  ('José Raimundo De Paiva Vasconcelos', 'hayvasconcelos50@gmail.com', 5, 5, 5, 280.00, 252.00, '2024-10-08'::date, '2024-10-07'::date, 'Recebido', 252.00, 'mensal'),
  ('Karina Martins de Andrade', 'karinaelfos@gmail.com', 0, 1, 1, 92.40, 92.40, '2024-05-20'::date, '2024-05-24'::date, 'Recebido', 94.37, 'taxa'),
  ('Karina Martins de Andrade', 'karinaelfos@gmail.com', 1, 1, 10, 315.00, 299.25, '2024-05-20'::date, '2024-05-24'::date, 'Recebido', 321.70, 'mensal'),
  ('Karina Martins de Andrade', 'karinaelfos@gmail.com', 2, 2, 10, 315.00, 299.25, '2024-06-20'::date, '2024-06-24'::date, 'Recebido', 321.70, 'mensal'),
  ('Karina Martins de Andrade', 'karinaelfos@gmail.com', 3, 3, 10, 315.00, 299.25, '2024-07-22'::date, '2024-07-25'::date, 'Recebido', 321.60, 'mensal'),
  ('Karina Martins de Andrade', 'karinaelfos@gmail.com', 4, 4, 10, 315.00, 299.25, '2024-08-20'::date, '2024-08-30'::date, 'Recebido', 322.30, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 1, 1, 24, 593.75, 415.63, '2024-06-10'::date, '2024-06-09'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 2, 2, 24, 593.75, 415.63, '2024-07-08'::date, '2024-06-28'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 3, 3, 24, 593.75, 415.63, '2024-08-08'::date, '2024-08-02'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 4, 4, 24, 593.75, 415.63, '2024-09-09'::date, '2024-08-30'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 5, 5, 24, 593.75, 415.63, '2024-10-08'::date, '2024-09-30'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 6, 6, 24, 593.75, 415.63, '2024-11-08'::date, '2024-10-31'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 7, 7, 24, 593.75, 415.63, '2024-12-09'::date, '2024-11-30'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 8, 8, 24, 593.75, 415.63, '2025-01-08'::date, '2024-12-31'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 9, 9, 24, 593.75, 415.63, '2025-02-10'::date, '2025-02-01'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 10, 10, 24, 593.75, 415.63, '2025-03-10'::date, '2025-02-28'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 11, 11, 24, 593.75, 415.63, '2025-04-08'::date, '2025-03-31'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 12, 12, 24, 593.75, 415.63, '2025-05-08'::date, '2025-04-29'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 13, 13, 24, 593.75, 415.63, '2025-06-09'::date, '2025-05-30'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 14, 14, 24, 593.75, 415.63, '2025-07-08'::date, '2025-06-30'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 15, 15, 24, 593.75, 415.63, '2025-08-08'::date, '2025-07-31'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 16, 16, 24, 593.75, 415.63, '2025-09-08'::date, '2025-08-30'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 17, 17, 24, 593.75, 415.63, '2025-10-08'::date, '2025-09-30'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 18, 18, 24, 593.75, 415.63, '2025-11-10'::date, '2025-10-26'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 19, 19, 24, 593.75, 415.63, '2025-12-08'::date, '2025-11-30'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 20, 20, 24, 593.75, 415.63, '2026-01-08'::date, '2025-12-30'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 21, 21, 24, 593.75, 415.63, '2026-02-09'::date, '2026-01-31'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 22, 22, 24, 593.75, 415.63, '2026-03-09'::date, '2026-02-27'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 23, 23, 24, 593.75, 415.63, '2026-04-08'::date, '2026-03-31'::date, 'Recebido', 415.63, 'mensal'),
  ('Liamar Soraia do Amaral', 'lia_mabushii_lsa@hotmail.com', 24, 24, 24, 593.75, 415.63, '2026-05-08'::date, '2026-04-30'::date, 'Recebido', 415.63, 'mensal'),
  ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br', 1, 1, 19, 577.00, 432.75, '2024-06-10'::date, '2024-06-10'::date, 'Recebido', 432.75, 'mensal'),
  ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br', 2, 2, 19, 577.00, 432.75, '2024-07-10'::date, '2024-07-10'::date, 'Recebido', 432.75, 'mensal'),
  ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br', 3, 3, 19, 577.00, 432.75, '2024-08-12'::date, '2024-08-11'::date, 'Recebido', 432.75, 'mensal'),
  ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br', 4, 4, 19, 577.00, 432.75, '2024-09-10'::date, '2024-09-10'::date, 'Recebido', 432.75, 'mensal'),
  ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br', 5, 5, 19, 577.00, 432.75, '2024-10-10'::date, '2024-10-10'::date, 'Recebido', 432.75, 'mensal'),
  ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br', 6, 6, 19, 577.00, 432.75, '2024-11-11'::date, '2024-11-11'::date, 'Recebido', 432.75, 'mensal'),
  ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br', 7, 7, 19, 577.00, 432.75, '2024-12-10'::date, '2024-12-10'::date, 'Recebido', 432.75, 'mensal'),
  ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br', 8, 8, 19, 577.00, 432.75, '2025-01-10'::date, '2025-01-09'::date, 'Recebido', 432.75, 'mensal'),
  ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br', 9, 9, 19, 577.00, 432.75, '2025-02-10'::date, '2025-02-10'::date, 'Recebido', 432.75, 'mensal'),
  ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br', 10, 10, 19, 577.00, 432.75, '2025-03-10'::date, '2025-03-10'::date, 'Recebido', 432.75, 'mensal'),
  ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br', 11, 11, 19, 577.00, 432.75, '2025-04-10'::date, '2025-04-10'::date, 'Recebido', 432.75, 'mensal'),
  ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br', 12, 12, 19, 577.00, 432.75, '2025-05-12'::date, '2025-05-12'::date, 'Recebido', 432.75, 'mensal'),
  ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br', 13, 13, 19, 577.00, 432.75, '2025-06-10'::date, '2025-06-10'::date, 'Recebido', 432.75, 'mensal'),
  ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br', 14, 14, 19, 577.00, 432.75, '2025-07-10'::date, '2025-07-10'::date, 'Recebido', 432.75, 'mensal'),
  ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br', 15, 15, 19, 577.00, 432.75, '2025-08-11'::date, '2025-08-11'::date, 'Recebido', 432.75, 'mensal'),
  ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br', 16, 16, 19, 577.00, 432.75, '2025-09-10'::date, '2025-09-10'::date, 'Recebido', 432.75, 'mensal'),
  ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br', 17, 17, 19, 577.00, 432.75, '2025-10-10'::date, '2025-10-10'::date, 'Recebido', 432.75, 'mensal'),
  ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br', 18, 18, 19, 577.00, 432.75, '2025-11-10'::date, '2025-11-10'::date, 'Recebido', 432.75, 'mensal'),
  ('MARIZA RODRIGUES PAES', 'mrodriguespaes@yahoo.com.br', 19, 19, 19, 577.00, 432.75, '2025-12-10'::date, '2025-12-10'::date, 'Recebido', 432.75, 'mensal'),
  ('Marcia Soares De Souza', 'marciasoares_enf@hotmail.com', 1, 1, 14, 497.50, 398.00, '2024-06-10'::date, '2024-06-08'::date, 'Recebido', 398.00, 'mensal'),
  ('Marcia Soares De Souza', 'marciasoares_enf@hotmail.com', 2, 2, 14, 497.50, 398.00, '2024-07-08'::date, '2024-07-04'::date, 'Recebido', 398.00, 'mensal'),
  ('Marcia Soares De Souza', 'marciasoares_enf@hotmail.com', 3, 3, 14, 497.50, 398.00, '2024-08-08'::date, '2024-08-05'::date, 'Recebido', 398.00, 'mensal'),
  ('Marcia Soares De Souza', 'marciasoares_enf@hotmail.com', 4, 4, 14, 497.50, 398.00, '2024-09-09'::date, '2024-09-05'::date, 'Recebido', 398.00, 'mensal'),
  ('Marcia Soares De Souza', 'marciasoares_enf@hotmail.com', 5, 5, 14, 497.50, 398.00, '2024-10-08'::date, '2024-10-08'::date, 'Recebido', 398.00, 'mensal'),
  ('Marcia Soares De Souza', 'marciasoares_enf@hotmail.com', 6, 6, 14, 497.50, 398.00, '2024-11-08'::date, '2024-11-08'::date, 'Recebido', 398.00, 'mensal'),
  ('Marcia Soares De Souza', 'marciasoares_enf@hotmail.com', 7, 7, 14, 497.50, 398.00, '2024-12-09'::date, '2024-12-03'::date, 'Recebido', 398.00, 'mensal'),
  ('Marcia Soares De Souza', 'marciasoares_enf@hotmail.com', 8, 8, 14, 497.50, 398.00, '2025-01-08'::date, '2025-01-13'::date, 'Recebido', 508.30, 'mensal'),
  ('Marcia Soares De Souza', 'marciasoares_enf@hotmail.com', 9, 9, 14, 497.50, 398.00, '2025-02-10'::date, '2025-02-03'::date, 'Recebido', 398.00, 'mensal'),
  ('Marcia Soares De Souza', 'marciasoares_enf@hotmail.com', 10, 10, 14, 497.50, 398.00, '2025-03-10'::date, '2025-03-05'::date, 'Recebido', 398.00, 'mensal'),
  ('Marcia Soares De Souza', 'marciasoares_enf@hotmail.com', 11, 11, 14, 497.50, 398.00, '2025-04-08'::date, '2025-04-02'::date, 'Recebido', 398.00, 'mensal'),
  ('Marcia Soares De Souza', 'marciasoares_enf@hotmail.com', 12, 12, 14, 497.50, 398.00, '2025-05-08'::date, '2025-04-29'::date, 'Recebido', 398.00, 'mensal'),
  ('Marcia Soares De Souza', 'marciasoares_enf@hotmail.com', 13, 13, 14, 497.50, 398.00, '2025-06-09'::date, '2025-06-04'::date, 'Recebido', 398.00, 'mensal'),
  ('Marcia Soares De Souza', 'marciasoares_enf@hotmail.com', 14, 14, 14, 497.50, 398.00, '2025-07-08'::date, '2025-06-30'::date, 'Recebido', 398.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 1, 1, 23, 355.00, 284.00, '2024-06-10'::date, '2024-06-08'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 2, 2, 23, 355.00, 284.00, '2024-07-08'::date, '2024-07-08'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 3, 3, 23, 355.00, 284.00, '2024-08-08'::date, '2024-08-07'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 4, 4, 23, 355.00, 284.00, '2024-09-09'::date, '2024-09-07'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 5, 5, 23, 355.00, 284.00, '2024-10-08'::date, '2024-10-07'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 6, 6, 23, 355.00, 284.00, '2024-11-08'::date, '2024-11-07'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 7, 7, 23, 355.00, 284.00, '2024-12-09'::date, '2024-12-08'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 8, 8, 23, 355.00, 284.00, '2025-01-08'::date, '2025-01-08'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 9, 9, 23, 355.00, 284.00, '2025-02-10'::date, '2025-02-08'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 10, 10, 23, 355.00, 284.00, '2025-03-10'::date, '2025-03-07'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 11, 11, 23, 355.00, 284.00, '2025-04-08'::date, '2025-04-08'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 12, 12, 23, 355.00, 284.00, '2025-05-08'::date, '2025-05-07'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 13, 13, 23, 355.00, 284.00, '2025-06-09'::date, '2025-06-08'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 14, 14, 23, 355.00, 284.00, '2025-07-08'::date, '2025-07-07'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 15, 15, 23, 355.00, 284.00, '2025-08-08'::date, '2025-08-08'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 16, 16, 23, 355.00, 284.00, '2025-09-08'::date, '2025-09-08'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 17, 17, 23, 355.00, 284.00, '2025-10-08'::date, '2025-10-07'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 18, 18, 23, 355.00, 284.00, '2025-11-10'::date, '2025-11-08'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 19, 19, 23, 355.00, 284.00, '2025-12-08'::date, '2025-12-08'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 20, 20, 23, 355.00, 284.00, '2026-01-08'::date, '2026-01-08'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 21, 21, 23, 355.00, 284.00, '2026-02-09'::date, '2026-02-07'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 22, 22, 23, 355.00, 284.00, '2026-03-09'::date, '2026-03-08'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Estela Pop Veneziane', 'teh.estela@gmail.com', 23, 23, 23, 355.00, 284.00, '2026-04-08'::date, '2026-04-07'::date, 'Recebido', 284.00, 'mensal'),
  ('Maria Sebastiana Da Silva Varges', 'mariavarges73@gmail.com', 1, 1, 14, 436.37, 436.37, '2024-06-10'::date, '2024-06-11'::date, 'Recebido', 336.00, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 1, 1, 24, 538.96, 429.98, '2024-05-22'::date, '2024-06-05'::date, 'Recebido', 552.26, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 2, 2, 24, 538.96, 429.98, '2024-06-24'::date, '2024-07-14'::date, 'Recebido', 553.34, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 3, 3, 24, 538.96, 429.98, '2024-07-22'::date, '2024-08-27'::date, 'Recebido', 556.22, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 4, 4, 24, 538.96, 429.98, '2024-08-22'::date, '2024-08-27'::date, 'Recebido', 550.64, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 5, 5, 24, 538.96, 429.98, '2024-09-23'::date, '2024-10-24'::date, 'Recebido', 555.32, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 6, 6, 24, 538.96, 429.98, '2024-10-22'::date, '2024-10-24'::date, 'Recebido', 550.10, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 7, 7, 24, 538.96, 429.98, '2024-11-22'::date, '2024-12-03'::date, 'Recebido', 551.72, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 8, 8, 24, 538.96, 429.98, '2024-12-23'::date, '2024-12-30'::date, 'Recebido', 551.00, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 9, 9, 24, 538.96, 429.98, '2025-01-22'::date, '2025-01-29'::date, 'Recebido', 551.00, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 10, 10, 24, 538.96, 429.98, '2025-02-24'::date, '2025-03-11'::date, 'Recebido', 552.44, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 11, 11, 24, 538.96, 429.98, '2025-03-24'::date, '2025-03-23'::date, 'Recebido', 429.98, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 12, 12, 24, 538.96, 429.98, '2025-04-22'::date, '2025-04-24'::date, 'Recebido', 550.10, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 13, 13, 24, 538.96, 429.98, '2025-05-22'::date, '2025-06-10'::date, 'Recebido', 553.16, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 14, 14, 24, 538.96, 429.98, '2025-06-23'::date, '2025-06-23'::date, 'Recebido', 429.98, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 15, 15, 24, 538.96, 429.98, '2025-07-22'::date, '2025-08-15'::date, 'Recebido', 554.06, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 16, 16, 24, 538.96, 429.98, '2025-08-22'::date, '2025-08-26'::date, 'Recebido', 550.46, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 17, 17, 24, 538.96, 429.98, '2025-09-22'::date, '2025-10-23'::date, 'Recebido', 555.32, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 18, 18, 24, 538.96, 429.98, '2025-10-22'::date, '2025-10-23'::date, 'Recebido', 549.92, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 19, 19, 24, 538.96, 429.98, '2025-11-24'::date, '2026-01-20'::date, 'Recebido', 560.00, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 20, 20, 24, 538.96, 429.98, '2025-12-22'::date, '2026-01-20'::date, 'Recebido', 554.96, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 21, 21, 24, 538.96, 429.98, '2026-01-22'::date, '2026-03-02'::date, 'Recebido', 556.76, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 22, 22, 24, 538.96, 429.98, '2026-02-23'::date, '2026-03-02'::date, 'Recebido', 551.00, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 23, 23, 24, 538.96, 429.98, '2026-03-23'::date, '2026-04-12'::date, 'Recebido', 553.34, 'mensal'),
  ('Mariana Marques Smidt', 'marysmidt@gmail.com', 24, 24, 24, 538.96, 429.98, '2026-04-22'::date, '2026-04-19'::date, 'Recebido', 429.98, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 1, 1, 30, 454.55, 363.73, '2024-06-10'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 2, 2, 30, 454.55, 363.73, '2024-07-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 3, 3, 30, 454.55, 363.73, '2024-08-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 4, 4, 30, 454.55, 363.73, '2024-09-09'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 5, 5, 30, 454.55, 363.73, '2024-10-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 6, 6, 30, 454.55, 363.73, '2024-11-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 7, 7, 30, 454.55, 363.73, '2024-12-09'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 8, 8, 30, 454.55, 363.73, '2025-01-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 9, 9, 30, 454.55, 363.73, '2025-02-10'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 10, 10, 30, 454.55, 363.73, '2025-03-10'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 11, 11, 30, 454.55, 363.73, '2025-04-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 12, 12, 30, 454.55, 363.73, '2025-05-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 13, 13, 30, 454.55, 363.73, '2025-06-09'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 14, 14, 30, 454.55, 363.73, '2025-07-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 15, 15, 30, 454.55, 363.73, '2025-08-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 16, 16, 30, 454.55, 363.73, '2025-09-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 17, 17, 30, 454.55, 363.73, '2025-10-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 18, 18, 30, 454.55, 363.73, '2025-11-10'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 19, 19, 30, 454.55, 363.73, '2025-12-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 20, 20, 30, 454.55, 363.73, '2026-01-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 21, 21, 30, 454.55, 363.73, '2026-02-09'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 22, 22, 30, 454.55, 363.73, '2026-03-09'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 23, 23, 30, 454.55, 363.73, '2026-04-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 24, 24, 30, 454.55, 363.73, '2026-05-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 25, 25, 30, 454.55, 363.73, '2026-06-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 26, 26, 30, 454.55, 363.73, '2026-07-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 27, 27, 30, 454.55, 363.73, '2026-08-10'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 28, 28, 30, 454.55, 363.73, '2026-09-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 29, 29, 30, 454.55, 363.73, '2026-10-08'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Mariana Oliveira Varela', 'marianavarela.mv@gmail.com', 30, 30, 30, 454.55, 363.73, '2026-11-09'::date, NULL, 'Em Aberto', 0.00, 'mensal'),
  ('Odair Silva De Andrade', 'odair.camamu@icloud.com', 1, 1, 5, 280.00, 252.00, '2024-06-10'::date, '2024-06-21'::date, 'Recebido', 252.00, 'mensal'),
  ('Odair Silva De Andrade', 'odair.camamu@icloud.com', 2, 2, 5, 280.00, 252.00, '2024-07-08'::date, '2024-07-08'::date, 'Recebido', 252.00, 'mensal'),
  ('Odair Silva De Andrade', 'odair.camamu@icloud.com', 3, 3, 5, 280.00, 252.00, '2024-08-08'::date, '2024-08-08'::date, 'Recebido', 252.00, 'mensal'),
  ('Odair Silva De Andrade', 'odair.camamu@icloud.com', 4, 4, 5, 280.00, 252.00, '2024-09-09'::date, '2024-09-08'::date, 'Recebido', 252.00, 'mensal'),
  ('Odair Silva De Andrade', 'odair.camamu@icloud.com', 5, 5, 5, 280.00, 252.00, '2024-10-08'::date, '2024-10-08'::date, 'Recebido', 252.00, 'mensal'),
  ('RAMIRO LUIS PEREDA', 'ramiropereda@hotmail.com', 1, 1, 23, 560.00, 448.00, '2024-05-20'::date, '2024-05-20'::date, 'Recebido', 448.00, 'mensal'),
  ('RAQUEL SAYURI FREDIANI', 'queladm2014@gmail.com', 1, 1, 10, 458.00, 435.10, '2024-06-10'::date, '2024-06-28'::date, 'Recebido', 435.10, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 0, 1, 1, 66.00, 66.00, '2024-05-13'::date, '2024-05-06'::date, 'Recebido', 66.00, 'taxa'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 1, 1, 24, 568.83, 455.06, '2024-05-14'::date, '2024-05-13'::date, 'Recebido', 455.06, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 2, 2, 24, 568.83, 455.06, '2024-06-13'::date, '2024-06-17'::date, 'Recebido', 580.97, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 3, 3, 24, 568.83, 455.06, '2024-07-15'::date, '2024-08-01'::date, 'Recebido', 583.44, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 4, 4, 24, 568.83, 455.06, '2024-08-13'::date, '2024-08-06'::date, 'Recebido', 455.06, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 5, 5, 24, 568.83, 455.06, '2024-09-13'::date, '2024-09-10'::date, 'Recebido', 455.06, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 6, 6, 24, 568.83, 455.06, '2024-10-14'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 7, 7, 24, 568.83, 455.06, '2024-11-13'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 8, 8, 24, 568.83, 455.06, '2024-12-13'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 9, 9, 24, 568.83, 455.06, '2025-01-13'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 10, 10, 24, 568.83, 455.06, '2025-02-13'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 11, 11, 24, 568.83, 455.06, '2025-03-13'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 12, 12, 24, 568.83, 455.06, '2025-04-14'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 13, 13, 24, 568.83, 455.06, '2025-05-13'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 14, 14, 24, 568.83, 455.06, '2025-06-13'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 15, 15, 24, 568.83, 455.06, '2025-07-14'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 16, 16, 24, 568.83, 455.06, '2025-08-13'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 17, 17, 24, 568.83, 455.06, '2025-09-15'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 18, 18, 24, 568.83, 455.06, '2025-10-13'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 19, 19, 24, 568.83, 455.06, '2025-11-13'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 20, 20, 24, 568.83, 455.06, '2025-12-15'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 21, 21, 24, 568.83, 455.06, '2026-01-13'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 22, 22, 24, 568.83, 455.06, '2026-02-13'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 23, 23, 24, 568.83, 455.06, '2026-03-13'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RENATO DAVID LIMA DE OLIVEIRA', 'renatoodaviid@gmail.com', 24, 24, 24, 568.83, 455.06, '2026-04-13'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Rossana Santos Villani', 'santosvillanirossana@gmail.com', 1, 1, 2, 252.50, 252.50, '2024-05-20'::date, '2024-05-20'::date, 'Recebido', 252.50, 'mensal'),
  ('Rossana Santos Villani', 'santosvillanirossana@gmail.com', 2, 2, 2, 252.50, 252.50, '2024-08-20'::date, '2024-08-26'::date, 'Recebido', 252.50, 'mensal'),
  ('Sandra Trujillo De Souza', 'sandratrujillo@hotmail.com.br', 1, 1, 6, 400.00, 308.00, '2024-06-10'::date, '2024-06-14'::date, 'Recebido', 408.52, 'mensal'),
  ('Sandra Trujillo De Souza', 'sandratrujillo@hotmail.com.br', 2, 2, 6, 400.00, 308.00, '2024-07-08'::date, '2024-07-10'::date, 'Recebido', 308.00, 'mensal'),
  ('Sandra Trujillo De Souza', 'sandratrujillo@hotmail.com.br', 3, 3, 6, 400.00, 308.00, '2024-08-08'::date, '2024-08-08'::date, 'Recebido', 308.00, 'mensal'),
  ('Sandra Trujillo De Souza', 'sandratrujillo@hotmail.com.br', 4, 4, 6, 400.00, 308.00, '2024-09-09'::date, '2024-09-09'::date, 'Recebido', 308.00, 'mensal'),
  ('Sandra Trujillo De Souza', 'sandratrujillo@hotmail.com.br', 5, 5, 6, 400.00, 308.00, '2024-10-08'::date, '2024-10-08'::date, 'Recebido', 308.00, 'mensal'),
  ('Sandra Trujillo De Souza', 'sandratrujillo@hotmail.com.br', 6, 6, 6, 400.00, 308.00, '2024-11-08'::date, '2024-11-08'::date, 'Recebido', 308.00, 'mensal'),
  ('Simone Aparecida Gueifao', 'simonegueifao@hotmail.com', 1, 1, 14, 497.50, 373.13, '2024-06-10'::date, '2024-05-28'::date, 'Recebido', 373.13, 'mensal'),
  ('Simone Aparecida Gueifao', 'simonegueifao@hotmail.com', 2, 2, 14, 497.50, 373.13, '2024-07-08'::date, '2024-06-28'::date, 'Recebido', 373.13, 'mensal'),
  ('Simone Aparecida Gueifao', 'simonegueifao@hotmail.com', 3, 3, 14, 497.50, 373.13, '2024-08-08'::date, '2024-07-29'::date, 'Recebido', 373.13, 'mensal'),
  ('Simone Aparecida Gueifao', 'simonegueifao@hotmail.com', 4, 4, 14, 497.50, 373.13, '2024-09-09'::date, '2024-08-31'::date, 'Recebido', 373.13, 'mensal'),
  ('Simone Aparecida Gueifao', 'simonegueifao@hotmail.com', 5, 5, 14, 497.50, 373.13, '2024-10-08'::date, '2024-10-01'::date, 'Recebido', 373.13, 'mensal'),
  ('Simone Aparecida Gueifao', 'simonegueifao@hotmail.com', 6, 6, 14, 497.50, 373.13, '2024-11-08'::date, '2024-10-30'::date, 'Recebido', 373.13, 'mensal'),
  ('Simone Aparecida Gueifao', 'simonegueifao@hotmail.com', 7, 7, 14, 497.50, 373.13, '2024-12-09'::date, '2024-12-02'::date, 'Recebido', 373.13, 'mensal'),
  ('Simone Aparecida Gueifao', 'simonegueifao@hotmail.com', 8, 8, 14, 497.50, 373.13, '2025-01-08'::date, '2025-01-04'::date, 'Recebido', 373.13, 'mensal'),
  ('Simone Aparecida Gueifao', 'simonegueifao@hotmail.com', 9, 9, 14, 497.50, 373.13, '2025-02-10'::date, '2025-02-03'::date, 'Recebido', 373.13, 'mensal'),
  ('Simone Aparecida Gueifao', 'simonegueifao@hotmail.com', 10, 10, 14, 497.50, 373.13, '2025-03-10'::date, '2025-03-05'::date, 'Recebido', 373.13, 'mensal'),
  ('Simone Aparecida Gueifao', 'simonegueifao@hotmail.com', 11, 11, 14, 497.50, 373.13, '2025-04-08'::date, '2025-04-04'::date, 'Recebido', 373.13, 'mensal'),
  ('Simone Aparecida Gueifao', 'simonegueifao@hotmail.com', 12, 12, 14, 497.50, 373.13, '2025-05-08'::date, '2025-04-28'::date, 'Recebido', 373.13, 'mensal'),
  ('Simone Aparecida Gueifao', 'simonegueifao@hotmail.com', 13, 13, 14, 497.50, 373.13, '2025-06-09'::date, '2025-06-02'::date, 'Recebido', 373.13, 'mensal'),
  ('Simone Aparecida Gueifao', 'simonegueifao@hotmail.com', 14, 14, 14, 497.50, 373.13, '2025-07-08'::date, '2025-07-08'::date, 'Recebido', 373.13, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 1, 1, 23, 593.75, 415.63, '2024-06-24'::date, '2024-05-21'::date, 'Recebido', 415.63, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 2, 2, 23, 593.75, 415.63, '2024-07-22'::date, '2024-06-20'::date, 'Recebido', 415.63, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 3, 3, 23, 593.75, 415.63, '2024-08-22'::date, '2024-07-18'::date, 'Recebido', 415.63, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 4, 4, 23, 593.75, 415.63, '2024-09-23'::date, '2024-08-20'::date, 'Recebido', 415.63, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 5, 5, 23, 593.75, 415.63, '2024-10-22'::date, '2024-10-18'::date, 'Recebido', 415.63, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 6, 6, 23, 593.75, 415.63, '2024-11-22'::date, '2024-11-19'::date, 'Recebido', 415.63, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 7, 7, 23, 593.75, 415.63, '2024-12-23'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 8, 8, 23, 593.75, 415.63, '2025-01-22'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 9, 9, 23, 593.75, 415.63, '2025-02-24'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 10, 10, 23, 593.75, 415.63, '2025-03-24'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 11, 11, 23, 593.75, 415.63, '2025-04-22'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 12, 12, 23, 593.75, 415.63, '2025-05-22'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 13, 13, 23, 593.75, 415.63, '2025-06-23'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 14, 14, 23, 593.75, 415.63, '2025-07-22'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 15, 15, 23, 593.75, 415.63, '2025-08-22'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 16, 16, 23, 593.75, 415.63, '2025-09-22'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 17, 17, 23, 593.75, 415.63, '2025-10-22'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 18, 18, 23, 593.75, 415.63, '2025-11-24'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 19, 19, 23, 593.75, 415.63, '2025-12-22'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 20, 20, 23, 593.75, 415.63, '2026-01-22'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 21, 21, 23, 593.75, 415.63, '2026-02-23'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 22, 22, 23, 593.75, 415.63, '2026-03-23'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Stefany Freeman', 'freemanstefany69@gmail.com', 23, 23, 23, 593.75, 415.63, '2026-04-22'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com', 0, 1, 1, 132.00, 132.00, '2024-05-10'::date, '2024-05-09'::date, 'Recebido', 132.00, 'taxa'),
  ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com', 1, 1, 18, 316.67, 300.84, '2024-05-10'::date, '2024-05-09'::date, 'Recebido', 300.84, 'mensal'),
  ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com', 2, 2, 18, 316.67, 300.84, '2024-06-20'::date, '2024-06-14'::date, 'Recebido', 300.84, 'mensal'),
  ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com', 3, 3, 18, 316.67, 300.84, '2024-07-22'::date, '2024-07-15'::date, 'Recebido', 300.84, 'mensal'),
  ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com', 4, 4, 18, 316.67, 300.84, '2024-08-20'::date, '2024-08-15'::date, 'Recebido', 300.84, 'mensal'),
  ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com', 5, 5, 18, 316.67, 300.84, '2024-09-20'::date, '2024-09-16'::date, 'Recebido', 300.84, 'mensal'),
  ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com', 6, 6, 18, 316.67, 300.84, '2024-10-21'::date, '2024-10-15'::date, 'Recebido', 300.84, 'mensal'),
  ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com', 7, 7, 18, 316.67, 300.84, '2024-11-21'::date, '2024-11-18'::date, 'Recebido', 300.84, 'mensal'),
  ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com', 8, 8, 18, 316.67, 300.84, '2024-12-20'::date, '2024-12-16'::date, 'Recebido', 300.84, 'mensal'),
  ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com', 9, 9, 18, 316.67, 300.84, '2025-01-20'::date, '2025-01-14'::date, 'Recebido', 300.84, 'mensal'),
  ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com', 10, 10, 18, 316.67, 300.84, '2025-02-20'::date, '2025-02-14'::date, 'Recebido', 300.84, 'mensal'),
  ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com', 11, 11, 18, 316.67, 300.84, '2025-03-20'::date, '2025-03-14'::date, 'Recebido', 300.84, 'mensal'),
  ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com', 12, 12, 18, 316.67, 300.84, '2025-04-22'::date, '2025-04-14'::date, 'Recebido', 300.84, 'mensal'),
  ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com', 13, 13, 18, 316.67, 300.84, '2025-05-20'::date, '2025-05-15'::date, 'Recebido', 300.84, 'mensal'),
  ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com', 14, 14, 18, 316.67, 300.84, '2025-06-20'::date, '2025-06-16'::date, 'Recebido', 300.84, 'mensal'),
  ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com', 15, 15, 18, 316.67, 300.84, '2025-07-21'::date, '2025-07-15'::date, 'Recebido', 300.84, 'mensal'),
  ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com', 16, 16, 18, 316.67, 300.84, '2025-08-20'::date, '2025-08-18'::date, 'Recebido', 300.84, 'mensal'),
  ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com', 17, 17, 18, 316.67, 300.84, '2025-09-22'::date, '2025-09-16'::date, 'Recebido', 300.84, 'mensal'),
  ('Tatiana Cassilda Dos Santos Giannotta', 'tgiannotta@gmail.com', 18, 18, 18, 316.67, 300.84, '2025-10-20'::date, '2025-10-15'::date, 'Recebido', 300.84, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 1, 1, 23, 593.75, 475.00, '2024-06-10'::date, '2024-06-03'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 2, 2, 23, 593.75, 475.00, '2024-07-10'::date, '2024-07-03'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 3, 3, 23, 593.75, 475.00, '2024-08-12'::date, '2024-07-31'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 4, 4, 23, 593.75, 475.00, '2024-09-10'::date, '2024-09-05'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 5, 5, 23, 593.75, 475.00, '2024-10-10'::date, '2024-10-07'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 6, 6, 23, 593.75, 475.00, '2024-11-11'::date, '2024-11-07'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 7, 7, 23, 593.75, 475.00, '2024-12-10'::date, '2024-12-09'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 8, 8, 23, 593.75, 475.00, '2025-01-10'::date, '2025-01-05'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 9, 9, 23, 593.75, 475.00, '2025-02-10'::date, '2025-02-05'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 10, 10, 23, 593.75, 475.00, '2025-03-10'::date, '2025-03-09'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 11, 11, 23, 593.75, 475.00, '2025-04-10'::date, '2025-04-05'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 12, 12, 23, 593.75, 475.00, '2025-05-12'::date, '2025-05-09'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 13, 13, 23, 593.75, 475.00, '2025-06-10'::date, '2025-06-09'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 14, 14, 23, 593.75, 475.00, '2025-07-10'::date, '2025-07-08'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 15, 15, 23, 593.75, 475.00, '2025-08-11'::date, '2025-08-07'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 16, 16, 23, 593.75, 475.00, '2025-09-10'::date, '2025-09-08'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 17, 17, 23, 593.75, 475.00, '2025-10-10'::date, '2025-10-09'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 18, 18, 23, 593.75, 475.00, '2025-11-10'::date, '2025-11-09'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 19, 19, 23, 593.75, 475.00, '2025-12-10'::date, '2025-12-08'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 20, 20, 23, 593.75, 475.00, '2026-01-12'::date, '2026-01-09'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 21, 21, 23, 593.75, 475.00, '2026-02-10'::date, '2026-02-04'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 22, 22, 23, 593.75, 475.00, '2026-03-10'::date, '2026-03-09'::date, 'Recebido', 475.00, 'mensal'),
  ('Thais Cristina dos Santos Rodrigues', 'thaiscrisa.s@gmail.com', 23, 23, 23, 593.75, 475.00, '2026-04-10'::date, '2026-04-05'::date, 'Recebido', 475.00, 'mensal'),
  ('VIVIANE APARECIDA CARVALHO SAKAI', 'psicologia.vivianesakai@hotmail.com', 1, 1, 11, 485.00, 242.50, '2024-06-10'::date, '2024-06-05'::date, 'Recebido', 242.50, 'mensal'),
  ('VIVIANE REGINA NUNES TRINDADE', 'vivianetrindade2013@gmail.com', 1, 1, 10, 450.00, 427.50, '2024-06-10'::date, '2024-06-10'::date, 'Recebido', 427.50, 'mensal'),
  ('VIVIANE REGINA NUNES TRINDADE', 'vivianetrindade2013@gmail.com', 2, 2, 10, 450.00, 427.50, '2024-07-08'::date, '2024-07-08'::date, 'Recebido', 427.50, 'mensal'),
  ('VIVIANE REGINA NUNES TRINDADE', 'vivianetrindade2013@gmail.com', 3, 3, 10, 450.00, 427.50, '2024-08-08'::date, '2024-08-12'::date, 'Recebido', 459.60, 'mensal'),
  ('VIVIANE REGINA NUNES TRINDADE', 'vivianetrindade2013@gmail.com', 4, 4, 10, 450.00, 427.50, '2024-09-09'::date, '2024-09-09'::date, 'Recebido', 427.50, 'mensal'),
  ('VIVIANE REGINA NUNES TRINDADE', 'vivianetrindade2013@gmail.com', 5, 5, 10, 450.00, 427.50, '2024-10-08'::date, '2024-10-07'::date, 'Recebido', 427.50, 'mensal'),
  ('VIVIANE REGINA NUNES TRINDADE', 'vivianetrindade2013@gmail.com', 6, 6, 10, 450.00, 427.50, '2024-11-08'::date, '2024-11-07'::date, 'Recebido', 427.50, 'mensal'),
  ('VIVIANE REGINA NUNES TRINDADE', 'vivianetrindade2013@gmail.com', 7, 7, 10, 450.00, 427.50, '2024-12-09'::date, '2024-12-09'::date, 'Recebido', 427.50, 'mensal'),
  ('VIVIANE REGINA NUNES TRINDADE', 'vivianetrindade2013@gmail.com', 8, 8, 10, 450.00, 427.50, '2025-01-08'::date, '2025-01-07'::date, 'Recebido', 427.50, 'mensal'),
  ('VIVIANE REGINA NUNES TRINDADE', 'vivianetrindade2013@gmail.com', 9, 9, 10, 450.00, 427.50, '2025-02-10'::date, '2025-02-07'::date, 'Recebido', 427.50, 'mensal'),
  ('VIVIANE REGINA NUNES TRINDADE', 'vivianetrindade2013@gmail.com', 10, 10, 10, 450.00, 427.50, '2025-03-10'::date, '2025-03-14'::date, 'Recebido', 459.60, 'mensal'),
  ('Vanilda Rosa De Azevedo Costa', 'nilda.r.azevedo@hotmail.com', 0, 1, 1, 362.60, 362.60, '2025-04-08'::date, '2025-04-08'::date, 'Recebido', 362.60, 'taxa'),
  ('Vanilda Rosa De Azevedo Costa', 'nilda.r.azevedo@hotmail.com', 1, 1, 9, 351.11, 316.00, '2024-06-10'::date, '2024-06-11'::date, 'Recebido', 316.00, 'mensal'),
  ('Vanilda Rosa De Azevedo Costa', 'nilda.r.azevedo@hotmail.com', 2, 2, 9, 351.11, 316.00, '2024-07-08'::date, '2024-07-08'::date, 'Recebido', 316.00, 'mensal'),
  ('Vanilda Rosa De Azevedo Costa', 'nilda.r.azevedo@hotmail.com', 3, 3, 9, 351.11, 316.00, '2024-08-08'::date, '2024-08-08'::date, 'Recebido', 316.00, 'mensal'),
  ('Vanilda Rosa De Azevedo Costa', 'nilda.r.azevedo@hotmail.com', 4, 4, 9, 351.11, 316.00, '2024-09-09'::date, '2024-09-09'::date, 'Recebido', 316.00, 'mensal'),
  ('Vanilda Rosa De Azevedo Costa', 'nilda.r.azevedo@hotmail.com', 5, 5, 9, 351.11, 316.00, '2024-10-08'::date, '2024-10-08'::date, 'Recebido', 316.00, 'mensal'),
  ('Vanilda Rosa De Azevedo Costa', 'nilda.r.azevedo@hotmail.com', 6, 6, 9, 351.11, 316.00, '2024-11-08'::date, '2024-11-10'::date, 'Recebido', 358.37, 'mensal'),
  ('Vanilda Rosa De Azevedo Costa', 'nilda.r.azevedo@hotmail.com', 7, 7, 9, 351.11, 316.00, '2024-12-09'::date, '2024-12-05'::date, 'Recebido', 316.00, 'mensal'),
  ('Vanilda Rosa De Azevedo Costa', 'nilda.r.azevedo@hotmail.com', 8, 8, 9, 351.11, 316.00, '2025-01-08'::date, '2025-01-08'::date, 'Recebido', 316.00, 'mensal'),
  ('Vanilda Rosa De Azevedo Costa', 'nilda.r.azevedo@hotmail.com', 9, 9, 9, 351.11, 316.00, '2025-02-10'::date, '2025-02-10'::date, 'Recebido', 316.00, 'mensal'),
  ('Vera Nubia Da Silvera Lima', 'nubiannelima@gmail.com', 1, 1, 16, 335.00, 318.25, '2024-06-10'::date, '2024-06-10'::date, 'Recebido', 318.25, 'mensal'),
  ('Vera Nubia Da Silvera Lima', 'nubiannelima@gmail.com', 2, 2, 16, 335.00, 318.25, '2024-07-10'::date, '2024-07-08'::date, 'Recebido', 318.25, 'mensal'),
  ('Vera Nubia Da Silvera Lima', 'nubiannelima@gmail.com', 3, 3, 16, 335.00, 318.25, '2024-08-12'::date, '2024-08-12'::date, 'Recebido', 318.25, 'mensal');

-- Remove duplicatas (mesmo aluno + mesmo nº parcela): prioriza plano maior (ex. 1/24 sobre 1/10)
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

-- Atualiza cabeçalho do PRIMEIRO contrato (num_parcelas = qtd linhas mensais na planilha, não o total 1/N)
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
  'Migração ClipEscola 15.06.2026 — parcela ' || p.parcela_planilha || '/' || p.plano_total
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

-- ATENÇÃO: parcelas não contíguas na planilha (conferir no financeiro):
--   Anna Lúcia Rak | rak_a@hotmail.com: parcelas [1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] (plano até 14)
-- Planos 1/N incompletos (só linhas da planilha foram importadas, conforme solicitado):
--   Adriana Barriento Rocha: 1 linha(s) importadas de plano 1/4
--   Alexandre Ferreira De Andrade: 1 linha(s) importadas de plano 1/11
--   Anna Lúcia Rak: 13 linha(s) importadas de plano 1/14
--   Ariadne Ferreira Merensio: 1 linha(s) importadas de plano 1/5
--   Deni Rodrigues de Morais: 1 linha(s) importadas de plano 1/2
--   Denise Aparecida Requena: 5 linha(s) importadas de plano 1/18
--   Elaine Cristina Batista da Silva: 4 linha(s) importadas de plano 1/22
--   Gabrielle Woan Hua Seifert Wu: 11 linha(s) importadas de plano 1/23
--   Karina Martins de Andrade: 4 linha(s) importadas de plano 1/10
--   Maria Sebastiana Da Silva Varges: 1 linha(s) importadas de plano 1/14
--   RAMIRO LUIS PEREDA: 1 linha(s) importadas de plano 1/23
--   RAQUEL SAYURI FREDIANI: 1 linha(s) importadas de plano 1/10
--   VIVIANE APARECIDA CARVALHO SAKAI: 1 linha(s) importadas de plano 1/11
--   Vera Nubia Da Silvera Lima: 3 linha(s) importadas de plano 1/16
-- Duplicatas na planilha (mesma parcela em planos diferentes — manteve plano maior):
--   RENATO DAVID LIMA DE OLIVEIRA: parcela 0: linha duplicada 1/1 ignorada
--   RENATO DAVID LIMA DE OLIVEIRA: parcela 1: plano 1/10 substituído por 1/24
--   RENATO DAVID LIMA DE OLIVEIRA: parcela 2: plano 1/10 substituído por 1/24
--   RENATO DAVID LIMA DE OLIVEIRA: parcela 3: plano 1/10 substituído por 1/24
--   RENATO DAVID LIMA DE OLIVEIRA: parcela 4: plano 1/10 substituído por 1/24
--   RENATO DAVID LIMA DE OLIVEIRA: parcela 5: plano 1/10 substituído por 1/24
--   RENATO DAVID LIMA DE OLIVEIRA: parcela 6: plano 1/10 substituído por 1/24
--   RENATO DAVID LIMA DE OLIVEIRA: parcela 7: plano 1/10 substituído por 1/24
--   RENATO DAVID LIMA DE OLIVEIRA: parcela 8: plano 1/10 substituído por 1/24
--   RENATO DAVID LIMA DE OLIVEIRA: parcela 9: plano 1/10 substituído por 1/24
--   RENATO DAVID LIMA DE OLIVEIRA: parcela 10: plano 1/10 substituído por 1/24
--     36 linhas na planilha -> 25 importadas
--   Vanilda Rosa De Azevedo Costa: parcela 0: linha duplicada 1/1 ignorada
--     11 linhas na planilha -> 10 importadas