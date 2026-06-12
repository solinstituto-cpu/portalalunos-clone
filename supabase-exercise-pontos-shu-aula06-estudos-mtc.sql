-- =============================================================================
-- EXERCÍCIOS: Aula 06 - Aplicação da Técnica dos 5 Elementos e Pontos Shu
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
  v_migration_tag TEXT := 'pontos-shu-aula06-mtc';
  v_set_title TEXT := 'Menu de exercícios — Estudos da Medicina Chinesa';
  v_exercise_title TEXT := 'Aula 06 - Aplicação da Técnica dos 5 Elementos e Pontos Shu';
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
    'Os cinco pontos de transporte (Pontos Shu) localizam-se:',
    'multiple_choice',
    '[{"text": "Apenas na cabeça e tórax", "isCorrect": false}, {"text": "Entre os dedos e os cotovelos ou joelhos", "isCorrect": true}, {"text": "Exclusivamente na coluna vertebral", "isCorrect": false}, {"text": "Apenas na região abdominal", "isCorrect": false}]'::jsonb,
    'Os cinco pontos Shu (Wu Shu) ficam no trajeto dos meridianos entre extremidades e cotovelos/joelhos.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos shu']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os Pontos Shu possuem como uma de suas funções:',
    'multiple_choice',
    '[{"text": "Trabalhar energias perversas alojadas nos meridianos", "isCorrect": true}, {"text": "Atuar apenas no sistema muscular", "isCorrect": false}, {"text": "Eliminar exclusivamente dores articulares", "isCorrect": false}, {"text": "Bloquear permanentemente o fluxo energético", "isCorrect": false}]'::jsonb,
    'Os Pontos Shu tratam fatores patogênicos e desarmonias ao longo do curso do meridiano.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos shu']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Uma das formas de explicar a atuação dos Pontos Shu é através:',
    'multiple_choice',
    '[{"text": "Da anatomia ocidental exclusivamente", "isCorrect": false}, {"text": "Do sistema linfático", "isCorrect": false}, {"text": "Apenas da bioquímica moderna", "isCorrect": false}, {"text": "Da comparação com um rio", "isCorrect": true}]'::jsonb,
    'A metáfora do rio (nascente → mar) explica a dinâmica do Qi nos Pontos Shu.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos shu']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Na comparação dos Pontos Shu com um rio, os Pontos Ting correspondem:',
    'multiple_choice',
    '[{"text": "Às nascentes", "isCorrect": true}, {"text": "Ao mar", "isCorrect": false}, {"text": "Às corredeiras", "isCorrect": false}, {"text": "Aos grandes rios", "isCorrect": false}]'::jsonb,
    'Ting (Poço/Nascente): Qi superficial, instável, início do fluxo como a nascente.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos shu', 'ting']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os Pontos Ho (Mar) representam:',
    'multiple_choice',
    '[{"text": "A saída abrupta do Qi", "isCorrect": false}, {"text": "A região onde o Qi torna-se vasto e profundo", "isCorrect": true}, {"text": "A interrupção da circulação energética", "isCorrect": false}, {"text": "O início superficial do Qi", "isCorrect": false}]'::jsonb,
    'He (Mar): Qi profundo, centrípeto, como o mar que acumula as águas.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos shu', 'he']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os Pontos Shu Antigos possuem como finalidade básica:',
    'multiple_choice',
    '[{"text": "Estimular apenas o sistema digestório", "isCorrect": false}, {"text": "Trabalhar somente patologias emocionais", "isCorrect": false}, {"text": "Manter o equilíbrio das energias", "isCorrect": true}, {"text": "Eliminar exclusivamente fatores climáticos", "isCorrect": false}]'::jsonb,
    'Os Pontos Shu Antigos (Back-Shu) harmonizam e equilibram a energia dos órgãos correspondentes.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos shu']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O conjunto Wu Shu refere-se:',
    'multiple_choice',
    '[{"text": "Aos pontos dos vasos extraordinários", "isCorrect": false}, {"text": "Aos cinco pontos específicos dos meridianos principais", "isCorrect": true}, {"text": "Aos pontos auriculares", "isCorrect": false}, {"text": "Aos pontos localizados apenas na cabeça", "isCorrect": false}]'::jsonb,
    'Wu Shu = cinco pontos de transporte em cada meridiano Yin e Yang dos membros.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos shu', 'wu shu']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto Ting (Nascente) caracteriza-se por:',
    'multiple_choice',
    '[{"text": "Movimento centrípeto do Qi", "isCorrect": false}, {"text": "Ausência de dinamismo energético", "isCorrect": false}, {"text": "Qi profundo e lento", "isCorrect": false}, {"text": "Qi superficial e instável", "isCorrect": true}]'::jsonb,
    'Jing-Well (Ting): Qi fino, superficial e em início de movimento.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos shu', 'ting']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os Pontos Iong (Manancial ou Cachoeira) possuem ação particularmente forte para:',
    'multiple_choice',
    '[{"text": "Nutrir apenas o Sangue", "isCorrect": false}, {"text": "Trabalhar apenas o Shen", "isCorrect": false}, {"text": "Eliminar fatores patogênicos", "isCorrect": true}, {"text": "Sedar exclusivamente o Yang", "isCorrect": false}]'::jsonb,
    'Ying-Spring (Yong): forte ação para expulsar patógenos exteriores.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos shu', 'ying']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'No Ponto Iu (Riacho), o Qi:',
    'multiple_choice',
    '[{"text": "Começa a tornar-se maior e mais profundo", "isCorrect": true}, {"text": "Deixa de circular", "isCorrect": false}, {"text": "Retorna ao ponto Ting", "isCorrect": false}, {"text": "Torna-se mais amplo e profundo imediatamente", "isCorrect": false}]'::jsonb,
    'Shu-Stream (Xu): transição em que o Qi ganha volume e profundidade.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos shu', 'shu']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Nos Pontos Iu, os fatores patogênicos exteriores podem:',
    'multiple_choice',
    '[{"text": "Ser eliminados definitivamente", "isCorrect": false}, {"text": "Permanecer apenas na pele", "isCorrect": false}, {"text": "Transformar-se apenas em calor", "isCorrect": false}, {"text": "Penetrar mais profundamente nos meridianos", "isCorrect": true}]'::jsonb,
    'Se não tratados no nível superficial, os patógenos podem penetrar para níveis mais profundos.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos shu']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Ponto King (Rio) possui como característica:',
    'multiple_choice',
    '[{"text": "Fluxo lento e instável", "isCorrect": false}, {"text": "Exclusiva ação emocional", "isCorrect": false}, {"text": "Qi mais amplo e profundo", "isCorrect": true}, {"text": "Qi superficial e fino", "isCorrect": false}]'::jsonb,
    'Jing-River (Jing): Qi mais abundante e com fluxo mais profundo.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos shu', 'jing']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Ponto Ho (Mar) apresenta movimento do Qi predominantemente:',
    'multiple_choice',
    '[{"text": "Interno e centrípeto", "isCorrect": true}, {"text": "Ascendente apenas", "isCorrect": false}, {"text": "Exclusivamente superficial", "isCorrect": false}, {"text": "Centrífugo", "isCorrect": false}]'::jsonb,
    'He-Sea (He): Qi converge para o interior (centrípeto), como as águas ao mar.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos shu', 'he']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os Pontos Shu Antigos intervêm principalmente:',
    'multiple_choice',
    '[{"text": "Apenas no sistema respiratório", "isCorrect": false}, {"text": "Somente nos músculos", "isCorrect": false}, {"text": "Apenas nos órgãos Yin", "isCorrect": false}, {"text": "Em toda a circulação de energia", "isCorrect": true}]'::jsonb,
    'Os Back-Shu influenciam a energia dos órgãos e a circulação geral do Qi no corpo.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos shu']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O uso dos Pontos Shu nos tratamentos baseia-se nos princípios de:',
    'multiple_choice',
    '[{"text": "Diagnóstico laboratorial", "isCorrect": false}, {"text": "Anatomia muscular", "isCorrect": false}, {"text": "Geração e dominação dos Cinco Elementos", "isCorrect": true}, {"text": "Yin e Yang apenas", "isCorrect": false}]'::jsonb,
    'A técnica dos 4 pontos aplica os ciclos Sheng (mãe-filho) e Ke (avô-neto) na escolha dos pontos.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos shu', 'técnica 4 pontos']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Na Técnica dos 4 Pontos, em um Excesso de Fígado, utiliza-se aumento do controle através dos pontos:',
    'multiple_choice',
    '[{"text": "F4 e P8", "isCorrect": true}, {"text": "F8 e R10", "isCorrect": false}, {"text": "F3 e VB34", "isCorrect": false}, {"text": "F2 e C8", "isCorrect": false}]'::jsonb,
    'Excesso de Fígado (Madeira): sedar o filho F2 e tonificar o controlador Metal P8.',
    'hard', 1.0, ARRAY[v_migration_tag, 'pontos shu', 'técnica 4 pontos']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Em uma Deficiência de Fígado, os pontos de geração utilizados são:',
    'multiple_choice',
    '[{"text": "F4 e P8", "isCorrect": false}, {"text": "C7 e BP6", "isCorrect": false}, {"text": "F8 e R10", "isCorrect": true}, {"text": "F2 e C8", "isCorrect": false}]'::jsonb,
    'Deficiência de Fígado: tonificar a mãe Água R10 e o filho F8.',
    'hard', 1.0, ARRAY[v_migration_tag, 'pontos shu', 'técnica 4 pontos']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A seção do canal entre dedos e cotovelos/joelhos é importante porque:',
    'multiple_choice',
    '[{"text": "O Qi fica completamente estático", "isCorrect": false}, {"text": "O canal é mais superficial nessa região", "isCorrect": true}, {"text": "Não sofre influência externa", "isCorrect": false}, {"text": "Não há circulação energética", "isCorrect": false}]'::jsonb,
    'Nessa região o Qi é mais superficial e vulnerável a fatores patogênicos externos.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos shu']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os fatores patogênicos exteriores que penetram pelos canais incluem:',
    'multiple_choice',
    '[{"text": "Sangue e Essência", "isCorrect": false}, {"text": "Shen e Jing", "isCorrect": false}, {"text": "Apenas Calor", "isCorrect": false}, {"text": "Vento, Frio e Umidade", "isCorrect": true}]'::jsonb,
    'Os Seis Fatores Externos (Vento, Frio, Calor, Umidade, Secura, Fogo) invadem pela superfície.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos shu']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O dinamismo dos pontos ao longo dos canais relaciona-se principalmente:',
    'multiple_choice',
    '[{"text": "Exclusivamente ao fluxo sanguíneo", "isCorrect": false}, {"text": "Apenas ao sistema nervoso", "isCorrect": false}, {"text": "À mudança de polaridade do Yin para Yang e vice-versa", "isCorrect": true}, {"text": "À interrupção da polaridade Yin-Yang", "isCorrect": false}]'::jsonb,
    'Ao longo do meridiano há transição de Yin para Yang (e inversão), refletida nos Pontos Shu.',
    'medium', 1.0, ARRAY[v_migration_tag, 'pontos shu']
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
    'Exercício sobre Pontos Shu (Wu Shu), metáfora do rio, técnica dos 4 pontos e aplicação dos Cinco Elementos.',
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
    5,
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
