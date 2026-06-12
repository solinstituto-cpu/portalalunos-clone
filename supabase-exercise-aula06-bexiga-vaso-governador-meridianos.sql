-- =============================================================================
-- EXERCÍCIOS: Aula 06 - Meridiano da Bexiga e Vaso Governador
-- Disciplina: Meridianos, localização e função dos pontos
-- Curso: Acupuntura na Medicina Tradicional Chinesa
-- =============================================================================

DO $$
DECLARE
  v_course_id UUID;
  v_disciplina_id UUID;
  v_set_id UUID;
  v_exercise_id UUID;
  v_migration_tag TEXT := 'aula06-bexiga-vg-mtc';
  v_set_title TEXT := 'Menu de exercícios — Meridianos, localização e função dos pontos';
  v_exercise_title TEXT := 'Aula 06 - Meridiano da Bexiga e Vaso Governador';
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
    'O Meridiano da Bexiga possui quantos pontos, segundo o material?',
    'multiple_choice',
    '[{"text": "52 pontos", "isCorrect": false}, {"text": "67 pontos", "isCorrect": true}, {"text": "72 pontos", "isCorrect": false}, {"text": "81 pontos", "isCorrect": false}]'::jsonb,
    'O meridiano da Bexiga (B) possui 67 pontos de acupuntura.',
    'medium', 1.0, ARRAY[v_migration_tag, 'bexiga']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto B67 (Zhiyin) é indicado especialmente para:',
    'multiple_choice',
    '[{"text": "Reverter posição do feto", "isCorrect": true}, {"text": "Tratar apenas dores lombares", "isCorrect": false}, {"text": "Sedar o Coração", "isCorrect": false}, {"text": "Tonificar exclusivamente o Pulmão", "isCorrect": false}]'::jsonb,
    'Zhiyin (Chegada do Yin) é clássico para versão fetal (mal posição).',
    'medium', 1.0, ARRAY[v_migration_tag, 'bexiga', 'b67']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O B67 pertence ao movimento:',
    'multiple_choice',
    '[{"text": "Terra", "isCorrect": false}, {"text": "Água", "isCorrect": false}, {"text": "Metal", "isCorrect": true}, {"text": "Madeira", "isCorrect": false}]'::jsonb,
    'B67 é ponto Metal (Jin) no sistema dos 5 Shu da Bexiga.',
    'medium', 1.0, ARRAY[v_migration_tag, 'bexiga', 'b67']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Entre as ações do B66 (Zutonggu) encontra-se:',
    'multiple_choice',
    '[{"text": "Tonificar o Yang do Rim", "isCorrect": false}, {"text": "Descender o Qi do Estômago e Pulmão", "isCorrect": true}, {"text": "Regular o útero", "isCorrect": false}, {"text": "Harmonizar o Fígado", "isCorrect": false}]'::jsonb,
    'Zutonggu faz descer o Qi rebelde de Estômago e Pulmão.',
    'medium', 1.0, ARRAY[v_migration_tag, 'bexiga', 'b66']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto B65 (Shugu) é considerado:',
    'multiple_choice',
    '[{"text": "Ponto Shu (Riacho) e ponto de sedação", "isCorrect": true}, {"text": "Ponto Luo", "isCorrect": false}, {"text": "Ponto Fonte", "isCorrect": false}, {"text": "Ponto Mar", "isCorrect": false}]'::jsonb,
    'B65 (Shugu) é Shu-Stream (Riacho) e ponto de sedação da Bexiga.',
    'medium', 1.0, ARRAY[v_migration_tag, 'bexiga', 'b65']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Uma das indicações do B65 é:',
    'multiple_choice',
    '[{"text": "Dor lombar e rigidez no pescoço", "isCorrect": true}, {"text": "Apenas distúrbios digestivos", "isCorrect": false}, {"text": "Somente palpitações", "isCorrect": false}, {"text": "Exclusivamente rinite", "isCorrect": false}]'::jsonb,
    'Shugu trata dor lombar, rigidez cervical e patologias da coluna.',
    'medium', 1.0, ARRAY[v_migration_tag, 'bexiga', 'b65']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto B62 (Shenmai) é ponto de abertura do:',
    'multiple_choice',
    '[{"text": "Chong Mai", "isCorrect": false}, {"text": "Yin Wei Mai", "isCorrect": false}, {"text": "Yang Qiao Mai", "isCorrect": true}, {"text": "Ren Mai", "isCorrect": false}]'::jsonb,
    'B62 (Shenmai) abre o Yang Qiao Mai (Vaso Yang do Cavaleiro).',
    'medium', 1.0, ARRAY[v_migration_tag, 'bexiga', 'b62']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O B62 pode ser utilizado em casos de:',
    'multiple_choice',
    '[{"text": "Apenas problemas urinários", "isCorrect": false}, {"text": "Insônia e enfermidades mentais", "isCorrect": true}, {"text": "Exclusivamente dores no ombro", "isCorrect": false}, {"text": "Somente problemas digestivos", "isCorrect": false}]'::jsonb,
    'Shenmai acalma a mente e trata insônia e distúrbios psíquicos.',
    'medium', 1.0, ARRAY[v_migration_tag, 'bexiga', 'b62']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto B60 (Kunlun) possui como ação principal:',
    'multiple_choice',
    '[{"text": "Harmonizar exclusivamente o Estômago", "isCorrect": false}, {"text": "Nutrir o Yin do Rim", "isCorrect": false}, {"text": "Relaxar músculos e tendões", "isCorrect": true}, {"text": "Sedar o Pulmão", "isCorrect": false}]'::jsonb,
    'Kunlun (Montanha Kunlun) relaxa músculos, tendões e alivia dor.',
    'medium', 1.0, ARRAY[v_migration_tag, 'bexiga', 'b60']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo o material, o B60 é considerado um ponto importante para:',
    'multiple_choice',
    '[{"text": "Relaxamento muscular", "isCorrect": true}, {"text": "Fertilidade feminina", "isCorrect": false}, {"text": "Clarear visão turva apenas", "isCorrect": false}, {"text": "Regular o Chong Mai", "isCorrect": false}]'::jsonb,
    'B60 é um dos principais pontos para relaxar musculatura e tendões.',
    'medium', 1.0, ARRAY[v_migration_tag, 'bexiga', 'b60']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto B23 (Shenshu) corresponde ao Shu dorsal do:',
    'multiple_choice',
    '[{"text": "Pulmão", "isCorrect": false}, {"text": "Fígado", "isCorrect": false}, {"text": "Coração", "isCorrect": false}, {"text": "Rim", "isCorrect": true}]'::jsonb,
    'B23 (Shenshu) é o Back-Shu do Rim.',
    'medium', 1.0, ARRAY[v_migration_tag, 'bexiga', 'bei shu', 'b23']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto B20 (Pishu) harmoniza principalmente a energia do:',
    'multiple_choice',
    '[{"text": "Baço/Pâncreas", "isCorrect": true}, {"text": "Rim", "isCorrect": false}, {"text": "Intestino Delgado", "isCorrect": false}, {"text": "Pulmão", "isCorrect": false}]'::jsonb,
    'B20 (Pishu) é o Shu dorsal do Baço-Pâncreas.',
    'medium', 1.0, ARRAY[v_migration_tag, 'bexiga', 'bei shu', 'b20']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto B18 (Ganshu) está relacionado ao:',
    'multiple_choice',
    '[{"text": "Pulmão", "isCorrect": false}, {"text": "Estômago", "isCorrect": false}, {"text": "Fígado", "isCorrect": true}, {"text": "Coração", "isCorrect": false}]'::jsonb,
    'B18 (Ganshu) é o Shu dorsal do Fígado.',
    'medium', 1.0, ARRAY[v_migration_tag, 'bexiga', 'bei shu', 'b18']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O B15 (Xinshu) é ponto específico de harmonização do:',
    'multiple_choice',
    '[{"text": "Coração", "isCorrect": true}, {"text": "Fígado", "isCorrect": false}, {"text": "Baço", "isCorrect": false}, {"text": "Rim", "isCorrect": false}]'::jsonb,
    'B15 (Xinshu) harmoniza o Coração e a mente.',
    'medium', 1.0, ARRAY[v_migration_tag, 'bexiga', 'bei shu', 'b15']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto B12 (Fengmen) é muito utilizado para:',
    'multiple_choice',
    '[{"text": "Expulsar Vento Patogênico e Frio", "isCorrect": true}, {"text": "Tonificar exclusivamente o Yang do Rim", "isCorrect": false}, {"text": "Nutrir Sangue do Fígado", "isCorrect": false}, {"text": "Sedar o Intestino Grosso", "isCorrect": false}]'::jsonb,
    'Fengmen (Porta do Vento) expulsa vento e frio externos.',
    'medium', 1.0, ARRAY[v_migration_tag, 'bexiga', 'b12']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O VG-1 (Changqiang) é ponto de conexão (Luo) do:',
    'multiple_choice',
    '[{"text": "Vaso Penetrador", "isCorrect": false}, {"text": "Vaso Governador", "isCorrect": false}, {"text": "Vaso Diretor", "isCorrect": true}, {"text": "Yang Wei Mai", "isCorrect": false}]'::jsonb,
    'Conforme o material da aula, VG1 (Changqiang) é ponto Luo do Vaso Diretor.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vaso governador', 'vg1']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O VG-3 (Yaoyangguan) é muito utilizado para tratar:',
    'multiple_choice',
    '[{"text": "Distúrbios respiratórios", "isCorrect": false}, {"text": "Dor lombar e ciática", "isCorrect": true}, {"text": "Apenas ansiedade", "isCorrect": false}, {"text": "Exclusivamente insônia", "isCorrect": false}]'::jsonb,
    'Yaoyangguan (Porta Yang da Cintura) trata lombalgia e ciática.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vaso governador', 'vg3']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O VG-4 (Mingmen) é considerado um dos pontos mais importantes para:',
    'multiple_choice',
    '[{"text": "Clarear o Calor do Pulmão", "isCorrect": false}, {"text": "Sedar o Coração", "isCorrect": false}, {"text": "Fortalecer o Yang do Rim", "isCorrect": true}, {"text": "Nutrir exclusivamente o Yin", "isCorrect": false}]'::jsonb,
    'Mingmen (Porta da Vida) tonifica o Yang do Rim e a Essência.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vaso governador', 'vg4']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo o material, o VG-11 (Shendao) atua principalmente sobre:',
    'multiple_choice',
    '[{"text": "Baço", "isCorrect": false}, {"text": "Pulmão", "isCorrect": false}, {"text": "Rim", "isCorrect": false}, {"text": "Coração e Mente", "isCorrect": true}]'::jsonb,
    'Shendao (Caminho do Espírito) beneficia Coração e Shen.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vaso governador', 'vg11']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O VG-12 (Shenzhu) é muito utilizado em casos de:',
    'multiple_choice',
    '[{"text": "Asma e rinite alérgica", "isCorrect": true}, {"text": "Apenas lombalgia", "isCorrect": false}, {"text": "Exclusivamente infertilidade", "isCorrect": false}, {"text": "Somente problemas urinários", "isCorrect": false}]'::jsonb,
    'Shenzhu (Pilar do Espírito) trata asma, rinite e alergias respiratórias.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vaso governador', 'vg12']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O ponto VG-15 (Yamen) possui importante ação sobre:',
    'multiple_choice',
    '[{"text": "Digestão", "isCorrect": false}, {"text": "Fala e linguagem", "isCorrect": true}, {"text": "Circulação sanguínea apenas", "isCorrect": false}, {"text": "Sudorese", "isCorrect": false}]'::jsonb,
    'Yamen (Porta do Mudo) beneficia fala, linguagem e disfonia.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vaso governador', 'vg15']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O VG-19 (Houding) apresenta forte efeito sobre:',
    'multiple_choice',
    '[{"text": "O sistema digestivo", "isCorrect": false}, {"text": "A micção", "isCorrect": false}, {"text": "A Mente e ansiedade", "isCorrect": true}, {"text": "A circulação do Pulmão", "isCorrect": false}]'::jsonb,
    'Houding (Topo Posterior) acalma a mente e trata ansiedade e vertigem.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vaso governador', 'vg19']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O VG-20 (Baihui) é conhecido como:',
    'multiple_choice',
    '[{"text": "Porta da Vida", "isCorrect": false}, {"text": "Cem Encontros", "isCorrect": true}, {"text": "Portal do Vento", "isCorrect": false}, {"text": "Caminho da Mente", "isCorrect": false}]'::jsonb,
    'Baihui significa Cem Encontros — vértice da cabeça.',
    'easy', 1.0, ARRAY[v_migration_tag, 'vaso governador', 'vg20']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O VG-20 pode ser utilizado para tratar:',
    'multiple_choice',
    '[{"text": "Apenas dores articulares", "isCorrect": false}, {"text": "Exclusivamente problemas digestivos", "isCorrect": false}, {"text": "AVC, prolapsos e depressão", "isCorrect": true}, {"text": "Somente sinusite", "isCorrect": false}]'::jsonb,
    'Baihui eleva o Yang, trata prolapsos, AVC e depressão.',
    'medium', 1.0, ARRAY[v_migration_tag, 'vaso governador', 'vg20']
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
    'Exercício sobre o Meridiano da Bexiga (67 pontos), Shu dorsais e Vaso Governador (Du Mai).',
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

  RAISE NOTICE 'Migração concluída: 24 questões, exercício "%" no conjunto %.', v_exercise_title, v_set_id;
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
