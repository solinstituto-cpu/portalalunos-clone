-- =============================================================================
-- EXERCÍCIOS: Fatores Patogênicos Externos, Internos e Emoções
-- Disciplina: Estudos da Medicina Chinesa
-- Curso: Acupuntura na Medicina Tradicional Chinesa
-- Conjunto: Menu de exercícios — Estudos da Medicina Chinesa (mesmo do Yin-Yang)
-- =============================================================================
-- Como rodar:
--   1) Garanta que supabase-exercises-system.sql já foi executado.
--   2) Rode supabase-exercise-yin-yang-estudos-mtc.sql antes (cria o conjunto),
--      ou este script cria o conjunto se ainda não existir.
--   3) Reexecução: remove apenas este exercício e suas questões, e recria.
-- =============================================================================

DO $$
DECLARE
  v_course_id UUID;
  v_disciplina_id UUID;
  v_set_id UUID;
  v_exercise_id UUID;
  v_migration_tag TEXT := 'fatores-patogenicos-mtc';
  v_set_title TEXT := 'Menu de exercícios — Estudos da Medicina Chinesa';
  v_exercise_title TEXT := 'Fatores Patogênicos Externos, Internos e Emoções';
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

  -- Reexecução segura (somente este exercício)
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

  -- Conjunto existente ou novo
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

  -- ============= QUESTÕES (20) =============

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Na Medicina Tradicional Chinesa, os agentes patogênicos são classificados em:',
    'multiple_choice',
    '[{"text": "Apenas fatores externos", "isCorrect": false}, {"text": "Fatores externos, internos e relacionados ao estilo de vida", "isCorrect": true}, {"text": "Somente emoções e alimentação", "isCorrect": false}, {"text": "Apenas fatores hereditários", "isCorrect": false}]'::jsonb,
    'A etiologia na MTC inclui fatores externos (clima), internos (emoções, estilo de vida) e outros agentes.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fatores patogênicos']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Entre os Seis Fatores Patogênicos Externos encontra-se:',
    'multiple_choice',
    '[{"text": "Alegria", "isCorrect": false}, {"text": "Trauma", "isCorrect": false}, {"text": "Vento", "isCorrect": true}, {"text": "Parasitas", "isCorrect": false}]'::jsonb,
    'Os Seis Fatores Externos são: Vento, Frio, Calor/Calor de Verão, Umidade, Secura e Fogo/Calor.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fatores patogênicos']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Vento patogênico está relacionado principalmente:',
    'multiple_choice',
    '[{"text": "Ao Metal e ao outono", "isCorrect": false}, {"text": "À Madeira e à primavera", "isCorrect": true}, {"text": "À Água e ao inverno", "isCorrect": false}, {"text": "À Terra e à canícula", "isCorrect": false}]'::jsonb,
    'O Vento associa-se ao Fígado (Madeira) e à estação da primavera.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fatores patogênicos', 'vento']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Uma característica importante do Vento patogênico é:',
    'multiple_choice',
    '[{"text": "Natureza Yin", "isCorrect": false}, {"text": "Tendência à imobilidade", "isCorrect": false}, {"text": "Tendência a agredir a parte baixa do corpo", "isCorrect": false}, {"text": "Capacidade de gerar mudanças rápidas", "isCorrect": true}]'::jsonb,
    'O Vento é móvel, changeante e tende a provocar sintomas que mudam de local ou intensidade.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fatores patogênicos', 'vento']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Entre os sinais do Vento patogênico, podemos citar:',
    'multiple_choice',
    '[{"text": "Dor fixa e profunda", "isCorrect": false}, {"text": "Temor ao vento", "isCorrect": true}, {"text": "Constipação intensa", "isCorrect": false}, {"text": "Edema localizado exclusivamente nos pés", "isCorrect": false}]'::jsonb,
    'Aversão ou medo do vento (aversion to wind) é manifestação clássica da invasão pelo Vento.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fatores patogênicos', 'vento']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Frio patogênico possui natureza predominantemente:',
    'multiple_choice',
    '[{"text": "Yang", "isCorrect": false}, {"text": "Quente", "isCorrect": false}, {"text": "Yin", "isCorrect": true}, {"text": "Seca", "isCorrect": false}]'::jsonb,
    'O Frio é um fator Yin que contrai, retarda e resfria.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fatores patogênicos', 'frio']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Frio patogênico tende a:',
    'multiple_choice',
    '[{"text": "Consumir líquidos corporais", "isCorrect": false}, {"text": "Prejudicar o Yang", "isCorrect": true}, {"text": "Produzir calor interno", "isCorrect": false}, {"text": "Favorecer hiperatividade", "isCorrect": false}]'::jsonb,
    'O Frio prejudica o Yang, reduzindo calor e atividade funcional.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fatores patogênicos', 'frio']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'São sintomas comuns do Frio patogênico:',
    'multiple_choice',
    '[{"text": "Sede intensa e suor abundante", "isCorrect": false}, {"text": "Rubor facial e agitação", "isCorrect": false}, {"text": "Dores que repuxam e contraturas", "isCorrect": true}, {"text": "Tosse seca e pele áspera", "isCorrect": false}]'::jsonb,
    'O Frio contrai os canais e tecidos, gerando dor em repuxo e rigidez.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fatores patogênicos', 'frio']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Calor de Verão normalmente está associado:',
    'multiple_choice',
    '[{"text": "Ao inverno", "isCorrect": false}, {"text": "À secura extrema", "isCorrect": false}, {"text": "À umidade", "isCorrect": true}, {"text": "Ao frio interno", "isCorrect": false}]'::jsonb,
    'O Calor de Verão (Shu) caracteriza-se pelo calor com umidade, típico do verão.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fatores patogênicos']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Uma característica do Calor de Verão é:',
    'multiple_choice',
    '[{"text": "Natureza Yin", "isCorrect": false}, {"text": "Tendência a danificar os líquidos corporais", "isCorrect": true}, {"text": "Tendência à lentidão metabólica", "isCorrect": false}, {"text": "Obstrução do Yang", "isCorrect": false}]'::jsonb,
    'O calor consome Jin Ye (líquidos corporais), podendo causar sede e desidratação.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fatores patogênicos']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A Umidade patogênica possui como característica:',
    'multiple_choice',
    '[{"text": "Natureza Yang", "isCorrect": false}, {"text": "Leveza e rapidez", "isCorrect": false}, {"text": "Sensação de peso e viscosidade", "isCorrect": true}, {"text": "Ressecamento intenso", "isCorrect": false}]'::jsonb,
    'A Umidade é pesada, viscosa e tende a obstruir o fluxo do Qi.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fatores patogênicos', 'umidade']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A Umidade tende a prejudicar principalmente o:',
    'multiple_choice',
    '[{"text": "Pulmão", "isCorrect": false}, {"text": "Coração", "isCorrect": false}, {"text": "Rim", "isCorrect": false}, {"text": "Baço", "isCorrect": true}]'::jsonb,
    'O Baço-Pâncreas governa a transformação e transporte; a Umidade afeta-o diretamente.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fatores patogênicos', 'umidade']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A Secura está relacionada principalmente:',
    'multiple_choice',
    '[{"text": "Ao verão", "isCorrect": false}, {"text": "Ao outono", "isCorrect": true}, {"text": "À primavera", "isCorrect": false}, {"text": "À canícula", "isCorrect": false}]'::jsonb,
    'A Secura associa-se ao outono e ao elemento Metal.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fatores patogênicos', 'secura']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O órgão mais afetado pela Secura patogênica é o:',
    'multiple_choice',
    '[{"text": "Fígado", "isCorrect": false}, {"text": "Baço", "isCorrect": false}, {"text": "Pulmão", "isCorrect": true}, {"text": "Rim", "isCorrect": false}]'::jsonb,
    'A Secura resseca os líquidos e prejudica especialmente o Pulmão.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fatores patogênicos', 'secura']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Calor/Fogo patogênico possui tendência de:',
    'multiple_choice',
    '[{"text": "Descer", "isCorrect": false}, {"text": "Consumir Qi e líquidos corporais", "isCorrect": true}, {"text": "Produzir frio interno", "isCorrect": false}, {"text": "Fortalecer o Yin", "isCorrect": false}]'::jsonb,
    'O Fogo/Calor flui para cima e consome Qi e líquidos corporais.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fatores patogênicos']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os “Cinco Males Internos” relacionam-se à disfunção:',
    'multiple_choice',
    '[{"text": "Apenas dos ossos e músculos", "isCorrect": false}, {"text": "Exclusivamente emocional", "isCorrect": false}, {"text": "Do Qi, Sangue, líquidos corporais e órgãos Zang Fu", "isCorrect": true}, {"text": "Apenas do sistema digestório", "isCorrect": false}]'::jsonb,
    'Os Cinco Males Internos (estagnação de Qi, Sangue, umidade/fleuma, calor e alimento) afetam substâncias e órgãos.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fatores patogênicos', 'internos']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Na Medicina Chinesa, a emoção que mais afeta o Fígado é:',
    'multiple_choice',
    '[{"text": "Tristeza", "isCorrect": false}, {"text": "Medo", "isCorrect": false}, {"text": "Alegria", "isCorrect": false}, {"text": "Raiva", "isCorrect": true}]'::jsonb,
    'A Raiva (ou frustração) estagna o Qi do Fígado.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fatores patogênicos', 'emoções']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Pensamento e a Preocupação afetam principalmente qual órgão?',
    'multiple_choice',
    '[{"text": "Pulmão", "isCorrect": false}, {"text": "Baço", "isCorrect": true}, {"text": "Rim", "isCorrect": false}, {"text": "Coração", "isCorrect": false}]'::jsonb,
    'O excesso de pensamento e preocupação prejudica o Baço-Pâncreas.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fatores patogênicos', 'emoções']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A Tristeza ou Melancolia afeta principalmente o:',
    'multiple_choice',
    '[{"text": "Pulmão", "isCorrect": true}, {"text": "Fígado", "isCorrect": false}, {"text": "Baço", "isCorrect": false}, {"text": "Estômago", "isCorrect": false}]'::jsonb,
    'A Tristeza consome ou dispersa o Qi do Pulmão.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fatores patogênicos', 'emoções']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A estase de sangue caracteriza-se por dor:',
    'multiple_choice',
    '[{"text": "Difusa e migratória", "isCorrect": false}, {"text": "Fixa, tipo facada ou picada", "isCorrect": true}, {"text": "Exclusivamente emocional", "isCorrect": false}, {"text": "Que melhora apenas com repouso absoluto", "isCorrect": false}]'::jsonb,
    'A estase de Xue produz dor fixa, intensa, em pontada ou facada.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fatores patogênicos', 'sangue']
  );

  -- ============= EXERCÍCIO NO CONJUNTO EXISTENTE =============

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
    'Exercício sobre os Seis Fatores Externos, fatores internos e a relação das emoções com os órgãos na MTC.',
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
    1,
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

-- Verificação: exercícios do menu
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
