-- =============================================================================
-- EXERCÍCIOS: Aula 05 - Interações entre os 5 Elementos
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
  v_migration_tag TEXT := 'cinco-elementos-interacoes-mtc';
  v_set_title TEXT := 'Menu de exercícios — Estudos da Medicina Chinesa';
  v_exercise_title TEXT := 'Aula 05 - Interações entre os 5 Elementos';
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
    'No Ciclo de Geração dos 5 Elementos, a relação estabelecida é chamada de:',
    'multiple_choice',
    '[{"text": "Avô-Neto", "isCorrect": false}, {"text": "Dominância", "isCorrect": false}, {"text": "Mãe-Filho", "isCorrect": true}, {"text": "Rebelião", "isCorrect": false}]'::jsonb,
    'No ciclo Sheng, cada elemento é mãe do que gera e filho do que o gera.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'ciclo sheng']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Ciclo de Controle também é conhecido como relação:',
    'multiple_choice',
    '[{"text": "Pai-Mãe", "isCorrect": false}, {"text": "Yin-Yang", "isCorrect": false}, {"text": "Qi-Xue", "isCorrect": false}, {"text": "Avô-Neto", "isCorrect": true}]'::jsonb,
    'No ciclo Ke, o elemento controlador é o avô do controlado (relação avô-neto).',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'ciclo ke']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'No Ciclo de Controle, o Metal controla:',
    'multiple_choice',
    '[{"text": "Água", "isCorrect": false}, {"text": "Madeira", "isCorrect": true}, {"text": "Terra", "isCorrect": false}, {"text": "Fogo", "isCorrect": false}]'::jsonb,
    'Ke: Metal controla Madeira (como o machado corta a árvore).',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'ciclo ke']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo o Ciclo de Controle, a Água controla:',
    'multiple_choice',
    '[{"text": "Terra", "isCorrect": false}, {"text": "Madeira", "isCorrect": false}, {"text": "Fogo", "isCorrect": true}, {"text": "Metal", "isCorrect": false}]'::jsonb,
    'Água controla Fogo no ciclo de dominância.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'ciclo ke']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Excesso de Dominância também é chamado de:',
    'multiple_choice',
    '[{"text": "Rebelião", "isCorrect": false}, {"text": "Tirania", "isCorrect": true}, {"text": "Nutrição", "isCorrect": false}, {"text": "Deficiência", "isCorrect": false}]'::jsonb,
    'Overacting ou tirania: o elemento controlador domina em excesso.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'patologia']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Excesso de Dominância ocorre quando:',
    'multiple_choice',
    '[{"text": "Todos os elementos estão equilibrados", "isCorrect": false}, {"text": "O dominador está muito forte ou o dominado muito fraco", "isCorrect": true}, {"text": "O Qi deixa de circular", "isCorrect": false}, {"text": "Há excesso simultâneo dos cinco elementos", "isCorrect": false}]'::jsonb,
    'O elemento controlador supera o controlado por excesso de força ou fraqueza do dominado.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'patologia']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Na Contra Dominância (Rebelião), ocorre:',
    'multiple_choice',
    '[{"text": "Fortalecimento do elemento mãe", "isCorrect": false}, {"text": "Ausência de circulação energética", "isCorrect": false}, {"text": "Reação do elemento dominado contra o dominador", "isCorrect": true}, {"text": "Deficiência absoluta do Yang", "isCorrect": false}]'::jsonb,
    'Counteracting: o controlado revida e domina o controlador.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'patologia']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Um exemplo de Excesso de Dominância é:',
    'multiple_choice',
    '[{"text": "Madeira sobre Terra", "isCorrect": true}, {"text": "Água sobre Madeira", "isCorrect": false}, {"text": "Terra sobre Fogo", "isCorrect": false}, {"text": "Metal sobre Água", "isCorrect": false}]'::jsonb,
    'Madeira controla Terra; excesso de Madeira pode oprimir excessivamente a Terra.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'patologia']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Na Sequência da Lesão ou Rebelião, a Terra lesa:',
    'multiple_choice',
    '[{"text": "Metal", "isCorrect": false}, {"text": "Água", "isCorrect": false}, {"text": "Madeira", "isCorrect": true}, {"text": "Fogo", "isCorrect": false}]'::jsonb,
    'Na sequência de lesão (insulting Ke), Terra lesa Madeira (rebelião inversa).',
    'hard', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'sequência lesão']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Na Sequência da Lesão, o Metal lesa:',
    'multiple_choice',
    '[{"text": "Fogo", "isCorrect": true}, {"text": "Terra", "isCorrect": false}, {"text": "Água", "isCorrect": false}, {"text": "Madeira", "isCorrect": false}]'::jsonb,
    'Na sequência de lesão, Metal lesa Fogo (o controlado revida).',
    'hard', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'sequência lesão']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Nos Estados Patológicos do Ciclo de Geração, uma possibilidade é:',
    'multiple_choice',
    '[{"text": "O filho nutrir excessivamente a mãe", "isCorrect": false}, {"text": "O elemento controlador desaparecer", "isCorrect": false}, {"text": "A mãe não nutrir o filho adequadamente", "isCorrect": true}, {"text": "O Qi parar de circular nos meridianos", "isCorrect": false}]'::jsonb,
    'Mãe deficiente não nutre o filho (insulting Sheng por deficiência da mãe).',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'patologia']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Outra possibilidade patológica no Ciclo de Geração é quando:',
    'multiple_choice',
    '[{"text": "O filho nutrir excessivamente a mãe", "isCorrect": true}, {"text": "A mãe elimina o filho", "isCorrect": false}, {"text": "O Yang desaparece", "isCorrect": false}, {"text": "O Yin domina completamente o organismo", "isCorrect": false}]'::jsonb,
    'Filho em excesso retorna e consome a mãe (insulting Sheng pelo filho).',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'patologia']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'No elemento Fogo, o órgão Yin correspondente é:',
    'multiple_choice',
    '[{"text": "Pulmão", "isCorrect": false}, {"text": "Rim", "isCorrect": false}, {"text": "Coração", "isCorrect": true}, {"text": "Fígado", "isCorrect": false}]'::jsonb,
    'Fogo: Coração (Zang/Yin) e Intestino Delgado (Fu/Yang).',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'zang fu']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'No elemento Fogo, a víscera Yang correspondente é:',
    'multiple_choice',
    '[{"text": "Estômago", "isCorrect": false}, {"text": "Intestino Delgado", "isCorrect": true}, {"text": "Bexiga", "isCorrect": false}, {"text": "Intestino Grosso", "isCorrect": false}]'::jsonb,
    'O Intestino Delgado é o par Yang do Coração no elemento Fogo.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'zang fu']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'No elemento Madeira, o aspecto Yin relaciona-se ao:',
    'multiple_choice',
    '[{"text": "Baço", "isCorrect": false}, {"text": "Rim", "isCorrect": false}, {"text": "Pulmão", "isCorrect": false}, {"text": "Fígado", "isCorrect": true}]'::jsonb,
    'Madeira: Fígado (Yin/Zang) e Vesícula Biliar (Yang/Fu).',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'zang fu']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O aspecto Yang do elemento Madeira corresponde à:',
    'multiple_choice',
    '[{"text": "Vesícula Biliar", "isCorrect": true}, {"text": "Bexiga", "isCorrect": false}, {"text": "Vesícula Seminal", "isCorrect": false}, {"text": "Intestino Delgado", "isCorrect": false}]'::jsonb,
    'A Vesícula Biliar (Dan) é o órgão Yang do par Madeira.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'zang fu']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'No elemento Água, o aspecto Yin relaciona-se ao:',
    'multiple_choice',
    '[{"text": "Coração", "isCorrect": false}, {"text": "Rim", "isCorrect": true}, {"text": "Pulmão", "isCorrect": false}, {"text": "Fígado", "isCorrect": false}]'::jsonb,
    'Água: Rim (Zang/Yin) e Bexiga (Fu/Yang).',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'zang fu']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O aspecto Yang do Rim está relacionado ao:',
    'multiple_choice',
    '[{"text": "Sangue", "isCorrect": false}, {"text": "Shen", "isCorrect": false}, {"text": "Fogo da Vitalidade", "isCorrect": true}, {"text": "Wei Qi", "isCorrect": false}]'::jsonb,
    'O Rim armazena o Yang (Ming Men — Fogo da Porta da Vida).',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'rim']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A deficiência de Yin do Fígado pode apresentar como manifestação:',
    'multiple_choice',
    '[{"text": "Dor lombar", "isCorrect": false}, {"text": "Olhos secos", "isCorrect": true}, {"text": "Sudorese fria", "isCorrect": false}, {"text": "Edema intenso", "isCorrect": false}]'::jsonb,
    'Fígado Yin deficiente: olhos secos, visão turva, tontura, irritabilidade.',
    'medium', 1.0, ARRAY[v_migration_tag, 'cinco elementos', 'patologia']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo os estados patológicos apresentados, o Excesso de Yang do Coração pode estar associado a:',
    'multiple_choice',
    '[{"text": "Hipotensão e sonolência", "isCorrect": false}, {"text": "Frio intenso nos membros", "isCorrect": false}, {"text": "Pressão alta e insônia", "isCorrect": true}, {"text": "Dor lombar e fadiga", "isCorrect": false}]'::jsonb,
    'Coração Yang em excesso: agitação, insônia, palpitações e hipertensão.',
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
    'Exercício sobre interações entre os Cinco Elementos: ciclos Sheng e Ke, patologias e correspondências Zang-Fu.',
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
    4,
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
