-- =============================================================================
-- PROVA (banco de questões): Diagnóstico II
-- Disciplina: 03. Diagnóstico II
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
  WHERE lower(trim(name)) = lower(trim('03. Diagnóstico II'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('03. Diagnóstico II'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "03. Diagnóstico II" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'O método dos Oito Princípios (Ba Gang) permite identificar principalmente:',
    'Um paciente que apresenta sede com desejo de beber água em pequenos goles geralmente indica:',
    'Na topografia da língua, a região correspondente ao Coração localiza-se na:',
    'Na pulsologia da mão esquerda, as posições profundas correspondem respectivamente a:',
    'Face branca brilhante e dor aguda que piora à pressão são características de:',
    'Cansaço, compleição amarelada, fezes soltas e distensão abdominal após as refeições indicam:',
    'O pulso Escorregadio (Hua) é indicativo de:',
    'Tosse seca, rubor malar e calor nos cinco palmos sugerem:',
    'No diagnóstico pelos Quatro Níveis, o nível Wei caracteriza-se por:',
    'O pulso em Nó indica:',
    'Segundo os Oito Princípios, uma condição Exterior afeta principalmente:',
    'Uma língua púrpura ou arroxeada geralmente indica:',
    'Uma condição de Excesso (Shi) caracteriza-se por:',
    'Aversão ao frio, membros frios, fezes amolecidas e pulso profundo e lento indicam:',
    'As laterais da língua correspondem aos sistemas:',
    'O pulso Tenso (Xuan), semelhante a uma corda de violão esticada, é característico de:',
    'Uma saburra amarela, pegajosa e gordurosa é característica de:',
    'Entre as funções do Rim (Shen), destaca-se:',
    'Uma língua pálida, úmida e com marcas dentárias sugere:',
    'O Aquecedor Médio tem como principal função:'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('O método dos Oito Princípios (Ba Gang) permite identificar principalmente:', ARRAY['A localização e a natureza da desarmonia, bem como o princípio de tratamento.', 'Apenas a cor da face e o odor do paciente.', 'Somente o horário de pico energético dos meridianos.', 'Exclusivamente a dieta recomendada para o paciente.']::TEXT[], 0, 'easy'),
  ('Um paciente que apresenta sede com desejo de beber água em pequenos goles geralmente indica:', ARRAY['Frio por Deficiência.', 'Excesso de Yang.', 'Calor por Excesso.', 'Deficiência de Yin (Calor Vazio).']::TEXT[], 3, 'easy'),
  ('Na topografia da língua, a região correspondente ao Coração localiza-se na:', ARRAY['Raiz da língua.', 'Ponta da língua.', 'Centro da língua.', 'Laterais da língua.']::TEXT[], 1, 'easy'),
  ('Na pulsologia da mão esquerda, as posições profundas correspondem respectivamente a:', ARRAY['Pulmão, Baço e Rim.', 'Intestino Delgado, Vesícula Biliar e Bexiga.', 'Pericárdio, Estômago e Triplo Aquecedor.', 'Coração, Fígado e Rim.']::TEXT[], 3, 'easy'),
  ('Face branca brilhante e dor aguda que piora à pressão são características de:', ARRAY['Calor por Deficiência.', 'Frio por Deficiência.', 'Frio por Excesso.', 'Deficiência de Qi.']::TEXT[], 2, 'easy'),
  ('Cansaço, compleição amarelada, fezes soltas e distensão abdominal após as refeições indicam:', ARRAY['Deficiência do Qi do Baço.', 'Fogo no Estômago.', 'Excesso de Yang do Rim.', 'Estagnação de Sangue do Fígado.']::TEXT[], 0, 'easy'),
  ('O pulso Escorregadio (Hua) é indicativo de:', ARRAY['Deficiência severa de Qi.', 'Fleuma, Umidade ou Gravidez.', 'Deficiência de Sangue.', 'Frio Interno.']::TEXT[], 1, 'medium'),
  ('Tosse seca, rubor malar e calor nos cinco palmos sugerem:', ARRAY['Deficiência de Yin do Pulmão.', 'Deficiência de Qi do Pulmão.', 'Invasão de Vento-Calor.', 'Mucosidade-Frio no Pulmão.']::TEXT[], 0, 'medium'),
  ('No diagnóstico pelos Quatro Níveis, o nível Wei caracteriza-se por:', ARRAY['Língua vermelho-escarlate e delírio.', 'Sangramento nasal e sangue nas fezes.', 'Febre, medo leve de frio, cefaleia e tosse.', 'Sede intensa e calor no estômago.']::TEXT[], 2, 'medium'),
  ('O pulso em Nó indica:', ARRAY['Estagnação de Qi do Fígado.', 'Frio e Deficiência do Qi ou Yang do Coração.', 'Calor extremo no Estômago.', 'Plenitude de Sangue nos Pulmões.']::TEXT[], 1, 'medium'),
  ('Segundo os Oito Princípios, uma condição Exterior afeta principalmente:', ARRAY['Os órgãos internos.', 'A medula e o cérebro.', 'O Sangue e o Qi Nutritivo.', 'A pele, músculos e canais.']::TEXT[], 3, 'medium'),
  ('Uma língua púrpura ou arroxeada geralmente indica:', ARRAY['Calor no Estômago.', 'Deficiência de Yang.', 'Deficiência de Qi do Pulmão.', 'Estagnação de Sangue e bloqueio da circulação energética.']::TEXT[], 3, 'hard'),
  ('Uma condição de Excesso (Shi) caracteriza-se por:', ARRAY['Luta entre fator patogênico e Qi relativamente preservado.', 'Ausência total de fator patogênico.', 'Debilidade do Qi do corpo.', 'Perda persistente de Sangue.']::TEXT[], 0, 'hard'),
  ('Aversão ao frio, membros frios, fezes amolecidas e pulso profundo e lento indicam:', ARRAY['Excesso de Yang.', 'Estagnação de Qi do Fígado.', 'Deficiência de Yang (Frio Vazio).', 'Calor por Deficiência.']::TEXT[], 2, 'hard'),
  ('As laterais da língua correspondem aos sistemas:', ARRAY['Pulmão e Coração.', 'Fígado e Vesícula Biliar.', 'Rim e Bexiga.', 'Baço e Estômago.']::TEXT[], 1, 'hard'),
  ('O pulso Tenso (Xuan), semelhante a uma corda de violão esticada, é característico de:', ARRAY['Baço.', 'Pulmão.', 'Rim.', 'Fígado.']::TEXT[], 3, 'hard'),
  ('Uma saburra amarela, pegajosa e gordurosa é característica de:', ARRAY['Deficiência de Sangue.', 'Deficiência de Yin do Rim.', 'Calor e Fleuma.', 'Frio-Umidade no Baço.']::TEXT[], 2, 'hard'),
  ('Entre as funções do Rim (Shen), destaca-se:', ARRAY['Governar a transformação e transporte dos alimentos.', 'Armazenar o Jing, produzir medula e controlar os ossos.', 'Harmonizar as emoções.', 'Controlar o Wei Qi.']::TEXT[], 1, 'hard'),
  ('Uma língua pálida, úmida e com marcas dentárias sugere:', ARRAY['Acúmulo de Umidade por deficiência de Yang do Baço.', 'Deficiência de Sangue do Coração.', 'Calor por Excesso no Fígado.', 'Fogo no Estômago lesando fluidos.']::TEXT[], 0, 'hard'),
  ('O Aquecedor Médio tem como principal função:', ARRAY['Controlar a respiração e os vasos sanguíneos.', 'A excreção e drenagem dos fluidos turvos.', 'A digestão e transporte dos nutrientes.', 'Atuar como uma névoa distribuindo o Qi.']::TEXT[], 2, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (03. Diagnóstico II).', 20;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Diagnóstico II%';
