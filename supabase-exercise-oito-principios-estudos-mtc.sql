-- =============================================================================
-- EXERCÍCIOS: Oito Princípios — Critérios de Diagnóstico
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
  v_migration_tag TEXT := 'oito-principios-mtc';
  v_set_title TEXT := 'Menu de exercícios — Estudos da Medicina Chinesa';
  v_exercise_title TEXT := 'Oito Princípios — Critérios de Diagnóstico';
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
    'Os Oito Princípios da Medicina Tradicional Chinesa são utilizados para:',
    'multiple_choice',
    '[{"text": "Definir apenas tratamentos fitoterápicos", "isCorrect": false}, {"text": "Realizar exclusivamente diagnóstico emocional", "isCorrect": false}, {"text": "Identificar padrões e compreender a natureza da desarmonia", "isCorrect": true}, {"text": "Avaliar apenas doenças externas", "isCorrect": false}]'::jsonb,
    'Os Oito Princípios orientam a diferenciação sindrômica e a compreensão da desarmonia.',
    'medium', 1.0, ARRAY[v_migration_tag, 'oito princípios']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Entre os Oito Princípios estão:',
    'multiple_choice',
    '[{"text": "Madeira, Fogo, Terra e Metal", "isCorrect": false}, {"text": "Yin, Yang, Frio e Calor", "isCorrect": true}, {"text": "Jing, Shen, Qi e Xue", "isCorrect": false}, {"text": "Pulmão, Baço, Rim e Fígado", "isCorrect": false}]'::jsonb,
    'Os quatro pares são: Yin/Yang, Interior/Exterior, Frio/Calor e Deficiência/Excesso.',
    'medium', 1.0, ARRAY[v_migration_tag, 'oito princípios']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A diferenciação entre Excesso e Deficiência considera principalmente:',
    'multiple_choice',
    '[{"text": "Apenas a idade do paciente", "isCorrect": false}, {"text": "A presença de dor muscular", "isCorrect": false}, {"text": "A presença de fator patogênico e a força do Qi do corpo", "isCorrect": true}, {"text": "Somente a intensidade da febre", "isCorrect": false}]'::jsonb,
    'Excesso implica patógeno presente com Qi relativamente forte; Deficiência implica Qi debilitado.',
    'medium', 1.0, ARRAY[v_migration_tag, 'oito princípios', 'excesso deficiência']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Uma condição de Excesso caracteriza-se por:',
    'multiple_choice',
    '[{"text": "Ausência de fator patogênico", "isCorrect": false}, {"text": "Qi corporal relativamente intacto e presença de fator patogênico", "isCorrect": true}, {"text": "Deficiência severa de Yin", "isCorrect": false}, {"text": "Falta de sintomas clínicos", "isCorrect": false}]'::jsonb,
    'No Excesso, o corpo ainda tem força para combater o fator patogênico invasor.',
    'medium', 1.0, ARRAY[v_migration_tag, 'oito princípios', 'excesso']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'É um sinal típico de Excesso:',
    'multiple_choice',
    '[{"text": "Voz fraca", "isCorrect": false}, {"text": "Face muito pálida", "isCorrect": false}, {"text": "Sudorese leve", "isCorrect": false}, {"text": "Inquietude e voz forte", "isCorrect": true}]'::jsonb,
    'Excesso manifesta-se com agitação, voz forte, dor intensa e pulso cheio.',
    'medium', 1.0, ARRAY[v_migration_tag, 'oito princípios', 'excesso']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A condição de Deficiência é caracterizada principalmente por:',
    'multiple_choice',
    '[{"text": "Excesso de Yang", "isCorrect": false}, {"text": "Presença obrigatória de febre alta", "isCorrect": false}, {"text": "Debilidade do Qi do corpo", "isCorrect": true}, {"text": "Agitação intensa", "isCorrect": false}]'::jsonb,
    'Na Deficiência, o Qi (e frequentemente Sangue, Yin ou Yang) está enfraquecido.',
    'medium', 1.0, ARRAY[v_migration_tag, 'oito princípios', 'deficiência']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Entre os sinais clássicos de Deficiência está:',
    'multiple_choice',
    '[{"text": "Face muito vermelha", "isCorrect": false}, {"text": "Dor torturante", "isCorrect": false}, {"text": "Apatia e voz fraca", "isCorrect": true}, {"text": "Explosões temperamentais", "isCorrect": false}]'::jsonb,
    'Deficiência costuma apresentar apatia, voz fraca, face pálida e pulso fraco.',
    'medium', 1.0, ARRAY[v_migration_tag, 'oito princípios', 'deficiência']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A diferenciação entre Exterior e Interior refere-se principalmente:',
    'multiple_choice',
    '[{"text": "À intensidade emocional", "isCorrect": false}, {"text": "À localização da doença", "isCorrect": true}, {"text": "Ao tipo sanguíneo", "isCorrect": false}, {"text": "À idade do paciente", "isCorrect": false}]'::jsonb,
    'Exterior/Interior diferencia se a patologia atinge superfície (Wei) ou órgãos internos (Zang Fu).',
    'medium', 1.0, ARRAY[v_migration_tag, 'oito princípios', 'exterior interior']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Na Medicina Chinesa, o “Exterior” do corpo inclui:',
    'multiple_choice',
    '[{"text": "Apenas os órgãos internos", "isCorrect": false}, {"text": "Pele, músculos e canais", "isCorrect": true}, {"text": "Somente os ossos", "isCorrect": false}, {"text": "Sangue e líquidos corporais", "isCorrect": false}]'::jsonb,
    'O Exterior compreende pele, músculos, tendões e canais superficiais (Wei Qi).',
    'medium', 1.0, ARRAY[v_migration_tag, 'oito princípios', 'exterior']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Um padrão Exterior geralmente apresenta:',
    'multiple_choice',
    '[{"text": "Início lento e crônico", "isCorrect": false}, {"text": "Febre e aversão ao frio", "isCorrect": true}, {"text": "Ausência completa de sintomas físicos", "isCorrect": false}, {"text": "Apenas manifestações emocionais", "isCorrect": false}]'::jsonb,
    'Síndromes Exteriores agudas costumam iniciar com febre, aversão ao frio e dor de cabeça.',
    'medium', 1.0, ARRAY[v_migration_tag, 'oito princípios', 'exterior']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A invasão de Vento-Frio caracteriza-se por:',
    'multiple_choice',
    '[{"text": "Sudorese abundante e sede intensa", "isCorrect": false}, {"text": "Ausência de sede e ausência de sudorese", "isCorrect": true}, {"text": "Sensação de calor nas palmas", "isCorrect": false}, {"text": "Língua vermelha descascada", "isCorrect": false}]'::jsonb,
    'Vento-Frio: sem sede, sem sudorese, aversão ao frio e catarro claro.',
    'medium', 1.0, ARRAY[v_migration_tag, 'oito princípios', 'vento frio']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Na invasão de Vento-Calor, é comum encontrar:',
    'multiple_choice',
    '[{"text": "Ausência de sede", "isCorrect": false}, {"text": "Pulso lento", "isCorrect": false}, {"text": "Sudorese leve e sede", "isCorrect": true}, {"text": "Frio intenso nos membros", "isCorrect": false}]'::jsonb,
    'Vento-Calor apresenta febre, sede, sudorese leve e aversão ao calor.',
    'medium', 1.0, ARRAY[v_migration_tag, 'oito princípios', 'vento calor']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O principal fator que diferencia Vento-Frio de Vento-Calor é:',
    'multiple_choice',
    '[{"text": "A idade do paciente", "isCorrect": false}, {"text": "A presença ou ausência de sede", "isCorrect": true}, {"text": "A posição do corpo", "isCorrect": false}, {"text": "O horário dos sintomas", "isCorrect": false}]'::jsonb,
    'A sede é um dos critérios clássicos: presente no Calor, ausente no Frio.',
    'medium', 1.0, ARRAY[v_migration_tag, 'oito princípios']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O padrão Exterior é considerado, por definição:',
    'multiple_choice',
    '[{"text": "Yin", "isCorrect": false}, {"text": "Interior", "isCorrect": false}, {"text": "Deficiência absoluta", "isCorrect": false}, {"text": "Excesso", "isCorrect": true}]'::jsonb,
    'As síndromes Exteriores agudas são, em regra, de natureza Excesso.',
    'medium', 1.0, ARRAY[v_migration_tag, 'oito princípios', 'exterior']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Quando um fator patogênico invade os canais causando Síndrome da Obstrução Dolorosa, a dor que muda de articulação é típica de:',
    'multiple_choice',
    '[{"text": "Frio", "isCorrect": false}, {"text": "Umidade", "isCorrect": false}, {"text": "Vento", "isCorrect": true}, {"text": "Calor", "isCorrect": false}]'::jsonb,
    'Na Bi Síndrome, dor migratória indica componente de Vento.',
    'medium', 1.0, ARRAY[v_migration_tag, 'oito princípios', 'bi síndrome']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A obstrução causada por Umidade caracteriza-se principalmente por:',
    'multiple_choice',
    '[{"text": "Articulações quentes e vermelhas", "isCorrect": false}, {"text": "Inchaço das articulações", "isCorrect": true}, {"text": "Dor migratória intensa", "isCorrect": false}, {"text": "Ausência total de dor", "isCorrect": false}]'::jsonb,
    'Umidade na Bi Síndrome gera inchaço, peso e rigidez articular.',
    'medium', 1.0, ARRAY[v_migration_tag, 'oito princípios', 'bi síndrome']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Calor por Excesso pode surgir devido:',
    'multiple_choice',
    '[{"text": "Exclusivamente à deficiência de Yang", "isCorrect": false}, {"text": "Apenas ao frio exterior", "isCorrect": false}, {"text": "Ao consumo excessivo de alimentos quentes e tensão emocional", "isCorrect": true}, {"text": "Apenas à perda de sangue", "isCorrect": false}]'::jsonb,
    'Calor por Excesso pode vir de fatores externos, alimentos picantes/calor e emoções como raiva.',
    'medium', 1.0, ARRAY[v_migration_tag, 'oito princípios', 'calor']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Entre os sinais de Calor por Deficiência estão:',
    'multiple_choice',
    '[{"text": "Sudorese noturna e sensação de calor à noite", "isCorrect": true}, {"text": "Ausência de sede e membros frios", "isCorrect": false}, {"text": "Catarro branco em excesso", "isCorrect": false}, {"text": "Urina abundante e clara", "isCorrect": false}]'::jsonb,
    'Calor por Deficiência (Yin vazio) manifesta calor vespertino e sudorese noturna.',
    'medium', 1.0, ARRAY[v_migration_tag, 'oito princípios', 'calor']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Frio por Excesso está relacionado principalmente:',
    'multiple_choice',
    '[{"text": "Ao excesso de Yin", "isCorrect": true}, {"text": "À deficiência de Yin", "isCorrect": false}, {"text": "Ao excesso de Yang", "isCorrect": false}, {"text": "À deficiência de Sangue", "isCorrect": false}]'::jsonb,
    'Frio por Excesso é patologia de natureza Yin (fator patogênico frio invasor).',
    'medium', 1.0, ARRAY[v_migration_tag, 'oito princípios', 'frio']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A Deficiência de Yang apresenta como característica:',
    'multiple_choice',
    '[{"text": "Sensação de calor à tarde", "isCorrect": false}, {"text": "Sudorese noturna", "isCorrect": false}, {"text": "Frio, fadiga e face pálida", "isCorrect": true}, {"text": "Irritabilidade intensa e sede", "isCorrect": false}]'::jsonb,
    'Yang deficiente: frio, cansaço, face pálida, membros frios e urina clara abundante.',
    'medium', 1.0, ARRAY[v_migration_tag, 'oito princípios', 'yang']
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
    'Exercício sobre os Oito Princípios de diferenciação sindrômica na MTC.',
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
WHERE es.title = 'Menu de exercícios — Estudos da Medicina Chinesa'
ORDER BY e.order_index;
