-- =============================================================================
-- Migração financeira — Planilha Base 15.06.2026 ClipEscola (Migração Completa)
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
    ('Adriana Da Conceição Silva', 'drikaadriana517@gmail.com'),
    ('Adriana Garcia Morishita', 'agarcia.mori@gmail.com'),
    ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com'),
    ('Alexandre Ferreira De Andrade', 'afandradespti@gmail.com'),
    ('Aline Augusto Mendes Custodio', 'aline.mendes56@gmail.com'),
    ('Amanda De Oliveira Corrêa', 'amanda-0811@hotmail.com'),
    ('Ana Paula Do Nascimento Isac', 'paula11bombom@gmail.com'),
    ('Ana Paula Rosa Da Silva', 'anap.rosa28@gmail.com'),
    ('Arlete Margarida Pedro', 'arletekika65@gmail.com'),
    ('Bianca Penido Vecchia', 'biancavecchia@hotmail.com'),
    ('CARLOS ALBERTO MIGUEL GOUVEA', 'carlosgouveamooca@gmail.com'),
    ('Cleide Machado Nieto', 'cleide.cinthia@gmail.com'),
    ('DAISE ALMEIDA DE JESUS', 'daise.aj@hotmail.com'),
    ('Deisemar Guimarães De Carvalho', 'deisemar.gc@gmail.com'),
    ('Douglas Do Nascimento Lima', 'doug.sureshot@hotmail.com'),
    ('Elaine Salles Novo', 'elaine_182@hotmail.com'),
    ('Elisângela Cristina Ribeiro Da Silva', 'elis.garji@gmail.com'),
    ('Emilene De Deus E Silva', 'emilene_bia@hotmail.com'),
    ('Fernanda Ancila Chiazza Alvim', 'ancilafernanda@gmail.com'),
    ('Francisca Barbosa De Araujo Pereira', 'francisca.araujo.hinode@gmail.com'),
    ('Francisdalva Militao Da Silva', 'pink.ramone@gmail.com'),
    ('Gabrielle Woan Hua Seifert Wu', 'seigabiwu@gmail.com'),
    ('Isa Roberto Do Nascimento Teixeira', 'isateixeira2006@hotmail.com'),
    ('Janaina Aparecida De Farias', 'jfarias261286@gmail.com'),
    ('Janice Pires', 'piresjanice235@gmail.com'),
    ('Joice Mara da Costa Giribola', 'joice_cost@hotmail.com'),
    ('Joveni Soares De Morais', 'jori-alvesmorais@hotmail.com'),
    ('Juliana Guerra Mostaço', 'jumostaco@gmail.com'),
    ('Julianna Magnani', 'julianna.magnani@gmail.com'),
    ('KARINA MARQUES DIAS', 'kakadian@hotmail.com'),
    ('Kalyna Yuriko Tamura', 'tamurakaah@gmail.com'),
    ('Leticia Cristina De Andrade', 'leandrade1414@gmail.com'),
    ('Luciana Buin', 'lubuin@gmail.com'),
    ('Luciana Gomes Da Silva', 'lucianags49@outlook.com'),
    ('Luciane Hidemi Shokida', 'lucianeshokida1976@gmail.com'),
    ('MARINA DE JESUS GOULART', 'obstetriz.marina@gmail.com'),
    ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com'),
    ('Marcelo Mendes Honorio', 'marcelomendesf03@gmail.com'),
    ('Marco Pintucci', 'marco.pintucci@gmail.com'),
    ('Maria Da Conceicao Veloso', 'conceicaoveloso15@gmail.com'),
    ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com'),
    ('Mary Augusto Da Silva', 'marydom01@gmail.com'),
    ('Mirian Luciana Piedade Da Cruz', 'mirianlpcruz@hotmail.com'),
    ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com'),
    ('Nívea Alves Serrano', 'niveaserrano87@gmail.com'),
    ('Priscila Franco Saraiva Monteiro', 'priscilafsmonteiro@gmail.com'),
    ('ROBERCI FONSECA DA SILVA', 'roberci.fonseca@gmail.com'),
    ('RODRIGO ALVES SIMÕES', 'simoes.a.rodrigo@gmail.com'),
    ('Rafaela Cassa Misaca', 'rafaelacassa21@gmail.com'),
    ('Renata Da Silva Santos', 'renatakyin@gmail.com'),
    ('Rosana Cristina Francisco Fiedler', 'lrosanacristina@gmail.com'),
    ('Rosana Maria Da Silva Vieira', 'rosana.rosa.ana@hotmail.com'),
    ('Roseane Alcantara Da Mota', 'rosezozimota@gmail.com'),
    ('Rosemeire Dos Santos Aleixo', 'rosealeixo@yahoo.com.br'),
    ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com'),
    ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com'),
    ('Samuel Segundo Chong Rivera', 'reflexologiapodal135@gmail.com'),
    ('Sara Neri De Oliveira', 'saara.neri@gmail.com'),
    ('Silvana De Paiva Dias', 'silvanapaivadias@gmail.com'),
    ('Silvina Belen Persico Petrauskas', 'persicopetrauskasbr@gmail.com'),
    ('Suevane Maria Da Silva De Assis', 'ctpgsusu@gmail.com'),
    ('Tatiane De Luca Jeronymo', 'tatianedeluca.lemu@gmail.com'),
    ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com'),
    ('ZELIA GUIMARAES GOUVEIA', 'zeliaguimaraesgouveia@gmail.com'),
    ('Zoá De Souza Nascimento', 'zoanascimento@hotmail.com')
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
    ('Adriana Da Conceição Silva', 'drikaadriana517@gmail.com'),
    ('Adriana Garcia Morishita', 'agarcia.mori@gmail.com'),
    ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com'),
    ('Alexandre Ferreira De Andrade', 'afandradespti@gmail.com'),
    ('Aline Augusto Mendes Custodio', 'aline.mendes56@gmail.com'),
    ('Amanda De Oliveira Corrêa', 'amanda-0811@hotmail.com'),
    ('Ana Paula Do Nascimento Isac', 'paula11bombom@gmail.com'),
    ('Ana Paula Rosa Da Silva', 'anap.rosa28@gmail.com'),
    ('Arlete Margarida Pedro', 'arletekika65@gmail.com'),
    ('Bianca Penido Vecchia', 'biancavecchia@hotmail.com'),
    ('CARLOS ALBERTO MIGUEL GOUVEA', 'carlosgouveamooca@gmail.com'),
    ('Cleide Machado Nieto', 'cleide.cinthia@gmail.com'),
    ('DAISE ALMEIDA DE JESUS', 'daise.aj@hotmail.com'),
    ('Deisemar Guimarães De Carvalho', 'deisemar.gc@gmail.com'),
    ('Douglas Do Nascimento Lima', 'doug.sureshot@hotmail.com'),
    ('Elaine Salles Novo', 'elaine_182@hotmail.com'),
    ('Elisângela Cristina Ribeiro Da Silva', 'elis.garji@gmail.com'),
    ('Emilene De Deus E Silva', 'emilene_bia@hotmail.com'),
    ('Fernanda Ancila Chiazza Alvim', 'ancilafernanda@gmail.com'),
    ('Francisca Barbosa De Araujo Pereira', 'francisca.araujo.hinode@gmail.com'),
    ('Francisdalva Militao Da Silva', 'pink.ramone@gmail.com'),
    ('Gabrielle Woan Hua Seifert Wu', 'seigabiwu@gmail.com'),
    ('Isa Roberto Do Nascimento Teixeira', 'isateixeira2006@hotmail.com'),
    ('Janaina Aparecida De Farias', 'jfarias261286@gmail.com'),
    ('Janice Pires', 'piresjanice235@gmail.com'),
    ('Joice Mara da Costa Giribola', 'joice_cost@hotmail.com'),
    ('Joveni Soares De Morais', 'jori-alvesmorais@hotmail.com'),
    ('Juliana Guerra Mostaço', 'jumostaco@gmail.com'),
    ('Julianna Magnani', 'julianna.magnani@gmail.com'),
    ('KARINA MARQUES DIAS', 'kakadian@hotmail.com'),
    ('Kalyna Yuriko Tamura', 'tamurakaah@gmail.com'),
    ('Leticia Cristina De Andrade', 'leandrade1414@gmail.com'),
    ('Luciana Buin', 'lubuin@gmail.com'),
    ('Luciana Gomes Da Silva', 'lucianags49@outlook.com'),
    ('Luciane Hidemi Shokida', 'lucianeshokida1976@gmail.com'),
    ('MARINA DE JESUS GOULART', 'obstetriz.marina@gmail.com'),
    ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com'),
    ('Marcelo Mendes Honorio', 'marcelomendesf03@gmail.com'),
    ('Marco Pintucci', 'marco.pintucci@gmail.com'),
    ('Maria Da Conceicao Veloso', 'conceicaoveloso15@gmail.com'),
    ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com'),
    ('Mary Augusto Da Silva', 'marydom01@gmail.com'),
    ('Mirian Luciana Piedade Da Cruz', 'mirianlpcruz@hotmail.com'),
    ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com'),
    ('Nívea Alves Serrano', 'niveaserrano87@gmail.com'),
    ('Priscila Franco Saraiva Monteiro', 'priscilafsmonteiro@gmail.com'),
    ('ROBERCI FONSECA DA SILVA', 'roberci.fonseca@gmail.com'),
    ('RODRIGO ALVES SIMÕES', 'simoes.a.rodrigo@gmail.com'),
    ('Rafaela Cassa Misaca', 'rafaelacassa21@gmail.com'),
    ('Renata Da Silva Santos', 'renatakyin@gmail.com'),
    ('Rosana Cristina Francisco Fiedler', 'lrosanacristina@gmail.com'),
    ('Rosana Maria Da Silva Vieira', 'rosana.rosa.ana@hotmail.com'),
    ('Roseane Alcantara Da Mota', 'rosezozimota@gmail.com'),
    ('Rosemeire Dos Santos Aleixo', 'rosealeixo@yahoo.com.br'),
    ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com'),
    ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com'),
    ('Samuel Segundo Chong Rivera', 'reflexologiapodal135@gmail.com'),
    ('Sara Neri De Oliveira', 'saara.neri@gmail.com'),
    ('Silvana De Paiva Dias', 'silvanapaivadias@gmail.com'),
    ('Silvina Belen Persico Petrauskas', 'persicopetrauskasbr@gmail.com'),
    ('Suevane Maria Da Silva De Assis', 'ctpgsusu@gmail.com'),
    ('Tatiane De Luca Jeronymo', 'tatianedeluca.lemu@gmail.com'),
    ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com'),
    ('ZELIA GUIMARAES GOUVEIA', 'zeliaguimaraesgouveia@gmail.com'),
    ('Zoá De Souza Nascimento', 'zoanascimento@hotmail.com')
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
    ('Adriana Da Conceição Silva', 'drikaadriana517@gmail.com'),
    ('Adriana Garcia Morishita', 'agarcia.mori@gmail.com'),
    ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com'),
    ('Alexandre Ferreira De Andrade', 'afandradespti@gmail.com'),
    ('Aline Augusto Mendes Custodio', 'aline.mendes56@gmail.com'),
    ('Amanda De Oliveira Corrêa', 'amanda-0811@hotmail.com'),
    ('Ana Paula Do Nascimento Isac', 'paula11bombom@gmail.com'),
    ('Ana Paula Rosa Da Silva', 'anap.rosa28@gmail.com'),
    ('Arlete Margarida Pedro', 'arletekika65@gmail.com'),
    ('Bianca Penido Vecchia', 'biancavecchia@hotmail.com'),
    ('CARLOS ALBERTO MIGUEL GOUVEA', 'carlosgouveamooca@gmail.com'),
    ('Cleide Machado Nieto', 'cleide.cinthia@gmail.com'),
    ('DAISE ALMEIDA DE JESUS', 'daise.aj@hotmail.com'),
    ('Deisemar Guimarães De Carvalho', 'deisemar.gc@gmail.com'),
    ('Douglas Do Nascimento Lima', 'doug.sureshot@hotmail.com'),
    ('Elaine Salles Novo', 'elaine_182@hotmail.com'),
    ('Elisângela Cristina Ribeiro Da Silva', 'elis.garji@gmail.com'),
    ('Emilene De Deus E Silva', 'emilene_bia@hotmail.com'),
    ('Fernanda Ancila Chiazza Alvim', 'ancilafernanda@gmail.com'),
    ('Francisca Barbosa De Araujo Pereira', 'francisca.araujo.hinode@gmail.com'),
    ('Francisdalva Militao Da Silva', 'pink.ramone@gmail.com'),
    ('Gabrielle Woan Hua Seifert Wu', 'seigabiwu@gmail.com'),
    ('Isa Roberto Do Nascimento Teixeira', 'isateixeira2006@hotmail.com'),
    ('Janaina Aparecida De Farias', 'jfarias261286@gmail.com'),
    ('Janice Pires', 'piresjanice235@gmail.com'),
    ('Joice Mara da Costa Giribola', 'joice_cost@hotmail.com'),
    ('Joveni Soares De Morais', 'jori-alvesmorais@hotmail.com'),
    ('Juliana Guerra Mostaço', 'jumostaco@gmail.com'),
    ('Julianna Magnani', 'julianna.magnani@gmail.com'),
    ('KARINA MARQUES DIAS', 'kakadian@hotmail.com'),
    ('Kalyna Yuriko Tamura', 'tamurakaah@gmail.com'),
    ('Leticia Cristina De Andrade', 'leandrade1414@gmail.com'),
    ('Luciana Buin', 'lubuin@gmail.com'),
    ('Luciana Gomes Da Silva', 'lucianags49@outlook.com'),
    ('Luciane Hidemi Shokida', 'lucianeshokida1976@gmail.com'),
    ('MARINA DE JESUS GOULART', 'obstetriz.marina@gmail.com'),
    ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com'),
    ('Marcelo Mendes Honorio', 'marcelomendesf03@gmail.com'),
    ('Marco Pintucci', 'marco.pintucci@gmail.com'),
    ('Maria Da Conceicao Veloso', 'conceicaoveloso15@gmail.com'),
    ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com'),
    ('Mary Augusto Da Silva', 'marydom01@gmail.com'),
    ('Mirian Luciana Piedade Da Cruz', 'mirianlpcruz@hotmail.com'),
    ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com'),
    ('Nívea Alves Serrano', 'niveaserrano87@gmail.com'),
    ('Priscila Franco Saraiva Monteiro', 'priscilafsmonteiro@gmail.com'),
    ('ROBERCI FONSECA DA SILVA', 'roberci.fonseca@gmail.com'),
    ('RODRIGO ALVES SIMÕES', 'simoes.a.rodrigo@gmail.com'),
    ('Rafaela Cassa Misaca', 'rafaelacassa21@gmail.com'),
    ('Renata Da Silva Santos', 'renatakyin@gmail.com'),
    ('Rosana Cristina Francisco Fiedler', 'lrosanacristina@gmail.com'),
    ('Rosana Maria Da Silva Vieira', 'rosana.rosa.ana@hotmail.com'),
    ('Roseane Alcantara Da Mota', 'rosezozimota@gmail.com'),
    ('Rosemeire Dos Santos Aleixo', 'rosealeixo@yahoo.com.br'),
    ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com'),
    ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com'),
    ('Samuel Segundo Chong Rivera', 'reflexologiapodal135@gmail.com'),
    ('Sara Neri De Oliveira', 'saara.neri@gmail.com'),
    ('Silvana De Paiva Dias', 'silvanapaivadias@gmail.com'),
    ('Silvina Belen Persico Petrauskas', 'persicopetrauskasbr@gmail.com'),
    ('Suevane Maria Da Silva De Assis', 'ctpgsusu@gmail.com'),
    ('Tatiane De Luca Jeronymo', 'tatianedeluca.lemu@gmail.com'),
    ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com'),
    ('ZELIA GUIMARAES GOUVEIA', 'zeliaguimaraesgouveia@gmail.com'),
    ('Zoá De Souza Nascimento', 'zoanascimento@hotmail.com')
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
  ('Adriana Da Conceição Silva', 'drikaadriana517@gmail.com', 8, '2024-06-17'::date, 17, 345.00, 310.50, NULL, NULL, 8),
  ('Adriana Garcia Morishita', 'agarcia.mori@gmail.com', 11, '2024-06-24'::date, 24, 107.00, 102.13, NULL, NULL, 11),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 20, '2024-06-10'::date, 10, 568.83, 455.06, NULL, NULL, 20),
  ('Alexandre Ferreira De Andrade', 'afandradespti@gmail.com', 6, '2024-06-10'::date, 10, 240.00, 216.00, NULL, NULL, 6),
  ('Aline Augusto Mendes Custodio', 'aline.mendes56@gmail.com', 3, '2024-06-20'::date, 20, 290.00, 290.00, NULL, NULL, 2),
  ('Amanda De Oliveira Corrêa', 'amanda-0811@hotmail.com', 7, '2024-06-10'::date, 10, 351.11, 316.00, NULL, NULL, 7),
  ('Ana Paula Do Nascimento Isac', 'paula11bombom@gmail.com', 6, '2024-06-10'::date, 10, 387.00, 270.90, NULL, NULL, 6),
  ('Ana Paula Rosa Da Silva', 'anap.rosa28@gmail.com', 5, '2024-06-10'::date, 10, 411.69, 329.35, NULL, NULL, 5),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 20, '2024-06-20'::date, 20, 538.96, 431.17, NULL, NULL, 20),
  ('Bianca Penido Vecchia', 'biancavecchia@hotmail.com', 4, '2024-06-10'::date, 10, 215.00, 193.50, NULL, NULL, 4),
  ('CARLOS ALBERTO MIGUEL GOUVEA', 'carlosgouveamooca@gmail.com', 10, '2024-06-10'::date, 10, 630.00, 504.00, NULL, NULL, 10),
  ('Cleide Machado Nieto', 'cleide.cinthia@gmail.com', 9, '2024-06-10'::date, 10, 240.00, 228.00, NULL, NULL, 9),
  ('DAISE ALMEIDA DE JESUS', 'daise.aj@hotmail.com', 2, '2024-06-10'::date, 10, 411.11, 390.55, NULL, NULL, 2),
  ('Deisemar Guimarães De Carvalho', 'deisemar.gc@gmail.com', 8, '2024-06-20'::date, 20, 387.00, 212.85, NULL, NULL, 8),
  ('Douglas Do Nascimento Lima', 'doug.sureshot@hotmail.com', 4, '2024-06-10'::date, 10, 215.00, 193.50, NULL, NULL, 4),
  ('Elaine Salles Novo', 'elaine_182@hotmail.com', 16, '2024-06-10'::date, 10, 568.83, 438.00, NULL, NULL, 16),
  ('Elisângela Cristina Ribeiro Da Silva', 'elis.garji@gmail.com', 11, '2024-07-08'::date, 8, 283.00, 268.14, NULL, NULL, 11),
  ('Emilene De Deus E Silva', 'emilene_bia@hotmail.com', 14, '2024-06-10'::date, 10, 436.37, 349.10, NULL, NULL, 14),
  ('Fernanda Ancila Chiazza Alvim', 'ancilafernanda@gmail.com', 14, '2024-06-10'::date, 10, 436.37, 349.10, 524.58, '2025-08-08'::date, 15),
  ('Francisca Barbosa De Araujo Pereira', 'francisca.araujo.hinode@gmail.com', 1, '2024-06-10'::date, 10, 538.97, 415.01, 138.25, '2024-06-10'::date, 2),
  ('Francisdalva Militao Da Silva', 'pink.ramone@gmail.com', 12, '2024-06-20'::date, 20, 107.00, 102.13, NULL, NULL, 12),
  ('Gabrielle Woan Hua Seifert Wu', 'seigabiwu@gmail.com', 1, '2024-05-22'::date, 22, 593.75, 434.39, 434.39, '2024-05-22'::date, 1),
  ('Isa Roberto Do Nascimento Teixeira', 'isateixeira2006@hotmail.com', 14, '2024-06-10'::date, 10, 549.35, 423.00, NULL, NULL, 14),
  ('Janaina Aparecida De Farias', 'jfarias261286@gmail.com', 11, '2024-06-20'::date, 20, 538.96, 431.17, NULL, NULL, 11),
  ('Janice Pires', 'piresjanice235@gmail.com', 1, '2024-06-10'::date, 10, 436.37, 305.46, NULL, NULL, 1),
  ('Joice Mara da Costa Giribola', 'joice_cost@hotmail.com', 9, '2024-06-10'::date, 10, 370.00, 351.50, NULL, NULL, 9),
  ('Joveni Soares De Morais', 'jori-alvesmorais@hotmail.com', 4, '2024-06-20'::date, 20, 291.04, 291.04, NULL, NULL, 4),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 24, '2024-06-10'::date, 10, 560.00, 414.40, 66.00, '2024-05-20'::date, 25),
  ('Julianna Magnani', 'julianna.magnani@gmail.com', 10, '2024-06-20'::date, 20, 165.00, 107.25, NULL, NULL, 10),
  ('KARINA MARQUES DIAS', 'kakadian@hotmail.com', 10, '2024-06-10'::date, 10, 431.58, 410.00, NULL, NULL, 10),
  ('Kalyna Yuriko Tamura', 'tamurakaah@gmail.com', 1, '2024-06-10'::date, 10, 330.00, 297.00, NULL, NULL, 1),
  ('Leticia Cristina De Andrade', 'leandrade1414@gmail.com', 7, '2024-06-20'::date, 20, 387.00, 212.85, NULL, NULL, 7),
  ('Luciana Buin', 'lubuin@gmail.com', 4, '2024-06-10'::date, 10, 205.00, 194.75, NULL, NULL, 4),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 22, '2024-06-10'::date, 10, 89.00, 89.00, NULL, NULL, 22),
  ('Luciane Hidemi Shokida', 'lucianeshokida1976@gmail.com', 1, '2024-06-10'::date, 10, 436.37, 349.10, NULL, NULL, 1),
  ('MARINA DE JESUS GOULART', 'obstetriz.marina@gmail.com', 9, '2024-05-20'::date, 20, 560.00, 448.00, 132.00, '2024-05-20'::date, 10),
  ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com', 18, '2024-08-26'::date, 26, 316.67, 300.84, NULL, NULL, 18),
  ('Marcelo Mendes Honorio', 'marcelomendesf03@gmail.com', 4, '2024-06-10'::date, 10, 205.00, 194.75, NULL, NULL, 4),
  ('Marco Pintucci', 'marco.pintucci@gmail.com', 18, '2024-05-21'::date, 21, 560.00, 420.00, 132.00, '2024-05-21'::date, 19),
  ('Maria Da Conceicao Veloso', 'conceicaoveloso15@gmail.com', 8, '2024-06-10'::date, 10, 240.00, 228.00, NULL, NULL, 8),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 20, '2024-06-26'::date, 26, 538.96, 431.17, NULL, NULL, 20),
  ('Mary Augusto Da Silva', 'marydom01@gmail.com', 3, '2024-06-20'::date, 20, 411.69, 329.35, NULL, NULL, 3),
  ('Mirian Luciana Piedade Da Cruz', 'mirianlpcruz@hotmail.com', 2, '2024-06-10'::date, 10, 344.44, 327.22, NULL, NULL, 2),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 21, '2024-06-20'::date, 20, 89.00, 89.00, NULL, NULL, 21),
  ('Nívea Alves Serrano', 'niveaserrano87@gmail.com', 5, '2024-06-10'::date, 10, 400.00, 320.00, NULL, NULL, 5),
  ('Priscila Franco Saraiva Monteiro', 'priscilafsmonteiro@gmail.com', 7, '2024-06-20'::date, 20, 387.00, 367.65, NULL, NULL, 7),
  ('ROBERCI FONSECA DA SILVA', 'roberci.fonseca@gmail.com', 11, '2024-07-08'::date, 8, 485.00, 460.75, 132.00, '2024-05-21'::date, 12),
  ('RODRIGO ALVES SIMÕES', 'simoes.a.rodrigo@gmail.com', 11, '2024-06-10'::date, 10, 431.58, 431.58, NULL, NULL, 11),
  ('Rafaela Cassa Misaca', 'rafaelacassa21@gmail.com', 14, '2024-06-10'::date, 10, 436.37, 349.10, NULL, NULL, 14),
  ('Renata Da Silva Santos', 'renatakyin@gmail.com', 5, '2024-06-10'::date, 10, 400.00, 320.00, NULL, NULL, 5),
  ('Rosana Cristina Francisco Fiedler', 'lrosanacristina@gmail.com', 6, '2024-06-17'::date, 17, 345.00, 310.50, NULL, NULL, 6),
  ('Rosana Maria Da Silva Vieira', 'rosana.rosa.ana@hotmail.com', 13, '2024-07-08'::date, 8, 436.37, 327.28, NULL, NULL, 13),
  ('Roseane Alcantara Da Mota', 'rosezozimota@gmail.com', 3, '2024-06-10'::date, 10, 549.35, 387.02, NULL, NULL, 3),
  ('Rosemeire Dos Santos Aleixo', 'rosealeixo@yahoo.com.br', 5, '2024-06-10'::date, 10, 190.00, 180.50, NULL, NULL, 5),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 23, '2024-06-25'::date, 25, 568.83, 398.18, NULL, NULL, 23),
  ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com', 18, '2024-08-26'::date, 26, 316.67, 300.84, 132.00, '2024-05-20'::date, 19),
  ('Samuel Segundo Chong Rivera', 'reflexologiapodal135@gmail.com', 14, '2024-06-20'::date, 20, 519.48, 415.01, NULL, NULL, 14),
  ('Sara Neri De Oliveira', 'saara.neri@gmail.com', 10, '2024-07-22'::date, 22, 387.00, 212.85, NULL, NULL, 9),
  ('Silvana De Paiva Dias', 'silvanapaivadias@gmail.com', 9, '2024-06-20'::date, 20, 139.00, 132.05, NULL, NULL, 9),
  ('Silvina Belen Persico Petrauskas', 'persicopetrauskasbr@gmail.com', 9, '2024-06-21'::date, 21, 353.25, 353.25, NULL, NULL, 5),
  ('Suevane Maria Da Silva De Assis', 'ctpgsusu@gmail.com', 8, '2024-06-10'::date, 10, 351.11, 316.00, NULL, NULL, 7),
  ('Tatiane De Luca Jeronymo', 'tatianedeluca.lemu@gmail.com', 2, '2024-06-10'::date, 10, 436.37, 349.10, NULL, NULL, 2),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 20, '2024-06-10'::date, 10, 480.52, 384.42, NULL, NULL, 20),
  ('ZELIA GUIMARAES GOUVEIA', 'zeliaguimaraesgouveia@gmail.com', 7, '2024-06-20'::date, 20, 345.00, 327.75, NULL, NULL, 7),
  ('Zoá De Souza Nascimento', 'zoanascimento@hotmail.com', 5, '2024-06-10'::date, 10, 325.00, 308.75, NULL, NULL, 5);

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
  ('Adriana Da Conceição Silva', 'drikaadriana517@gmail.com', 1, 1, 8, 345.00, 310.50, '2024-06-17'::date, '2024-06-14'::date, 'Recebido', 310.50, 'mensal'),
  ('Adriana Da Conceição Silva', 'drikaadriana517@gmail.com', 2, 2, 8, 345.00, 310.50, '2024-07-15'::date, '2024-07-15'::date, 'Recebido', 310.50, 'mensal'),
  ('Adriana Da Conceição Silva', 'drikaadriana517@gmail.com', 3, 3, 8, 345.00, 310.50, '2024-08-15'::date, '2024-08-15'::date, 'Recebido', 310.50, 'mensal'),
  ('Adriana Da Conceição Silva', 'drikaadriana517@gmail.com', 4, 4, 8, 345.00, 310.50, '2024-09-16'::date, '2024-09-13'::date, 'Recebido', 310.50, 'mensal'),
  ('Adriana Da Conceição Silva', 'drikaadriana517@gmail.com', 5, 5, 8, 345.00, 310.50, '2024-10-15'::date, '2024-10-16'::date, 'Recebido', 352.01, 'mensal'),
  ('Adriana Da Conceição Silva', 'drikaadriana517@gmail.com', 6, 6, 8, 345.00, 310.50, '2024-11-18'::date, '2024-11-14'::date, 'Recebido', 310.50, 'mensal'),
  ('Adriana Da Conceição Silva', 'drikaadriana517@gmail.com', 7, 7, 8, 345.00, 310.50, '2024-12-16'::date, '2024-12-13'::date, 'Recebido', 310.50, 'mensal'),
  ('Adriana Da Conceição Silva', 'drikaadriana517@gmail.com', 8, 8, 8, 345.00, 310.50, '2025-01-15'::date, '2025-01-13'::date, 'Recebido', 310.50, 'mensal'),
  ('Adriana Garcia Morishita', 'agarcia.mori@gmail.com', 1, 1, 11, 107.00, 102.13, '2024-06-24'::date, '2024-06-24'::date, 'Recebido', 102.13, 'mensal'),
  ('Adriana Garcia Morishita', 'agarcia.mori@gmail.com', 2, 2, 11, 107.00, 102.13, '2024-07-22'::date, '2024-07-22'::date, 'Recebido', 102.13, 'mensal'),
  ('Adriana Garcia Morishita', 'agarcia.mori@gmail.com', 3, 3, 11, 107.00, 102.13, '2024-08-22'::date, '2024-08-22'::date, 'Recebido', 102.13, 'mensal'),
  ('Adriana Garcia Morishita', 'agarcia.mori@gmail.com', 4, 4, 11, 107.00, 102.13, '2024-09-23'::date, '2024-09-23'::date, 'Recebido', 102.13, 'mensal'),
  ('Adriana Garcia Morishita', 'agarcia.mori@gmail.com', 5, 5, 11, 107.00, 102.13, '2024-10-22'::date, '2024-10-21'::date, 'Recebido', 102.13, 'mensal'),
  ('Adriana Garcia Morishita', 'agarcia.mori@gmail.com', 6, 6, 11, 107.00, 102.13, '2024-11-22'::date, '2024-11-22'::date, 'Recebido', 102.13, 'mensal'),
  ('Adriana Garcia Morishita', 'agarcia.mori@gmail.com', 7, 7, 11, 107.00, 102.13, '2024-12-23'::date, '2024-12-23'::date, 'Recebido', 102.13, 'mensal'),
  ('Adriana Garcia Morishita', 'agarcia.mori@gmail.com', 8, 8, 11, 107.00, 102.13, '2025-01-22'::date, '2025-01-20'::date, 'Recebido', 102.13, 'mensal'),
  ('Adriana Garcia Morishita', 'agarcia.mori@gmail.com', 9, 9, 11, 107.00, 102.13, '2025-02-24'::date, '2025-02-03'::date, 'Recebido', 102.13, 'mensal'),
  ('Adriana Garcia Morishita', 'agarcia.mori@gmail.com', 10, 10, 11, 107.00, 102.13, '2025-03-24'::date, '2025-03-31'::date, 'Recebido', 109.42, 'mensal'),
  ('Adriana Garcia Morishita', 'agarcia.mori@gmail.com', 11, 11, 11, 107.00, 102.13, '2025-04-22'::date, '2025-04-22'::date, 'Recebido', 102.13, 'mensal'),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 1, 1, 20, 568.83, 455.06, '2024-06-10'::date, '2024-06-05'::date, 'Recebido', 455.06, 'mensal'),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 2, 2, 20, 568.83, 455.06, '2024-07-08'::date, '2024-07-04'::date, 'Recebido', 455.06, 'mensal'),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 3, 3, 20, 568.83, 455.06, '2024-08-08'::date, '2024-08-05'::date, 'Recebido', 455.06, 'mensal'),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 4, 4, 20, 568.83, 455.06, '2024-09-09'::date, '2024-09-09'::date, 'Recebido', 455.06, 'mensal'),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 5, 5, 20, 568.83, 455.06, '2024-10-08'::date, '2024-10-04'::date, 'Recebido', 455.06, 'mensal'),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 6, 6, 20, 568.83, 455.06, '2024-11-08'::date, '2024-11-03'::date, 'Recebido', 455.06, 'mensal'),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 7, 7, 20, 568.83, 455.06, '2024-12-09'::date, '2024-12-09'::date, 'Recebido', 455.06, 'mensal'),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 8, 8, 20, 568.83, 455.06, '2025-01-08'::date, '2025-01-08'::date, 'Recebido', 455.06, 'mensal'),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 9, 9, 20, 568.83, 455.06, '2025-02-10'::date, '2025-02-03'::date, 'Recebido', 455.06, 'mensal'),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 10, 10, 20, 568.83, 455.06, '2025-03-10'::date, '2025-03-05'::date, 'Recebido', 455.06, 'mensal'),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 11, 11, 20, 568.83, 455.06, '2025-04-08'::date, '2025-04-03'::date, 'Recebido', 455.06, 'mensal'),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 12, 12, 20, 568.83, 455.06, '2025-05-08'::date, '2025-05-07'::date, 'Recebido', 455.06, 'mensal'),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 13, 13, 20, 568.83, 455.06, '2025-06-09'::date, '2025-06-05'::date, 'Recebido', 455.06, 'mensal'),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 14, 14, 20, 568.83, 455.06, '2025-07-08'::date, '2025-07-04'::date, 'Recebido', 455.06, 'mensal'),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 15, 15, 20, 568.83, 455.06, '2025-08-08'::date, '2025-08-07'::date, 'Recebido', 455.06, 'mensal'),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 16, 16, 20, 568.83, 455.06, '2025-09-08'::date, '2025-09-05'::date, 'Recebido', 455.06, 'mensal'),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 17, 17, 20, 568.83, 455.06, '2025-10-08'::date, '2025-10-03'::date, 'Recebido', 455.06, 'mensal'),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 18, 18, 20, 568.83, 455.06, '2025-11-10'::date, '2025-11-06'::date, 'Recebido', 455.06, 'mensal'),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 19, 19, 20, 568.83, 455.06, '2025-12-08'::date, '2025-12-08'::date, 'Recebido', 455.06, 'mensal'),
  ('Alessandra Miola Marcos', 'ale.marcoss01@gmail.com', 20, 20, 20, 568.83, 455.06, '2026-01-08'::date, '2026-01-14'::date, 'Recebido', 581.35, 'mensal'),
  ('Alexandre Ferreira De Andrade', 'afandradespti@gmail.com', 1, 1, 6, 240.00, 216.00, '2024-06-10'::date, '2024-06-21'::date, 'Recebido', 216.00, 'mensal'),
  ('Alexandre Ferreira De Andrade', 'afandradespti@gmail.com', 2, 2, 6, 240.00, 216.00, '2024-07-08'::date, '2024-07-06'::date, 'Recebido', 216.00, 'mensal'),
  ('Alexandre Ferreira De Andrade', 'afandradespti@gmail.com', 3, 3, 6, 240.00, 216.00, '2024-08-08'::date, '2024-08-03'::date, 'Recebido', 216.00, 'mensal'),
  ('Alexandre Ferreira De Andrade', 'afandradespti@gmail.com', 4, 4, 6, 240.00, 216.00, '2024-09-09'::date, '2024-09-02'::date, 'Recebido', 216.00, 'mensal'),
  ('Alexandre Ferreira De Andrade', 'afandradespti@gmail.com', 5, 5, 6, 240.00, 216.00, '2024-10-08'::date, '2024-10-10'::date, 'Recebido', 244.96, 'mensal'),
  ('Alexandre Ferreira De Andrade', 'afandradespti@gmail.com', 6, 6, 6, 240.00, 216.00, '2024-11-08'::date, '2024-11-04'::date, 'Recebido', 216.00, 'mensal'),
  ('Aline Augusto Mendes Custodio', 'aline.mendes56@gmail.com', 1, 1, 5, 345.00, 310.50, '2024-06-20'::date, '2024-06-24'::date, 'Recebido', 352.34, 'mensal'),
  ('Aline Augusto Mendes Custodio', 'aline.mendes56@gmail.com', 3, 3, 5, 290.00, 290.00, '2024-09-30'::date, '2024-09-30'::date, 'Recebido', 290.00, 'mensal'),
  ('Amanda De Oliveira Corrêa', 'amanda-0811@hotmail.com', 1, 1, 8, 351.11, 316.00, '2024-06-10'::date, '2024-06-10'::date, 'Recebido', 316.00, 'mensal'),
  ('Amanda De Oliveira Corrêa', 'amanda-0811@hotmail.com', 2, 2, 8, 351.11, 316.00, '2024-07-08'::date, '2024-08-07'::date, 'Recebido', 361.73, 'mensal'),
  ('Amanda De Oliveira Corrêa', 'amanda-0811@hotmail.com', 3, 3, 8, 351.11, 316.00, '2024-08-08'::date, '2024-08-07'::date, 'Recebido', 316.00, 'mensal'),
  ('Amanda De Oliveira Corrêa', 'amanda-0811@hotmail.com', 4, 4, 8, 351.11, 316.00, '2024-09-09'::date, '2024-09-07'::date, 'Recebido', 316.00, 'mensal'),
  ('Amanda De Oliveira Corrêa', 'amanda-0811@hotmail.com', 5, 5, 8, 351.11, 273.87, '2024-12-11'::date, '2024-12-11'::date, 'Recebido', 273.87, 'mensal'),
  ('Amanda De Oliveira Corrêa', 'amanda-0811@hotmail.com', 6, 6, 8, 351.11, 316.00, '2024-12-05'::date, '2024-12-10'::date, 'Recebido', 358.73, 'mensal'),
  ('Amanda De Oliveira Corrêa', 'amanda-0811@hotmail.com', 7, 7, 8, 351.11, 316.00, '2024-12-09'::date, '2024-12-05'::date, 'Recebido', 316.00, 'mensal'),
  ('Ana Paula Do Nascimento Isac', 'paula11bombom@gmail.com', 1, 1, 6, 387.00, 270.90, '2024-06-10'::date, '2024-06-08'::date, 'Recebido', 270.90, 'mensal'),
  ('Ana Paula Do Nascimento Isac', 'paula11bombom@gmail.com', 2, 2, 6, 387.00, 270.90, '2024-07-08'::date, '2024-07-05'::date, 'Recebido', 270.90, 'mensal'),
  ('Ana Paula Do Nascimento Isac', 'paula11bombom@gmail.com', 3, 3, 6, 387.00, 270.90, '2024-08-08'::date, '2024-08-05'::date, 'Recebido', 270.90, 'mensal'),
  ('Ana Paula Do Nascimento Isac', 'paula11bombom@gmail.com', 4, 4, 6, 387.00, 270.90, '2024-09-09'::date, '2024-09-06'::date, 'Recebido', 270.90, 'mensal'),
  ('Ana Paula Do Nascimento Isac', 'paula11bombom@gmail.com', 5, 5, 6, 387.00, 270.90, '2024-10-09'::date, '2024-10-09'::date, 'Recebido', 270.90, 'mensal'),
  ('Ana Paula Do Nascimento Isac', 'paula11bombom@gmail.com', 6, 6, 6, 387.00, 270.90, '2024-11-08'::date, '2024-11-07'::date, 'Recebido', 270.90, 'mensal'),
  ('Ana Paula Rosa Da Silva', 'anap.rosa28@gmail.com', 1, 1, 22, 411.69, 329.35, '2024-06-10'::date, '2024-06-08'::date, 'Recebido', 329.35, 'mensal'),
  ('Ana Paula Rosa Da Silva', 'anap.rosa28@gmail.com', 2, 2, 22, 411.69, 329.35, '2024-07-08'::date, '2024-07-05'::date, 'Recebido', 329.35, 'mensal'),
  ('Ana Paula Rosa Da Silva', 'anap.rosa28@gmail.com', 3, 3, 22, 411.69, 329.35, '2024-08-08'::date, '2024-08-08'::date, 'Recebido', 329.35, 'mensal'),
  ('Ana Paula Rosa Da Silva', 'anap.rosa28@gmail.com', 4, 4, 22, 411.69, 329.35, '2024-09-09'::date, '2024-09-08'::date, 'Recebido', 329.35, 'mensal'),
  ('Ana Paula Rosa Da Silva', 'anap.rosa28@gmail.com', 5, 5, 22, 411.69, 329.35, '2024-10-08'::date, '2024-10-08'::date, 'Recebido', 329.35, 'mensal'),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 1, 1, 20, 538.96, 431.17, '2024-06-20'::date, '2024-06-06'::date, 'Recebido', 431.17, 'mensal'),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 2, 2, 20, 538.96, 431.17, '2024-07-22'::date, '2024-07-03'::date, 'Recebido', 431.17, 'mensal'),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 3, 3, 20, 538.96, 431.17, '2024-08-20'::date, '2024-08-05'::date, 'Recebido', 431.17, 'mensal'),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 4, 4, 20, 538.96, 431.17, '2024-09-20'::date, '2024-09-03'::date, 'Recebido', 431.17, 'mensal'),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 5, 5, 20, 538.96, 431.17, '2024-10-21'::date, '2024-10-02'::date, 'Recebido', 431.17, 'mensal'),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 6, 6, 20, 538.96, 431.17, '2024-11-21'::date, '2024-11-04'::date, 'Recebido', 431.17, 'mensal'),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 7, 7, 20, 538.96, 431.17, '2024-12-20'::date, '2024-12-13'::date, 'Recebido', 431.17, 'mensal'),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 8, 8, 20, 538.96, 431.17, '2025-01-20'::date, '2025-01-03'::date, 'Recebido', 431.17, 'mensal'),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 9, 9, 20, 538.96, 431.17, '2025-02-20'::date, '2025-02-06'::date, 'Recebido', 431.17, 'mensal'),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 10, 10, 20, 538.96, 431.17, '2025-03-20'::date, '2025-03-07'::date, 'Recebido', 431.17, 'mensal'),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 11, 11, 20, 538.96, 431.17, '2025-04-22'::date, '2025-04-04'::date, 'Recebido', 431.17, 'mensal'),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 12, 12, 20, 538.96, 431.17, '2025-05-20'::date, '2025-05-03'::date, 'Recebido', 431.17, 'mensal'),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 13, 13, 20, 538.96, 431.17, '2025-06-20'::date, '2025-06-05'::date, 'Recebido', 431.17, 'mensal'),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 14, 14, 20, 538.96, 431.17, '2025-07-21'::date, '2025-07-04'::date, 'Recebido', 431.17, 'mensal'),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 15, 15, 20, 538.96, 431.17, '2025-08-20'::date, '2025-08-04'::date, 'Recebido', 431.17, 'mensal'),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 16, 16, 20, 538.96, 431.17, '2025-09-22'::date, '2025-09-10'::date, 'Recebido', 431.17, 'mensal'),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 17, 17, 20, 538.96, 431.17, '2025-10-20'::date, '2025-10-06'::date, 'Recebido', 431.17, 'mensal'),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 18, 18, 20, 538.96, 431.17, '2025-11-20'::date, '2025-11-03'::date, 'Recebido', 431.17, 'mensal'),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 19, 19, 20, 538.96, 431.17, '2025-12-22'::date, '2025-12-02'::date, 'Recebido', 431.17, 'mensal'),
  ('Arlete Margarida Pedro', 'arletekika65@gmail.com', 20, 20, 20, 538.96, 431.17, '2026-01-20'::date, '2026-01-02'::date, 'Recebido', 431.17, 'mensal'),
  ('Bianca Penido Vecchia', 'biancavecchia@hotmail.com', 1, 1, 4, 215.00, 193.50, '2024-06-10'::date, '2024-06-05'::date, 'Recebido', 193.50, 'mensal'),
  ('Bianca Penido Vecchia', 'biancavecchia@hotmail.com', 2, 2, 4, 215.00, 193.50, '2024-07-08'::date, '2024-07-06'::date, 'Recebido', 193.50, 'mensal'),
  ('Bianca Penido Vecchia', 'biancavecchia@hotmail.com', 3, 3, 4, 215.00, 193.50, '2024-08-08'::date, '2024-08-05'::date, 'Recebido', 193.50, 'mensal'),
  ('Bianca Penido Vecchia', 'biancavecchia@hotmail.com', 4, 4, 4, 215.00, 193.50, '2024-09-09'::date, '2024-09-06'::date, 'Recebido', 193.50, 'mensal'),
  ('CARLOS ALBERTO MIGUEL GOUVEA', 'carlosgouveamooca@gmail.com', 1, 1, 10, 630.00, 504.00, '2024-06-10'::date, '2024-09-12'::date, 'Recebido', 662.34, 'mensal'),
  ('CARLOS ALBERTO MIGUEL GOUVEA', 'carlosgouveamooca@gmail.com', 2, 2, 10, 630.00, 504.00, '2024-07-08'::date, '2024-07-07'::date, 'Recebido', 504.00, 'mensal'),
  ('CARLOS ALBERTO MIGUEL GOUVEA', 'carlosgouveamooca@gmail.com', 3, 3, 10, 630.00, 504.00, '2024-08-08'::date, '2024-10-31'::date, 'Recebido', 660.24, 'mensal'),
  ('CARLOS ALBERTO MIGUEL GOUVEA', 'carlosgouveamooca@gmail.com', 4, 4, 10, 630.00, 504.00, '2024-09-09'::date, '2024-09-12'::date, 'Recebido', 643.23, 'mensal'),
  ('CARLOS ALBERTO MIGUEL GOUVEA', 'carlosgouveamooca@gmail.com', 5, 5, 10, 630.00, 504.00, '2024-10-08'::date, '2024-11-11'::date, 'Recebido', 649.74, 'mensal'),
  ('CARLOS ALBERTO MIGUEL GOUVEA', 'carlosgouveamooca@gmail.com', 6, 6, 10, 630.00, 504.00, '2024-11-08'::date, '2024-11-11'::date, 'Recebido', 643.23, 'mensal'),
  ('CARLOS ALBERTO MIGUEL GOUVEA', 'carlosgouveamooca@gmail.com', 7, 7, 10, 630.00, 504.00, '2024-12-09'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('CARLOS ALBERTO MIGUEL GOUVEA', 'carlosgouveamooca@gmail.com', 8, 8, 10, 630.00, 504.00, '2025-01-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('CARLOS ALBERTO MIGUEL GOUVEA', 'carlosgouveamooca@gmail.com', 9, 9, 10, 630.00, 504.00, '2025-02-10'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('CARLOS ALBERTO MIGUEL GOUVEA', 'carlosgouveamooca@gmail.com', 10, 10, 10, 630.00, 504.00, '2025-03-10'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Cleide Machado Nieto', 'cleide.cinthia@gmail.com', 1, 1, 9, 240.00, 228.00, '2024-06-10'::date, '2024-06-06'::date, 'Recebido', 228.00, 'mensal'),
  ('Cleide Machado Nieto', 'cleide.cinthia@gmail.com', 2, 2, 9, 240.00, 228.00, '2024-07-08'::date, '2024-07-04'::date, 'Recebido', 228.00, 'mensal'),
  ('Cleide Machado Nieto', 'cleide.cinthia@gmail.com', 3, 3, 9, 240.00, 228.00, '2024-08-08'::date, '2024-08-06'::date, 'Recebido', 228.00, 'mensal'),
  ('Cleide Machado Nieto', 'cleide.cinthia@gmail.com', 4, 4, 9, 240.00, 228.00, '2024-09-09'::date, '2024-09-05'::date, 'Recebido', 228.00, 'mensal'),
  ('Cleide Machado Nieto', 'cleide.cinthia@gmail.com', 5, 5, 9, 240.00, 228.00, '2024-10-08'::date, '2024-10-04'::date, 'Recebido', 228.00, 'mensal'),
  ('Cleide Machado Nieto', 'cleide.cinthia@gmail.com', 6, 6, 9, 240.00, 228.00, '2024-11-08'::date, '2024-11-06'::date, 'Recebido', 228.00, 'mensal'),
  ('Cleide Machado Nieto', 'cleide.cinthia@gmail.com', 7, 7, 9, 240.00, 228.00, '2024-12-09'::date, '2024-12-05'::date, 'Recebido', 228.00, 'mensal'),
  ('Cleide Machado Nieto', 'cleide.cinthia@gmail.com', 8, 8, 9, 240.00, 228.00, '2025-01-08'::date, '2025-01-07'::date, 'Recebido', 228.00, 'mensal'),
  ('Cleide Machado Nieto', 'cleide.cinthia@gmail.com', 9, 9, 9, 240.00, 228.00, '2025-02-10'::date, '2025-02-08'::date, 'Recebido', 228.00, 'mensal'),
  ('DAISE ALMEIDA DE JESUS', 'daise.aj@hotmail.com', 1, 1, 10, 411.11, 390.55, '2024-06-10'::date, '2024-07-10'::date, 'Recebido', 423.53, 'mensal'),
  ('DAISE ALMEIDA DE JESUS', 'daise.aj@hotmail.com', 2, 2, 10, 411.11, 390.55, '2024-07-08'::date, '2024-07-24'::date, 'Recebido', 421.57, 'mensal'),
  ('Deisemar Guimarães De Carvalho', 'deisemar.gc@gmail.com', 1, 1, 8, 387.00, 212.85, '2024-06-20'::date, '2024-06-17'::date, 'Recebido', 212.85, 'mensal'),
  ('Deisemar Guimarães De Carvalho', 'deisemar.gc@gmail.com', 2, 2, 8, 387.00, 212.85, '2024-07-22'::date, '2024-07-21'::date, 'Recebido', 212.85, 'mensal'),
  ('Deisemar Guimarães De Carvalho', 'deisemar.gc@gmail.com', 3, 3, 8, 387.00, 212.85, '2024-08-20'::date, '2024-07-21'::date, 'Recebido', 212.85, 'mensal'),
  ('Deisemar Guimarães De Carvalho', 'deisemar.gc@gmail.com', 4, 4, 8, 387.00, 212.85, '2024-09-20'::date, '2024-09-20'::date, 'Recebido', 212.85, 'mensal'),
  ('Deisemar Guimarães De Carvalho', 'deisemar.gc@gmail.com', 5, 5, 8, 387.00, 212.85, '2024-10-21'::date, '2024-10-18'::date, 'Recebido', 212.85, 'mensal'),
  ('Deisemar Guimarães De Carvalho', 'deisemar.gc@gmail.com', 6, 6, 8, 387.00, 212.85, '2024-11-21'::date, '2024-11-18'::date, 'Recebido', 212.85, 'mensal'),
  ('Deisemar Guimarães De Carvalho', 'deisemar.gc@gmail.com', 7, 7, 8, 387.00, 212.85, '2024-12-20'::date, '2024-12-16'::date, 'Recebido', 212.85, 'mensal'),
  ('Deisemar Guimarães De Carvalho', 'deisemar.gc@gmail.com', 8, 8, 8, 387.00, 212.85, '2025-01-20'::date, '2025-01-16'::date, 'Recebido', 212.85, 'mensal'),
  ('Douglas Do Nascimento Lima', 'doug.sureshot@hotmail.com', 1, 1, 4, 215.00, 193.50, '2024-06-10'::date, '2024-06-07'::date, 'Recebido', 193.50, 'mensal'),
  ('Douglas Do Nascimento Lima', 'doug.sureshot@hotmail.com', 2, 2, 4, 215.00, 193.50, '2024-07-08'::date, '2024-07-06'::date, 'Recebido', 193.50, 'mensal'),
  ('Douglas Do Nascimento Lima', 'doug.sureshot@hotmail.com', 3, 3, 4, 215.00, 193.50, '2024-08-08'::date, '2024-08-06'::date, 'Recebido', 193.50, 'mensal'),
  ('Douglas Do Nascimento Lima', 'doug.sureshot@hotmail.com', 4, 4, 4, 215.00, 193.50, '2024-09-09'::date, '2024-09-08'::date, 'Recebido', 193.50, 'mensal'),
  ('Elaine Salles Novo', 'elaine_182@hotmail.com', 1, 1, 20, 568.83, 438.00, '2024-06-10'::date, '2024-05-30'::date, 'Recebido', 438.00, 'mensal'),
  ('Elaine Salles Novo', 'elaine_182@hotmail.com', 2, 2, 20, 568.83, 438.00, '2024-07-08'::date, '2024-06-30'::date, 'Recebido', 438.00, 'mensal'),
  ('Elaine Salles Novo', 'elaine_182@hotmail.com', 3, 3, 20, 568.83, 438.00, '2024-08-08'::date, '2024-07-30'::date, 'Recebido', 438.00, 'mensal'),
  ('Elaine Salles Novo', 'elaine_182@hotmail.com', 4, 4, 20, 568.83, 438.00, '2024-09-09'::date, '2024-09-02'::date, 'Recebido', 438.00, 'mensal'),
  ('Elaine Salles Novo', 'elaine_182@hotmail.com', 5, 5, 20, 568.83, 438.00, '2024-10-08'::date, '2024-10-01'::date, 'Recebido', 438.00, 'mensal'),
  ('Elaine Salles Novo', 'elaine_182@hotmail.com', 6, 6, 20, 568.83, 438.00, '2024-11-08'::date, '2024-11-01'::date, 'Recebido', 438.00, 'mensal'),
  ('Elaine Salles Novo', 'elaine_182@hotmail.com', 7, 7, 20, 568.83, 438.00, '2024-12-09'::date, '2024-11-26'::date, 'Recebido', 438.00, 'mensal'),
  ('Elaine Salles Novo', 'elaine_182@hotmail.com', 8, 8, 20, 568.83, 438.00, '2025-01-08'::date, '2024-12-30'::date, 'Recebido', 438.00, 'mensal'),
  ('Elaine Salles Novo', 'elaine_182@hotmail.com', 9, 9, 20, 568.83, 438.00, '2025-02-10'::date, '2025-02-03'::date, 'Recebido', 438.00, 'mensal'),
  ('Elaine Salles Novo', 'elaine_182@hotmail.com', 10, 10, 20, 568.83, 438.00, '2025-03-10'::date, '2025-03-04'::date, 'Recebido', 438.00, 'mensal'),
  ('Elaine Salles Novo', 'elaine_182@hotmail.com', 11, 11, 20, 568.83, 438.00, '2025-04-08'::date, '2025-04-01'::date, 'Recebido', 438.00, 'mensal'),
  ('Elaine Salles Novo', 'elaine_182@hotmail.com', 12, 12, 20, 568.83, 438.00, '2025-05-08'::date, '2025-05-01'::date, 'Recebido', 438.00, 'mensal'),
  ('Elaine Salles Novo', 'elaine_182@hotmail.com', 13, 13, 20, 568.83, 438.00, '2025-06-09'::date, '2025-06-02'::date, 'Recebido', 438.00, 'mensal'),
  ('Elaine Salles Novo', 'elaine_182@hotmail.com', 14, 14, 20, 568.83, 438.00, '2025-07-08'::date, '2025-07-01'::date, 'Recebido', 438.00, 'mensal'),
  ('Elaine Salles Novo', 'elaine_182@hotmail.com', 15, 15, 20, 568.83, 438.00, '2025-08-08'::date, '2025-08-02'::date, 'Recebido', 438.00, 'mensal'),
  ('Elaine Salles Novo', 'elaine_182@hotmail.com', 16, 16, 20, 284.42, 284.42, '2025-08-13'::date, '2025-08-12'::date, 'Recebido', 284.42, 'mensal'),
  ('Elisângela Cristina Ribeiro Da Silva', 'elis.garji@gmail.com', 1, 1, 11, 283.00, 268.14, '2024-07-08'::date, '2024-06-27'::date, 'Recebido', 268.14, 'mensal'),
  ('Elisângela Cristina Ribeiro Da Silva', 'elis.garji@gmail.com', 2, 2, 11, 283.00, 268.14, '2024-08-08'::date, '2024-08-05'::date, 'Recebido', 268.14, 'mensal'),
  ('Elisângela Cristina Ribeiro Da Silva', 'elis.garji@gmail.com', 3, 3, 11, 283.00, 268.14, '2024-09-09'::date, '2024-08-30'::date, 'Recebido', 268.14, 'mensal'),
  ('Elisângela Cristina Ribeiro Da Silva', 'elis.garji@gmail.com', 4, 4, 11, 283.00, 268.14, '2024-10-08'::date, '2024-10-03'::date, 'Recebido', 268.14, 'mensal'),
  ('Elisângela Cristina Ribeiro Da Silva', 'elis.garji@gmail.com', 5, 5, 11, 283.00, 268.14, '2024-11-08'::date, '2024-11-05'::date, 'Recebido', 268.14, 'mensal'),
  ('Elisângela Cristina Ribeiro Da Silva', 'elis.garji@gmail.com', 6, 6, 11, 283.00, 268.14, '2024-12-09'::date, '2024-11-28'::date, 'Recebido', 268.14, 'mensal'),
  ('Elisângela Cristina Ribeiro Da Silva', 'elis.garji@gmail.com', 7, 7, 11, 283.00, 268.14, '2025-01-08'::date, '2025-01-02'::date, 'Recebido', 268.14, 'mensal'),
  ('Elisângela Cristina Ribeiro Da Silva', 'elis.garji@gmail.com', 8, 8, 11, 283.00, 268.14, '2025-02-10'::date, '2025-02-07'::date, 'Recebido', 268.14, 'mensal'),
  ('Elisângela Cristina Ribeiro Da Silva', 'elis.garji@gmail.com', 9, 9, 11, 283.00, 268.14, '2025-03-10'::date, '2025-03-10'::date, 'Recebido', 268.14, 'mensal'),
  ('Elisângela Cristina Ribeiro Da Silva', 'elis.garji@gmail.com', 10, 10, 11, 283.00, 268.14, '2025-04-08'::date, '2025-03-31'::date, 'Recebido', 268.14, 'mensal'),
  ('Elisângela Cristina Ribeiro Da Silva', 'elis.garji@gmail.com', 11, 11, 11, 283.00, 268.14, '2025-05-08'::date, '2025-05-05'::date, 'Recebido', 268.14, 'mensal'),
  ('Emilene De Deus E Silva', 'emilene_bia@hotmail.com', 1, 1, 14, 436.37, 349.10, '2024-06-10'::date, '2024-06-21'::date, 'Recebido', 349.10, 'mensal'),
  ('Emilene De Deus E Silva', 'emilene_bia@hotmail.com', 2, 2, 14, 436.37, 349.10, '2024-07-08'::date, '2024-07-05'::date, 'Recebido', 349.10, 'mensal'),
  ('Emilene De Deus E Silva', 'emilene_bia@hotmail.com', 3, 3, 14, 436.37, 349.10, '2024-08-08'::date, '2024-08-05'::date, 'Recebido', 349.10, 'mensal'),
  ('Emilene De Deus E Silva', 'emilene_bia@hotmail.com', 4, 4, 14, 436.37, 349.10, '2024-09-09'::date, '2024-09-06'::date, 'Recebido', 349.10, 'mensal'),
  ('Emilene De Deus E Silva', 'emilene_bia@hotmail.com', 5, 5, 14, 436.37, 349.10, '2024-10-08'::date, '2024-10-01'::date, 'Recebido', 349.10, 'mensal'),
  ('Emilene De Deus E Silva', 'emilene_bia@hotmail.com', 6, 6, 14, 436.37, 349.10, '2024-11-08'::date, '2024-10-24'::date, 'Recebido', 349.10, 'mensal'),
  ('Emilene De Deus E Silva', 'emilene_bia@hotmail.com', 7, 7, 14, 436.37, 349.10, '2024-12-09'::date, '2024-11-25'::date, 'Recebido', 349.10, 'mensal'),
  ('Emilene De Deus E Silva', 'emilene_bia@hotmail.com', 8, 8, 14, 436.37, 349.10, '2025-01-08'::date, '2024-12-31'::date, 'Recebido', 349.10, 'mensal'),
  ('Emilene De Deus E Silva', 'emilene_bia@hotmail.com', 9, 9, 14, 436.37, 349.10, '2025-02-10'::date, '2025-01-24'::date, 'Recebido', 349.10, 'mensal'),
  ('Emilene De Deus E Silva', 'emilene_bia@hotmail.com', 10, 10, 14, 436.37, 349.10, '2025-03-10'::date, '2025-02-26'::date, 'Recebido', 349.10, 'mensal'),
  ('Emilene De Deus E Silva', 'emilene_bia@hotmail.com', 11, 11, 14, 436.37, 349.10, '2025-04-08'::date, '2025-04-02'::date, 'Recebido', 349.10, 'mensal'),
  ('Emilene De Deus E Silva', 'emilene_bia@hotmail.com', 12, 12, 14, 436.37, 349.10, '2025-05-08'::date, '2025-05-05'::date, 'Recebido', 349.10, 'mensal'),
  ('Emilene De Deus E Silva', 'emilene_bia@hotmail.com', 13, 13, 14, 436.37, 349.10, '2025-06-09'::date, '2025-06-05'::date, 'Recebido', 349.10, 'mensal'),
  ('Emilene De Deus E Silva', 'emilene_bia@hotmail.com', 14, 14, 14, 436.37, 349.10, '2025-07-08'::date, '2025-07-05'::date, 'Recebido', 349.10, 'mensal'),
  ('Fernanda Ancila Chiazza Alvim', 'ancilafernanda@gmail.com', 0, 1, 1, 524.58, 524.58, '2025-08-08'::date, NULL, 'Inadimplente', 0.00, 'taxa'),
  ('Fernanda Ancila Chiazza Alvim', 'ancilafernanda@gmail.com', 1, 1, 14, 436.37, 349.10, '2024-06-10'::date, '2024-06-07'::date, 'Recebido', 349.10, 'mensal'),
  ('Fernanda Ancila Chiazza Alvim', 'ancilafernanda@gmail.com', 2, 2, 14, 436.37, 349.10, '2024-07-08'::date, '2024-07-05'::date, 'Recebido', 349.10, 'mensal'),
  ('Fernanda Ancila Chiazza Alvim', 'ancilafernanda@gmail.com', 3, 3, 14, 436.37, 349.10, '2024-08-08'::date, '2024-08-07'::date, 'Recebido', 349.10, 'mensal'),
  ('Fernanda Ancila Chiazza Alvim', 'ancilafernanda@gmail.com', 4, 4, 14, 436.37, 349.10, '2024-09-09'::date, '2024-09-06'::date, 'Recebido', 349.10, 'mensal'),
  ('Fernanda Ancila Chiazza Alvim', 'ancilafernanda@gmail.com', 5, 5, 14, 436.37, 349.10, '2024-10-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Fernanda Ancila Chiazza Alvim', 'ancilafernanda@gmail.com', 6, 6, 14, 436.37, 349.10, '2024-11-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Fernanda Ancila Chiazza Alvim', 'ancilafernanda@gmail.com', 7, 7, 14, 436.37, 349.10, '2024-12-09'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Fernanda Ancila Chiazza Alvim', 'ancilafernanda@gmail.com', 8, 8, 14, 436.37, 349.10, '2025-01-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Fernanda Ancila Chiazza Alvim', 'ancilafernanda@gmail.com', 9, 9, 14, 436.37, 349.10, '2025-02-10'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Fernanda Ancila Chiazza Alvim', 'ancilafernanda@gmail.com', 10, 10, 14, 436.37, 349.10, '2025-03-10'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Fernanda Ancila Chiazza Alvim', 'ancilafernanda@gmail.com', 11, 11, 14, 436.37, 349.10, '2025-04-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Fernanda Ancila Chiazza Alvim', 'ancilafernanda@gmail.com', 12, 12, 14, 436.37, 349.10, '2025-05-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Fernanda Ancila Chiazza Alvim', 'ancilafernanda@gmail.com', 13, 13, 14, 436.37, 349.10, '2025-06-09'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Fernanda Ancila Chiazza Alvim', 'ancilafernanda@gmail.com', 14, 14, 14, 436.37, 349.10, '2025-07-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Francisca Barbosa De Araujo Pereira', 'francisca.araujo.hinode@gmail.com', 0, 1, 1, 138.25, 138.25, '2024-06-10'::date, '2024-06-07'::date, 'Recebido', 138.25, 'taxa'),
  ('Francisca Barbosa De Araujo Pereira', 'francisca.araujo.hinode@gmail.com', 1, 1, 14, 538.97, 415.01, '2024-06-10'::date, '2024-06-07'::date, 'Recebido', 415.01, 'mensal'),
  ('Francisdalva Militao Da Silva', 'pink.ramone@gmail.com', 1, 1, 12, 107.00, 102.13, '2024-06-20'::date, '2024-06-19'::date, 'Recebido', 102.13, 'mensal'),
  ('Francisdalva Militao Da Silva', 'pink.ramone@gmail.com', 2, 2, 12, 107.00, 102.13, '2024-07-22'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Francisdalva Militao Da Silva', 'pink.ramone@gmail.com', 3, 3, 12, 107.00, 102.13, '2024-08-20'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Francisdalva Militao Da Silva', 'pink.ramone@gmail.com', 4, 4, 12, 107.00, 102.13, '2024-09-20'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Francisdalva Militao Da Silva', 'pink.ramone@gmail.com', 5, 5, 12, 107.00, 102.13, '2024-10-21'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Francisdalva Militao Da Silva', 'pink.ramone@gmail.com', 6, 6, 12, 107.00, 102.13, '2024-11-21'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Francisdalva Militao Da Silva', 'pink.ramone@gmail.com', 7, 7, 12, 107.00, 102.13, '2024-12-20'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Francisdalva Militao Da Silva', 'pink.ramone@gmail.com', 8, 8, 12, 107.00, 102.13, '2025-01-20'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Francisdalva Militao Da Silva', 'pink.ramone@gmail.com', 9, 9, 12, 107.00, 102.13, '2025-02-20'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Francisdalva Militao Da Silva', 'pink.ramone@gmail.com', 10, 10, 12, 107.00, 102.13, '2025-03-20'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Francisdalva Militao Da Silva', 'pink.ramone@gmail.com', 11, 11, 12, 107.00, 102.13, '2025-04-22'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Francisdalva Militao Da Silva', 'pink.ramone@gmail.com', 12, 12, 12, 107.00, 102.13, '2025-05-20'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Gabrielle Woan Hua Seifert Wu', 'seigabiwu@gmail.com', 0, 1, 1, 593.75, 434.39, '2024-05-22'::date, '2024-05-22'::date, 'Recebido', 434.39, 'taxa'),
  ('Isa Roberto Do Nascimento Teixeira', 'isateixeira2006@hotmail.com', 1, 1, 14, 549.35, 423.00, '2024-06-10'::date, '2024-06-06'::date, 'Recebido', 423.00, 'mensal'),
  ('Isa Roberto Do Nascimento Teixeira', 'isateixeira2006@hotmail.com', 2, 2, 14, 549.35, 423.00, '2024-07-08'::date, '2024-07-08'::date, 'Recebido', 423.00, 'mensal'),
  ('Isa Roberto Do Nascimento Teixeira', 'isateixeira2006@hotmail.com', 3, 3, 14, 549.35, 423.00, '2024-08-08'::date, '2024-08-07'::date, 'Recebido', 423.00, 'mensal'),
  ('Isa Roberto Do Nascimento Teixeira', 'isateixeira2006@hotmail.com', 4, 4, 14, 549.35, 423.00, '2024-09-09'::date, '2024-09-07'::date, 'Recebido', 423.00, 'mensal'),
  ('Isa Roberto Do Nascimento Teixeira', 'isateixeira2006@hotmail.com', 5, 5, 14, 549.35, 423.00, '2024-10-08'::date, '2024-10-07'::date, 'Recebido', 423.00, 'mensal'),
  ('Isa Roberto Do Nascimento Teixeira', 'isateixeira2006@hotmail.com', 6, 6, 14, 549.35, 423.00, '2024-11-08'::date, '2024-11-08'::date, 'Recebido', 423.00, 'mensal'),
  ('Isa Roberto Do Nascimento Teixeira', 'isateixeira2006@hotmail.com', 7, 7, 14, 549.35, 423.00, '2024-12-09'::date, '2024-12-06'::date, 'Recebido', 423.00, 'mensal'),
  ('Isa Roberto Do Nascimento Teixeira', 'isateixeira2006@hotmail.com', 8, 8, 14, 549.35, 423.00, '2025-01-08'::date, '2025-01-08'::date, 'Recebido', 423.00, 'mensal'),
  ('Isa Roberto Do Nascimento Teixeira', 'isateixeira2006@hotmail.com', 9, 9, 14, 549.35, 423.00, '2025-02-10'::date, '2025-02-08'::date, 'Recebido', 423.00, 'mensal'),
  ('Isa Roberto Do Nascimento Teixeira', 'isateixeira2006@hotmail.com', 10, 10, 14, 549.35, 423.00, '2025-03-10'::date, '2025-03-06'::date, 'Recebido', 423.00, 'mensal'),
  ('Isa Roberto Do Nascimento Teixeira', 'isateixeira2006@hotmail.com', 11, 11, 14, 549.35, 423.00, '2025-04-08'::date, '2025-04-08'::date, 'Recebido', 423.00, 'mensal'),
  ('Isa Roberto Do Nascimento Teixeira', 'isateixeira2006@hotmail.com', 12, 12, 14, 549.35, 423.00, '2025-05-08'::date, '2025-05-06'::date, 'Recebido', 423.00, 'mensal'),
  ('Isa Roberto Do Nascimento Teixeira', 'isateixeira2006@hotmail.com', 13, 13, 14, 549.35, 423.00, '2025-06-09'::date, '2025-06-07'::date, 'Recebido', 423.00, 'mensal'),
  ('Isa Roberto Do Nascimento Teixeira', 'isateixeira2006@hotmail.com', 14, 14, 14, 549.35, 423.00, '2025-07-08'::date, '2025-07-07'::date, 'Recebido', 423.00, 'mensal'),
  ('Janaina Aparecida De Farias', 'jfarias261286@gmail.com', 1, 1, 20, 538.96, 431.17, '2024-06-20'::date, '2024-05-30'::date, 'Recebido', 431.17, 'mensal'),
  ('Janaina Aparecida De Farias', 'jfarias261286@gmail.com', 2, 2, 20, 538.96, 431.17, '2024-07-22'::date, '2024-07-05'::date, 'Recebido', 431.17, 'mensal'),
  ('Janaina Aparecida De Farias', 'jfarias261286@gmail.com', 3, 3, 20, 538.96, 431.17, '2024-08-20'::date, '2024-08-06'::date, 'Recebido', 431.17, 'mensal'),
  ('Janaina Aparecida De Farias', 'jfarias261286@gmail.com', 4, 4, 20, 538.96, 431.17, '2024-09-20'::date, '2024-09-06'::date, 'Recebido', 431.17, 'mensal'),
  ('Janaina Aparecida De Farias', 'jfarias261286@gmail.com', 5, 5, 20, 538.96, 431.17, '2024-10-21'::date, '2024-10-04'::date, 'Recebido', 431.17, 'mensal'),
  ('Janaina Aparecida De Farias', 'jfarias261286@gmail.com', 6, 6, 20, 538.96, 431.17, '2024-11-21'::date, '2024-11-07'::date, 'Recebido', 431.17, 'mensal'),
  ('Janaina Aparecida De Farias', 'jfarias261286@gmail.com', 7, 7, 20, 538.96, 431.17, '2024-12-20'::date, '2024-12-06'::date, 'Recebido', 431.17, 'mensal'),
  ('Janaina Aparecida De Farias', 'jfarias261286@gmail.com', 8, 8, 20, 538.96, 431.17, '2025-01-20'::date, '2025-01-07'::date, 'Recebido', 431.17, 'mensal'),
  ('Janaina Aparecida De Farias', 'jfarias261286@gmail.com', 9, 9, 20, 538.96, 431.17, '2025-02-20'::date, '2025-02-05'::date, 'Recebido', 431.17, 'mensal'),
  ('Janaina Aparecida De Farias', 'jfarias261286@gmail.com', 10, 10, 20, 538.96, 431.17, '2025-03-20'::date, '2025-02-06'::date, 'Recebido', 431.17, 'mensal'),
  ('Janaina Aparecida De Farias', 'jfarias261286@gmail.com', 11, 11, 20, 538.96, 431.17, '2025-04-22'::date, '2025-04-04'::date, 'Recebido', 431.17, 'mensal'),
  ('Janice Pires', 'piresjanice235@gmail.com', 1, 1, 21, 436.37, 305.46, '2024-06-10'::date, '2024-06-06'::date, 'Recebido', 305.46, 'mensal'),
  ('Joice Mara da Costa Giribola', 'joice_cost@hotmail.com', 1, 1, 9, 370.00, 351.50, '2024-06-10'::date, '2024-07-01'::date, 'Recebido', 379.92, 'mensal'),
  ('Joice Mara da Costa Giribola', 'joice_cost@hotmail.com', 2, 2, 9, 370.00, 351.50, '2024-07-08'::date, '2024-07-08'::date, 'Recebido', 351.50, 'mensal'),
  ('Joice Mara da Costa Giribola', 'joice_cost@hotmail.com', 3, 3, 9, 370.00, 351.50, '2024-08-08'::date, '2024-09-25'::date, 'Recebido', 383.16, 'mensal'),
  ('Joice Mara da Costa Giribola', 'joice_cost@hotmail.com', 4, 4, 9, 370.00, 351.50, '2024-09-25'::date, '2024-09-25'::date, 'Recebido', 351.50, 'mensal'),
  ('Joice Mara da Costa Giribola', 'joice_cost@hotmail.com', 5, 5, 9, 351.50, 351.50, '2024-10-08'::date, '2024-11-29'::date, 'Recebido', 364.77, 'mensal'),
  ('Joice Mara da Costa Giribola', 'joice_cost@hotmail.com', 6, 6, 9, 351.50, 351.50, '2024-11-08'::date, '2024-11-29'::date, 'Recebido', 361.05, 'mensal'),
  ('Joice Mara da Costa Giribola', 'joice_cost@hotmail.com', 7, 7, 9, 370.00, 351.50, '2024-12-09'::date, '2025-01-15'::date, 'Recebido', 381.84, 'mensal'),
  ('Joice Mara da Costa Giribola', 'joice_cost@hotmail.com', 8, 8, 9, 370.00, 351.50, '2025-01-08'::date, '2025-01-09'::date, 'Recebido', 377.52, 'mensal'),
  ('Joice Mara da Costa Giribola', 'joice_cost@hotmail.com', 9, 9, 9, 370.00, 351.50, '2025-02-10'::date, '2025-02-12'::date, 'Recebido', 377.64, 'mensal'),
  ('Joveni Soares De Morais', 'jori-alvesmorais@hotmail.com', 1, 1, 14, 568.83, 455.06, '2024-06-20'::date, '2024-06-20'::date, 'Recebido', 455.06, 'mensal'),
  ('Joveni Soares De Morais', 'jori-alvesmorais@hotmail.com', 2, 2, 3, 211.92, 211.92, '2025-09-22'::date, '2025-09-22'::date, 'Recebido', 211.92, 'mensal'),
  ('Joveni Soares De Morais', 'jori-alvesmorais@hotmail.com', 3, 3, 14, 292.00, 292.00, '2024-09-02'::date, '2024-09-02'::date, 'Recebido', 292.00, 'mensal'),
  ('Joveni Soares De Morais', 'jori-alvesmorais@hotmail.com', 4, 4, 14, 291.04, 291.04, '2024-09-30'::date, '2024-09-30'::date, 'Recebido', 291.04, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 0, 1, 1, 66.00, 66.00, '2024-05-20'::date, '2024-05-20'::date, 'Recebido', 66.00, 'taxa'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 1, 1, 24, 560.00, 414.40, '2024-06-10'::date, '2024-06-07'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 2, 2, 24, 560.00, 414.40, '2024-07-08'::date, '2024-07-02'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 3, 3, 24, 560.00, 414.40, '2024-08-08'::date, '2024-08-05'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 4, 4, 24, 560.00, 414.40, '2024-09-09'::date, '2024-09-03'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 5, 5, 24, 560.00, 414.40, '2024-10-08'::date, '2024-10-07'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 6, 6, 24, 560.00, 414.40, '2024-11-08'::date, '2024-11-01'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 7, 7, 24, 560.00, 414.40, '2024-12-09'::date, '2024-12-05'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 8, 8, 24, 560.00, 414.40, '2025-01-08'::date, '2025-01-02'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 9, 9, 24, 560.00, 414.40, '2025-02-10'::date, '2025-02-03'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 10, 10, 24, 560.00, 414.40, '2025-03-10'::date, '2025-03-05'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 11, 11, 24, 560.00, 414.40, '2025-04-08'::date, '2025-04-07'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 12, 12, 24, 560.00, 414.40, '2025-05-08'::date, '2025-05-06'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 13, 13, 24, 560.00, 414.40, '2025-06-09'::date, '2025-06-02'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 14, 14, 24, 560.00, 414.40, '2025-07-08'::date, '2025-07-07'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 15, 15, 24, 560.00, 414.40, '2025-08-08'::date, '2025-08-01'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 16, 16, 24, 560.00, 414.40, '2025-09-08'::date, '2025-09-01'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 17, 17, 24, 560.00, 414.40, '2025-10-08'::date, '2025-10-02'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 18, 18, 24, 560.00, 414.40, '2025-11-10'::date, '2025-11-03'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 19, 19, 24, 560.00, 414.40, '2025-12-08'::date, '2025-12-01'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 20, 20, 24, 560.00, 414.40, '2026-01-08'::date, '2026-01-05'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 21, 21, 24, 560.00, 414.40, '2026-02-09'::date, '2026-02-03'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 22, 22, 24, 560.00, 414.40, '2026-03-09'::date, '2026-03-02'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 23, 23, 24, 560.00, 414.40, '2026-04-08'::date, '2026-04-06'::date, 'Recebido', 414.40, 'mensal'),
  ('Juliana Guerra Mostaço', 'jumostaco@gmail.com', 24, 24, 24, 560.00, 414.40, '2026-05-08'::date, '2026-05-04'::date, 'Recebido', 414.40, 'mensal'),
  ('Julianna Magnani', 'julianna.magnani@gmail.com', 1, 1, 10, 165.00, 107.25, '2024-06-20'::date, '2024-06-21'::date, 'Recebido', 107.25, 'mensal'),
  ('Julianna Magnani', 'julianna.magnani@gmail.com', 2, 2, 10, 165.00, 107.25, '2024-07-22'::date, '2024-07-22'::date, 'Recebido', 107.25, 'mensal'),
  ('Julianna Magnani', 'julianna.magnani@gmail.com', 3, 3, 10, 165.00, 107.25, '2024-08-20'::date, '2024-08-20'::date, 'Recebido', 107.25, 'mensal'),
  ('Julianna Magnani', 'julianna.magnani@gmail.com', 4, 4, 10, 165.00, 107.25, '2024-09-20'::date, '2024-09-20'::date, 'Recebido', 107.25, 'mensal'),
  ('Julianna Magnani', 'julianna.magnani@gmail.com', 5, 5, 10, 165.00, 107.25, '2024-10-21'::date, '2024-10-21'::date, 'Recebido', 107.25, 'mensal'),
  ('Julianna Magnani', 'julianna.magnani@gmail.com', 6, 6, 10, 165.00, 107.25, '2024-11-21'::date, '2024-11-20'::date, 'Recebido', 107.25, 'mensal'),
  ('Julianna Magnani', 'julianna.magnani@gmail.com', 7, 7, 10, 165.00, 107.25, '2024-12-20'::date, '2024-12-20'::date, 'Recebido', 107.25, 'mensal'),
  ('Julianna Magnani', 'julianna.magnani@gmail.com', 8, 8, 10, 165.00, 107.25, '2025-01-20'::date, '2025-01-20'::date, 'Recebido', 107.25, 'mensal'),
  ('Julianna Magnani', 'julianna.magnani@gmail.com', 9, 9, 10, 165.00, 107.25, '2025-02-20'::date, '2025-02-20'::date, 'Recebido', 107.25, 'mensal'),
  ('Julianna Magnani', 'julianna.magnani@gmail.com', 10, 10, 10, 165.00, 107.25, '2025-03-20'::date, '2025-03-20'::date, 'Recebido', 107.25, 'mensal'),
  ('KARINA MARQUES DIAS', 'kakadian@hotmail.com', 1, 1, 10, 431.58, 410.00, '2024-06-10'::date, '2024-06-10'::date, 'Recebido', 410.00, 'mensal'),
  ('KARINA MARQUES DIAS', 'kakadian@hotmail.com', 2, 2, 10, 431.58, 410.00, '2024-07-10'::date, '2024-07-08'::date, 'Recebido', 410.00, 'mensal'),
  ('KARINA MARQUES DIAS', 'kakadian@hotmail.com', 3, 3, 10, 431.58, 410.00, '2024-08-12'::date, '2024-08-10'::date, 'Recebido', 410.00, 'mensal'),
  ('KARINA MARQUES DIAS', 'kakadian@hotmail.com', 4, 4, 10, 431.58, 410.00, '2024-09-10'::date, '2024-09-10'::date, 'Recebido', 410.00, 'mensal'),
  ('KARINA MARQUES DIAS', 'kakadian@hotmail.com', 5, 5, 10, 431.58, 410.00, '2024-10-10'::date, '2024-10-10'::date, 'Recebido', 410.00, 'mensal'),
  ('KARINA MARQUES DIAS', 'kakadian@hotmail.com', 6, 6, 10, 431.58, 410.00, '2024-11-11'::date, '2024-11-10'::date, 'Recebido', 410.00, 'mensal'),
  ('KARINA MARQUES DIAS', 'kakadian@hotmail.com', 7, 7, 10, 431.58, 410.00, '2024-12-10'::date, '2024-12-10'::date, 'Recebido', 410.00, 'mensal'),
  ('KARINA MARQUES DIAS', 'kakadian@hotmail.com', 8, 8, 10, 431.58, 410.00, '2025-01-10'::date, '2025-01-10'::date, 'Recebido', 410.00, 'mensal'),
  ('KARINA MARQUES DIAS', 'kakadian@hotmail.com', 9, 9, 10, 431.58, 410.00, '2025-02-10'::date, '2025-02-10'::date, 'Recebido', 410.00, 'mensal'),
  ('KARINA MARQUES DIAS', 'kakadian@hotmail.com', 10, 10, 10, 431.58, 410.00, '2025-03-10'::date, '2025-03-10'::date, 'Recebido', 410.00, 'mensal'),
  ('Kalyna Yuriko Tamura', 'tamurakaah@gmail.com', 1, 1, 5, 330.00, 297.00, '2024-06-10'::date, '2024-06-07'::date, 'Recebido', 297.00, 'mensal'),
  ('Leticia Cristina De Andrade', 'leandrade1414@gmail.com', 1, 1, 7, 387.00, 212.85, '2024-06-20'::date, '2024-06-11'::date, 'Recebido', 212.85, 'mensal'),
  ('Leticia Cristina De Andrade', 'leandrade1414@gmail.com', 2, 2, 7, 387.00, 212.85, '2024-07-22'::date, '2024-07-16'::date, 'Recebido', 212.85, 'mensal'),
  ('Leticia Cristina De Andrade', 'leandrade1414@gmail.com', 3, 3, 7, 387.00, 212.85, '2024-08-20'::date, '2024-08-08'::date, 'Recebido', 212.85, 'mensal'),
  ('Leticia Cristina De Andrade', 'leandrade1414@gmail.com', 4, 4, 7, 387.00, 212.85, '2024-09-20'::date, '2024-09-09'::date, 'Recebido', 212.85, 'mensal'),
  ('Leticia Cristina De Andrade', 'leandrade1414@gmail.com', 5, 5, 7, 387.00, 212.85, '2024-10-21'::date, '2024-10-08'::date, 'Recebido', 212.85, 'mensal'),
  ('Leticia Cristina De Andrade', 'leandrade1414@gmail.com', 6, 6, 7, 387.00, 212.85, '2024-11-21'::date, '2025-01-10'::date, 'Recebido', 392.52, 'mensal'),
  ('Leticia Cristina De Andrade', 'leandrade1414@gmail.com', 7, 7, 7, 387.00, 387.00, '2024-12-20'::date, '2025-02-07'::date, 'Recebido', 401.11, 'mensal'),
  ('Luciana Buin', 'lubuin@gmail.com', 1, 1, 4, 205.00, 194.75, '2024-06-10'::date, '2024-06-05'::date, 'Recebido', 194.75, 'mensal'),
  ('Luciana Buin', 'lubuin@gmail.com', 2, 2, 4, 205.00, 194.75, '2024-07-08'::date, '2024-07-07'::date, 'Recebido', 194.75, 'mensal'),
  ('Luciana Buin', 'lubuin@gmail.com', 3, 3, 4, 205.00, 194.75, '2024-08-08'::date, '2024-08-07'::date, 'Recebido', 194.75, 'mensal'),
  ('Luciana Buin', 'lubuin@gmail.com', 4, 4, 4, 205.00, 194.75, '2024-09-09'::date, '2024-09-05'::date, 'Recebido', 194.75, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 1, 1, 22, 89.00, 89.00, '2024-06-10'::date, '2024-06-10'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 2, 2, 22, 89.00, 89.00, '2024-07-08'::date, '2024-07-08'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 3, 3, 22, 89.00, 89.00, '2024-08-08'::date, '2024-08-08'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 4, 4, 22, 89.00, 89.00, '2024-09-09'::date, '2024-09-09'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 5, 5, 22, 89.00, 89.00, '2024-10-08'::date, '2024-10-08'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 6, 6, 22, 89.00, 89.00, '2024-11-08'::date, '2024-11-08'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 7, 7, 22, 89.00, 89.00, '2024-12-09'::date, '2024-12-09'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 8, 8, 22, 89.00, 89.00, '2025-01-08'::date, '2025-01-08'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 9, 9, 22, 89.00, 89.00, '2025-02-10'::date, '2025-02-10'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 10, 10, 22, 89.00, 89.00, '2025-03-10'::date, '2025-03-10'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 11, 11, 22, 89.00, 89.00, '2025-04-08'::date, '2025-04-08'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 12, 12, 22, 89.00, 89.00, '2025-05-08'::date, '2025-05-08'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 13, 13, 22, 89.00, 89.00, '2025-06-09'::date, '2025-06-09'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 14, 14, 22, 89.00, 89.00, '2025-07-08'::date, '2025-07-08'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 15, 15, 22, 89.00, 89.00, '2025-08-08'::date, '2025-08-08'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 16, 16, 22, 89.00, 89.00, '2025-09-08'::date, '2025-09-08'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 17, 17, 22, 89.00, 89.00, '2025-10-08'::date, '2025-10-08'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 18, 18, 22, 89.00, 89.00, '2025-11-10'::date, '2025-11-10'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 19, 19, 22, 89.00, 89.00, '2025-12-08'::date, '2025-12-08'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 20, 20, 22, 89.00, 89.00, '2026-01-08'::date, '2026-01-08'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 21, 21, 22, 89.00, 89.00, '2026-02-09'::date, '2026-02-09'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciana Gomes Da Silva', 'lucianags49@outlook.com', 22, 22, 22, 89.00, 89.00, '2026-03-09'::date, '2026-03-09'::date, 'Recebido', 89.00, 'mensal'),
  ('Luciane Hidemi Shokida', 'lucianeshokida1976@gmail.com', 1, 1, 14, 436.37, 349.10, '2024-06-10'::date, '2024-06-10'::date, 'Recebido', 349.10, 'mensal'),
  ('MARINA DE JESUS GOULART', 'obstetriz.marina@gmail.com', 0, 1, 1, 132.00, 132.00, '2024-05-20'::date, '2024-05-21'::date, 'Recebido', 134.68, 'taxa'),
  ('MARINA DE JESUS GOULART', 'obstetriz.marina@gmail.com', 1, 1, 24, 560.00, 448.00, '2024-05-20'::date, '2024-05-21'::date, 'Recebido', 571.39, 'mensal'),
  ('MARINA DE JESUS GOULART', 'obstetriz.marina@gmail.com', 2, 2, 24, 560.00, 448.00, '2024-06-20'::date, '2024-06-01'::date, 'Recebido', 448.00, 'mensal'),
  ('MARINA DE JESUS GOULART', 'obstetriz.marina@gmail.com', 3, 3, 24, 560.00, 448.00, '2024-07-22'::date, '2024-06-29'::date, 'Recebido', 448.00, 'mensal'),
  ('MARINA DE JESUS GOULART', 'obstetriz.marina@gmail.com', 4, 4, 24, 560.00, 448.00, '2024-08-20'::date, '2024-08-01'::date, 'Recebido', 448.00, 'mensal'),
  ('MARINA DE JESUS GOULART', 'obstetriz.marina@gmail.com', 5, 5, 24, 560.00, 448.00, '2024-09-20'::date, '2024-09-03'::date, 'Recebido', 448.00, 'mensal'),
  ('MARINA DE JESUS GOULART', 'obstetriz.marina@gmail.com', 6, 6, 24, 560.00, 448.00, '2024-10-21'::date, '2024-10-06'::date, 'Recebido', 448.00, 'mensal'),
  ('MARINA DE JESUS GOULART', 'obstetriz.marina@gmail.com', 7, 7, 24, 560.00, 448.00, '2024-11-21'::date, '2024-11-02'::date, 'Recebido', 448.00, 'mensal'),
  ('MARINA DE JESUS GOULART', 'obstetriz.marina@gmail.com', 8, 8, 24, 560.00, 448.00, '2024-12-20'::date, '2024-12-03'::date, 'Recebido', 448.00, 'mensal'),
  ('MARINA DE JESUS GOULART', 'obstetriz.marina@gmail.com', 9, 9, 24, 560.00, 448.00, '2025-01-20'::date, '2025-01-05'::date, 'Recebido', 448.00, 'mensal'),
  ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com', 1, 1, 18, 316.67, 300.84, '2024-08-26'::date, '2024-08-08'::date, 'Recebido', 300.84, 'mensal'),
  ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com', 2, 2, 18, 316.67, 300.84, '2024-09-09'::date, '2024-09-07'::date, 'Recebido', 300.84, 'mensal'),
  ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com', 3, 3, 18, 316.67, 300.84, '2024-10-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com', 4, 4, 18, 316.67, 300.84, '2024-11-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com', 5, 5, 18, 316.67, 300.84, '2024-12-09'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com', 6, 6, 18, 316.67, 300.84, '2025-01-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com', 7, 7, 18, 316.67, 300.84, '2025-02-10'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com', 8, 8, 18, 316.67, 300.84, '2025-03-10'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com', 9, 9, 18, 316.67, 300.84, '2025-04-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com', 10, 10, 18, 316.67, 300.84, '2025-05-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com', 11, 11, 18, 316.67, 300.84, '2025-06-09'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com', 12, 12, 18, 316.67, 300.84, '2025-07-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com', 13, 13, 18, 316.67, 300.84, '2025-08-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com', 14, 14, 18, 316.67, 300.84, '2025-09-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com', 15, 15, 18, 316.67, 300.84, '2025-10-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com', 16, 16, 18, 316.67, 300.84, '2025-11-10'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com', 17, 17, 18, 316.67, 300.84, '2025-12-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('MARLUCE DIAS DE SANTANA', 'marlu.diassantana2021@outlook.com', 18, 18, 18, 316.67, 300.84, '2026-01-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Marcelo Mendes Honorio', 'marcelomendesf03@gmail.com', 1, 1, 4, 205.00, 194.75, '2024-06-10'::date, '2024-06-15'::date, 'Recebido', 205.48, 'mensal'),
  ('Marcelo Mendes Honorio', 'marcelomendesf03@gmail.com', 2, 2, 4, 205.00, 194.75, '2024-07-08'::date, '2024-07-12'::date, 'Recebido', 209.38, 'mensal'),
  ('Marcelo Mendes Honorio', 'marcelomendesf03@gmail.com', 3, 3, 4, 205.00, 194.75, '2024-08-08'::date, '2024-08-13'::date, 'Recebido', 209.45, 'mensal'),
  ('Marcelo Mendes Honorio', 'marcelomendesf03@gmail.com', 4, 4, 4, 205.00, 194.75, '2024-09-09'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Marco Pintucci', 'marco.pintucci@gmail.com', 0, 1, 1, 132.00, 132.00, '2024-05-21'::date, '2024-05-20'::date, 'Recebido', 132.00, 'taxa'),
  ('Marco Pintucci', 'marco.pintucci@gmail.com', 1, 1, 24, 560.00, 420.00, '2024-05-21'::date, '2024-05-20'::date, 'Recebido', 420.00, 'mensal'),
  ('Marco Pintucci', 'marco.pintucci@gmail.com', 2, 2, 24, 560.00, 420.00, '2024-06-21'::date, '2024-07-15'::date, 'Recebido', 575.76, 'mensal'),
  ('Marco Pintucci', 'marco.pintucci@gmail.com', 3, 3, 24, 560.00, 420.00, '2024-07-22'::date, '2024-09-05'::date, 'Recebido', 579.75, 'mensal'),
  ('Marco Pintucci', 'marco.pintucci@gmail.com', 4, 4, 24, 560.00, 420.00, '2024-08-21'::date, '2024-09-05'::date, 'Recebido', 574.05, 'mensal'),
  ('Marco Pintucci', 'marco.pintucci@gmail.com', 5, 5, 24, 560.00, 420.00, '2024-09-23'::date, '2024-10-31'::date, 'Recebido', 578.42, 'mensal'),
  ('Marco Pintucci', 'marco.pintucci@gmail.com', 6, 6, 24, 560.00, 420.00, '2024-10-21'::date, '2024-10-31'::date, 'Recebido', 573.10, 'mensal'),
  ('Marco Pintucci', 'marco.pintucci@gmail.com', 7, 7, 24, 560.00, 420.00, '2024-11-21'::date, '2024-11-27'::date, 'Recebido', 572.34, 'mensal'),
  ('Marco Pintucci', 'marco.pintucci@gmail.com', 8, 8, 24, 560.00, 420.00, '2024-12-23'::date, '2025-01-24'::date, 'Recebido', 577.28, 'mensal'),
  ('Marco Pintucci', 'marco.pintucci@gmail.com', 9, 9, 24, 560.00, 420.00, '2025-01-21'::date, '2025-01-24'::date, 'Recebido', 571.77, 'mensal'),
  ('Marco Pintucci', 'marco.pintucci@gmail.com', 10, 10, 24, 560.00, 420.00, '2025-02-21'::date, '2025-03-31'::date, 'Recebido', 578.42, 'mensal'),
  ('Marco Pintucci', 'marco.pintucci@gmail.com', 11, 11, 24, 560.00, 420.00, '2025-03-21'::date, '2025-03-31'::date, 'Recebido', 573.10, 'mensal'),
  ('Marco Pintucci', 'marco.pintucci@gmail.com', 12, 12, 24, 560.00, 420.00, '2025-04-22'::date, '2025-05-28'::date, 'Recebido', 578.04, 'mensal'),
  ('Marco Pintucci', 'marco.pintucci@gmail.com', 13, 13, 24, 560.00, 420.00, '2025-05-21'::date, '2025-05-28'::date, 'Recebido', 572.53, 'mensal'),
  ('Marco Pintucci', 'marco.pintucci@gmail.com', 14, 14, 24, 560.00, 420.00, '2025-06-23'::date, '2025-07-24'::date, 'Recebido', 577.09, 'mensal'),
  ('Marco Pintucci', 'marco.pintucci@gmail.com', 15, 15, 24, 560.00, 420.00, '2025-07-21'::date, '2025-07-24'::date, 'Recebido', 571.77, 'mensal'),
  ('Marco Pintucci', 'marco.pintucci@gmail.com', 16, 16, 24, 560.00, 420.00, '2025-08-21'::date, '2025-10-01'::date, 'Recebido', 578.99, 'mensal'),
  ('Marco Pintucci', 'marco.pintucci@gmail.com', 17, 17, 24, 560.00, 420.00, '2025-09-22'::date, '2025-10-01'::date, 'Recebido', 572.91, 'mensal'),
  ('Marco Pintucci', 'marco.pintucci@gmail.com', 18, 18, 24, 392.00, 392.00, '2025-10-01'::date, '2025-10-01'::date, 'Recebido', 392.00, 'mensal'),
  ('Maria Da Conceicao Veloso', 'conceicaoveloso15@gmail.com', 1, 1, 8, 240.00, 228.00, '2024-06-10'::date, '2024-06-07'::date, 'Recebido', 228.00, 'mensal'),
  ('Maria Da Conceicao Veloso', 'conceicaoveloso15@gmail.com', 2, 2, 8, 240.00, 228.00, '2024-07-08'::date, '2024-06-24'::date, 'Recebido', 228.00, 'mensal'),
  ('Maria Da Conceicao Veloso', 'conceicaoveloso15@gmail.com', 3, 3, 8, 240.00, 228.00, '2024-08-08'::date, '2024-07-22'::date, 'Recebido', 228.00, 'mensal'),
  ('Maria Da Conceicao Veloso', 'conceicaoveloso15@gmail.com', 4, 4, 8, 240.00, 228.00, '2024-09-09'::date, '2024-07-22'::date, 'Recebido', 228.00, 'mensal'),
  ('Maria Da Conceicao Veloso', 'conceicaoveloso15@gmail.com', 5, 5, 8, 240.00, 228.00, '2024-10-08'::date, '2024-10-06'::date, 'Recebido', 228.00, 'mensal'),
  ('Maria Da Conceicao Veloso', 'conceicaoveloso15@gmail.com', 6, 6, 8, 240.00, 228.00, '2024-11-08'::date, '2024-11-01'::date, 'Recebido', 228.00, 'mensal'),
  ('Maria Da Conceicao Veloso', 'conceicaoveloso15@gmail.com', 7, 7, 8, 240.00, 228.00, '2024-12-09'::date, '2024-12-03'::date, 'Recebido', 228.00, 'mensal'),
  ('Maria Da Conceicao Veloso', 'conceicaoveloso15@gmail.com', 8, 8, 8, 240.00, 228.00, '2025-01-08'::date, '2024-12-22'::date, 'Recebido', 228.00, 'mensal'),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 1, 1, 20, 538.96, 431.17, '2024-06-26'::date, '2024-06-20'::date, 'Recebido', 431.17, 'mensal'),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 2, 2, 20, 538.96, 431.17, '2024-08-16'::date, '2024-08-16'::date, 'Recebido', 431.17, 'mensal'),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 3, 3, 20, 538.96, 431.17, '2024-08-26'::date, '2024-07-23'::date, 'Recebido', 431.17, 'mensal'),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 4, 4, 20, 538.96, 431.17, '2024-09-26'::date, '2024-09-09'::date, 'Recebido', 431.17, 'mensal'),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 5, 5, 20, 538.96, 431.17, '2024-10-28'::date, '2024-10-17'::date, 'Recebido', 431.17, 'mensal'),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 6, 6, 20, 538.96, 431.17, '2024-11-26'::date, '2024-11-21'::date, 'Recebido', 431.17, 'mensal'),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 7, 7, 20, 538.96, 431.17, '2024-12-26'::date, '2024-12-23'::date, 'Recebido', 431.17, 'mensal'),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 8, 8, 20, 538.96, 431.17, '2025-01-27'::date, '2025-01-27'::date, 'Recebido', 431.17, 'mensal'),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 9, 9, 20, 538.96, 431.17, '2025-03-26'::date, '2025-03-25'::date, 'Recebido', 431.17, 'mensal'),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 10, 10, 20, 538.96, 431.17, '2025-03-26'::date, '2025-02-26'::date, 'Recebido', 431.17, 'mensal'),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 11, 11, 20, 538.96, 431.17, '2025-05-26'::date, '2025-05-23'::date, 'Recebido', 431.17, 'mensal'),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 12, 12, 20, 538.96, 431.17, '2025-05-26'::date, '2025-04-23'::date, 'Recebido', 431.17, 'mensal'),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 13, 13, 20, 538.96, 431.17, '2025-06-26'::date, '2025-06-24'::date, 'Recebido', 431.17, 'mensal'),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 14, 14, 20, 538.96, 431.17, '2025-07-28'::date, '2025-07-24'::date, 'Recebido', 431.17, 'mensal'),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 15, 15, 20, 442.13, 442.13, '2025-08-27'::date, '2025-08-27'::date, 'Recebido', 442.13, 'mensal'),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 16, 16, 20, 538.96, 431.17, '2025-09-26'::date, '2025-09-22'::date, 'Recebido', 431.17, 'mensal'),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 17, 17, 20, 538.96, 431.17, '2025-10-27'::date, '2025-10-27'::date, 'Recebido', 431.17, 'mensal'),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 18, 18, 20, 538.96, 431.17, '2025-11-26'::date, '2025-11-25'::date, 'Recebido', 431.17, 'mensal'),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 19, 19, 20, 538.96, 431.17, '2025-12-26'::date, '2025-12-19'::date, 'Recebido', 431.17, 'mensal'),
  ('Marianne Basile Colugnati', 'mcolugnati@hotmail.com', 20, 20, 20, 538.96, 431.17, '2026-01-26'::date, '2026-01-22'::date, 'Recebido', 431.17, 'mensal'),
  ('Mary Augusto Da Silva', 'marydom01@gmail.com', 1, 1, 14, 411.69, 329.35, '2024-06-20'::date, '2024-06-18'::date, 'Recebido', 329.35, 'mensal'),
  ('Mary Augusto Da Silva', 'marydom01@gmail.com', 2, 2, 14, 411.69, 329.35, '2024-07-22'::date, '2024-07-19'::date, 'Recebido', 329.35, 'mensal'),
  ('Mary Augusto Da Silva', 'marydom01@gmail.com', 3, 3, 14, 411.69, 329.35, '2024-08-20'::date, '2024-08-06'::date, 'Recebido', 329.35, 'mensal'),
  ('Mirian Luciana Piedade Da Cruz', 'mirianlpcruz@hotmail.com', 1, 1, 7, 344.44, 327.22, '2024-06-10'::date, '2024-06-07'::date, 'Recebido', 327.22, 'mensal'),
  ('Mirian Luciana Piedade Da Cruz', 'mirianlpcruz@hotmail.com', 2, 2, 7, 344.44, 327.22, '2024-07-08'::date, '2024-07-08'::date, 'Recebido', 327.22, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 1, 1, 21, 89.00, 89.00, '2024-06-20'::date, '2024-06-21'::date, 'Recebido', 89.00, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 2, 2, 21, 89.00, 89.00, '2024-07-22'::date, '2024-07-22'::date, 'Recebido', 89.00, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 3, 3, 21, 89.00, 89.00, '2024-08-20'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 4, 4, 21, 89.00, 89.00, '2024-09-20'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 5, 5, 21, 89.00, 89.00, '2024-10-21'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 6, 6, 21, 89.00, 89.00, '2024-11-21'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 7, 7, 21, 89.00, 89.00, '2024-12-20'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 8, 8, 21, 89.00, 89.00, '2025-01-20'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 9, 9, 21, 89.00, 89.00, '2025-02-20'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 10, 10, 21, 89.00, 89.00, '2025-03-20'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 11, 11, 21, 89.00, 89.00, '2025-04-22'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 12, 12, 21, 89.00, 89.00, '2025-05-20'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 13, 13, 21, 89.00, 89.00, '2025-06-20'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 14, 14, 21, 89.00, 89.00, '2025-07-21'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 15, 15, 21, 89.00, 89.00, '2025-08-20'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 16, 16, 21, 89.00, 89.00, '2025-09-22'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 17, 17, 21, 89.00, 89.00, '2025-10-20'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 18, 18, 21, 89.00, 89.00, '2025-11-20'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 19, 19, 21, 89.00, 89.00, '2025-12-22'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 20, 20, 21, 89.00, 89.00, '2026-01-20'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Nathalia Lopes', 'lopesnathaliamkt@gmail.com', 21, 21, 21, 89.00, 89.00, '2026-02-20'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Nívea Alves Serrano', 'niveaserrano87@gmail.com', 1, 1, 5, 400.00, 320.00, '2024-06-10'::date, '2024-06-06'::date, 'Recebido', 320.00, 'mensal'),
  ('Nívea Alves Serrano', 'niveaserrano87@gmail.com', 2, 2, 5, 400.00, 320.00, '2024-07-08'::date, '2024-07-05'::date, 'Recebido', 320.00, 'mensal'),
  ('Nívea Alves Serrano', 'niveaserrano87@gmail.com', 3, 3, 5, 400.00, 320.00, '2024-08-08'::date, '2024-08-06'::date, 'Recebido', 320.00, 'mensal'),
  ('Nívea Alves Serrano', 'niveaserrano87@gmail.com', 4, 4, 5, 400.00, 320.00, '2024-09-09'::date, '2024-09-05'::date, 'Recebido', 320.00, 'mensal'),
  ('Nívea Alves Serrano', 'niveaserrano87@gmail.com', 5, 5, 5, 400.00, 320.00, '2024-10-08'::date, '2024-10-04'::date, 'Recebido', 320.00, 'mensal'),
  ('Priscila Franco Saraiva Monteiro', 'priscilafsmonteiro@gmail.com', 1, 1, 7, 387.00, 367.65, '2024-06-20'::date, '2024-06-12'::date, 'Recebido', 367.65, 'mensal'),
  ('Priscila Franco Saraiva Monteiro', 'priscilafsmonteiro@gmail.com', 2, 2, 7, 387.00, 367.65, '2024-07-22'::date, '2024-06-27'::date, 'Recebido', 367.65, 'mensal'),
  ('Priscila Franco Saraiva Monteiro', 'priscilafsmonteiro@gmail.com', 3, 3, 7, 387.00, 367.65, '2024-08-20'::date, '2024-08-07'::date, 'Recebido', 367.65, 'mensal'),
  ('Priscila Franco Saraiva Monteiro', 'priscilafsmonteiro@gmail.com', 4, 4, 7, 387.00, 367.65, '2024-09-20'::date, '2024-09-04'::date, 'Recebido', 367.65, 'mensal'),
  ('Priscila Franco Saraiva Monteiro', 'priscilafsmonteiro@gmail.com', 5, 5, 7, 387.00, 348.30, '2024-10-21'::date, '2024-09-05'::date, 'Recebido', 348.30, 'mensal'),
  ('Priscila Franco Saraiva Monteiro', 'priscilafsmonteiro@gmail.com', 6, 6, 7, 387.00, 348.30, '2024-11-21'::date, '2024-09-05'::date, 'Recebido', 348.30, 'mensal'),
  ('Priscila Franco Saraiva Monteiro', 'priscilafsmonteiro@gmail.com', 7, 7, 7, 387.00, 348.30, '2024-12-20'::date, '2024-09-05'::date, 'Recebido', 348.30, 'mensal'),
  ('ROBERCI FONSECA DA SILVA', 'roberci.fonseca@gmail.com', 0, 1, 1, 132.00, 132.00, '2024-05-21'::date, '2024-05-21'::date, 'Recebido', 132.00, 'taxa'),
  ('ROBERCI FONSECA DA SILVA', 'roberci.fonseca@gmail.com', 1, 1, 11, 485.00, 460.75, '2024-07-08'::date, '2024-07-09'::date, 'Recebido', 494.86, 'mensal'),
  ('ROBERCI FONSECA DA SILVA', 'roberci.fonseca@gmail.com', 2, 2, 11, 485.00, 460.75, '2024-08-08'::date, '2024-08-08'::date, 'Recebido', 460.75, 'mensal'),
  ('ROBERCI FONSECA DA SILVA', 'roberci.fonseca@gmail.com', 3, 3, 11, 485.00, 460.75, '2024-09-09'::date, '2024-09-09'::date, 'Recebido', 460.75, 'mensal'),
  ('ROBERCI FONSECA DA SILVA', 'roberci.fonseca@gmail.com', 4, 4, 11, 485.00, 460.75, '2024-10-08'::date, '2024-10-14'::date, 'Recebido', 495.66, 'mensal'),
  ('ROBERCI FONSECA DA SILVA', 'roberci.fonseca@gmail.com', 5, 5, 11, 485.00, 460.75, '2024-11-08'::date, '2024-11-08'::date, 'Recebido', 460.75, 'mensal'),
  ('ROBERCI FONSECA DA SILVA', 'roberci.fonseca@gmail.com', 6, 6, 11, 485.00, 460.75, '2024-12-09'::date, '2024-12-09'::date, 'Recebido', 460.75, 'mensal'),
  ('ROBERCI FONSECA DA SILVA', 'roberci.fonseca@gmail.com', 7, 7, 11, 485.00, 460.75, '2025-01-08'::date, '2025-01-08'::date, 'Recebido', 460.75, 'mensal'),
  ('ROBERCI FONSECA DA SILVA', 'roberci.fonseca@gmail.com', 8, 8, 11, 485.00, 460.75, '2025-02-10'::date, '2025-02-10'::date, 'Recebido', 460.75, 'mensal'),
  ('ROBERCI FONSECA DA SILVA', 'roberci.fonseca@gmail.com', 9, 9, 11, 485.00, 460.75, '2025-03-10'::date, '2025-03-10'::date, 'Recebido', 460.75, 'mensal'),
  ('ROBERCI FONSECA DA SILVA', 'roberci.fonseca@gmail.com', 10, 10, 11, 485.00, 460.75, '2025-04-08'::date, '2025-04-08'::date, 'Recebido', 460.75, 'mensal'),
  ('ROBERCI FONSECA DA SILVA', 'roberci.fonseca@gmail.com', 11, 11, 11, 485.00, 460.75, '2025-05-08'::date, '2025-05-08'::date, 'Recebido', 460.75, 'mensal'),
  ('RODRIGO ALVES SIMÕES', 'simoes.a.rodrigo@gmail.com', 1, 1, 11, 431.58, 431.58, '2024-06-10'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RODRIGO ALVES SIMÕES', 'simoes.a.rodrigo@gmail.com', 2, 2, 11, 431.58, 431.58, '2024-07-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RODRIGO ALVES SIMÕES', 'simoes.a.rodrigo@gmail.com', 3, 3, 11, 431.58, 431.58, '2024-08-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RODRIGO ALVES SIMÕES', 'simoes.a.rodrigo@gmail.com', 4, 4, 11, 431.58, 431.58, '2024-09-09'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RODRIGO ALVES SIMÕES', 'simoes.a.rodrigo@gmail.com', 5, 5, 11, 431.58, 431.58, '2024-10-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RODRIGO ALVES SIMÕES', 'simoes.a.rodrigo@gmail.com', 6, 6, 11, 431.58, 431.58, '2024-11-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RODRIGO ALVES SIMÕES', 'simoes.a.rodrigo@gmail.com', 7, 7, 11, 431.58, 431.58, '2024-12-09'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RODRIGO ALVES SIMÕES', 'simoes.a.rodrigo@gmail.com', 8, 8, 11, 431.58, 431.58, '2025-01-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RODRIGO ALVES SIMÕES', 'simoes.a.rodrigo@gmail.com', 9, 9, 11, 431.58, 431.58, '2025-02-10'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RODRIGO ALVES SIMÕES', 'simoes.a.rodrigo@gmail.com', 10, 10, 11, 431.58, 431.58, '2025-03-10'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('RODRIGO ALVES SIMÕES', 'simoes.a.rodrigo@gmail.com', 11, 11, 11, 431.58, 431.58, '2025-04-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Rafaela Cassa Misaca', 'rafaelacassa21@gmail.com', 1, 1, 14, 436.37, 349.10, '2024-06-10'::date, '2024-05-29'::date, 'Recebido', 349.10, 'mensal'),
  ('Rafaela Cassa Misaca', 'rafaelacassa21@gmail.com', 2, 2, 14, 436.37, 349.10, '2024-07-08'::date, '2024-06-27'::date, 'Recebido', 349.10, 'mensal'),
  ('Rafaela Cassa Misaca', 'rafaelacassa21@gmail.com', 3, 3, 14, 436.37, 349.10, '2024-08-08'::date, '2024-08-05'::date, 'Recebido', 349.10, 'mensal'),
  ('Rafaela Cassa Misaca', 'rafaelacassa21@gmail.com', 4, 4, 14, 436.37, 349.10, '2024-09-09'::date, '2024-08-28'::date, 'Recebido', 349.10, 'mensal'),
  ('Rafaela Cassa Misaca', 'rafaelacassa21@gmail.com', 5, 5, 14, 436.37, 349.10, '2024-10-08'::date, '2024-10-07'::date, 'Recebido', 349.10, 'mensal'),
  ('Rafaela Cassa Misaca', 'rafaelacassa21@gmail.com', 6, 6, 14, 436.37, 349.10, '2024-11-08'::date, '2024-11-08'::date, 'Recebido', 349.10, 'mensal'),
  ('Rafaela Cassa Misaca', 'rafaelacassa21@gmail.com', 7, 7, 14, 436.37, 349.10, '2024-12-09'::date, '2024-12-07'::date, 'Recebido', 349.10, 'mensal'),
  ('Rafaela Cassa Misaca', 'rafaelacassa21@gmail.com', 8, 8, 14, 436.37, 349.10, '2025-01-08'::date, '2025-01-07'::date, 'Recebido', 349.10, 'mensal'),
  ('Rafaela Cassa Misaca', 'rafaelacassa21@gmail.com', 9, 9, 14, 436.37, 349.10, '2025-02-10'::date, '2025-02-04'::date, 'Recebido', 349.10, 'mensal'),
  ('Rafaela Cassa Misaca', 'rafaelacassa21@gmail.com', 10, 10, 14, 436.37, 349.10, '2025-03-10'::date, '2025-03-06'::date, 'Recebido', 349.10, 'mensal'),
  ('Rafaela Cassa Misaca', 'rafaelacassa21@gmail.com', 11, 11, 14, 436.37, 349.10, '2025-04-08'::date, '2025-04-07'::date, 'Recebido', 349.10, 'mensal'),
  ('Rafaela Cassa Misaca', 'rafaelacassa21@gmail.com', 12, 12, 14, 436.37, 349.10, '2025-05-08'::date, '2025-05-08'::date, 'Recebido', 349.10, 'mensal'),
  ('Rafaela Cassa Misaca', 'rafaelacassa21@gmail.com', 13, 13, 14, 436.37, 349.10, '2025-06-09'::date, '2025-06-09'::date, 'Recebido', 349.10, 'mensal'),
  ('Rafaela Cassa Misaca', 'rafaelacassa21@gmail.com', 14, 14, 14, 436.37, 349.10, '2025-07-08'::date, '2025-07-06'::date, 'Recebido', 349.10, 'mensal'),
  ('Renata Da Silva Santos', 'renatakyin@gmail.com', 1, 1, 5, 400.00, 320.00, '2024-06-10'::date, '2024-06-20'::date, 'Recebido', 320.00, 'mensal'),
  ('Renata Da Silva Santos', 'renatakyin@gmail.com', 2, 2, 5, 400.00, 320.00, '2024-07-08'::date, '2024-07-08'::date, 'Recebido', 320.00, 'mensal'),
  ('Renata Da Silva Santos', 'renatakyin@gmail.com', 3, 3, 5, 400.00, 320.00, '2024-08-08'::date, '2024-08-07'::date, 'Recebido', 320.00, 'mensal'),
  ('Renata Da Silva Santos', 'renatakyin@gmail.com', 4, 4, 5, 400.00, 320.00, '2024-09-09'::date, '2024-09-01'::date, 'Recebido', 320.00, 'mensal'),
  ('Renata Da Silva Santos', 'renatakyin@gmail.com', 5, 5, 5, 400.00, 320.00, '2024-10-08'::date, '2024-10-04'::date, 'Recebido', 320.00, 'mensal'),
  ('Rosana Cristina Francisco Fiedler', 'lrosanacristina@gmail.com', 1, 1, 9, 345.00, 310.50, '2024-06-17'::date, '2024-06-12'::date, 'Recebido', 310.50, 'mensal'),
  ('Rosana Cristina Francisco Fiedler', 'lrosanacristina@gmail.com', 2, 2, 9, 345.00, 310.50, '2024-07-15'::date, '2024-07-16'::date, 'Recebido', 352.01, 'mensal'),
  ('Rosana Cristina Francisco Fiedler', 'lrosanacristina@gmail.com', 3, 3, 9, 345.00, 310.50, '2024-08-15'::date, '2024-08-14'::date, 'Recebido', 310.50, 'mensal'),
  ('Rosana Cristina Francisco Fiedler', 'lrosanacristina@gmail.com', 4, 4, 9, 345.00, 310.50, '2024-09-16'::date, '2024-09-16'::date, 'Recebido', 310.50, 'mensal'),
  ('Rosana Cristina Francisco Fiedler', 'lrosanacristina@gmail.com', 5, 5, 9, 345.00, 310.50, '2024-10-15'::date, '2024-10-15'::date, 'Recebido', 310.50, 'mensal'),
  ('Rosana Cristina Francisco Fiedler', 'lrosanacristina@gmail.com', 6, 6, 9, 345.00, 310.50, '2024-11-18'::date, '2024-11-28'::date, 'Recebido', 353.00, 'mensal'),
  ('Rosana Maria Da Silva Vieira', 'rosana.rosa.ana@hotmail.com', 1, 1, 13, 436.37, 327.28, '2024-07-08'::date, '2024-06-03'::date, 'Recebido', 327.28, 'mensal'),
  ('Rosana Maria Da Silva Vieira', 'rosana.rosa.ana@hotmail.com', 2, 2, 13, 436.37, 327.28, '2024-08-08'::date, '2024-06-27'::date, 'Recebido', 327.28, 'mensal'),
  ('Rosana Maria Da Silva Vieira', 'rosana.rosa.ana@hotmail.com', 3, 3, 13, 436.37, 327.28, '2024-09-09'::date, '2024-07-25'::date, 'Recebido', 327.28, 'mensal'),
  ('Rosana Maria Da Silva Vieira', 'rosana.rosa.ana@hotmail.com', 4, 4, 13, 436.37, 327.28, '2024-10-08'::date, '2024-08-23'::date, 'Recebido', 327.28, 'mensal'),
  ('Rosana Maria Da Silva Vieira', 'rosana.rosa.ana@hotmail.com', 5, 5, 13, 436.37, 327.28, '2024-11-08'::date, '2024-09-23'::date, 'Recebido', 327.28, 'mensal'),
  ('Rosana Maria Da Silva Vieira', 'rosana.rosa.ana@hotmail.com', 6, 6, 13, 436.37, 327.28, '2024-12-09'::date, '2024-10-23'::date, 'Recebido', 327.28, 'mensal'),
  ('Rosana Maria Da Silva Vieira', 'rosana.rosa.ana@hotmail.com', 7, 7, 13, 436.37, 327.28, '2025-01-08'::date, '2024-11-23'::date, 'Recebido', 327.28, 'mensal'),
  ('Rosana Maria Da Silva Vieira', 'rosana.rosa.ana@hotmail.com', 8, 8, 13, 436.37, 327.28, '2025-02-10'::date, '2025-01-24'::date, 'Recebido', 327.28, 'mensal'),
  ('Rosana Maria Da Silva Vieira', 'rosana.rosa.ana@hotmail.com', 9, 9, 13, 436.37, 327.28, '2025-03-10'::date, '2025-02-24'::date, 'Recebido', 327.28, 'mensal'),
  ('Rosana Maria Da Silva Vieira', 'rosana.rosa.ana@hotmail.com', 10, 10, 13, 436.37, 327.28, '2025-04-08'::date, '2025-03-24'::date, 'Recebido', 327.28, 'mensal'),
  ('Rosana Maria Da Silva Vieira', 'rosana.rosa.ana@hotmail.com', 11, 11, 13, 436.37, 327.28, '2025-05-08'::date, '2025-04-22'::date, 'Recebido', 327.28, 'mensal'),
  ('Rosana Maria Da Silva Vieira', 'rosana.rosa.ana@hotmail.com', 12, 12, 13, 436.37, 327.28, '2025-06-09'::date, '2025-05-19'::date, 'Recebido', 327.28, 'mensal'),
  ('Rosana Maria Da Silva Vieira', 'rosana.rosa.ana@hotmail.com', 13, 13, 13, 436.37, 327.28, '2025-07-08'::date, '2025-06-06'::date, 'Recebido', 327.28, 'mensal'),
  ('Roseane Alcantara Da Mota', 'rosezozimota@gmail.com', 1, 1, 16, 549.35, 387.02, '2024-06-10'::date, '2024-05-29'::date, 'Recebido', 387.02, 'mensal'),
  ('Roseane Alcantara Da Mota', 'rosezozimota@gmail.com', 2, 2, 16, 549.35, 387.02, '2024-07-08'::date, '2024-06-29'::date, 'Recebido', 387.02, 'mensal'),
  ('Roseane Alcantara Da Mota', 'rosezozimota@gmail.com', 3, 3, 16, 549.35, 387.02, '2024-08-08'::date, '2024-07-30'::date, 'Recebido', 387.02, 'mensal'),
  ('Rosemeire Dos Santos Aleixo', 'rosealeixo@yahoo.com.br', 1, 1, 5, 190.00, 180.50, '2024-06-10'::date, '2024-06-04'::date, 'Recebido', 180.50, 'mensal'),
  ('Rosemeire Dos Santos Aleixo', 'rosealeixo@yahoo.com.br', 2, 2, 5, 190.00, 180.50, '2024-07-08'::date, '2024-07-06'::date, 'Recebido', 180.50, 'mensal'),
  ('Rosemeire Dos Santos Aleixo', 'rosealeixo@yahoo.com.br', 3, 3, 5, 190.00, 180.50, '2024-08-08'::date, '2024-08-07'::date, 'Recebido', 180.50, 'mensal'),
  ('Rosemeire Dos Santos Aleixo', 'rosealeixo@yahoo.com.br', 4, 4, 5, 190.00, 180.50, '2024-09-09'::date, '2024-09-07'::date, 'Recebido', 180.50, 'mensal'),
  ('Rosemeire Dos Santos Aleixo', 'rosealeixo@yahoo.com.br', 5, 5, 5, 190.00, 180.50, '2024-10-08'::date, '2024-10-04'::date, 'Recebido', 180.50, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 1, 1, 23, 568.83, 398.18, '2024-06-25'::date, '2024-06-25'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 2, 2, 23, 568.83, 398.18, '2024-07-25'::date, '2024-07-25'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 3, 3, 23, 568.83, 398.18, '2024-08-26'::date, '2024-08-26'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 4, 4, 23, 568.83, 398.18, '2024-09-25'::date, '2024-09-25'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 5, 5, 23, 568.83, 398.18, '2024-10-25'::date, '2024-10-25'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 6, 6, 23, 568.83, 398.18, '2024-11-25'::date, '2024-11-25'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 7, 7, 23, 568.83, 398.18, '2024-12-26'::date, '2024-12-26'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 8, 8, 23, 568.83, 398.18, '2025-01-27'::date, '2025-01-27'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 9, 9, 23, 568.83, 398.18, '2025-02-25'::date, '2025-02-25'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 10, 10, 23, 568.83, 398.18, '2025-03-25'::date, '2025-03-25'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 11, 11, 23, 568.83, 398.18, '2025-04-25'::date, '2025-04-25'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 12, 12, 23, 568.83, 398.18, '2025-05-26'::date, '2025-05-24'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 13, 13, 23, 568.83, 398.18, '2025-06-26'::date, '2025-06-26'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 14, 14, 23, 568.83, 398.18, '2025-07-25'::date, '2025-07-25'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 15, 15, 23, 568.83, 398.18, '2025-08-25'::date, '2025-08-25'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 16, 16, 23, 568.83, 398.18, '2025-09-25'::date, '2025-09-25'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 17, 17, 23, 568.83, 398.18, '2025-10-27'::date, '2025-10-27'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 18, 18, 23, 568.83, 398.18, '2025-11-25'::date, '2025-11-25'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 19, 19, 23, 568.83, 398.18, '2025-12-29'::date, '2025-12-29'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 20, 20, 23, 568.83, 398.18, '2026-01-26'::date, '2026-01-26'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 21, 21, 23, 568.83, 398.18, '2026-02-25'::date, '2026-02-25'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 22, 22, 23, 568.83, 398.18, '2026-03-25'::date, '2026-03-25'::date, 'Recebido', 398.18, 'mensal'),
  ('Rosimeire Maria da Silva Siqueira', 'meire.estetica@hotmail.com', 23, 23, 23, 568.83, 398.18, '2026-04-27'::date, '2026-04-27'::date, 'Recebido', 398.18, 'mensal'),
  ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com', 0, 1, 1, 132.00, 132.00, '2024-05-20'::date, '2024-05-20'::date, 'Recebido', 132.00, 'taxa'),
  ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com', 1, 1, 18, 316.67, 300.84, '2024-08-26'::date, '2024-08-10'::date, 'Recebido', 300.84, 'mensal'),
  ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com', 2, 2, 18, 316.67, 300.84, '2024-09-09'::date, '2024-08-30'::date, 'Recebido', 300.84, 'mensal'),
  ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com', 3, 3, 18, 316.67, 300.84, '2024-10-08'::date, '2024-09-27'::date, 'Recebido', 300.84, 'mensal'),
  ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com', 4, 4, 18, 316.67, 300.84, '2024-11-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com', 5, 5, 18, 316.67, 300.84, '2024-12-09'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com', 6, 6, 18, 316.67, 300.84, '2025-01-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com', 7, 7, 18, 316.67, 300.84, '2025-02-10'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com', 8, 8, 18, 316.67, 300.84, '2025-03-10'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com', 9, 9, 18, 316.67, 300.84, '2025-04-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com', 10, 10, 18, 316.67, 300.84, '2025-05-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com', 11, 11, 18, 316.67, 300.84, '2025-06-09'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com', 12, 12, 18, 316.67, 300.84, '2025-07-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com', 13, 13, 18, 316.67, 300.84, '2025-08-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com', 14, 14, 18, 316.67, 300.84, '2025-09-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com', 15, 15, 18, 316.67, 300.84, '2025-10-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com', 16, 16, 18, 316.67, 300.84, '2025-11-10'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com', 17, 17, 18, 316.67, 300.84, '2025-12-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('STEFANI KEANE SANTANA MALDONADO', 'skeanemaldonado@gmail.com', 18, 18, 18, 316.67, 300.84, '2026-01-08'::date, NULL, 'Inadimplente', 0.00, 'mensal'),
  ('Samuel Segundo Chong Rivera', 'reflexologiapodal135@gmail.com', 1, 1, 14, 519.48, 415.01, '2024-06-20'::date, '2024-06-07'::date, 'Recebido', 415.01, 'mensal'),
  ('Samuel Segundo Chong Rivera', 'reflexologiapodal135@gmail.com', 2, 2, 14, 519.48, 415.01, '2024-07-22'::date, '2024-07-10'::date, 'Recebido', 415.01, 'mensal'),
  ('Samuel Segundo Chong Rivera', 'reflexologiapodal135@gmail.com', 3, 3, 14, 519.48, 415.01, '2024-08-20'::date, '2024-08-06'::date, 'Recebido', 415.01, 'mensal'),
  ('Samuel Segundo Chong Rivera', 'reflexologiapodal135@gmail.com', 4, 4, 14, 519.48, 415.01, '2024-09-20'::date, '2024-09-11'::date, 'Recebido', 415.01, 'mensal'),
  ('Samuel Segundo Chong Rivera', 'reflexologiapodal135@gmail.com', 5, 5, 14, 519.48, 415.01, '2024-10-21'::date, '2024-10-14'::date, 'Recebido', 415.01, 'mensal'),
  ('Samuel Segundo Chong Rivera', 'reflexologiapodal135@gmail.com', 6, 6, 14, 519.48, 415.01, '2024-11-21'::date, '2024-11-18'::date, 'Recebido', 415.01, 'mensal'),
  ('Samuel Segundo Chong Rivera', 'reflexologiapodal135@gmail.com', 7, 7, 14, 519.48, 415.01, '2024-12-20'::date, '2024-12-11'::date, 'Recebido', 415.01, 'mensal'),
  ('Samuel Segundo Chong Rivera', 'reflexologiapodal135@gmail.com', 8, 8, 14, 519.48, 415.01, '2025-01-20'::date, '2025-01-07'::date, 'Recebido', 415.01, 'mensal'),
  ('Samuel Segundo Chong Rivera', 'reflexologiapodal135@gmail.com', 9, 9, 14, 519.48, 415.01, '2025-02-20'::date, '2025-02-15'::date, 'Recebido', 415.01, 'mensal'),
  ('Samuel Segundo Chong Rivera', 'reflexologiapodal135@gmail.com', 10, 10, 14, 519.48, 415.01, '2025-03-20'::date, '2025-03-11'::date, 'Recebido', 415.01, 'mensal'),
  ('Samuel Segundo Chong Rivera', 'reflexologiapodal135@gmail.com', 11, 11, 14, 519.48, 415.01, '2025-04-22'::date, '2025-03-23'::date, 'Recebido', 415.01, 'mensal'),
  ('Samuel Segundo Chong Rivera', 'reflexologiapodal135@gmail.com', 12, 12, 14, 519.48, 415.01, '2025-05-20'::date, '2025-04-23'::date, 'Recebido', 415.01, 'mensal'),
  ('Samuel Segundo Chong Rivera', 'reflexologiapodal135@gmail.com', 13, 13, 14, 519.48, 415.01, '2025-06-20'::date, '2025-05-23'::date, 'Recebido', 415.01, 'mensal'),
  ('Samuel Segundo Chong Rivera', 'reflexologiapodal135@gmail.com', 14, 14, 14, 519.48, 415.01, '2025-07-21'::date, '2025-06-23'::date, 'Recebido', 415.01, 'mensal'),
  ('Sara Neri De Oliveira', 'saara.neri@gmail.com', 2, 2, 10, 387.00, 212.85, '2024-07-22'::date, '2024-07-18'::date, 'Recebido', 212.85, 'mensal'),
  ('Sara Neri De Oliveira', 'saara.neri@gmail.com', 3, 3, 10, 387.00, 212.85, '2024-08-20'::date, '2024-08-20'::date, 'Recebido', 212.85, 'mensal'),
  ('Sara Neri De Oliveira', 'saara.neri@gmail.com', 4, 4, 10, 387.00, 212.85, '2024-09-20'::date, '2024-09-11'::date, 'Recebido', 212.85, 'mensal'),
  ('Sara Neri De Oliveira', 'saara.neri@gmail.com', 5, 5, 10, 387.00, 212.85, '2024-10-21'::date, '2024-10-17'::date, 'Recebido', 212.85, 'mensal'),
  ('Sara Neri De Oliveira', 'saara.neri@gmail.com', 6, 6, 10, 387.00, 212.85, '2024-11-21'::date, '2024-11-20'::date, 'Recebido', 212.85, 'mensal'),
  ('Sara Neri De Oliveira', 'saara.neri@gmail.com', 7, 7, 10, 221.50, 221.50, '2024-12-27'::date, '2024-12-27'::date, 'Recebido', 221.50, 'mensal'),
  ('Sara Neri De Oliveira', 'saara.neri@gmail.com', 8, 8, 10, 387.00, 212.85, '2025-01-20'::date, '2025-01-09'::date, 'Recebido', 212.85, 'mensal'),
  ('Sara Neri De Oliveira', 'saara.neri@gmail.com', 9, 9, 10, 387.00, 212.85, '2025-02-20'::date, '2025-02-20'::date, 'Recebido', 212.85, 'mensal'),
  ('Sara Neri De Oliveira', 'saara.neri@gmail.com', 10, 10, 10, 387.00, 212.85, '2025-03-21'::date, '2025-03-21'::date, 'Recebido', 212.85, 'mensal'),
  ('Silvana De Paiva Dias', 'silvanapaivadias@gmail.com', 1, 1, 9, 139.00, 132.05, '2024-06-20'::date, '2024-06-21'::date, 'Recebido', 132.05, 'mensal'),
  ('Silvana De Paiva Dias', 'silvanapaivadias@gmail.com', 2, 2, 9, 139.00, 132.05, '2024-07-22'::date, '2024-07-23'::date, 'Recebido', 132.00, 'mensal'),
  ('Silvana De Paiva Dias', 'silvanapaivadias@gmail.com', 3, 3, 9, 139.00, 132.05, '2024-08-20'::date, '2024-08-20'::date, 'Recebido', 132.05, 'mensal'),
  ('Silvana De Paiva Dias', 'silvanapaivadias@gmail.com', 4, 4, 9, 139.00, 132.05, '2024-09-20'::date, '2024-09-20'::date, 'Recebido', 132.05, 'mensal'),
  ('Silvana De Paiva Dias', 'silvanapaivadias@gmail.com', 5, 5, 9, 139.00, 132.05, '2024-10-21'::date, '2024-10-21'::date, 'Recebido', 132.05, 'mensal'),
  ('Silvana De Paiva Dias', 'silvanapaivadias@gmail.com', 6, 6, 9, 139.00, 132.05, '2024-11-21'::date, '2024-11-22'::date, 'Recebido', 141.83, 'mensal'),
  ('Silvana De Paiva Dias', 'silvanapaivadias@gmail.com', 7, 7, 9, 139.00, 132.05, '2024-12-20'::date, '2024-12-20'::date, 'Recebido', 132.05, 'mensal'),
  ('Silvana De Paiva Dias', 'silvanapaivadias@gmail.com', 8, 8, 9, 139.00, 132.05, '2025-01-20'::date, '2025-01-20'::date, 'Recebido', 132.05, 'mensal'),
  ('Silvana De Paiva Dias', 'silvanapaivadias@gmail.com', 9, 9, 9, 139.00, 132.05, '2025-02-20'::date, '2025-02-20'::date, 'Recebido', 132.05, 'mensal'),
  ('Silvina Belen Persico Petrauskas', 'persicopetrauskasbr@gmail.com', 1, 1, 27, 353.25, 353.25, '2024-06-21'::date, '2024-06-05'::date, 'Recebido', 353.25, 'mensal'),
  ('Silvina Belen Persico Petrauskas', 'persicopetrauskasbr@gmail.com', 2, 2, 27, 353.25, 353.25, '2024-07-22'::date, '2024-07-29'::date, 'Recebido', 361.15, 'mensal'),
  ('Silvina Belen Persico Petrauskas', 'persicopetrauskasbr@gmail.com', 3, 3, 27, 353.25, 353.25, '2024-08-21'::date, '2024-09-13'::date, 'Recebido', 363.07, 'mensal'),
  ('Silvina Belen Persico Petrauskas', 'persicopetrauskasbr@gmail.com', 5, 5, 27, 353.25, 353.25, '2024-10-21'::date, '2024-11-02'::date, 'Recebido', 361.75, 'mensal'),
  ('Silvina Belen Persico Petrauskas', 'persicopetrauskasbr@gmail.com', 9, 9, 27, 353.25, 353.25, '2025-02-21'::date, '2025-02-25'::date, 'Recebido', 360.79, 'mensal'),
  ('Suevane Maria Da Silva De Assis', 'ctpgsusu@gmail.com', 1, 1, 8, 351.11, 316.00, '2024-06-10'::date, '2024-07-10'::date, 'Recebido', 361.73, 'mensal'),
  ('Suevane Maria Da Silva De Assis', 'ctpgsusu@gmail.com', 3, 3, 8, 351.11, 316.00, '2024-08-08'::date, '2024-08-10'::date, 'Recebido', 358.37, 'mensal'),
  ('Suevane Maria Da Silva De Assis', 'ctpgsusu@gmail.com', 4, 4, 8, 351.11, 316.00, '2024-09-09'::date, '2024-09-02'::date, 'Recebido', 316.00, 'mensal'),
  ('Suevane Maria Da Silva De Assis', 'ctpgsusu@gmail.com', 5, 5, 8, 351.11, 316.00, '2024-10-08'::date, '2024-09-25'::date, 'Recebido', 316.00, 'mensal'),
  ('Suevane Maria Da Silva De Assis', 'ctpgsusu@gmail.com', 6, 6, 8, 351.11, 316.00, '2024-11-08'::date, '2024-11-12'::date, 'Recebido', 358.61, 'mensal'),
  ('Suevane Maria Da Silva De Assis', 'ctpgsusu@gmail.com', 7, 7, 8, 351.11, 316.00, '2024-12-09'::date, '2025-01-28'::date, 'Recebido', 364.25, 'mensal'),
  ('Suevane Maria Da Silva De Assis', 'ctpgsusu@gmail.com', 8, 8, 8, 351.11, 316.00, '2025-01-28'::date, '2025-01-28'::date, 'Recebido', 337.97, 'mensal'),
  ('Tatiane De Luca Jeronymo', 'tatianedeluca.lemu@gmail.com', 1, 1, 14, 327.29, 261.83, '2024-06-10'::date, '2024-06-07'::date, 'Recebido', 261.83, 'mensal'),
  ('Tatiane De Luca Jeronymo', 'tatianedeluca.lemu@gmail.com', 2, 2, 14, 436.37, 349.10, '2024-07-08'::date, '2024-07-02'::date, 'Recebido', 349.10, 'mensal'),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 1, 1, 20, 480.52, 384.42, '2024-06-10'::date, '2024-06-06'::date, 'Recebido', 384.42, 'mensal'),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 2, 2, 20, 480.52, 384.42, '2024-07-08'::date, '2024-07-05'::date, 'Recebido', 184.42, 'mensal'),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 3, 3, 20, 480.52, 384.42, '2024-08-08'::date, '2024-08-01'::date, 'Recebido', 384.42, 'mensal'),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 4, 4, 20, 480.52, 384.42, '2024-09-09'::date, '2024-09-05'::date, 'Recebido', 384.42, 'mensal'),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 5, 5, 20, 480.52, 384.42, '2024-10-08'::date, '2024-10-04'::date, 'Recebido', 384.42, 'mensal'),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 6, 6, 20, 480.52, 384.42, '2024-11-08'::date, '2024-11-05'::date, 'Recebido', 384.42, 'mensal'),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 7, 7, 20, 480.52, 384.42, '2024-12-09'::date, '2024-12-05'::date, 'Recebido', 384.42, 'mensal'),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 8, 8, 20, 480.52, 384.42, '2025-01-08'::date, '2025-01-07'::date, 'Recebido', 384.42, 'mensal'),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 9, 9, 20, 480.52, 384.42, '2025-02-10'::date, '2025-02-07'::date, 'Recebido', 384.42, 'mensal'),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 10, 10, 20, 480.52, 384.42, '2025-03-10'::date, '2025-03-06'::date, 'Recebido', 384.42, 'mensal'),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 11, 11, 20, 480.52, 384.42, '2025-04-08'::date, '2025-04-08'::date, 'Recebido', 384.42, 'mensal'),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 12, 12, 20, 480.52, 384.42, '2025-05-08'::date, '2025-05-08'::date, 'Recebido', 384.42, 'mensal'),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 13, 13, 20, 480.52, 384.42, '2025-06-09'::date, '2025-06-07'::date, 'Recebido', 384.42, 'mensal'),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 14, 14, 20, 480.52, 384.42, '2025-07-08'::date, '2025-07-05'::date, 'Recebido', 384.42, 'mensal'),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 15, 15, 20, 480.52, 384.42, '2025-08-08'::date, '2025-08-07'::date, 'Recebido', 384.42, 'mensal'),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 16, 16, 20, 480.52, 384.42, '2025-09-08'::date, '2025-09-07'::date, 'Recebido', 384.42, 'mensal'),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 17, 17, 20, 480.52, 384.42, '2025-10-08'::date, '2025-10-06'::date, 'Recebido', 384.42, 'mensal'),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 18, 18, 20, 480.52, 384.42, '2025-11-10'::date, '2025-12-12'::date, 'Recebido', 495.25, 'mensal'),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 19, 19, 20, 480.52, 384.42, '2025-12-08'::date, '2025-12-08'::date, 'Recebido', 384.42, 'mensal'),
  ('Vanessa Suelen Poiano Arcas', 'poiano.vanessa@gmail.com', 20, 20, 20, 480.52, 384.42, '2026-01-08'::date, '2026-02-10'::date, 'Recebido', 495.41, 'mensal'),
  ('ZELIA GUIMARAES GOUVEIA', 'zeliaguimaraesgouveia@gmail.com', 1, 1, 12, 345.00, 327.75, '2024-06-20'::date, '2024-06-19'::date, 'Recebido', 327.75, 'mensal'),
  ('ZELIA GUIMARAES GOUVEIA', 'zeliaguimaraesgouveia@gmail.com', 2, 2, 12, 345.00, 327.75, '2024-07-22'::date, '2024-07-20'::date, 'Recebido', 327.75, 'mensal'),
  ('ZELIA GUIMARAES GOUVEIA', 'zeliaguimaraesgouveia@gmail.com', 3, 3, 12, 345.00, 327.75, '2024-08-20'::date, '2024-08-20'::date, 'Recebido', 327.75, 'mensal'),
  ('ZELIA GUIMARAES GOUVEIA', 'zeliaguimaraesgouveia@gmail.com', 4, 4, 12, 345.00, 327.75, '2024-09-25'::date, '2024-09-25'::date, 'Recebido', 327.75, 'mensal'),
  ('ZELIA GUIMARAES GOUVEIA', 'zeliaguimaraesgouveia@gmail.com', 5, 5, 12, 345.00, 327.75, '2024-10-25'::date, '2024-10-25'::date, 'Recebido', 327.75, 'mensal'),
  ('ZELIA GUIMARAES GOUVEIA', 'zeliaguimaraesgouveia@gmail.com', 6, 6, 12, 345.00, 327.75, '2024-11-25'::date, '2024-11-25'::date, 'Recebido', 327.75, 'mensal'),
  ('ZELIA GUIMARAES GOUVEIA', 'zeliaguimaraesgouveia@gmail.com', 7, 7, 12, 345.00, 327.75, '2024-12-26'::date, '2024-12-24'::date, 'Recebido', 327.75, 'mensal'),
  ('Zoá De Souza Nascimento', 'zoanascimento@hotmail.com', 1, 1, 5, 325.00, 308.75, '2024-06-10'::date, '2024-06-11'::date, 'Recebido', 308.75, 'mensal'),
  ('Zoá De Souza Nascimento', 'zoanascimento@hotmail.com', 2, 2, 5, 325.00, 308.75, '2024-07-10'::date, '2024-07-08'::date, 'Recebido', 308.75, 'mensal'),
  ('Zoá De Souza Nascimento', 'zoanascimento@hotmail.com', 3, 3, 5, 325.00, 308.75, '2024-08-08'::date, '2024-08-16'::date, 'Recebido', 332.38, 'mensal'),
  ('Zoá De Souza Nascimento', 'zoanascimento@hotmail.com', 4, 4, 5, 325.00, 308.75, '2024-09-09'::date, '2024-09-11'::date, 'Recebido', 331.72, 'mensal'),
  ('Zoá De Souza Nascimento', 'zoanascimento@hotmail.com', 5, 5, 5, 325.00, 308.75, '2024-10-08'::date, '2024-10-11'::date, 'Recebido', 331.83, 'mensal');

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
  'Migração ClipEscola Completa 15.06.2026 — parcela ' || p.parcela_planilha || '/' || p.plano_total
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
--   Aline Augusto Mendes Custodio | aline.mendes56@gmail.com: parcelas [1, 3] (plano até 5)
--   Sara Neri De Oliveira | saara.neri@gmail.com: parcelas [2, 3, 4, 5, 6, 7, 8, 9, 10] (plano até 10)
--   Silvina Belen Persico Petrauskas | persicopetrauskasbr@gmail.com: parcelas [1, 2, 3, 5, 9] (plano até 27)
--   Suevane Maria Da Silva De Assis | ctpgsusu@gmail.com: parcelas [1, 3, 4, 5, 6, 7, 8] (plano até 8)
-- Planos 1/N incompletos (só linhas da planilha foram importadas):
--   Aline Augusto Mendes Custodio: 2 linha(s) importadas de plano 1/5
--   Amanda De Oliveira Corrêa: 7 linha(s) importadas de plano 1/8
--   Ana Paula Rosa Da Silva: 5 linha(s) importadas de plano 1/22
--   DAISE ALMEIDA DE JESUS: 2 linha(s) importadas de plano 1/10
--   Elaine Salles Novo: 16 linha(s) importadas de plano 1/20
--   Francisca Barbosa De Araujo Pereira: 1 linha(s) importadas de plano 1/14
--   Janaina Aparecida De Farias: 11 linha(s) importadas de plano 1/20
--   Janice Pires: 1 linha(s) importadas de plano 1/21
--   Joveni Soares De Morais: 4 linha(s) importadas de plano 1/14
--   Kalyna Yuriko Tamura: 1 linha(s) importadas de plano 1/5
--   Luciane Hidemi Shokida: 1 linha(s) importadas de plano 1/14
--   MARINA DE JESUS GOULART: 9 linha(s) importadas de plano 1/24
--   Marco Pintucci: 18 linha(s) importadas de plano 1/24
--   Mary Augusto Da Silva: 3 linha(s) importadas de plano 1/14
--   Mirian Luciana Piedade Da Cruz: 2 linha(s) importadas de plano 1/7
--   Rosana Cristina Francisco Fiedler: 6 linha(s) importadas de plano 1/9
--   Roseane Alcantara Da Mota: 3 linha(s) importadas de plano 1/16
--   Sara Neri De Oliveira: 9 linha(s) importadas de plano 1/10
--   Silvina Belen Persico Petrauskas: 5 linha(s) importadas de plano 1/27
--   Suevane Maria Da Silva De Assis: 7 linha(s) importadas de plano 1/8
--   Tatiane De Luca Jeronymo: 2 linha(s) importadas de plano 1/14
--   ZELIA GUIMARAES GOUVEIA: 7 linha(s) importadas de plano 1/12
-- Duplicatas na planilha (mesma parcela em planos diferentes):
--   Joveni Soares De Morais: parcela 1: plano 1/3 substituído por 1/14
--   Joveni Soares De Morais: parcela 3: plano 1/3 substituído por 1/14
--     6 linhas na planilha -> 4 importadas
--   ROBERCI FONSECA DA SILVA: parcela 0: linha duplicada 1/1 ignorada
--     13 linhas na planilha -> 12 importadas