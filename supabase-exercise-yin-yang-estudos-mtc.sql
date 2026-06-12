-- =============================================================================
-- EXERCÍCIOS: Teoria do Yin e Yang
-- Disciplina: Estudos da Medicina Chinesa
-- Curso: Acupuntura na Medicina Tradicional Chinesa
-- =============================================================================
-- Como rodar:
--   1) Garanta que supabase-exercises-system.sql já foi executado.
--   2) Rode este script no SQL Editor do Supabase.
--   3) Reexecução: remove o conjunto/exercício/questões desta migração e recria.
-- =============================================================================

DO $$
DECLARE
  v_course_id UUID;
  v_disciplina_id UUID;
  v_set_id UUID;
  v_exercise_id UUID;
  v_migration_tag TEXT := 'yin-yang-teoria-mtc';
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

  -- Reexecução segura
  DELETE FROM public.exercise_exercise_questions
  WHERE exercise_id IN (
    SELECT e.id FROM public.exercises e
    WHERE e.title = 'Teoria do Yin e Yang'
      AND (e.disciplina_id = v_disciplina_id OR e.exercise_set_id IN (
        SELECT s.id FROM public.exercise_sets s
        WHERE s.title = 'Menu de exercícios — Estudos da Medicina Chinesa'
          AND s.disciplina_id = v_disciplina_id
      ))
  );

  DELETE FROM public.exercises
  WHERE title = 'Teoria do Yin e Yang'
    AND disciplina_id = v_disciplina_id;

  DELETE FROM public.exercise_sets
  WHERE title = 'Menu de exercícios — Estudos da Medicina Chinesa'
    AND disciplina_id = v_disciplina_id;

  DELETE FROM public.exercise_questions
  WHERE v_migration_tag = ANY(tags)
    AND disciplina_id = v_disciplina_id;

  -- ============= QUESTÕES (20) =============

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Na Medicina Tradicional Chinesa, o Yin representa principalmente:',
    'multiple_choice',
    '[{"text": "Calor, atividade e luminosidade", "isCorrect": false}, {"text": "Movimento, expansão e fogo", "isCorrect": false}, {"text": "Frio, passividade e escuridão", "isCorrect": true}, {"text": "Exterior, céu e energia", "isCorrect": false}]'::jsonb,
    'O Yin associa-se ao frio, à passividade, à escuridão, ao interior e à quietude.',
    'medium', 1.0, ARRAY[v_migration_tag, 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O conceito de Yin e Yang simboliza:',
    'multiple_choice',
    '[{"text": "A divisão absoluta entre bem e mal", "isCorrect": false}, {"text": "O equilíbrio e a dualidade da natureza", "isCorrect": true}, {"text": "Apenas a relação entre corpo e mente", "isCorrect": false}, {"text": "Um sistema exclusivamente religioso", "isCorrect": false}]'::jsonb,
    'Yin e Yang expressam a dualidade complementar e o equilíbrio dinâmico dos fenômenos naturais.',
    'medium', 1.0, ARRAY[v_migration_tag, 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo a teoria Yin-Yang, é correto afirmar que:',
    'multiple_choice',
    '[{"text": "Yin e Yang são forças independentes", "isCorrect": false}, {"text": "Yin e Yang nunca se transformam", "isCorrect": false}, {"text": "Yin e Yang são opostos e complementares", "isCorrect": true}, {"text": "Apenas o Yang está relacionado à vida", "isCorrect": false}]'::jsonb,
    'São polaridades opostas que se definem mutuamente e coexistem em relação complementar.',
    'medium', 1.0, ARRAY[v_migration_tag, 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'De acordo com a filosofia chinesa, as doenças surgem principalmente devido:',
    'multiple_choice',
    '[{"text": "À influência exclusiva dos fatores climáticos", "isCorrect": false}, {"text": "À deficiência apenas do Yin", "isCorrect": false}, {"text": "Ao desequilíbrio entre Yin e Yang", "isCorrect": true}, {"text": "À ausência de energia Yang", "isCorrect": false}]'::jsonb,
    'A saúde depende do equilíbrio entre Yin e Yang; o desequilíbrio favorece a patologia.',
    'medium', 1.0, ARRAY[v_migration_tag, 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O homem é considerado, na Medicina Chinesa:',
    'multiple_choice',
    '[{"text": "Exclusivamente Yang", "isCorrect": false}, {"text": "Um elo entre Céu e Terra", "isCorrect": true}, {"text": "Apenas matéria física", "isCorrect": false}, {"text": "Independente das forças naturais", "isCorrect": false}]'::jsonb,
    'O ser humano integra o cosmos como mediador entre Céu (Yang) e Terra (Yin).',
    'medium', 1.0, ARRAY[v_migration_tag, 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A referência mais antiga ao conceito de Yin e Yang encontra-se:',
    'multiple_choice',
    '[{"text": "No Livro dos Mortos", "isCorrect": false}, {"text": "No Tao Te Ching", "isCorrect": false}, {"text": "No Livro das Mutações", "isCorrect": true}, {"text": "No Nei Jing", "isCorrect": false}]'::jsonb,
    'O I Ching (Livro das Mutações) é uma das primeiras fontes clássicas do pensamento Yin-Yang.',
    'medium', 1.0, ARRAY[v_migration_tag, 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os caracteres chineses de Yin e Yang originalmente relacionavam-se:',
    'multiple_choice',
    '[{"text": "À divisão do corpo humano", "isCorrect": false}, {"text": "Aos órgãos internos", "isCorrect": false}, {"text": "Aos elementos fogo e água", "isCorrect": false}, {"text": "Aos lados sombreado e ensolarado de uma colina", "isCorrect": true}]'::jsonb,
    'Yin designava o lado sombreado (norte) e Yang o lado ensolarado (sul) da encosta.',
    'medium', 1.0, ARRAY[v_migration_tag, 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A origem do conceito Yin-Yang provavelmente surgiu a partir da observação:',
    'multiple_choice',
    '[{"text": "Dos movimentos dos órgãos internos", "isCorrect": false}, {"text": "Das estações do ano apenas", "isCorrect": false}, {"text": "Da alternância entre dia e noite", "isCorrect": true}, {"text": "Dos ciclos menstruais", "isCorrect": false}]'::jsonb,
    'A alternância dia/noite foi um dos primeiros modelos observáveis de oposição complementar.',
    'medium', 1.0, ARRAY[v_migration_tag, 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Na relação Yin-Yang, o dia corresponde ao:',
    'multiple_choice',
    '[{"text": "Yin", "isCorrect": false}, {"text": "Yang", "isCorrect": true}, {"text": "Frio", "isCorrect": false}, {"text": "Interior", "isCorrect": false}]'::jsonb,
    'O dia, a luz e a atividade pertencem ao Yang.',
    'easy', 1.0, ARRAY[v_migration_tag, 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Um dos conteúdos fundamentais da teoria Yin-Yang é:',
    'multiple_choice',
    '[{"text": "Separação absoluta", "isCorrect": false}, {"text": "Imobilidade energética", "isCorrect": false}, {"text": "Interdependência", "isCorrect": true}, {"text": "Neutralização total das forças", "isCorrect": false}]'::jsonb,
    'Yin e Yang dependem um do outro; nenhum existe de forma isolada.',
    'medium', 1.0, ARRAY[v_migration_tag, 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A transformação do dia em noite exemplifica:',
    'multiple_choice',
    '[{"text": "A oposição absoluta", "isCorrect": false}, {"text": "O consumo energético isolado", "isCorrect": false}, {"text": "Os estágios de transformação do Yin e Yang", "isCorrect": true}, {"text": "A interrupção do equilíbrio", "isCorrect": false}]'::jsonb,
    'A passagem do dia para a noite ilustra a transformação mútua entre Yin e Yang.',
    'medium', 1.0, ARRAY[v_migration_tag, 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo a teoria Yin-Yang, nada é considerado:',
    'multiple_choice',
    '[{"text": "Mutável", "isCorrect": false}, {"text": "Relativo", "isCorrect": false}, {"text": "Absolutamente Yin ou Yang", "isCorrect": true}, {"text": "Complementar", "isCorrect": false}]'::jsonb,
    'Tudo contém ambos os aspectos; nada é puramente Yin ou puramente Yang.',
    'medium', 1.0, ARRAY[v_migration_tag, 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'No ciclo de Yin e Yang, o meio-dia corresponde ao:',
    'multiple_choice',
    '[{"text": "Yin máximo", "isCorrect": false}, {"text": "Crescimento do Yin", "isCorrect": false}, {"text": "Yang máximo", "isCorrect": true}, {"text": "Crescimento do Yang", "isCorrect": false}]'::jsonb,
    'O meio-dia é o ápice do Yang no ciclo diário.',
    'medium', 1.0, ARRAY[v_migration_tag, 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A meia-noite corresponde ao:',
    'multiple_choice',
    '[{"text": "Yang máximo", "isCorrect": false}, {"text": "Yin máximo", "isCorrect": true}, {"text": "Yang dentro do Yang", "isCorrect": false}, {"text": "Crescimento do Yang", "isCorrect": false}]'::jsonb,
    'A meia-noite representa o Yin em seu máximo no ciclo diário.',
    'medium', 1.0, ARRAY[v_migration_tag, 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A interdependência entre Yin e Yang significa que:',
    'multiple_choice',
    '[{"text": "Um pode existir sem o outro", "isCorrect": false}, {"text": "O Yin domina totalmente o Yang", "isCorrect": false}, {"text": "O Yang elimina o Yin", "isCorrect": false}, {"text": "Um não pode existir sem o outro", "isCorrect": true}]'::jsonb,
    'A existência de cada polo pressupõe o outro.',
    'medium', 1.0, ARRAY[v_migration_tag, 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A deficiência de Yin pode gerar sintomas como:',
    'multiple_choice',
    '[{"text": "Frio intenso e lentidão metabólica", "isCorrect": false}, {"text": "Calor interno e secura", "isCorrect": true}, {"text": "Umidade e edema", "isCorrect": false}, {"text": "Sonolência excessiva apenas", "isCorrect": false}]'::jsonb,
    'Com Yin insuficiente, o Yang relativo pode parecer em excesso, gerando calor e secura.',
    'medium', 1.0, ARRAY[v_migration_tag, 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A deficiência de Yang pode manifestar-se através de:',
    'multiple_choice',
    '[{"text": "Hiperatividade e calor", "isCorrect": false}, {"text": "Secura intensa", "isCorrect": false}, {"text": "Frio e fadiga", "isCorrect": true}, {"text": "Rubor facial e irritabilidade", "isCorrect": false}]'::jsonb,
    'A falta de Yang reduz o calor e a atividade, favorecendo frio e cansaço.',
    'medium', 1.0, ARRAY[v_migration_tag, 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Na estrutura corporal, as costas possuem característica predominantemente:',
    'multiple_choice',
    '[{"text": "Yin", "isCorrect": false}, {"text": "Frio", "isCorrect": false}, {"text": "Interior", "isCorrect": false}, {"text": "Yang", "isCorrect": true}]'::jsonb,
    'As costas são consideradas Yang em relação ao ventre (Yin).',
    'medium', 1.0, ARRAY[v_migration_tag, 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A região acima da cintura pertence predominantemente ao:',
    'multiple_choice',
    '[{"text": "Yin", "isCorrect": false}, {"text": "Sangue", "isCorrect": false}, {"text": "Yang", "isCorrect": true}, {"text": "Interior", "isCorrect": false}]'::jsonb,
    'Na divisão corporal, a parte superior do corpo associa-se ao Yang.',
    'medium', 1.0, ARRAY[v_migration_tag, 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O exterior do corpo, incluindo pele e músculos, pertence ao:',
    'multiple_choice',
    '[{"text": "Yin", "isCorrect": false}, {"text": "Yang", "isCorrect": true}, {"text": "Sangue", "isCorrect": false}, {"text": "Qi Nutritivo", "isCorrect": false}]'::jsonb,
    'A superfície corporal (Wei) e estruturas externas classificam-se como Yang.',
    'medium', 1.0, ARRAY[v_migration_tag, 'yin yang']
  );

  -- ============= CONJUNTO E EXERCÍCIO =============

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
    'Menu de exercícios — Estudos da Medicina Chinesa',
    'Conjunto de exercícios da disciplina Estudos da Medicina Chinesa (Acupuntura na MTC).',
    v_disciplina_id,
    v_course_id,
    0.5,
    'add_to_lower',
    true,
    60,
    true
  ) RETURNING id INTO v_set_id;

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
    'Teoria do Yin e Yang',
    'Exercício sobre fundamentos da teoria Yin-Yang na Medicina Tradicional Chinesa.',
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
    0,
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

  RAISE NOTICE 'Migração concluída: 20 questões, conjunto % e exercício % (Teoria do Yin e Yang).', v_set_id, v_exercise_id;
END $$;

-- Verificação
SELECT
  es.title AS conjunto,
  e.title AS exercicio,
  d.name AS disciplina,
  c.name AS curso,
  (SELECT COUNT(*) FROM public.exercise_exercise_questions eq WHERE eq.exercise_id = e.id) AS questoes_vinculadas
FROM public.exercises e
JOIN public.exercise_sets es ON es.id = e.exercise_set_id
JOIN public.disciplinas d ON d.id = e.disciplina_id
LEFT JOIN public.courses c ON c.id = e.course_id
WHERE e.title = 'Teoria do Yin e Yang';
