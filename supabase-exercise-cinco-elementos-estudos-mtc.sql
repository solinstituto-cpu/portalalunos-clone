-- =============================================================================
-- EXERCÍCIOS: Aula 04 - Teoria dos 5 Elementos ou Movimentos
-- Disciplina: Estudos da Medicina Chinesa
-- Curso: Acupuntura na Medicina Tradicional Chinesa
-- Conjunto: Menu de exercícios — Estudos da Medicina Chinesa
-- =============================================================================

DO $$
DECLARE
  v_course_id UUID;
  v_disciplina_id UUID;
  v_set_id UUID;
  v_exercise_id UUID;
  v_migration_tag TEXT := 'cinco-elementos-mtc';
  v_set_title TEXT := 'Menu de exercícios — Estudos da Medicina Chinesa';
  v_exercise_title TEXT := 'Aula 04 - Teoria dos 5 Elementos ou Movimentos';
BEGIN
  SELECT id INTO v_course_id
  FROM public.courses
  WHERE lower(trim(name)) = lower(trim('Acupuntura na Medicina Tradicional Chinesa'))
  LIMIT 1;

  IF v_course_id IS NULL THEN
    RAISE EXCEPTION 'Curso "Acupuntura na Medicina Tradicional Chinesa" não encontrado.';
  END IF;

  SELECT id INTO v_disciplina_id
  FROM public.disciplinas
  WHERE lower(trim(name)) = lower(trim('Estudos da Medicina Chinesa'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('Estudos da Medicina Chinesa'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "Estudos da Medicina Chinesa" não encontrada.';
  END IF;

  DELETE FROM public.exercise_exercise_questions
  WHERE exercise_id IN (
    SELECT e.id FROM public.exercises e
    WHERE e.title = v_exercise_title
      AND e.disciplina_id = v_disciplina_id
  );

  DELETE FROM public.exercises
  WHERE title = v_exercise_title
    AND disciplina_id = v_disciplina_id;

  DELETE FROM public.exercise_questions
  WHERE v_migration_tag = ANY(tags)
    AND disciplina_id = v_disciplina_id;

  SELECT id INTO v_set_id
  FROM public.exercise_sets
  WHERE title = v_set_title
    AND disciplina_id = v_disciplina_id
  LIMIT 1;

  IF v_set_id IS NULL THEN
    INSERT INTO public.exercise_sets (
      title,
      description,
      disciplina_id,
      course_id,
      bonus_value,
      bonus_type,
      requires_all_exercises,
      min_score_percent,
      is_active
    ) VALUES (
      v_set_title,
      'Conjunto de exercícios da disciplina Estudos da Medicina Chinesa (Acupuntura na MTC).',
      v_disciplina_id,
      v_course_id,
      0.5,
      'add_to_lower',
      true,
      60,
      true
    ) RETURNING id INTO v_set_id;
  END IF;

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A Teoria dos 5 Elementos surgiu a partir:',
    'multiple_choice',
    '[{"text": "Exclusivamente da observação anatômica", "isCorrect": false}, {"text": "Da observação dos ritmos e ciclos da natureza", "isCorrect": true}, {"text": "Apenas da prática da acupuntura", "isCorrect": false}, {"text": "De estudos laboratoriais modernos", "isCorrect": false}]'::jsonb,
    'A teoria Wu Xing baseia-se na observação dos ciclos naturais e suas correspondências no corpo.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os cinco elementos da Medicina Tradicional Chinesa são:',
    'multiple_choice',
    '[{"text": "Yin, Yang, Qi, Xue e Shen", "isCorrect": false}, {"text": "Madeira, Fogo, Terra, Metal e Água", "isCorrect": true}, {"text": "Vento, Frio, Calor, Umidade e Secura", "isCorrect": false}, {"text": "Céu, Terra, Homem, Lua e Sol", "isCorrect": false}]'::jsonb,
    'Os cinco movimentos são Mu (Madeira), Huo (Fogo), Tu (Terra), Jin (Metal) e Shui (Água).',
    'easy', 1.0, ARRAY[v_migration_tag, 'cinco elementos']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Na concepção chinesa, os cinco elementos representam:',
    'multiple_choice',
    '[{"text": "Substâncias químicas fixas", "isCorrect": false}, {"text": "Apenas órgãos internos", "isCorrect": false}, {"text": "Fases de transformação dos fenômenos", "isCorrect": true}, {"text": "Estruturas anatômicas do corpo", "isCorrect": false}]'::jsonb,
    'Elementos são fases dinâmicas de transformação, não substâncias materiais fixas.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ciclo responsável pela produção e desenvolvimento dos elementos é chamado de:',
    'multiple_choice',
    '[{"text": "Ciclo Ko", "isCorrect": false}, {"text": "Ciclo de Rebelião", "isCorrect": false}, {"text": "Ciclo de Controle", "isCorrect": false}, {"text": "Ciclo de Geração", "isCorrect": true}]'::jsonb,
    'O Ciclo de Geração (Sheng) descreve como cada elemento nutre e produz o seguinte.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'ciclo sheng']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O princípio responsável por evitar desenvolvimento desenfreado dos elementos é o:',
    'multiple_choice',
    '[{"text": "Ciclo Shen", "isCorrect": false}, {"text": "Princípio do Controle", "isCorrect": true}, {"text": "Princípio da Estagnação", "isCorrect": false}, {"text": "Ciclo do Vazio", "isCorrect": false}]'::jsonb,
    'O Ciclo de Controle (Ke/Ko) mantém o equilíbrio impedindo excesso de um elemento.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'ciclo ke']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O elemento Fogo relaciona-se principalmente com:',
    'multiple_choice',
    '[{"text": "Pulmão", "isCorrect": false}, {"text": "Rim", "isCorrect": false}, {"text": "Coração", "isCorrect": true}, {"text": "Fígado", "isCorrect": false}]'::jsonb,
    'Fogo corresponde ao Coração (Zang) e ao Intestino Delgado (Fu).',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'fogo']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O elemento Terra relaciona-se com a região:',
    'multiple_choice',
    '[{"text": "Geniturinária", "isCorrect": false}, {"text": "Gastrointestinal", "isCorrect": true}, {"text": "Respiratória", "isCorrect": false}, {"text": "Cerebral", "isCorrect": false}]'::jsonb,
    'Terra associa-se ao Baço-Pâncreas, Estômago e ao centro (transformação digestiva).',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'terra']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O elemento Madeira relaciona-se principalmente com:',
    'multiple_choice',
    '[{"text": "Pulmão e intestino grosso", "isCorrect": false}, {"text": "Rim e bexiga", "isCorrect": false}, {"text": "Coração e intestino delgado", "isCorrect": false}, {"text": "Fígado e vesícula biliar", "isCorrect": true}]'::jsonb,
    'Madeira corresponde ao Fígado (Gan) e à Vesícula Biliar (Dan).',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'madeira']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O elemento Metal relaciona-se principalmente com:',
    'multiple_choice',
    '[{"text": "Pulmão e intestino grosso", "isCorrect": true}, {"text": "Fígado e estômago", "isCorrect": false}, {"text": "Baço e pâncreas", "isCorrect": false}, {"text": "Rim e coração", "isCorrect": false}]'::jsonb,
    'Metal corresponde ao Pulmão (Fei) e ao Intestino Grosso (Da Chang).',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'metal']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'No Ciclo de Geração, a Madeira gera:',
    'multiple_choice',
    '[{"text": "Água", "isCorrect": false}, {"text": "Terra", "isCorrect": false}, {"text": "Fogo", "isCorrect": true}, {"text": "Metal", "isCorrect": false}]'::jsonb,
    'Sheng: Madeira → Fogo → Terra → Metal → Água → Madeira.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'ciclo sheng']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'No Ciclo de Geração, o Metal gera:',
    'multiple_choice',
    '[{"text": "Madeira", "isCorrect": false}, {"text": "Água", "isCorrect": true}, {"text": "Terra", "isCorrect": false}, {"text": "Fogo", "isCorrect": false}]'::jsonb,
    'No ciclo Sheng, Metal nutre e gera Água.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'ciclo sheng']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'No Ciclo de Geração, a Água gera:',
    'multiple_choice',
    '[{"text": "Madeira", "isCorrect": true}, {"text": "Fogo", "isCorrect": false}, {"text": "Terra", "isCorrect": false}, {"text": "Metal", "isCorrect": false}]'::jsonb,
    'Água nutre a Madeira (como a chuva favorece o crescimento das plantas).',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'ciclo sheng']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Ciclo de Geração também é conhecido como:',
    'multiple_choice',
    '[{"text": "Ciclo Ko", "isCorrect": false}, {"text": "Ciclo de Rebelião", "isCorrect": false}, {"text": "Ciclo Shen", "isCorrect": true}, {"text": "Ciclo de Dominância", "isCorrect": false}]'::jsonb,
    'Sheng = Ciclo Shen (geração/nutrição). Ko = Ciclo de dominância/controle.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'ciclo sheng']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A Regra Mãe-Filho afirma que:',
    'multiple_choice',
    '[{"text": "O filho deve controlar a mãe", "isCorrect": false}, {"text": "O excesso nunca deve ser tratado", "isCorrect": false}, {"text": "Se um meridiano estiver vazio, tonifica-se a mãe", "isCorrect": true}, {"text": "A energia não circula entre os órgãos", "isCorrect": false}]'::jsonb,
    'Em deficiência do filho, tonifica-se o elemento mãe no ciclo Sheng.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'mãe filho']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Ciclo de Controle também recebe o nome de:',
    'multiple_choice',
    '[{"text": "Ciclo Shen", "isCorrect": false}, {"text": "Ciclo de Dominância", "isCorrect": true}, {"text": "Ciclo de Deficiência", "isCorrect": false}, {"text": "Ciclo do Qi Nutritivo", "isCorrect": false}]'::jsonb,
    'Ke/Ko é o ciclo de dominância ou controle entre os elementos.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'ciclo ke']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'No Ciclo de Controle, a Madeira controla:',
    'multiple_choice',
    '[{"text": "Metal", "isCorrect": false}, {"text": "Água", "isCorrect": false}, {"text": "Fogo", "isCorrect": false}, {"text": "Terra", "isCorrect": true}]'::jsonb,
    'Ke: Madeira controla Terra; Terra controla Água; Água controla Fogo; Fogo controla Metal; Metal controla Madeira.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'ciclo ke']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'No Ciclo de Controle, a Água controla:',
    'multiple_choice',
    '[{"text": "Madeira", "isCorrect": false}, {"text": "Fogo", "isCorrect": true}, {"text": "Terra", "isCorrect": false}, {"text": "Metal", "isCorrect": false}]'::jsonb,
    'Água extingue ou controla o Fogo no ciclo Ke.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'ciclo ke']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Excesso de Dominância ocorre quando:',
    'multiple_choice',
    '[{"text": "Todos os elementos estão equilibrados", "isCorrect": false}, {"text": "O dominador está muito forte ou o dominado muito fraco", "isCorrect": true}, {"text": "O Yin desaparece completamente", "isCorrect": false}, {"text": "Não existe circulação energética", "isCorrect": false}]'::jsonb,
    'Excesso de dominância (overacting): o elemento controlador supera o controlado.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'patologia']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A Contra Dominância ou Rebelião acontece quando:',
    'multiple_choice',
    '[{"text": "O elemento dominado torna-se muito forte e reage contra o dominador", "isCorrect": true}, {"text": "O elemento mãe desaparece", "isCorrect": false}, {"text": "O Qi deixa de circular nos meridianos", "isCorrect": false}, {"text": "Há apenas deficiência de Yang", "isCorrect": false}]'::jsonb,
    'Rebelião (counteracting): o elemento controlado revida e domina o controlador.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'patologia']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Nos estados patológicos do Ciclo de Geração, uma das possibilidades é:',
    'multiple_choice',
    '[{"text": "O filho fortalecer excessivamente a mãe", "isCorrect": false}, {"text": "O elemento controlador desaparecer", "isCorrect": false}, {"text": "A mãe não nutrir adequadamente o filho", "isCorrect": true}, {"text": "O Qi deixar de existir", "isCorrect": false}]'::jsonb,
    'Insulting Sheng: a mãe deficiente não nutre o filho; ou o filho excessivo retorna e prejudica a mãe.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'patologia']
  );

  INSERT INTO public.exercises (
    title,
    description,
    instructions,
    exercise_set_id,
    disciplina_id,
    course_id,
    max_attempts,
    shuffle_questions,
    shuffle_options,
    show_correct_answers,
    show_explanation,
    questions_per_attempt,
    order_index,
    is_active
  ) VALUES (
    v_exercise_title,
    'Exercício sobre a Teoria dos Cinco Elementos (Wu Xing): ciclos de geração, controle e patologias.',
    'Leia cada questão com atenção e escolha a alternativa correta. Você pode refazer o exercício conforme o limite de tentativas configurado.',
    v_set_id,
    v_disciplina_id,
    v_course_id,
    3,
    true,
    true,
    true,
    true,
    0,
    3,
    true
  ) RETURNING id INTO v_exercise_id;

  INSERT INTO public.exercise_exercise_questions (exercise_id, question_id, order_index)
  SELECT
    v_exercise_id,
    q.id,
    ROW_NUMBER() OVER (ORDER BY q.created_at) - 1
  FROM public.exercise_questions q
  WHERE q.disciplina_id = v_disciplina_id
    AND v_migration_tag = ANY(q.tags);

  RAISE NOTICE 'Migração concluída: 20 questões, exercício "%" no conjunto %.', v_exercise_title, v_set_id;
END $$;

SELECT
  es.title AS conjunto,
  e.title AS exercicio,
  e.order_index AS ordem,
  (SELECT COUNT(*) FROM public.exercise_exercise_questions eq WHERE eq.exercise_id = e.id) AS questoes_vinculadas
FROM public.exercises e
JOIN public.exercise_sets es ON es.id = e.exercise_set_id
JOIN public.disciplinas d ON d.id = e.disciplina_id
WHERE es.title = 'Menu de exercícios — Estudos da Medicina Chinesa'
ORDER BY e.order_index;
