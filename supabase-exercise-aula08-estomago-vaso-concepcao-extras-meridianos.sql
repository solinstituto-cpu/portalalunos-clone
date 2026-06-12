-- =============================================================================
-- EXERCÍCIOS: Aula 08 - Meridiano do Estômago, Vaso Concepção e Pontos Extras
-- Disciplina: Meridianos, localização e função dos pontos
-- Curso: Acupuntura na Medicina Tradicional Chinesa
-- =============================================================================

DO $$
DECLARE
  v_course_id UUID;
  v_disciplina_id UUID;
  v_set_id UUID;
  v_exercise_id UUID;
  v_migration_tag TEXT := 'aula08-estomago-vc-extras-mtc';
  v_set_title TEXT := 'Menu de exercícios — Meridianos, localização e função dos pontos';
  v_exercise_title TEXT := 'Aula 08 - Meridiano do Estômago, Vaso Concepção e Pontos Extras';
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
  WHERE lower(trim(name)) = lower(trim('Meridianos, localização e função dos pontos'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('Meridianos, localização e função dos pontos'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "Meridianos, localização e função dos pontos" não encontrada.';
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
      'Conjunto de exercícios da disciplina Meridianos, localização e função dos pontos (Acupuntura na MTC).',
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
    'O Meridiano do Estômago possui:',
    'multiple_choice',
    '[{"text": "24 pontos", "isCorrect": false}, {"text": "45 pontos", "isCorrect": true}, {"text": "44 pontos", "isCorrect": false}, {"text": "67 pontos", "isCorrect": false}]'::jsonb,
    'O meridiano do Estômago (E) possui 45 pontos de acupuntura.',
    'medium', 1.0, ARRAY[v_migration_tag, 'estomago']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto E44 (Neiting) pertence ao movimento:',
    'multiple_choice',
    '[{"text": "Fogo", "isCorrect": false}, {"text": "Terra", "isCorrect": false}, {"text": "Água", "isCorrect": true}, {"text": "Madeira", "isCorrect": false}]'::jsonb,
    'E44 (Neiting) é ponto Água (Shui) no sistema dos 5 Shu do Estômago.',
    'medium', 1.0, ARRAY[v_migration_tag, 'estomago', 'e44']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Uma das ações do E44 é:',
    'multiple_choice',
    '[{"text": "Harmonizar o Qi do Estômago e dos Intestinos", "isCorrect": true}, {"text": "Tonificar exclusivamente o Rim", "isCorrect": false}, {"text": "Sedar o Coração", "isCorrect": false}, {"text": "Nutrir apenas o Sangue", "isCorrect": false}]'::jsonb,
    'Neiting harmoniza o Qi do Estômago e dos Intestinos e clareia Calor.',
    'medium', 1.0, ARRAY[v_migration_tag, 'estomago', 'e44']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O E43 (Xiangu) é classificado como:',
    'multiple_choice',
    '[{"text": "Ponto Fonte", "isCorrect": false}, {"text": "Ponto Luo", "isCorrect": false}, {"text": "Ponto Mar", "isCorrect": false}, {"text": "Ponto Shu (Riacho)", "isCorrect": true}]'::jsonb,
    'Xiangu é Shu-Stream (Riacho) do meridiano do Estômago.',
    'medium', 1.0, ARRAY[v_migration_tag, 'estomago', 'e43']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto E42 (Chongyang) é considerado:',
    'multiple_choice',
    '[{"text": "Ponto Yuan (Fonte) do Estômago", "isCorrect": true}, {"text": "Ponto Luo do Estômago", "isCorrect": false}, {"text": "Ponto Mar do Estômago", "isCorrect": false}, {"text": "Ponto Xi do Estômago", "isCorrect": false}]'::jsonb,
    'Chongyang é o Ponto Fonte (Yuan) do Estômago.',
    'medium', 1.0, ARRAY[v_migration_tag, 'estomago', 'e42']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo o material, o E42 pode ser utilizado em casos de:',
    'multiple_choice',
    '[{"text": "Exclusivamente lombalgia", "isCorrect": false}, {"text": "Paralisia facial e distúrbio mental", "isCorrect": true}, {"text": "Apenas infertilidade", "isCorrect": false}, {"text": "Somente rinite", "isCorrect": false}]'::jsonb,
    'E42 trata paralisia facial, distúrbios mentais e patologias da face.',
    'medium', 1.0, ARRAY[v_migration_tag, 'estomago', 'e42']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto E41 (Jiexi) pertence ao movimento:',
    'multiple_choice',
    '[{"text": "Madeira", "isCorrect": false}, {"text": "Água", "isCorrect": false}, {"text": "Fogo", "isCorrect": true}, {"text": "Metal", "isCorrect": false}]'::jsonb,
    'Jiexi é ponto Fogo (Huo) no sistema dos 5 Shu do Estômago.',
    'medium', 1.0, ARRAY[v_migration_tag, 'estomago', 'e41']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Uma das ações do E41 é:',
    'multiple_choice',
    '[{"text": "Fortalecer o Qi do Baço", "isCorrect": true}, {"text": "Sedar exclusivamente o Fígado", "isCorrect": false}, {"text": "Nutrir apenas o Yin", "isCorrect": false}, {"text": "Tonificar o Sangue do Rim", "isCorrect": false}]'::jsonb,
    'E41 fortalece o Qi do Baço e elimina Umidade do membro inferior.',
    'medium', 1.0, ARRAY[v_migration_tag, 'estomago', 'e41']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto E40 (Fenglong) é conhecido principalmente por:',
    'multiple_choice',
    '[{"text": "Regular o útero", "isCorrect": false}, {"text": "Resolver Fleuma e Mucosidade", "isCorrect": true}, {"text": "Tonificar exclusivamente o Pulmão", "isCorrect": false}, {"text": "Clarear apenas o Calor do Fígado", "isCorrect": false}]'::jsonb,
    'Fenglong (Montanha Abundante) é o principal ponto para transformar Fleuma.',
    'medium', 1.0, ARRAY[v_migration_tag, 'estomago', 'e40']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo o material, o E40 pode auxiliar em casos de:',
    'multiple_choice',
    '[{"text": "Asma, ansiedade e vertigem", "isCorrect": true}, {"text": "Apenas dores articulares", "isCorrect": false}, {"text": "Exclusivamente infertilidade", "isCorrect": false}, {"text": "Somente lombalgia", "isCorrect": false}]'::jsonb,
    'E40 auxilia asma, ansiedade, vertigem e acúmulo de Fleuma.',
    'medium', 1.0, ARRAY[v_migration_tag, 'estomago', 'e40']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto E38 (Tiaokou) é utilizado especialmente para:',
    'multiple_choice',
    '[{"text": "Harmonizar o Baço e aliviar dores no ombro", "isCorrect": true}, {"text": "Sedar o Coração", "isCorrect": false}, {"text": "Nutrir exclusivamente o Sangue", "isCorrect": false}, {"text": "Tonificar apenas o Yang do Rim", "isCorrect": false}]'::jsonb,
    'Tiaokou harmoniza o Baço e trata dor e paralisia do ombro.',
    'medium', 1.0, ARRAY[v_migration_tag, 'estomago', 'e38']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O E36 (Zusanli) é considerado:',
    'multiple_choice',
    '[{"text": "Ponto Luo do Estômago", "isCorrect": false}, {"text": "Um dos quatro Pontos Gerais de Tonificação", "isCorrect": true}, {"text": "Ponto Xi do Estômago", "isCorrect": false}, {"text": "Ponto de drenagem do Estômago", "isCorrect": false}]'::jsonb,
    'Zusanli integra os quatro pontos gerais de tonificação (com VC-6, E-25, B-43).',
    'medium', 1.0, ARRAY[v_migration_tag, 'estomago', 'e36']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Vaso Concepção (Ren Mai) possui:',
    'multiple_choice',
    '[{"text": "14 pontos", "isCorrect": false}, {"text": "45 pontos", "isCorrect": false}, {"text": "24 pontos", "isCorrect": true}, {"text": "67 pontos", "isCorrect": false}]'::jsonb,
    'O Vaso Concepção (Ren Mai / VC) possui 24 pontos.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vaso concepcao']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O VC-3 (Zhongji) é ponto Mu da:',
    'multiple_choice',
    '[{"text": "Vesícula Biliar", "isCorrect": false}, {"text": "Bexiga", "isCorrect": true}, {"text": "Estômago", "isCorrect": false}, {"text": "Intestino Grosso", "isCorrect": false}]'::jsonb,
    'Zhongji é o ponto Mu (Alarm) da Bexiga.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vaso concepcao', 'vc3']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Uma das funções do VC-3 é:',
    'multiple_choice',
    '[{"text": "Beneficiar o Útero e regular a menstruação", "isCorrect": true}, {"text": "Sedar o Pulmão", "isCorrect": false}, {"text": "Nutrir exclusivamente o Sangue", "isCorrect": false}, {"text": "Clarear apenas o Fogo do Fígado", "isCorrect": false}]'::jsonb,
    'VC-3 beneficia útero, bexiga e regula menstruação e micção.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vaso concepcao', 'vc3']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O VC-4 (Guanyuan) é conhecido por:',
    'multiple_choice',
    '[{"text": "Dispersar apenas Umidade-Calor", "isCorrect": false}, {"text": "Sedar o Intestino Delgado", "isCorrect": false}, {"text": "Fortalecer o Qi Original e o Rim", "isCorrect": true}, {"text": "Regular exclusivamente o Pulmão", "isCorrect": false}]'::jsonb,
    'Guanyuan (Passagem da Origem) tonifica Qi Original, Rim e Essência.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vaso concepcao', 'vc4']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo o material, o VC-6 (Qihai) possui forte ação de:',
    'multiple_choice',
    '[{"text": "Drenagem do Fígado", "isCorrect": false}, {"text": "Tonificação do Qi e Yang", "isCorrect": true}, {"text": "Sedação do Estômago", "isCorrect": false}, {"text": "Nutrição exclusiva do Sangue", "isCorrect": false}]'::jsonb,
    'Qihai (Mar do Qi) tonifica Qi e Yang de forma ampla.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vaso concepcao', 'vc6']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O VC-8 (Shenque) é utilizado principalmente com:',
    'multiple_choice',
    '[{"text": "Sangria", "isCorrect": false}, {"text": "Agulhamento profundo", "isCorrect": false}, {"text": "Ventosa", "isCorrect": false}, {"text": "Moxabustão indireta", "isCorrect": true}]'::jsonb,
    'Shenque (Palácio do Espírito) não é agulhado; usa-se moxa indireta ou gengibre.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vaso concepcao', 'vc8']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto extra Yintang (Inn Trang) pode ser indicado para:',
    'multiple_choice',
    '[{"text": "Apenas dores lombares", "isCorrect": false}, {"text": "Exclusivamente infertilidade", "isCorrect": false}, {"text": "Cefaleia, enfermidades nasais e acalmar a mente", "isCorrect": true}, {"text": "Somente distúrbios digestivos", "isCorrect": false}]'::jsonb,
    'Yintang (Entre as Sobrancelhas) trata cefaleia, rinite e acalma a mente.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos extras', 'yintang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto extra Che Siuann é indicado especialmente em casos de:',
    'multiple_choice',
    '[{"text": "Síncopes e febres com convulsões", "isCorrect": true}, {"text": "Apenas gastrite", "isCorrect": false}, {"text": "Exclusivamente ansiedade", "isCorrect": false}, {"text": "Somente bronquite", "isCorrect": false}]'::jsonb,
    'Conforme o material da aula, Che Siuann trata síncope e febre com convulsão.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos extras']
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
    'Exercício sobre o Meridiano do Estômago (45 pontos), Vaso Concepção (24 pontos) e pontos extras.',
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
    7,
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
WHERE es.title = 'Menu de exercícios — Meridianos, localização e função dos pontos'
ORDER BY e.order_index;
