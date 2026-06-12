-- =============================================================================
-- PROVA (banco de questões): Ryodoraku
-- Disciplina: 11. Ryodoraku
-- Curso: Acupuntura - EAD
-- Tabela: exam_questions (Gestão → Provas → Banco de Questões)
-- =============================================================================
-- Como rodar:
--   1) Execute no SQL Editor do Supabase.
--   2) correct_answer: índice 0-based (A=0, B=1, C=2, D=3).
--   3) Reexecução: remove as questões desta prova (por enunciado) e reinsere.
--   4) Depois crie a prova por turma em Gestão → Provas.
-- =============================================================================

DO $$
DECLARE
  v_course_id UUID;
  v_disciplina_id UUID;
BEGIN
  SELECT id INTO v_course_id
  FROM public.courses
  WHERE lower(trim(name)) = lower(trim('Acupuntura - EAD'))
  LIMIT 1;

  IF v_course_id IS NULL THEN
    RAISE EXCEPTION 'Curso "Acupuntura - EAD" não encontrado.';
  END IF;

  SELECT id INTO v_disciplina_id
  FROM public.disciplinas
  WHERE lower(trim(name)) = lower(trim('11. Ryodoraku'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('11. Ryodoraku'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "11. Ryodoraku" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Quem desenvolveu a técnica Ryodoraku em 1950?',
    'O termo "Ryodoraku" pode ser traduzido como:',
    'O que representam os Pontos Reativos Eletro Permeáveis (PREP)?',
    'Durante a calibração do aparelho, a corrente deve ser ajustada para:',
    'Quantos pontos são medidos no protocolo clássico do Ryodoraku?',
    'Qual é a sequência correta para iniciar a medição?',
    'Qual é o tempo máximo recomendado para manter o eletrodo sobre cada ponto?',
    'Antes da avaliação, o paciente deve permanecer em repouso por:',
    'Como é obtida a linha média do gráfico Ryodoraku?',
    'A faixa de normalidade é traçada:',
    'Leituras acima da faixa de normalidade indicam predominância:',
    'Leituras abaixo da faixa de normalidade indicam predominância:',
    'Quando um meridiano apresenta leitura elevada, a conduta indicada é:',
    'Qual frequência é utilizada para tonificação?',
    'Qual fator pode aumentar artificialmente a eletropermeabilidade?',
    'Como as cicatrizes influenciam a medição?',
    'O ponto H1 corresponde a qual meridiano?',
    'O ponto F3 corresponde ao meridiano:',
    'Qual é o ponto de tonificação do meridiano H4 (Intestino Delgado)?',
    'Quanto tempo deve durar a passagem da microcorrente pela agulha durante a estimulação?'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Quem desenvolveu a técnica Ryodoraku em 1950?', ARRAY['Yoshio Nakatani', 'Tamba Yoshiyori', 'Meiji', 'Ishinpo']::TEXT[], 0, 'easy'),
  ('O termo "Ryodoraku" pode ser traduzido como:', ARRAY['Energia dos Meridianos', 'Linha de Diagnóstico', 'Boa Condutividade Elétrica', 'Sistema Nervoso Autônomo']::TEXT[], 2, 'easy'),
  ('O que representam os Pontos Reativos Eletro Permeáveis (PREP)?', ARRAY['Reflexos do sistema nervoso simpático entre vísceras e pele', 'Pontos de acúmulo de sangue', 'Pontos exclusivamente dolorosos', 'Cicatrizes energéticas']::TEXT[], 0, 'easy'),
  ('Durante a calibração do aparelho, a corrente deve ser ajustada para:', ARRAY['100 microampères', '150 microampères', '50 microampères', '200 microampères']::TEXT[], 3, 'easy'),
  ('Quantos pontos são medidos no protocolo clássico do Ryodoraku?', ARRAY['12 pontos', '18 pontos', '24 pontos', '36 pontos']::TEXT[], 2, 'easy'),
  ('Qual é a sequência correta para iniciar a medição?', ARRAY['Lado esquerdo, iniciando pelos pés', 'Lado direito, iniciando pelas mãos', 'Pés direitos e depois mãos esquerdas', 'Mãos esquerdas e depois pés direitos']::TEXT[], 1, 'easy'),
  ('Qual é o tempo máximo recomendado para manter o eletrodo sobre cada ponto?', ARRAY['3 segundos', '10 segundos', '30 segundos', '1 minuto']::TEXT[], 0, 'medium'),
  ('Antes da avaliação, o paciente deve permanecer em repouso por:', ARRAY['5 minutos', '20 minutos', 'Mais de 10 minutos', 'Não há necessidade de repouso']::TEXT[], 2, 'medium'),
  ('Como é obtida a linha média do gráfico Ryodoraku?', ARRAY['Somando os pontos das mãos apenas', 'Somando todos os 24 pontos e dividindo por 24', 'Utilizando um valor padrão fixo', 'Calculando apenas os meridianos alterados']::TEXT[], 1, 'medium'),
  ('A faixa de normalidade é traçada:', ARRAY['3 mm acima e abaixo da linha média', '5 mm acima e abaixo da linha média', '10 mm acima e abaixo da linha média', '7 mm acima e abaixo da linha média']::TEXT[], 3, 'medium'),
  ('Leituras acima da faixa de normalidade indicam predominância:', ARRAY['Parassimpática (YIN)', 'Simpática (YANG)', 'Deficiência energética', 'Bloqueio estrutural']::TEXT[], 1, 'medium'),
  ('Leituras abaixo da faixa de normalidade indicam predominância:', ARRAY['Excesso energético', 'Hiperatividade simpática', 'Parassimpática (YIN)', 'Inflamação aguda']::TEXT[], 2, 'hard'),
  ('Quando um meridiano apresenta leitura elevada, a conduta indicada é:', ARRAY['Tonificação', 'Massagem local', 'Observação sem tratamento', 'Sedação']::TEXT[], 3, 'hard'),
  ('Qual frequência é utilizada para tonificação?', ARRAY['10 Hz', '50 Hz', '100 Hz', 'Frequência variável']::TEXT[], 0, 'hard'),
  ('Qual fator pode aumentar artificialmente a eletropermeabilidade?', ARRAY['Cicatriz antiga', 'Ferimentos e suor excessivo', 'Repouso adequado', 'Temperatura ambiente estável']::TEXT[], 1, 'hard'),
  ('Como as cicatrizes influenciam a medição?', ARRAY['Não interferem', 'Aumentam a eletropermeabilidade', 'Diminuem a eletropermeabilidade', 'Alteram a localização dos pontos']::TEXT[], 2, 'hard'),
  ('O ponto H1 corresponde a qual meridiano?', ARRAY['Pulmão (P-9)', 'Coração (C-7)', 'Intestino Delgado (ID-5)', 'Triplo Aquecedor (TA-4)']::TEXT[], 0, 'hard'),
  ('O ponto F3 corresponde ao meridiano:', ARRAY['Fígado', 'Bexiga', 'Estômago', 'Rim']::TEXT[], 3, 'hard'),
  ('Qual é o ponto de tonificação do meridiano H4 (Intestino Delgado)?', ARRAY['ID-8', 'ID-3', 'ID-5', 'ID-2']::TEXT[], 1, 'hard'),
  ('Quanto tempo deve durar a passagem da microcorrente pela agulha durante a estimulação?', ARRAY['1 a 2 segundos', '3 a 5 segundos', '7 a 10 segundos', '30 segundos']::TEXT[], 2, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (11. Ryodoraku).', 20;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Ryodoraku%';
