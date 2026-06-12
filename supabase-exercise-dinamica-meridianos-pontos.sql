-- =============================================================================
-- EXERCÍCIOS: Dinâmica dos Meridianos e Métodos de Medidas
-- Disciplina: Meridianos, localização e função dos pontos
-- Curso: Acupuntura na Medicina Tradicional Chinesa
-- =============================================================================

DO $$
DECLARE
  v_course_id UUID;
  v_disciplina_id UUID;
  v_set_id UUID;
  v_exercise_id UUID;
  v_migration_tag TEXT := 'dinamica-meridianos-mtc';
  v_set_title TEXT := 'Menu de exercícios — Meridianos, localização e função dos pontos';
  v_exercise_title TEXT := 'Dinâmica dos Meridianos e Métodos de Medidas';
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
    'A dinâmica dos meridianos estuda principalmente:',
    'multiple_choice',
    '[{"text": "A estrutura óssea do corpo", "isCorrect": false}, {"text": "A circulação energética no corpo humano", "isCorrect": true}, {"text": "Apenas os músculos e tendões", "isCorrect": false}, {"text": "O sistema digestório", "isCorrect": false}]'::jsonb,
    'A dinâmica dos meridianos descreve como o Qi circula pelos canais energéticos.',
    'medium', 1.0, ARRAY[v_migration_tag, 'meridianos']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O estudo dos meridianos é fundamental para a compreensão da:',
    'multiple_choice',
    '[{"text": "Fisioterapia moderna", "isCorrect": false}, {"text": "Anatomia patológica", "isCorrect": false}, {"text": "Medicina Tradicional Chinesa e acupuntura", "isCorrect": true}, {"text": "Farmacologia clínica", "isCorrect": false}]'::jsonb,
    'Os meridianos são a base teórica e prática da acupuntura na MTC.',
    'easy', 1.0, ARRAY[v_migration_tag, 'meridianos']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os meridianos Yin localizam-se predominantemente:',
    'multiple_choice',
    '[{"text": "Na face posterior e lateral do corpo", "isCorrect": false}, {"text": "Apenas na cabeça", "isCorrect": false}, {"text": "Nas extremidades superiores exclusivamente", "isCorrect": false}, {"text": "Na face interna dos membros", "isCorrect": true}]'::jsonb,
    'Os canais Yin percorrem principalmente a superfície interna dos braços e pernas.',
    'medium', 1.0, ARRAY[v_migration_tag, 'meridianos', 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Os meridianos Yang localizam-se predominantemente:',
    'multiple_choice',
    '[{"text": "Na face externa dos membros", "isCorrect": true}, {"text": "Apenas no tórax", "isCorrect": false}, {"text": "Na face interna das pernas", "isCorrect": false}, {"text": "Somente no abdome", "isCorrect": false}]'::jsonb,
    'Os canais Yang circulam pela face lateral e externa dos membros.',
    'medium', 1.0, ARRAY[v_migration_tag, 'meridianos', 'yin yang']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O meridiano do Pulmão é considerado um meridiano:',
    'multiple_choice',
    '[{"text": "Yang do pé", "isCorrect": false}, {"text": "Yin da mão", "isCorrect": true}, {"text": "Yang da mão", "isCorrect": false}, {"text": "Yin do pé", "isCorrect": false}]'::jsonb,
    'Pulmão (P) é um dos três meridianos Yin do membro superior.',
    'medium', 1.0, ARRAY[v_migration_tag, 'meridianos', 'pulmão']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O meridiano do Estômago pertence ao grupo dos:',
    'multiple_choice',
    '[{"text": "Yin da mão", "isCorrect": false}, {"text": "Yin do pé", "isCorrect": false}, {"text": "Yang do pé", "isCorrect": true}, {"text": "Yang da mão", "isCorrect": false}]'::jsonb,
    'Estômago (E) é meridiano Yang Ming do membro inferior.',
    'medium', 1.0, ARRAY[v_migration_tag, 'meridianos', 'estômago']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Na circulação energética, ocorre troca de polaridade principalmente:',
    'multiple_choice',
    '[{"text": "Nos órgãos internos", "isCorrect": false}, {"text": "Na cabeça e extremidades", "isCorrect": true}, {"text": "Apenas no tórax", "isCorrect": false}, {"text": "Exclusivamente no abdome", "isCorrect": false}]'::jsonb,
    'Nas pontas dos dedos e na cabeça ocorre a passagem entre meridianos Yin e Yang.',
    'medium', 1.0, ARRAY[v_migration_tag, 'circulação']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A circulação energética segue uma sequência organizada entre os meridianos, promovendo:',
    'multiple_choice',
    '[{"text": "Interrupção do fluxo de Qi", "isCorrect": false}, {"text": "Apenas equilíbrio muscular", "isCorrect": false}, {"text": "Continuidade energética", "isCorrect": true}, {"text": "Exclusivamente produção de sangue", "isCorrect": false}]'::jsonb,
    'A sequência dos 12 meridianos principais mantém a continuidade do fluxo de Qi.',
    'medium', 1.0, ARRAY[v_migration_tag, 'circulação']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O meridiano do Rim é classificado como:',
    'multiple_choice',
    '[{"text": "Yang da mão", "isCorrect": false}, {"text": "Yin do pé", "isCorrect": true}, {"text": "Yang do pé", "isCorrect": false}, {"text": "Yin da mão", "isCorrect": false}]'::jsonb,
    'Rim (R) é meridiano Yin do membro inferior.',
    'medium', 1.0, ARRAY[v_migration_tag, 'meridianos', 'rim']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O meridiano da Bexiga pertence aos meridianos:',
    'multiple_choice',
    '[{"text": "Yang do pé", "isCorrect": true}, {"text": "Yin da mão", "isCorrect": false}, {"text": "Yang da mão", "isCorrect": false}, {"text": "Yin do pé", "isCorrect": false}]'::jsonb,
    'Bexiga (B) é o meridiano Yang com maior número de pontos (Tai Yang do pé).',
    'medium', 1.0, ARRAY[v_migration_tag, 'meridianos', 'bexiga']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O meridiano do Coração é considerado:',
    'multiple_choice',
    '[{"text": "Yang do pé", "isCorrect": false}, {"text": "Yang da mão", "isCorrect": false}, {"text": "Yin da mão", "isCorrect": true}, {"text": "Yin do pé", "isCorrect": false}]'::jsonb,
    'Coração (C) é meridiano Yin do braço.',
    'medium', 1.0, ARRAY[v_migration_tag, 'meridianos', 'coração']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O meridiano da Vesícula Biliar pertence ao grupo dos:',
    'multiple_choice',
    '[{"text": "Yang do pé", "isCorrect": true}, {"text": "Yin do pé", "isCorrect": false}, {"text": "Yin da mão", "isCorrect": false}, {"text": "Yang da mão", "isCorrect": false}]'::jsonb,
    'Vesícula Biliar (VB) é meridiano Yang Shao do membro inferior.',
    'medium', 1.0, ARRAY[v_migration_tag, 'meridianos', 'vesícula biliar']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O método de medida “cun” é utilizado para:',
    'multiple_choice',
    '[{"text": "Avaliar pressão arterial", "isCorrect": false}, {"text": "Determinar profundidade muscular", "isCorrect": false}, {"text": "Localizar pontos de acupuntura", "isCorrect": true}, {"text": "Identificar patologias emocionais", "isCorrect": false}]'::jsonb,
    'O cun é a unidade de medida proporcional do corpo do paciente para localizar pontos.',
    'medium', 1.0, ARRAY[v_migration_tag, 'medidas', 'cun']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A medida transversal de dois dedos corresponde aproximadamente a:',
    'multiple_choice',
    '[{"text": "3 cun", "isCorrect": false}, {"text": "1,5 cun", "isCorrect": true}, {"text": "5 cun", "isCorrect": false}, {"text": "1 cun", "isCorrect": false}]'::jsonb,
    'Dois dedos lado a lado equivalem em geral a 1,5 cun de largura.',
    'medium', 1.0, ARRAY[v_migration_tag, 'medidas', 'cun']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A medida do dedo médio é considerada útil para:',
    'multiple_choice',
    '[{"text": "Aplicação de moxabustão", "isCorrect": false}, {"text": "Diagnóstico emocional", "isCorrect": false}, {"text": "Avaliação do pulso", "isCorrect": false}, {"text": "Estimar distâncias em acupuntura", "isCorrect": true}]'::jsonb,
    'A largura do dedo médio do paciente define 1 cun na medida corporal.',
    'medium', 1.0, ARRAY[v_migration_tag, 'medidas', 'cun']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A técnica de introdução esticando a pele tem como objetivo principal:',
    'multiple_choice',
    '[{"text": "Facilitar a inserção da agulha", "isCorrect": true}, {"text": "Aumentar o sangramento", "isCorrect": false}, {"text": "Diminuir a circulação energética", "isCorrect": false}, {"text": "Reduzir o tamanho da agulha", "isCorrect": false}]'::jsonb,
    'Esticar a pele afasta tecidos e facilita a penetração da agulha com menos dor.',
    'medium', 1.0, ARRAY[v_migration_tag, 'técnicas', 'agulhamento']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A introdução utilizando pressão da unha auxilia principalmente:',
    'multiple_choice',
    '[{"text": "Na esterilização da agulha", "isCorrect": false}, {"text": "Na estabilização e precisão da inserção", "isCorrect": true}, {"text": "Na troca de polaridade", "isCorrect": false}, {"text": "Na retirada da agulha", "isCorrect": false}]'::jsonb,
    'A pressão com a unha fixa o ponto e guia a agulha com precisão.',
    'medium', 1.0, ARRAY[v_migration_tag, 'técnicas', 'agulhamento']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O uso de tubo guia durante a inserção da agulha tem como finalidade:',
    'multiple_choice',
    '[{"text": "Impedir totalmente a penetração", "isCorrect": false}, {"text": "Aumentar a profundidade obrigatoriamente", "isCorrect": false}, {"text": "Auxiliar na introdução da agulha", "isCorrect": true}, {"text": "Produzir calor local", "isCorrect": false}]'::jsonb,
    'O tubo guia (ou copo) protege e conduz a agulha na inserção rápida.',
    'medium', 1.0, ARRAY[v_migration_tag, 'técnicas', 'agulhamento']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A técnica de preguear a pele é utilizada especialmente em regiões:',
    'multiple_choice',
    '[{"text": "Muito musculosas", "isCorrect": false}, {"text": "Exclusivamente ósseas", "isCorrect": false}, {"text": "Com pouca camada muscular ou sensíveis", "isCorrect": true}, {"text": "Apenas nas extremidades inferiores", "isCorrect": false}]'::jsonb,
    'Pregar a pele é indicada em áreas finas, sensíveis ou com pouco tecido subcutâneo.',
    'medium', 1.0, ARRAY[v_migration_tag, 'técnicas', 'agulhamento']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'A rotação da agulha é uma técnica utilizada para:',
    'multiple_choice',
    '[{"text": "Produzir exclusivamente analgesia", "isCorrect": false}, {"text": "Manipular o estímulo energético", "isCorrect": true}, {"text": "Diminuir a espessura da agulha", "isCorrect": false}, {"text": "Apenas retirar a agulha", "isCorrect": false}]'::jsonb,
    'A rotação (torção) da agulha tonifica ou seda conforme a direção e velocidade.',
    'medium', 1.0, ARRAY[v_migration_tag, 'técnicas', 'agulhamento']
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
    'Exercício sobre dinâmica dos meridianos, classificação Yin/Yang e métodos de medida (cun) e técnicas de agulhamento.',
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
