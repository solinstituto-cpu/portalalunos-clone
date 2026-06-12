-- =============================================================================
-- EXERCÍCIOS: Aula 07 - Meridianos da Vesícula Biliar e do Fígado
-- Disciplina: Meridianos, localização e função dos pontos
-- Curso: Acupuntura na Medicina Tradicional Chinesa
-- =============================================================================

DO $$
DECLARE
  v_course_id UUID;
  v_disciplina_id UUID;
  v_set_id UUID;
  v_exercise_id UUID;
  v_migration_tag TEXT := 'aula07-vb-figado-mtc';
  v_set_title TEXT := 'Menu de exercícios — Meridianos, localização e função dos pontos';
  v_exercise_title TEXT := 'Aula 07 - Meridianos da Vesícula Biliar e do Fígado';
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
    'O Meridiano da Vesícula Biliar possui:',
    'multiple_choice',
    '[{"text": "14 pontos", "isCorrect": false}, {"text": "67 pontos", "isCorrect": false}, {"text": "44 pontos", "isCorrect": true}, {"text": "52 pontos", "isCorrect": false}]'::jsonb,
    'O meridiano da Vesícula Biliar (VB) possui 44 pontos de acupuntura.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vesicula biliar']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto VB43 (Xiaxi) pertence ao movimento:',
    'multiple_choice',
    '[{"text": "Água", "isCorrect": true}, {"text": "Madeira", "isCorrect": false}, {"text": "Fogo", "isCorrect": false}, {"text": "Metal", "isCorrect": false}]'::jsonb,
    'VB43 (Xiaxi) é ponto Água (Shui) no sistema dos 5 Shu da Vesícula Biliar.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vesicula biliar', 'vb43']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Uma das ações do VB43 é:',
    'multiple_choice',
    '[{"text": "Nutrir o Sangue do Fígado", "isCorrect": false}, {"text": "Harmonizar o Qi da Vesícula Biliar", "isCorrect": true}, {"text": "Tonificar o Rim", "isCorrect": false}, {"text": "Sedar o Pulmão", "isCorrect": false}]'::jsonb,
    'Xiaxi harmoniza o Qi da Vesícula Biliar e beneficia a cabeça.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vesicula biliar', 'vb43']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O VB43 pode ser utilizado em casos de:',
    'multiple_choice',
    '[{"text": "Apenas dor lombar", "isCorrect": false}, {"text": "Exclusivamente constipação", "isCorrect": false}, {"text": "Tontura, vertigem e zumbido", "isCorrect": true}, {"text": "Somente palpitações", "isCorrect": false}]'::jsonb,
    'VB43 trata tontura, vertigem, zumbido e distúrbios da região cefálica.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vesicula biliar', 'vb43']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto VB41 (Zulinqi) é ponto de abertura do:',
    'multiple_choice',
    '[{"text": "Chong Mai", "isCorrect": false}, {"text": "Dai Mai", "isCorrect": true}, {"text": "Ren Mai", "isCorrect": false}, {"text": "Yin Wei Mai", "isCorrect": false}]'::jsonb,
    'VB41 (Zulinqi) abre o Dai Mai (Vaso Cinto).',
    'medium', 1.0, ARRAY[v_migration_tag, 'vesicula biliar', 'vb41']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Uma das funções do VB41 é:',
    'multiple_choice',
    '[{"text": "Fortalecer exclusivamente o Yang do Rim", "isCorrect": false}, {"text": "Nutrir apenas o Sangue", "isCorrect": false}, {"text": "Promover o suave fluxo do Qi", "isCorrect": true}, {"text": "Regular somente o Pulmão", "isCorrect": false}]'::jsonb,
    'Zulinqi promove o fluxo suave do Qi e harmoniza o Dai Mai.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vesicula biliar', 'vb41']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O VB40 (Qiuxu) é classificado como:',
    'multiple_choice',
    '[{"text": "Ponto Fonte (Yuan)", "isCorrect": true}, {"text": "Ponto Luo", "isCorrect": false}, {"text": "Ponto Mar", "isCorrect": false}, {"text": "Ponto Xi", "isCorrect": false}]'::jsonb,
    'Qiuxu é o Ponto Fonte (Yuan) da Vesícula Biliar.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vesicula biliar', 'vb40']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo o material, o VB40 pode fortalecer:',
    'multiple_choice',
    '[{"text": "Apenas o Pulmão", "isCorrect": false}, {"text": "O aspecto mental da Vesícula Biliar", "isCorrect": true}, {"text": "Exclusivamente os rins", "isCorrect": false}, {"text": "Somente o sistema digestivo", "isCorrect": false}]'::jsonb,
    'VB40 fortalece a coragem e o aspecto mental/psíquico associado à VB.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vesicula biliar', 'vb40']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O VB38 (Yangfu) é utilizado principalmente para:',
    'multiple_choice',
    '[{"text": "Tonificar o Qi do Baço", "isCorrect": false}, {"text": "Nutrir o Yin do Rim", "isCorrect": false}, {"text": "Clarear o Fogo do Fígado", "isCorrect": true}, {"text": "Regular a menstruação exclusivamente", "isCorrect": false}]'::jsonb,
    'Yangfu (Yang Accumulation) clareia o Fogo do Fígado e da Vesícula Biliar.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vesicula biliar', 'vb38']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto VB34 (Yanglingquan) é considerado:',
    'multiple_choice',
    '[{"text": "Mestre dos músculos e tendões", "isCorrect": true}, {"text": "Ponto Fonte do Fígado", "isCorrect": false}, {"text": "Ponto Luo da Vesícula Biliar", "isCorrect": false}, {"text": "Ponto Mar do Rim", "isCorrect": false}]'::jsonb,
    'Yanglingquan é o ponto influente (Mestre) dos músculos e tendões.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vesicula biliar', 'vb34']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O VB34 é amplamente utilizado para:',
    'multiple_choice',
    '[{"text": "Resolver Umidade-Calor no Fígado e Vesícula Biliar", "isCorrect": true}, {"text": "Sedar o Coração", "isCorrect": false}, {"text": "Nutrir apenas o Sangue", "isCorrect": false}, {"text": "Tonificar o Pulmão", "isCorrect": false}]'::jsonb,
    'VB34 resolve Umidade-Calor do par Fígado-Vesícula Biliar.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vesicula biliar', 'vb34']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo o material, o VB34 é importante no tratamento de:',
    'multiple_choice',
    '[{"text": "Apenas doenças respiratórias", "isCorrect": false}, {"text": "Exclusivamente infertilidade", "isCorrect": false}, {"text": "Síndrome Bi e sequelas de AVC", "isCorrect": true}, {"text": "Somente cefaleia frontal", "isCorrect": false}]'::jsonb,
    'Yanglingquan trata Bi síndrome, contraturas e sequelas de AVC.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vesicula biliar', 'vb34']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Meridiano do Fígado possui:',
    'multiple_choice',
    '[{"text": "44 pontos", "isCorrect": false}, {"text": "14 pontos", "isCorrect": true}, {"text": "67 pontos", "isCorrect": false}, {"text": "52 pontos", "isCorrect": false}]'::jsonb,
    'O meridiano do Fígado (F) possui 14 pontos de acupuntura.',
    'easy', 1.0, ARRAY[v_migration_tag, 'figado']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto F-2 (Xingjian) é considerado:',
    'multiple_choice',
    '[{"text": "Ponto Terra", "isCorrect": false}, {"text": "Ponto Luo", "isCorrect": false}, {"text": "Ponto Fogo e de drenagem", "isCorrect": true}, {"text": "Ponto Mar", "isCorrect": false}]'::jsonb,
    'F-2 (Xingjian) é ponto Fogo (Huo) e ponto de sedação/drenagem do Fígado.',
    'medium', 1.0, ARRAY[v_migration_tag, 'figado', 'f2']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Uma das principais ações do F-2 é:',
    'multiple_choice',
    '[{"text": "Drenar o Fogo do Fígado", "isCorrect": true}, {"text": "Tonificar o Yang do Rim", "isCorrect": false}, {"text": "Sedar o Pulmão", "isCorrect": false}, {"text": "Nutrir exclusivamente o Sangue", "isCorrect": false}]'::jsonb,
    'Xingjian (Interseção) drena o Fogo ascendente do Fígado.',
    'medium', 1.0, ARRAY[v_migration_tag, 'figado', 'f2']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O F-2 pode ser indicado para:',
    'multiple_choice',
    '[{"text": "Apenas dores articulares", "isCorrect": false}, {"text": "Explosões de raiva e olhos vermelhos", "isCorrect": true}, {"text": "Exclusivamente rinite", "isCorrect": false}, {"text": "Somente lombalgia", "isCorrect": false}]'::jsonb,
    'F-2 trata irritabilidade, raiva, olhos vermelhos e cefaleia temporal.',
    'medium', 1.0, ARRAY[v_migration_tag, 'figado', 'f2']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto F-3 (Taichong) é classificado como:',
    'multiple_choice',
    '[{"text": "Ponto Fonte e Ponto Terra", "isCorrect": true}, {"text": "Ponto Luo", "isCorrect": false}, {"text": "Ponto Mar", "isCorrect": false}, {"text": "Ponto Xi", "isCorrect": false}]'::jsonb,
    'Taichong é Ponto Fonte (Yuan) e Ponto Shu-Terra do Fígado.',
    'medium', 1.0, ARRAY[v_migration_tag, 'figado', 'f3']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo o material, a combinação entre F-3 e IG-4 recebe o nome de:',
    'multiple_choice',
    '[{"text": "Caminho Yang", "isCorrect": false}, {"text": "Portão Celestial", "isCorrect": false}, {"text": "Quatro Portões", "isCorrect": true}, {"text": "União dos Vasos", "isCorrect": false}]'::jsonb,
    'F-3 + IG-4 formam a combinação clássica Quatro Portões (Siguan).',
    'medium', 1.0, ARRAY[v_migration_tag, 'figado', 'f3']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O F-3 é um importante ponto ginecológico porque:',
    'multiple_choice',
    '[{"text": "Atua apenas sobre o Rim", "isCorrect": false}, {"text": "Ativa o VC", "isCorrect": true}, {"text": "Sedar o Pulmão", "isCorrect": false}, {"text": "Regula somente o Intestino Grosso", "isCorrect": false}]'::jsonb,
    'Taichong regula o Qi do Fígado e ativa o Chong Mai (VC).',
    'medium', 1.0, ARRAY[v_migration_tag, 'figado', 'f3']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto F-8 (Ququan) é utilizado especialmente para:',
    'multiple_choice',
    '[{"text": "Nutrir o Sangue do Fígado e tratar Umidade do Aquecedor Inferior", "isCorrect": true}, {"text": "Sedar o Coração", "isCorrect": false}, {"text": "Tonificar exclusivamente o Yang do Rim", "isCorrect": false}, {"text": "Dispersar Vento-Calor externo", "isCorrect": false}]'::jsonb,
    'Ququan (Fonte da Primavera) nutre Sangue do Fígado e elimina Umidade no AI.',
    'medium', 1.0, ARRAY[v_migration_tag, 'figado', 'f8']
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
    'Exercício sobre os Meridianos da Vesícula Biliar (44 pontos) e do Fígado (14 pontos).',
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
    6,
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
