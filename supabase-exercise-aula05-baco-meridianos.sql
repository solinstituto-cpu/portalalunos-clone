-- =============================================================================
-- EXERCÍCIOS: Aula 05 - Meridiano do Baço (Pi)
-- Disciplina: Meridianos, localização e função dos pontos
-- Curso: Acupuntura na Medicina Tradicional Chinesa
-- =============================================================================

DO $$
DECLARE
  v_course_id UUID;
  v_disciplina_id UUID;
  v_set_id UUID;
  v_exercise_id UUID;
  v_migration_tag TEXT := 'aula05-baco-mtc';
  v_set_title TEXT := 'Menu de exercícios — Meridianos, localização e função dos pontos';
  v_exercise_title TEXT := 'Aula 05 - Meridiano do Baço (Pi)';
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
    'O Meridiano do Baço pertence ao elemento:',
    'multiple_choice',
    '[{"text": "Terra", "isCorrect": true}, {"text": "Água", "isCorrect": false}, {"text": "Metal", "isCorrect": false}, {"text": "Fogo", "isCorrect": false}]'::jsonb,
    'Baço-Pâncreas (Pi) pertence ao elemento Terra na teoria dos Cinco Elementos.',
    'easy', 1.0, ARRAY[v_migration_tag, 'baço']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto BP-1 (Yinbai) é classificado como:',
    'multiple_choice',
    '[{"text": "Ponto Mar", "isCorrect": false}, {"text": "Ponto Madeira e Ponto Nascente (Jing)", "isCorrect": true}, {"text": "Ponto Fonte", "isCorrect": false}, {"text": "Ponto Luo", "isCorrect": false}]'::jsonb,
    'BP1 é Jing-Well (Nascente) e ponto Madeira no sistema dos 5 Shu do Baço.',
    'medium', 1.0, ARRAY[v_migration_tag, 'baço', 'bp1']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Uma das principais ações do BP-1 é:',
    'multiple_choice',
    '[{"text": "Sedar o Estômago", "isCorrect": false}, {"text": "Tonificar o Rim", "isCorrect": false}, {"text": "Interromper sangramentos", "isCorrect": true}, {"text": "Dispersar Vento-Calor", "isCorrect": false}]'::jsonb,
    'Yinbai (Espaço Oculto) hemostático — interrompe sangramentos uterinos e outros.',
    'medium', 1.0, ARRAY[v_migration_tag, 'baço', 'bp1']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo o material, o BP-1 pode ser utilizado especialmente em casos de:',
    'multiple_choice',
    '[{"text": "Lombalgia crônica", "isCorrect": false}, {"text": "Cefaleia occipital", "isCorrect": false}, {"text": "Bronquite asmática", "isCorrect": false}, {"text": "Hemorragia uterina", "isCorrect": true}]'::jsonb,
    'BP1 é indicado em hemorragias uterinas e metrorragias.',
    'medium', 1.0, ARRAY[v_migration_tag, 'baço', 'bp1']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto BP-2 (Dadu) é considerado:',
    'multiple_choice',
    '[{"text": "Ponto Fogo e ponto de tonificação", "isCorrect": true}, {"text": "Ponto Água", "isCorrect": false}, {"text": "Ponto Luo", "isCorrect": false}, {"text": "Ponto Xi", "isCorrect": false}]'::jsonb,
    'BP2 (Dadu) é ponto Fogo (Huo) e ponto de tonificação do Baço.',
    'medium', 1.0, ARRAY[v_migration_tag, 'baço', 'bp2']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Entre as ações do BP-2 encontra-se:',
    'multiple_choice',
    '[{"text": "Nutrir o Yin do Rim", "isCorrect": false}, {"text": "Clarear o Calor e resolver Umidade", "isCorrect": true}, {"text": "Regular exclusivamente o Pulmão", "isCorrect": false}, {"text": "Fortalecer tendões e ossos", "isCorrect": false}]'::jsonb,
    'Dadu clareia calor do Baço e resolve umidade.',
    'medium', 1.0, ARRAY[v_migration_tag, 'baço', 'bp2']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto BP-3 (Taibai) é classificado como:',
    'multiple_choice',
    '[{"text": "Ponto Madeira", "isCorrect": false}, {"text": "Ponto Xi", "isCorrect": false}, {"text": "Ponto Fonte e Ponto Terra", "isCorrect": true}, {"text": "Ponto Luo", "isCorrect": false}]'::jsonb,
    'BP3 (Taibai) é Yuan (Fonte) e Shu-Terra do meridiano do Baço.',
    'medium', 1.0, ARRAY[v_migration_tag, 'baço', 'bp3']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O BP-3 é considerado o principal ponto para:',
    'multiple_choice',
    '[{"text": "Tonificar o Baço", "isCorrect": true}, {"text": "Sedar o Coração", "isCorrect": false}, {"text": "Dispersar Vento externo", "isCorrect": false}, {"text": "Clarear Calor do Pulmão", "isCorrect": false}]'::jsonb,
    'Taibai é o ponto principal para tonificar o Baço-Pâncreas.',
    'medium', 1.0, ARRAY[v_migration_tag, 'baço', 'bp3']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo o material, o BP-3 pode estimular:',
    'multiple_choice',
    '[{"text": "Apenas a circulação sanguínea", "isCorrect": false}, {"text": "A memória e a lucidez mental", "isCorrect": true}, {"text": "Exclusivamente os músculos", "isCorrect": false}, {"text": "Somente a digestão", "isCorrect": false}]'::jsonb,
    'O Baço governa o pensamento; BP3 beneficia memória e clareza mental.',
    'medium', 1.0, ARRAY[v_migration_tag, 'baço', 'bp3']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto BP-4 (Gongsun) é considerado:',
    'multiple_choice',
    '[{"text": "Ponto Mar", "isCorrect": false}, {"text": "Ponto Fonte", "isCorrect": false}, {"text": "Ponto Luo e abertura do Chong Mai", "isCorrect": true}, {"text": "Ponto Xi", "isCorrect": false}]'::jsonb,
    'BP4 (Gongsun) é Luo do Baço e ponto de abertura do Chong Mai.',
    'medium', 1.0, ARRAY[v_migration_tag, 'baço', 'bp4']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Uma das funções do BP-4 é:',
    'multiple_choice',
    '[{"text": "Harmonizar o Qi do Estômago e regular a menstruação", "isCorrect": true}, {"text": "Sedar o Intestino Grosso", "isCorrect": false}, {"text": "Tonificar exclusivamente o Yang", "isCorrect": false}, {"text": "Tratar apenas dores articulares", "isCorrect": false}]'::jsonb,
    'Gongsun harmoniza Estômago e útero, regulando digestão e ciclo menstrual.',
    'medium', 1.0, ARRAY[v_migration_tag, 'baço', 'bp4']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O BP-4 pode ser utilizado em casos de:',
    'multiple_choice',
    '[{"text": "Apenas cefaleia frontal", "isCorrect": false}, {"text": "Menstruação irregular e gastralgia", "isCorrect": true}, {"text": "Exclusivamente lombalgia", "isCorrect": false}, {"text": "Paralisia facial", "isCorrect": false}]'::jsonb,
    'Indicações: distúrbios menstruais, dor gástrica e problemas digestivos.',
    'medium', 1.0, ARRAY[v_migration_tag, 'baço', 'bp4']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto BP-6 (Sanyinjiao) é conhecido como:',
    'multiple_choice',
    '[{"text": "Ponto Luo do Baço", "isCorrect": false}, {"text": "Ponto Mar do Baço", "isCorrect": false}, {"text": "Cruzamento dos 3 Canais Yin do pé", "isCorrect": true}, {"text": "Ponto Fonte do Baço", "isCorrect": false}]'::jsonb,
    'Sanyinjiao = encontro dos três Yin do pé (Baço, Rim e Fígado).',
    'medium', 1.0, ARRAY[v_migration_tag, 'baço', 'bp6']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os três canais Yin relacionados ao BP-6 são:',
    'multiple_choice',
    '[{"text": "Baço, Pulmão e Coração", "isCorrect": false}, {"text": "Rim, Pulmão e Fígado", "isCorrect": false}, {"text": "Baço, Rim e Fígado", "isCorrect": true}, {"text": "Rim, Estômago e Fígado", "isCorrect": false}]'::jsonb,
    'BP6 cruza Baço (SP), Rim (KI) e Fígado (LR) — os três Yin do membro inferior.',
    'medium', 1.0, ARRAY[v_migration_tag, 'baço', 'bp6']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Entre as ações do BP-6 encontra-se:',
    'multiple_choice',
    '[{"text": "Tonificar apenas o Pulmão", "isCorrect": false}, {"text": "Harmonizar o Qi e o Sangue", "isCorrect": true}, {"text": "Sedar exclusivamente o Fígado", "isCorrect": false}, {"text": "Dispersar apenas Vento-Calor", "isCorrect": false}]'::jsonb,
    'Sanyinjiao harmoniza Qi e Sangue e nutre Yin dos três meridianos.',
    'medium', 1.0, ARRAY[v_migration_tag, 'baço', 'bp6']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O BP-6 é amplamente utilizado em distúrbios:',
    'multiple_choice',
    '[{"text": "Reprodutores, digestivos e urinários", "isCorrect": true}, {"text": "Exclusivamente respiratórios", "isCorrect": false}, {"text": "Apenas osteomusculares", "isCorrect": false}, {"text": "Somente cardiovasculares", "isCorrect": false}]'::jsonb,
    'BP6 é um dos pontos mais versáteis: ginecológico, digestivo e urogenital.',
    'medium', 1.0, ARRAY[v_migration_tag, 'baço', 'bp6']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto BP-9 (Yinlingquan) possui natureza de:',
    'multiple_choice',
    '[{"text": "Movimento Fogo", "isCorrect": false}, {"text": "Movimento Metal", "isCorrect": false}, {"text": "Movimento Madeira", "isCorrect": false}, {"text": "Movimento Água", "isCorrect": true}]'::jsonb,
    'BP9 (Yinlingquan) é o ponto Shu-Água do meridiano do Baço.',
    'medium', 1.0, ARRAY[v_migration_tag, 'baço', 'bp9']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Uma das funções do BP-9 é:',
    'multiple_choice',
    '[{"text": "Beneficiar a micção", "isCorrect": true}, {"text": "Sedar o Coração", "isCorrect": false}, {"text": "Tonificar exclusivamente o Yang do Rim", "isCorrect": false}, {"text": "Nutrir apenas o Sangue", "isCorrect": false}]'::jsonb,
    'Yinlingquan (Monte da Colina Yin) regula água e beneficia a micção.',
    'medium', 1.0, ARRAY[v_migration_tag, 'baço', 'bp9']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O BP-9 é frequentemente utilizado em casos de:',
    'multiple_choice',
    '[{"text": "Cefaleia tensional apenas", "isCorrect": false}, {"text": "Infecção urinária, edema e retenção urinária", "isCorrect": true}, {"text": "Exclusivamente dores cervicais", "isCorrect": false}, {"text": "Somente doenças respiratórias", "isCorrect": false}]'::jsonb,
    'BP9 trata ITU, edema, retenção urinária e umidade na região inferior.',
    'medium', 1.0, ARRAY[v_migration_tag, 'baço', 'bp9']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo o material, o BP-9 também pode ser indicado para:',
    'multiple_choice',
    '[{"text": "Artrite reumatoide e dor no joelho", "isCorrect": true}, {"text": "Apenas insônia", "isCorrect": false}, {"text": "Somente sinusite", "isCorrect": false}, {"text": "Exclusivamente palpitações", "isCorrect": false}]'::jsonb,
    'Yinlingquan também beneficia joelho e quadros de artrite com componente de umidade.',
    'medium', 1.0, ARRAY[v_migration_tag, 'baço', 'bp9']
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
    'Exercício sobre o Meridiano do Baço-Pâncreas (Pi) e pontos BP-1 a BP-9.',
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
WHERE es.title = 'Menu de exercícios — Meridianos, localização e função dos pontos'
ORDER BY e.order_index;
