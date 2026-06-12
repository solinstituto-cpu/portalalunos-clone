-- =============================================================================
-- EXERCÍCIOS: Aula 03 - Meridianos do Pulmão, Coração e Pericárdio
-- Disciplina: Meridianos, localização e função dos pontos
-- Curso: Acupuntura na Medicina Tradicional Chinesa
-- =============================================================================

DO $$
DECLARE
  v_course_id UUID;
  v_disciplina_id UUID;
  v_set_id UUID;
  v_exercise_id UUID;
  v_migration_tag TEXT := 'aula03-pulmao-coracao-pericardio-mtc';
  v_set_title TEXT := 'Menu de exercícios — Meridianos, localização e função dos pontos';
  v_exercise_title TEXT := 'Aula 03 - Meridianos do Pulmão, Coração e Pericárdio';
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
    'O Meridiano do Coração pertence ao elemento:',
    'multiple_choice',
    '[{"text": "Terra", "isCorrect": false}, {"text": "Metal", "isCorrect": false}, {"text": "Fogo", "isCorrect": true}, {"text": "Água", "isCorrect": false}]'::jsonb,
    'Coração (Xin) pertence ao elemento Fogo na teoria dos Cinco Elementos.',
    'easy', 1.0, ARRAY[v_migration_tag, 'coração']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O meridiano do Coração possui ao todo:',
    'multiple_choice',
    '[{"text": "7 pontos", "isCorrect": false}, {"text": "9 pontos", "isCorrect": true}, {"text": "11 pontos", "isCorrect": false}, {"text": "12 pontos", "isCorrect": false}]'::jsonb,
    'O meridiano do Coração (C) possui 9 pontos de acupuntura.',
    'medium', 1.0, ARRAY[v_migration_tag, 'coração']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto C-8 (Shaofu) é classificado como:',
    'multiple_choice',
    '[{"text": "Ponto Fonte", "isCorrect": false}, {"text": "Ponto Mar", "isCorrect": false}, {"text": "Ponto Madeira", "isCorrect": false}, {"text": "Ponto Fogo", "isCorrect": true}]'::jsonb,
    'C8 é o ponto Fogo (Huo) do meridiano do Coração no sistema dos 5 Shu.',
    'medium', 1.0, ARRAY[v_migration_tag, 'coração', 'c8']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Entre as ações do C-8 (Shaofu), destaca-se:',
    'multiple_choice',
    '[{"text": "Tonificar o Yang do Rim", "isCorrect": false}, {"text": "Clarear o Fogo do Coração", "isCorrect": true}, {"text": "Regular exclusivamente o Pulmão", "isCorrect": false}, {"text": "Sedar o Estômago", "isCorrect": false}]'::jsonb,
    'Shaofu (Menor Palácio) clareia o Fogo do Coração e acalma a mente.',
    'medium', 1.0, ARRAY[v_migration_tag, 'coração', 'c8']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto C-7 (Shenmen) é conhecido como:',
    'multiple_choice',
    '[{"text": "Mar do Yin Mínimo", "isCorrect": false}, {"text": "Porta da Mente", "isCorrect": true}, {"text": "Palácio do Trabalho", "isCorrect": false}, {"text": "Abismo Supremo", "isCorrect": false}]'::jsonb,
    'Shenmen significa Porta do Espírito/Mente — ponto central do Coração.',
    'medium', 1.0, ARRAY[v_migration_tag, 'coração', 'c7']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O principal efeito terapêutico do C-7 (Shenmen) é:',
    'multiple_choice',
    '[{"text": "Resolver Fleuma do Pulmão", "isCorrect": false}, {"text": "Nutrir o Sangue do Fígado", "isCorrect": false}, {"text": "Acalmar a Mente", "isCorrect": true}, {"text": "Eliminar Umidade-Calor", "isCorrect": false}]'::jsonb,
    'C7 tonifica o Coração e acalma o Shen (mente/espírito).',
    'medium', 1.0, ARRAY[v_migration_tag, 'coração', 'c7']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto C-7 (Shenmen) é especialmente indicado para:',
    'multiple_choice',
    '[{"text": "Constipação intestinal", "isCorrect": false}, {"text": "Ansiedade, insônia e palpitações", "isCorrect": true}, {"text": "Tosse com expectoração", "isCorrect": false}, {"text": "Edema de membros inferiores", "isCorrect": false}]'::jsonb,
    'Indicações clássicas de Shenmen: ansiedade, insônia, palpitações e inquietação.',
    'medium', 1.0, ARRAY[v_migration_tag, 'coração', 'c7']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto C-3 (Shaohai) possui natureza de:',
    'multiple_choice',
    '[{"text": "Ponto Mar (He)", "isCorrect": true}, {"text": "Ponto Fonte", "isCorrect": false}, {"text": "Ponto Luo", "isCorrect": false}, {"text": "Ponto Xi", "isCorrect": false}]'::jsonb,
    'C3 (Shaohai) é o ponto He (Mar) do meridiano do Coração.',
    'medium', 1.0, ARRAY[v_migration_tag, 'coração', 'c3']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Entre as indicações do C-3 (Shaohai), encontra-se:',
    'multiple_choice',
    '[{"text": "Surdez", "isCorrect": false}, {"text": "Náusea pós-cirúrgica", "isCorrect": false}, {"text": "Ansiedade e inquietude mental", "isCorrect": true}, {"text": "Constipação por deficiência", "isCorrect": false}]'::jsonb,
    'Shaohai acalma o Coração e a mente em quadros de ansiedade e agitação.',
    'medium', 1.0, ARRAY[v_migration_tag, 'coração', 'c3']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto C-9 é utilizado principalmente para:',
    'multiple_choice',
    '[{"text": "Reanimar estados de inconsciência", "isCorrect": true}, {"text": "Tonificar o Baço", "isCorrect": false}, {"text": "Regular o Intestino Grosso", "isCorrect": false}, {"text": "Tratar apenas lombalgia", "isCorrect": false}]'::jsonb,
    'C9 (Shaochong) é ponto de emergência para restaurar a consciência.',
    'medium', 1.0, ARRAY[v_migration_tag, 'coração', 'c9']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Meridiano do Pericárdio possui:',
    'multiple_choice',
    '[{"text": "7 pontos", "isCorrect": false}, {"text": "8 pontos", "isCorrect": false}, {"text": "9 pontos", "isCorrect": true}, {"text": "12 pontos", "isCorrect": false}]'::jsonb,
    'O meridiano do Pericárdio (PC) possui 9 pontos.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pericárdio']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto PC-3 (Quze) apresenta como ação principal:',
    'multiple_choice',
    '[{"text": "Clarear o Calor e esfriar o Sangue", "isCorrect": true}, {"text": "Tonificar exclusivamente o Yin do Rim", "isCorrect": false}, {"text": "Regular o Intestino Grosso", "isCorrect": false}, {"text": "Tratar apenas cefaleia", "isCorrect": false}]'::jsonb,
    'PC3 (Quze) no cotovelo clareia calor e resfria o sangue do Pericárdio.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pericárdio', 'pc3']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto PC-6 (Neiguan) é considerado:',
    'multiple_choice',
    '[{"text": "Ponto Xi", "isCorrect": false}, {"text": "Ponto Luo-Conectando", "isCorrect": true}, {"text": "Ponto Fonte", "isCorrect": false}, {"text": "Ponto Ting", "isCorrect": false}]'::jsonb,
    'PC6 (Neiguan) é o ponto Luo do Pericárdio.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pericárdio', 'pc6']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O PC-6 (Neiguan) é amplamente utilizado para:',
    'multiple_choice',
    '[{"text": "Eliminar Vento do Fígado apenas", "isCorrect": false}, {"text": "Harmonizar o Estômago e aliviar náuseas", "isCorrect": true}, {"text": "Tonificar o Yang do Baço", "isCorrect": false}, {"text": "Tratar exclusivamente febre alta", "isCorrect": false}]'::jsonb,
    'Neiguan harmoniza o Qi do Peito, acalma o coração e trata náuseas e vômitos.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pericárdio', 'pc6']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto PC-7 (Daling) possui como principal função:',
    'multiple_choice',
    '[{"text": "Sedar o Intestino Grosso", "isCorrect": false}, {"text": "Resolver Umidade do Baço", "isCorrect": false}, {"text": "Acalmar a Mente", "isCorrect": true}, {"text": "Tonificar o Rim", "isCorrect": false}]'::jsonb,
    'PC7 (Daling) acalma a mente e o espírito.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pericárdio', 'pc7']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo o material, o PC-7 é mais efetivo nas mulheres para:',
    'multiple_choice',
    '[{"text": "Tratar bronquite crônica", "isCorrect": false}, {"text": "Acalmar a Mente e questões emocionais", "isCorrect": true}, {"text": "Regular o Intestino Delgado", "isCorrect": false}, {"text": "Eliminar Vento-Calor", "isCorrect": false}]'::jsonb,
    'Daling é especialmente útil para acalmar a mente e equilibrar emoções em mulheres.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pericárdio', 'pc7']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto PC-8 (Laogong) é classificado como:',
    'multiple_choice',
    '[{"text": "Ponto Mar", "isCorrect": false}, {"text": "Ponto Fonte", "isCorrect": false}, {"text": "Ponto Manancial (Ying)", "isCorrect": true}, {"text": "Ponto Xi", "isCorrect": false}]'::jsonb,
    'PC8 (Laogong) é o ponto Ying-Spring (Manancial) do Pericárdio.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pericárdio', 'pc8']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Entre as ações do PC-8 (Laogong), destaca-se:',
    'multiple_choice',
    '[{"text": "Drenar o Fogo do Coração", "isCorrect": true}, {"text": "Tonificar Sangue do Baço", "isCorrect": false}, {"text": "Fortalecer ossos e tendões", "isCorrect": false}, {"text": "Regular exclusivamente o Pulmão", "isCorrect": false}]'::jsonb,
    'Laogong (Palácio do Trabalho) drena o Fogo do Coração e acalma o Shen.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pericárdio', 'pc8']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto P-7 (Lieque) é considerado um dos principais pontos para:',
    'multiple_choice',
    '[{"text": "Tonificar o Yin do Rim", "isCorrect": false}, {"text": "Libertar o Exterior em invasões de Vento-Frio e Vento-Calor", "isCorrect": true}, {"text": "Tratar apenas dores lombares", "isCorrect": false}, {"text": "Regular o Fígado exclusivamente", "isCorrect": false}]'::jsonb,
    'P7 (Lieque) é o Luo do Pulmão — principal ponto para expulsar o Exterior.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pulmão', 'p7']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto P-9 (Taiyuan) é o principal ponto para:',
    'multiple_choice',
    '[{"text": "Clarear Fogo do Coração", "isCorrect": false}, {"text": "Tonificar o Qi e o Yin do Pulmão", "isCorrect": true}, {"text": "Sedar o Estômago", "isCorrect": false}, {"text": "Eliminar Vento do Fígado", "isCorrect": false}]'::jsonb,
    'P9 (Taiyuan) é o Yuan do Pulmão — tonifica Qi e Yin pulmonar.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pulmão', 'p9']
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
    'Exercício sobre os meridianos do Pulmão (Fei), Coração (Xin) e Pericárdio (Xin Bao) e seus pontos principais.',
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
    2,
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
