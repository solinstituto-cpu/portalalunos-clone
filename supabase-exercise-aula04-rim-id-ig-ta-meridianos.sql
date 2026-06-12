-- =============================================================================
-- EXERCÍCIOS: Aula 04 - Meridianos do Rim, ID, IG e Triplo Aquecedor
-- Disciplina: Meridianos, localização e função dos pontos
-- Curso: Acupuntura na Medicina Tradicional Chinesa
-- =============================================================================

DO $$
DECLARE
  v_course_id UUID;
  v_disciplina_id UUID;
  v_set_id UUID;
  v_exercise_id UUID;
  v_migration_tag TEXT := 'aula04-rim-id-ig-ta-mtc';
  v_set_title TEXT := 'Menu de exercícios — Meridianos, localização e função dos pontos';
  v_exercise_title TEXT := 'Aula 04 - Meridianos do Rim, Intestino Delgado, Intestino Grosso e Triplo Aquecedor';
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
    'O Meridiano do Rim pertence ao elemento:',
    'multiple_choice',
    '[{"text": "Água", "isCorrect": true}, {"text": "Fogo", "isCorrect": false}, {"text": "Terra", "isCorrect": false}, {"text": "Metal", "isCorrect": false}]'::jsonb,
    'Rim (Shen) pertence ao elemento Água na MTC.',
    'easy', 1.0, ARRAY[v_migration_tag, 'rim']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto R-3 (Taixi) é classificado como:',
    'multiple_choice',
    '[{"text": "Ponto Luo", "isCorrect": false}, {"text": "Ponto Fonte e Ponto Terra", "isCorrect": true}, {"text": "Ponto Mar", "isCorrect": false}, {"text": "Ponto Fogo", "isCorrect": false}]'::jsonb,
    'R3 (Taixi) é Yuan (Fonte) e Shu-Terra do meridiano do Rim.',
    'medium', 1.0, ARRAY[v_migration_tag, 'rim', 'r3']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Uma das principais ações do R-3 é:',
    'multiple_choice',
    '[{"text": "Sedar o Estômago", "isCorrect": false}, {"text": "Dispersar Vento-Calor", "isCorrect": false}, {"text": "Tonificar o Rim (Yin e Yang)", "isCorrect": true}, {"text": "Eliminar Umidade do Pulmão", "isCorrect": false}]'::jsonb,
    'Taixi tonifica o Rim, fortalece lombos e joelhos e nutre Yin e Yang renal.',
    'medium', 1.0, ARRAY[v_migration_tag, 'rim', 'r3']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O R-4 (Dazhong) possui importante ação sobre:',
    'multiple_choice',
    '[{"text": "A Mente e o aspecto emocional", "isCorrect": true}, {"text": "Apenas o Intestino Delgado", "isCorrect": false}, {"text": "Exclusivamente os músculos", "isCorrect": false}, {"text": "Somente o Pulmão", "isCorrect": false}]'::jsonb,
    'R4 (Grande Campainha) acalma a mente e beneficia o Shen.',
    'medium', 1.0, ARRAY[v_migration_tag, 'rim', 'r4']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto R-6 (Zhaohai) é ponto de abertura do:',
    'multiple_choice',
    '[{"text": "Chong Mai", "isCorrect": false}, {"text": "Yin Qiao Mai", "isCorrect": true}, {"text": "Du Mai", "isCorrect": false}, {"text": "Yang Wei Mai", "isCorrect": false}]'::jsonb,
    'R6 (Zhaohai) abre o Yin Qiao Mai (Vaso Yin do Cavaleiro).',
    'medium', 1.0, ARRAY[v_migration_tag, 'rim', 'r6']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O R-7 (Fuliu) é amplamente utilizado para:',
    'multiple_choice',
    '[{"text": "Resolver Umidade e regular a sudorese", "isCorrect": true}, {"text": "Tratar apenas cefaleia", "isCorrect": false}, {"text": "Sedar o Fígado", "isCorrect": false}, {"text": "Eliminar Vento-Calor exclusivamente", "isCorrect": false}]'::jsonb,
    'Fuliu regula a água, resolve umidade e controla sudorese.',
    'medium', 1.0, ARRAY[v_migration_tag, 'rim', 'r7']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto R-10 (Yingu) apresenta como ação principal:',
    'multiple_choice',
    '[{"text": "Tonificar exclusivamente o Yang", "isCorrect": false}, {"text": "Dispersar Vento exterior", "isCorrect": false}, {"text": "Nutrir o Yin do Rim e resolver Umidade", "isCorrect": true}, {"text": "Clarear o Calor do Pulmão", "isCorrect": false}]'::jsonb,
    'Yingu nutre o Yin renal e ajuda a eliminar umidade na região inferior.',
    'medium', 1.0, ARRAY[v_migration_tag, 'rim', 'r10']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto ID-2 (Qiangu) possui como uma de suas ações:',
    'multiple_choice',
    '[{"text": "Tonificar o Yang do Rim", "isCorrect": false}, {"text": "Umedecer a garganta", "isCorrect": true}, {"text": "Fortalecer ossos e tendões", "isCorrect": false}, {"text": "Regular exclusivamente o Estômago", "isCorrect": false}]'::jsonb,
    'ID2 beneficia a garganta e umedece em quadros de secura.',
    'medium', 1.0, ARRAY[v_migration_tag, 'intestino delgado', 'id2']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto ID-3 (Houxi) é considerado:',
    'multiple_choice',
    '[{"text": "Ponto de abertura do Du Mai", "isCorrect": true}, {"text": "Ponto Luo", "isCorrect": false}, {"text": "Ponto Xi", "isCorrect": false}, {"text": "Ponto Fonte", "isCorrect": false}]'::jsonb,
    'ID3 (Houxi) é o ponto de abertura do Du Mai (Vaso Governador).',
    'medium', 1.0, ARRAY[v_migration_tag, 'intestino delgado', 'id3']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ID-3 é muito utilizado para tratar:',
    'multiple_choice',
    '[{"text": "Apenas sintomas digestivos", "isCorrect": false}, {"text": "Doenças ginecológicas", "isCorrect": false}, {"text": "Rigidez cervical e cefaleia occipital", "isCorrect": true}, {"text": "Exclusivamente doenças respiratórias", "isCorrect": false}]'::jsonb,
    'Houxi relaxa músculos do pescoço e trata cefaleia na região occipital.',
    'medium', 1.0, ARRAY[v_migration_tag, 'intestino delgado', 'id3']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo o material, o ID-3 apresenta efeito importante sobre:',
    'multiple_choice',
    '[{"text": "Apenas os músculos", "isCorrect": false}, {"text": "A Mente e a clareza mental", "isCorrect": true}, {"text": "Exclusivamente o sistema digestório", "isCorrect": false}, {"text": "Somente o Pulmão", "isCorrect": false}]'::jsonb,
    'Por abrir o Du Mai, Houxi beneficia a mente e a clareza mental.',
    'medium', 1.0, ARRAY[v_migration_tag, 'intestino delgado', 'id3']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto ID-8 (Xiaohai) possui natureza de:',
    'multiple_choice',
    '[{"text": "Ponto Fonte", "isCorrect": false}, {"text": "Ponto Madeira", "isCorrect": false}, {"text": "Ponto Mar (He)", "isCorrect": true}, {"text": "Ponto Luo", "isCorrect": false}]'::jsonb,
    'ID8 (Xiaohai) é o ponto He (Mar) do Intestino Delgado.',
    'medium', 1.0, ARRAY[v_migration_tag, 'intestino delgado', 'id8']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ID-8 é utilizado principalmente para:',
    'multiple_choice',
    '[{"text": "Resolver Umidade-Calor", "isCorrect": true}, {"text": "Nutrir o Yin do Rim", "isCorrect": false}, {"text": "Tonificar o Qi do Pulmão", "isCorrect": false}, {"text": "Regular o útero", "isCorrect": false}]'::jsonb,
    'Xiaohai clareia calor e resolve umidade-calor na região inferior.',
    'medium', 1.0, ARRAY[v_migration_tag, 'intestino delgado', 'id8']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto IG-4 (Hegu) é conhecido principalmente por:',
    'multiple_choice',
    '[{"text": "Tonificar o Rim", "isCorrect": false}, {"text": "Expelir Vento exterior e aliviar dor", "isCorrect": true}, {"text": "Nutrir Sangue do Fígado", "isCorrect": false}, {"text": "Sedar o Coração", "isCorrect": false}]'::jsonb,
    'IG4 (Hegu) é Yuan do IG — expulsa o exterior, alivia dor e regula a face.',
    'medium', 1.0, ARRAY[v_migration_tag, 'intestino grosso', 'ig4']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O IG-4 é contraindicado principalmente durante:',
    'multiple_choice',
    '[{"text": "A infância", "isCorrect": false}, {"text": "Quadros febris", "isCorrect": false}, {"text": "Gravidez", "isCorrect": true}, {"text": "Menstruação", "isCorrect": false}]'::jsonb,
    'Hegu é contraindicado na gravidez por risco de induzir trabalho de parto.',
    'medium', 1.0, ARRAY[v_migration_tag, 'intestino grosso', 'ig4']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A combinação entre IG-4 e F-3 recebe o nome de:',
    'multiple_choice',
    '[{"text": "Portões do Céu", "isCorrect": false}, {"text": "Quatro Portões", "isCorrect": true}, {"text": "Caminho do Yang", "isCorrect": false}, {"text": "União dos Vasos", "isCorrect": false}]'::jsonb,
    'IG4 + F3 = Quatro Portões (Si Guan), clássica para dor e estase de Qi/Sangue.',
    'medium', 1.0, ARRAY[v_migration_tag, 'intestino grosso', 'fígado']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto IG-11 (Quchi) apresenta forte ação em:',
    'multiple_choice',
    '[{"text": "Clarear Calor e resolver Umidade", "isCorrect": true}, {"text": "Nutrir Yin do Rim", "isCorrect": false}, {"text": "Regular apenas o Estômago", "isCorrect": false}, {"text": "Tonificar exclusivamente o Pulmão", "isCorrect": false}]'::jsonb,
    'Quchi (Cotovelo do Pântano) clareia calor e elimina umidade.',
    'medium', 1.0, ARRAY[v_migration_tag, 'intestino grosso', 'ig11']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O IG-20 (Yingxiang) é amplamente utilizado para tratar:',
    'multiple_choice',
    '[{"text": "Dor lombar crônica", "isCorrect": false}, {"text": "Distúrbios menstruais", "isCorrect": false}, {"text": "Problemas nasais como rinite e sinusite", "isCorrect": true}, {"text": "Apenas dores articulares", "isCorrect": false}]'::jsonb,
    'Yingxiang (Bem-vindo ao Perfume) trata nariz, sinusite e rinite.',
    'medium', 1.0, ARRAY[v_migration_tag, 'intestino grosso', 'ig20']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto TA-4 (Yangchi) possui como função importante:',
    'multiple_choice',
    '[{"text": "Beneficiar os ouvidos e promover transformação dos fluidos", "isCorrect": true}, {"text": "Nutrir exclusivamente o Sangue", "isCorrect": false}, {"text": "Sedar o Intestino Grosso", "isCorrect": false}, {"text": "Dispersar apenas Vento-Calor", "isCorrect": false}]'::jsonb,
    'TA4 (Yangchi) beneficia ouvidos, transforma fluidos e regula o San Jiao.',
    'medium', 1.0, ARRAY[v_migration_tag, 'triplo aquecedor', 'ta4']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto TA-6 (Zhigou) é muito utilizado para:',
    'multiple_choice',
    '[{"text": "Regular o Qi e beneficiar tórax e região costal", "isCorrect": true}, {"text": "Nutrir Yin do Rim", "isCorrect": false}, {"text": "Fortalecer exclusivamente os ossos", "isCorrect": false}, {"text": "Tonificar apenas o Pulmão", "isCorrect": false}]'::jsonb,
    'Zhigou (Braço do Obstáculo) move o Qi do TA e alivia dor costal e torácica.',
    'medium', 1.0, ARRAY[v_migration_tag, 'triplo aquecedor', 'ta6']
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
    'Exercício sobre meridianos do Rim, Intestino Delgado, Intestino Grosso e Triplo Aquecedor.',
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
WHERE es.title = 'Menu de exercícios — Meridianos, localização e função dos pontos'
ORDER BY e.order_index;
