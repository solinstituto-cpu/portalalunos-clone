-- =============================================================================
-- EXERCÍCIOS: Aula 07 - Circulação da Energia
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
  v_migration_tag TEXT := 'circulacao-energia-aula07-mtc';
  v_set_title TEXT := 'Menu de exercícios — Estudos da Medicina Chinesa';
  v_exercise_title TEXT := 'Aula 07 - Circulação da Energia';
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
    'A circulação da energia entre os meridianos ocorre através de:',
    'multiple_choice',
    '[{"text": "Sistema dos acoplados, Luo e meridianos principais", "isCorrect": true}, {"text": "Exclusivamente nervos periféricos", "isCorrect": false}, {"text": "Apenas músculos e tendões", "isCorrect": false}, {"text": "Apenas vasos sanguíneos", "isCorrect": false}]'::jsonb,
    'A circulação do Qi integra meridianos principais, acoplados (Jing Bie) e canais Luo.',
    'medium', 1.0, ARRAY[v_migration_tag, 'circulação']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'No sistema dos acoplados, a passagem da energia no exterior ocorre:',
    'multiple_choice',
    '[{"text": "Nos órgãos internos", "isCorrect": false}, {"text": "Na coluna vertebral", "isCorrect": false}, {"text": "Nas extremidades dos dedos", "isCorrect": true}, {"text": "Nos joelhos apenas", "isCorrect": false}]'::jsonb,
    'Nos dedos das mãos e dos pés ocorre a conexão entre meridianos acoplados de polaridades opostas.',
    'medium', 1.0, ARRAY[v_migration_tag, 'acoplados']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'No sistema dos acoplados, um meridiano principal comunica-se com:',
    'multiple_choice',
    '[{"text": "O vaso governador exclusivamente", "isCorrect": false}, {"text": "Um canal de mesma polaridade", "isCorrect": false}, {"text": "O ponto Ting de um canal de polaridade diferente", "isCorrect": true}, {"text": "Apenas o meridiano tendino-muscular", "isCorrect": false}]'::jsonb,
    'O acoplado liga o meridiano Yin ao Yang (ou vice-versa) pelo ponto Jing-Well (Ting) do par.',
    'medium', 1.0, ARRAY[v_migration_tag, 'acoplados']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os meridianos Yin estão relacionados principalmente aos:',
    'multiple_choice',
    '[{"text": "Tendões", "isCorrect": false}, {"text": "Estruturas ósseas", "isCorrect": false}, {"text": "Vasos extraordinários", "isCorrect": false}, {"text": "Órgãos Zang", "isCorrect": true}]'::jsonb,
    'Meridianos Yin conectam-se aos órgãos sólidos (Zang): Pulmão, Baço, Coração, Rim, Pericárdio, Fígado.',
    'medium', 1.0, ARRAY[v_migration_tag, 'meridianos']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'São exemplos de meridianos Yin:',
    'multiple_choice',
    '[{"text": "Estômago, Bexiga e Vesícula Biliar", "isCorrect": false}, {"text": "Pulmão, Baço-Pâncreas e Rim", "isCorrect": true}, {"text": "Estômago, Pulmão e Vesícula Biliar", "isCorrect": false}, {"text": "Intestino Grosso, Triplo Aquecedor e Intestino Delgado", "isCorrect": false}]'::jsonb,
    'Pulmão, Baço-Pâncreas e Rim são meridianos Yin dos membros superiores e inferiores.',
    'medium', 1.0, ARRAY[v_migration_tag, 'meridianos']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os meridianos Yang relacionam-se principalmente às:',
    'multiple_choice',
    '[{"text": "Estruturas ósseas", "isCorrect": false}, {"text": "Emoções", "isCorrect": false}, {"text": "Vísceras Fu", "isCorrect": true}, {"text": "Essências hereditárias", "isCorrect": false}]'::jsonb,
    'Meridianos Yang ligam-se às vísceras ocos (Fu): IG, E, ID, B, VB, TA.',
    'medium', 1.0, ARRAY[v_migration_tag, 'meridianos']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os canais Yin do membro superior iniciam seu trajeto externo:',
    'multiple_choice',
    '[{"text": "No abdome inferior", "isCorrect": false}, {"text": "No tórax", "isCorrect": true}, {"text": "Nos pés", "isCorrect": false}, {"text": "Na cabeça", "isCorrect": false}]'::jsonb,
    'Os três Yin do braço (Pulmão, Pericárdio, Coração) iniciam no tórax e descem até os dedos.',
    'medium', 1.0, ARRAY[v_migration_tag, 'circulação']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Nos dedos das mãos ocorre:',
    'multiple_choice',
    '[{"text": "Formação do Xue", "isCorrect": false}, {"text": "Interrupção da circulação energética", "isCorrect": false}, {"text": "Mudança da polaridade Yin para Yang", "isCorrect": true}, {"text": "Apenas aumento do Qi", "isCorrect": false}]'::jsonb,
    'Nas pontas dos dedos das mãos, Yin passa para Yang (acoplados).',
    'medium', 1.0, ARRAY[v_migration_tag, 'circulação']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Nos pés, ocorre mudança de polaridade de:',
    'multiple_choice',
    '[{"text": "Yang para Yang", "isCorrect": false}, {"text": "Yin para Yang", "isCorrect": false}, {"text": "Yin para Yin", "isCorrect": false}, {"text": "Yang para Yin", "isCorrect": true}]'::jsonb,
    'Nas pontas dos dedos dos pés, Yang passa para Yin.',
    'medium', 1.0, ARRAY[v_migration_tag, 'circulação']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os meridianos Yang do membro superior ascendem:',
    'multiple_choice',
    '[{"text": "Apenas pelo tórax", "isCorrect": false}, {"text": "Pela face externa do braço em direção à cabeça", "isCorrect": true}, {"text": "Pela face interna do braço", "isCorrect": false}, {"text": "Em direção aos pés", "isCorrect": false}]'::jsonb,
    'IG, TA e ID sobem pela face lateral/externa do braço até a cabeça.',
    'medium', 1.0, ARRAY[v_migration_tag, 'circulação']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Na cabeça, os meridianos Yang do membro superior transferem energia para:',
    'multiple_choice',
    '[{"text": "Meridianos Yang do membro inferior", "isCorrect": true}, {"text": "Apenas o meridiano do Pulmão", "isCorrect": false}, {"text": "Vasos extraordinários exclusivamente", "isCorrect": false}, {"text": "Meridianos Yin do tórax", "isCorrect": false}]'::jsonb,
    'Na cabeça, Yang do braço conecta-se ao Yang da perna (Estômago, Bexiga, VB).',
    'medium', 1.0, ARRAY[v_migration_tag, 'circulação']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os canais unitários possuem como característica:',
    'multiple_choice',
    '[{"text": "Atuação apenas superficial", "isCorrect": false}, {"text": "Ausência de equilíbrio energético", "isCorrect": false}, {"text": "Fluxo exclusivamente descendente", "isCorrect": false}, {"text": "União Alto/Baixo", "isCorrect": true}]'::jsonb,
    'Canais unitários (Du Mai, Ren Mai, etc.) unem regiões superior e inferior do corpo.',
    'medium', 1.0, ARRAY[v_migration_tag, 'canais unitários']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O fluxo de duplo sentido nos canais unitários ocorre devido principalmente:',
    'multiple_choice',
    '[{"text": "À circulação sanguínea", "isCorrect": false}, {"text": "Às características energéticas dos Pontos Shu antigos", "isCorrect": true}, {"text": "Ao sistema muscular", "isCorrect": false}, {"text": "À ação exclusiva do Wei Qi", "isCorrect": false}]'::jsonb,
    'Os Back-Shu e a natureza dos canais unitários permitem fluxo ascendente e descendente.',
    'medium', 1.0, ARRAY[v_migration_tag, 'canais unitários']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A energia Yong Qi corresponde à energia de:',
    'multiple_choice',
    '[{"text": "Rebelião", "isCorrect": false}, {"text": "Exteriorização", "isCorrect": false}, {"text": "Nutrição", "isCorrect": true}, {"text": "Defesa", "isCorrect": false}]'::jsonb,
    'Ying Qi (Nutritivo) nutre órgãos, tecidos e circula nos meridianos com o Sangue.',
    'medium', 1.0, ARRAY[v_migration_tag, 'ying qi']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A circulação da Yong Qi inicia-se:',
    'multiple_choice',
    '[{"text": "No Pulmão", "isCorrect": true}, {"text": "No Fígado", "isCorrect": false}, {"text": "No Rim", "isCorrect": false}, {"text": "No Coração", "isCorrect": false}]'::jsonb,
    'O Pulmão dispersa o Ying Qi para todo o organismo após sua formação.',
    'medium', 1.0, ARRAY[v_migration_tag, 'ying qi']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O circuito completo da grande circulação energética é percorrido em:',
    'multiple_choice',
    '[{"text": "48 horas", "isCorrect": false}, {"text": "12 horas", "isCorrect": false}, {"text": "6 horas", "isCorrect": false}, {"text": "24 horas", "isCorrect": true}]'::jsonb,
    'A circulação horária dos 12 meridianos principais completa um ciclo em 24 horas.',
    'medium', 1.0, ARRAY[v_migration_tag, 'circulação horária']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A circulação horária é importante principalmente para processos de:',
    'multiple_choice',
    '[{"text": "Formação de sangue", "isCorrect": false}, {"text": "Digestão alimentar", "isCorrect": false}, {"text": "Tonificação e sedação", "isCorrect": true}, {"text": "Respiração pulmonar", "isCorrect": false}]'::jsonb,
    'Conhecer o horário de máximo Qi de cada meridiano orienta tonificar ou sedar no tratamento.',
    'medium', 1.0, ARRAY[v_migration_tag, 'circulação horária']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A energia Wei Qi circula principalmente:',
    'multiple_choice',
    '[{"text": "Apenas nos órgãos internos", "isCorrect": false}, {"text": "Entre a pele e os músculos", "isCorrect": true}, {"text": "Somente nos meridianos Yin", "isCorrect": false}, {"text": "Nos vasos sanguíneos", "isCorrect": false}]'::jsonb,
    'Wei Qi circula na superfície, entre pele e músculos, protegendo o exterior.',
    'medium', 1.0, ARRAY[v_migration_tag, 'wei qi']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Uma das funções da Wei Qi é:',
    'multiple_choice',
    '[{"text": "Defender o organismo contra agressões externas", "isCorrect": true}, {"text": "Produzir essência hereditária", "isCorrect": false}, {"text": "Formar os meridianos extraordinários", "isCorrect": false}, {"text": "Produzir exclusivamente calor patológico", "isCorrect": false}]'::jsonb,
    'Wei Qi defende a superfície contra Vento, Frio, Calor e outros patógenos externos.',
    'medium', 1.0, ARRAY[v_migration_tag, 'wei qi']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'As energias perversas (Xie Qi) podem penetrar principalmente através:',
    'multiple_choice',
    '[{"text": "Exclusivamente dos órgãos Yin", "isCorrect": false}, {"text": "Apenas do sistema digestório", "isCorrect": false}, {"text": "Das vias aéreas superiores e pele", "isCorrect": true}, {"text": "Dos ossos e articulações", "isCorrect": false}]'::jsonb,
    'Xie Qi invade pelo nariz, boca, pele e poros — portais da superfície corporal.',
    'medium', 1.0, ARRAY[v_migration_tag, 'xie qi']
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
    'Exercício sobre circulação do Qi: acoplados, polaridade Yin-Yang, Ying/Wei Qi e circulação horária.',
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
WHERE es.title = 'Menu de exercícios — Estudos da Medicina Chinesa'
ORDER BY e.order_index;
