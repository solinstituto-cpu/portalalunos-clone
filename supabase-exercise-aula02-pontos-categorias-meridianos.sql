-- =============================================================================
-- EXERCÍCIOS: Aula 02 - Métodos e Categorias de Pontos
-- Disciplina: Meridianos, localização e função dos pontos
-- Curso: Acupuntura na Medicina Tradicional Chinesa
-- =============================================================================

DO $$
DECLARE
  v_course_id UUID;
  v_disciplina_id UUID;
  v_set_id UUID;
  v_exercise_id UUID;
  v_migration_tag TEXT := 'aula02-pontos-categorias-mtc';
  v_set_title TEXT := 'Menu de exercícios — Meridianos, localização e função dos pontos';
  v_exercise_title TEXT := 'Aula 02 - Métodos e Categorias de Pontos';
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
    'Os Pontos Fonte (Yuan) são utilizados principalmente para:',
    'multiple_choice',
    '[{"text": "Sedar exclusivamente meridianos Yang", "isCorrect": false}, {"text": "Regular apenas emoções", "isCorrect": false}, {"text": "Tonificar Sistemas Internos Deficientes", "isCorrect": true}, {"text": "Tratar apenas dores musculares", "isCorrect": false}]'::jsonb,
    'Os pontos Yuan tonificam o Qi original e os órgãos Zang-Fu em deficiência.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos fonte']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo o Nan Jing, o Qi Original localiza-se:',
    'multiple_choice',
    '[{"text": "No Pulmão", "isCorrect": false}, {"text": "Entre os dois rins", "isCorrect": true}, {"text": "No Baço", "isCorrect": false}, {"text": "No Coração", "isCorrect": false}]'::jsonb,
    'O Yuan Qi tem sua raiz no Rim, entre os dois rins (Ming Men).',
    'medium', 1.0, ARRAY[v_migration_tag, 'qi original']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Triplo Aquecedor atua como:',
    'multiple_choice',
    '[{"text": "Fonte de Sangue", "isCorrect": false}, {"text": "Controlador dos ossos", "isCorrect": false}, {"text": "Embaixador do Qi Original", "isCorrect": true}, {"text": "Meridiano de sedação", "isCorrect": false}]'::jsonb,
    'O TA distribui o Yuan Qi pelo corpo como embaixador da energia original.',
    'medium', 1.0, ARRAY[v_migration_tag, 'triplo aquecedor']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto Fonte do Pulmão é:',
    'multiple_choice',
    '[{"text": "P7", "isCorrect": false}, {"text": "P5", "isCorrect": false}, {"text": "P1", "isCorrect": false}, {"text": "P9", "isCorrect": true}]'::jsonb,
    'P9 (Taiyuan) é o ponto Yuan do meridiano do Pulmão.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos fonte', 'pulmão']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto Fonte do Fígado corresponde ao:',
    'multiple_choice',
    '[{"text": "F3", "isCorrect": true}, {"text": "F5", "isCorrect": false}, {"text": "F8", "isCorrect": false}, {"text": "F14", "isCorrect": false}]'::jsonb,
    'F3 (Taichong) é o ponto Yuan do Fígado.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos fonte', 'fígado']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto Fonte do Intestino Grosso é:',
    'multiple_choice',
    '[{"text": "IG11", "isCorrect": false}, {"text": "IG6", "isCorrect": false}, {"text": "IG4", "isCorrect": false}, {"text": "IG7", "isCorrect": true}]'::jsonb,
    'IG7 (Wenliu) é o ponto Yuan do Intestino Grosso.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos fonte', 'intestino grosso']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Rubor e calor observados nos pontos Fonte indicam:',
    'multiple_choice',
    '[{"text": "Deficiência de Sangue", "isCorrect": false}, {"text": "Estado de excesso ou calor interno", "isCorrect": true}, {"text": "Deficiência de Qi exclusivamente", "isCorrect": false}, {"text": "Presença de frio interno", "isCorrect": false}]'::jsonb,
    'Calor e rubor nos Yuan sugerem excesso ou calor no órgão correspondente.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos fonte', 'diagnóstico']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Depressão, palidez e flacidez nos pontos Fonte sugerem:',
    'multiple_choice',
    '[{"text": "Excesso de Yang", "isCorrect": false}, {"text": "Vento-Calor", "isCorrect": false}, {"text": "Estado de Deficiência", "isCorrect": true}, {"text": "Excesso de Sangue", "isCorrect": false}]'::jsonb,
    'Deformidades cavitadas ou flácidas nos Yuan indicam deficiência.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos fonte', 'diagnóstico']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto F3 pode ser utilizado para:',
    'multiple_choice',
    '[{"text": "Sedar exclusivamente o Rim", "isCorrect": false}, {"text": "Dominar o Yang do Fígado e desbloquear Qi e Sangue", "isCorrect": true}, {"text": "Tonificar o Pulmão", "isCorrect": false}, {"text": "Regular apenas o Estômago", "isCorrect": false}]'::jsonb,
    'F3 (Yuan do Fígado) regula Qi e Sangue do Fígado e domina o Yang hepático.',
    'medium', 1.0, ARRAY[v_migration_tag, 'fígado', 'f3']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os Meridianos de Conexão (Lo ou Luo Mai) possuem função de:',
    'multiple_choice',
    '[{"text": "Interromper a circulação energética", "isCorrect": false}, {"text": "Produzir exclusivamente Wei Qi", "isCorrect": false}, {"text": "Conectar Yin e Yang", "isCorrect": true}, {"text": "Atuar apenas nos tendões", "isCorrect": false}]'::jsonb,
    'Os canais Luo conectam o par Yin-Yang e tratam patologias dos vasos colaterais.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos luo']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto Lo do Pulmão corresponde ao:',
    'multiple_choice',
    '[{"text": "P9", "isCorrect": false}, {"text": "P7", "isCorrect": true}, {"text": "P6", "isCorrect": false}, {"text": "P5", "isCorrect": false}]'::jsonb,
    'P7 (Lieque) é o ponto Luo do Pulmão.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos luo', 'pulmão']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto Lo do Estômago é:',
    'multiple_choice',
    '[{"text": "E36", "isCorrect": false}, {"text": "E40", "isCorrect": true}, {"text": "E42", "isCorrect": false}, {"text": "E37", "isCorrect": false}]'::jsonb,
    'E40 (Fenglong) é o ponto Luo do Estômago.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos luo', 'estômago']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O método Lo-Fonte tem como objetivo principal:',
    'multiple_choice',
    '[{"text": "Regular a distribuição energética entre meridianos acoplados", "isCorrect": true}, {"text": "Substituir os pontos Fonte", "isCorrect": false}, {"text": "Atuar apenas em patologias emocionais", "isCorrect": false}, {"text": "Tonificar exclusivamente meridianos Yang", "isCorrect": false}]'::jsonb,
    'Lo-Fonte equilibra a energia entre meridianos acoplados (ex.: Pulmão e IG).',
    'medium', 1.0, ARRAY[v_migration_tag, 'lo-fonte']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Em um quadro de Estômago hiperativo e Baço hipoativo, pode-se utilizar:',
    'multiple_choice',
    '[{"text": "Sedar E40 e tonificar BP4", "isCorrect": true}, {"text": "Tonificar E42 e sedar BP3", "isCorrect": false}, {"text": "Sedar BP4 e tonificar E40", "isCorrect": false}, {"text": "Sedar R4 e tonificar B58", "isCorrect": false}]'::jsonb,
    'Sedar o Luo do Estômago (E40) e tonificar o Yuan do Baço (BP4) redistribui a energia.',
    'hard', 1.0, ARRAY[v_migration_tag, 'lo-fonte']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Durante uma invasão por Vento-Frio, é contraindicado:',
    'multiple_choice',
    '[{"text": "Estimular moderadamente P7", "isCorrect": false}, {"text": "Estimular moderadamente P7 e IG4", "isCorrect": false}, {"text": "Sedar P7 e tonificar IG4", "isCorrect": true}, {"text": "Utilizar pontos Lo", "isCorrect": false}]'::jsonb,
    'Em Vento-Frio exterior, sedar P7 (Luo) e tonificar IG4 (Yuan) prejudica a liberação do exterior.',
    'hard', 1.0, ARRAY[v_migration_tag, 'lo-fonte', 'vento frio']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os oito Pontos de Influência (Hui) controlam estruturas como:',
    'multiple_choice',
    '[{"text": "Somente vísceras", "isCorrect": false}, {"text": "Energia, sangue, tendões e ossos", "isCorrect": true}, {"text": "Apenas músculos", "isCorrect": false}, {"text": "Exclusivamente órgãos Yin", "isCorrect": false}]'::jsonb,
    'Os Hui influenciam órgãos, Qi, sangue, medula, ossos, tendões, vasos e yin dos vísceras.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos hui']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto de influência do Sangue é:',
    'multiple_choice',
    '[{"text": "VC17", "isCorrect": false}, {"text": "VB39", "isCorrect": false}, {"text": "F13", "isCorrect": false}, {"text": "B17", "isCorrect": true}]'::jsonb,
    'B17 (Geshu) é o ponto Hui do Sangue.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos hui']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto de influência dos Tendões corresponde ao:',
    'multiple_choice',
    '[{"text": "VB34", "isCorrect": true}, {"text": "B11", "isCorrect": false}, {"text": "P9", "isCorrect": false}, {"text": "VC12", "isCorrect": false}]'::jsonb,
    'VB34 (Yanglingquan) é o ponto Hui dos Tendões.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos hui']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os Pontos Ho (união inferior) localizam-se principalmente:',
    'multiple_choice',
    '[{"text": "Nos canais Yin dos membros superiores", "isCorrect": false}, {"text": "Nos canais Yang dos membros inferiores", "isCorrect": true}, {"text": "Apenas nos vasos extraordinários", "isCorrect": false}, {"text": "Nos meridianos Luo", "isCorrect": false}]'::jsonb,
    'Os pontos He (Mar) estão nos meridianos Yang dos membros inferiores (joelho/tornozelo).',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos he']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os Pontos Xi (Fenda) são especialmente utilizados em:',
    'multiple_choice',
    '[{"text": "Distúrbios energéticos agudos", "isCorrect": true}, {"text": "Apenas doenças crônicas", "isCorrect": false}, {"text": "Exclusivamente síndromes emocionais", "isCorrect": false}, {"text": "Tonificação do Yin", "isCorrect": false}]'::jsonb,
    'Xi (cleft) trata emergências e quadros agudos de dor ou estase no meridiano.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos xi']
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
    'Exercício sobre Pontos Fonte, Lo, Xi, Bei-Shu, Mu, Hui e métodos Lo-Fonte.',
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
