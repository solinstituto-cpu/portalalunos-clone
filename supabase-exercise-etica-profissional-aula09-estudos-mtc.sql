-- =============================================================================
-- EXERCÍCIOS: Aula 09 - Ética Profissional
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
  v_migration_tag TEXT := 'etica-profissional-aula09-mtc';
  v_set_title TEXT := 'Menu de exercícios — Estudos da Medicina Chinesa';
  v_exercise_title TEXT := 'Aula 09 - Ética Profissional';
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
    'A ética profissional pode ser definida como:',
    'multiple_choice',
    '[{"text": "Um conjunto de regras apenas jurídicas", "isCorrect": false}, {"text": "Um sistema de punições profissionais", "isCorrect": false}, {"text": "Um conjunto de valores e normas de comportamento no ambiente de trabalho", "isCorrect": true}, {"text": "Um método exclusivo de avaliação profissional", "isCorrect": false}]'::jsonb,
    'Ética profissional orienta conduta, valores e responsabilidade no exercício da profissão.',
    'easy', 1.0, ARRAY[v_migration_tag, 'ética']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo o Código de Ética do Acupunturista, o profissional deve comprometer-se com:',
    'multiple_choice',
    '[{"text": "A venda de medicamentos", "isCorrect": false}, {"text": "O equilíbrio energético do cliente", "isCorrect": true}, {"text": "A substituição do tratamento médico", "isCorrect": false}, {"text": "A realização apenas de tratamentos rápidos", "isCorrect": false}]'::jsonb,
    'O compromisso central é promover o equilíbrio energético e o bem-estar do cliente.',
    'medium', 1.0, ARRAY[v_migration_tag, 'código de ética']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O objetivo principal do equilíbrio energético é promover:',
    'multiple_choice',
    '[{"text": "Apenas relaxamento muscular", "isCorrect": false}, {"text": "Exclusivamente melhora emocional", "isCorrect": false}, {"text": "Apenas analgesia", "isCorrect": false}, {"text": "Saúde e bem-estar", "isCorrect": true}]'::jsonb,
    'O equilíbrio energético visa a saúde integral e o bem-estar do cliente.',
    'easy', 1.0, ARRAY[v_migration_tag, 'código de ética']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O profissional deve manter atitude e comportamento:',
    'multiple_choice',
    '[{"text": "Compatíveis com a dignidade da profissão", "isCorrect": true}, {"text": "Flexíveis apenas diante dos colegas", "isCorrect": false}, {"text": "Voltados exclusivamente ao lucro", "isCorrect": false}, {"text": "Baseados apenas em resultados clínicos", "isCorrect": false}]'::jsonb,
    'A conduta deve refletir a dignidade e os princípios éticos da profissão.',
    'medium', 1.0, ARRAY[v_migration_tag, 'código de ética']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Em relação a colegas terapeutas, o Código de Ética orienta:',
    'multiple_choice',
    '[{"text": "Criticar abertamente erros técnicos diante do cliente", "isCorrect": false}, {"text": "Evitar comentários ou críticas decorrentes de discordâncias pessoais ou técnicas", "isCorrect": true}, {"text": "Informar ao cliente qual terapeuta é superior", "isCorrect": false}, {"text": "Priorizar a competição profissional", "isCorrect": false}]'::jsonb,
    'Deve-se evitar críticas públicas a colegas por divergências pessoais ou técnicas.',
    'medium', 1.0, ARRAY[v_migration_tag, 'código de ética']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O acupunturista deve buscar integração e cooperação com:',
    'multiple_choice',
    '[{"text": "Apenas médicos", "isCorrect": false}, {"text": "Apenas terapeutas orientais", "isCorrect": false}, {"text": "Todas as demais práticas terapêuticas", "isCorrect": true}, {"text": "Somente profissionais da acupuntura", "isCorrect": false}]'::jsonb,
    'A integração com outras práticas terapêuticas favorece o cuidado integral do cliente.',
    'medium', 1.0, ARRAY[v_migration_tag, 'código de ética']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O atendimento ao cliente deve ocorrer:',
    'multiple_choice',
    '[{"text": "Apenas mediante afinidade pessoal", "isCorrect": false}, {"text": "Sem discriminação de raça, religião, sexo ou idade", "isCorrect": true}, {"text": "Exclusivamente para pessoas encaminhadas", "isCorrect": false}, {"text": "Somente para clientes particulares", "isCorrect": false}]'::jsonb,
    'O atendimento deve ser igualitário, sem discriminação de qualquer natureza.',
    'easy', 1.0, ARRAY[v_migration_tag, 'código de ética']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo o Código de Ética, o profissional deve:',
    'multiple_choice',
    '[{"text": "Interferir em tratamentos médicos sempre que discordar", "isCorrect": false}, {"text": "Priorizar exclusivamente terapias orientais", "isCorrect": false}, {"text": "Nunca interferir em tratamentos de outros profissionais", "isCorrect": true}, {"text": "Suspender medicamentos do cliente quando necessário", "isCorrect": false}]'::jsonb,
    'Não se deve interferir nos tratamentos prescritos por outros profissionais de saúde.',
    'medium', 1.0, ARRAY[v_migration_tag, 'código de ética']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Encaminhar clientes para outros profissionais da saúde deve ocorrer:',
    'multiple_choice',
    '[{"text": "Apenas em situações judiciais", "isCorrect": false}, {"text": "Quando necessário", "isCorrect": true}, {"text": "Somente mediante autorização do sindicato", "isCorrect": false}, {"text": "Apenas em tratamentos longos", "isCorrect": false}]'::jsonb,
    'O encaminhamento deve ser feito sempre que a necessidade clínica do cliente assim exigir.',
    'medium', 1.0, ARRAY[v_migration_tag, 'código de ética']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O profissional deve respeitar no cliente:',
    'multiple_choice',
    '[{"text": "Apenas sua privacidade", "isCorrect": false}, {"text": "Exclusivamente suas crenças religiosas", "isCorrect": false}, {"text": "Apenas o sigilo clínico", "isCorrect": false}, {"text": "Direitos, dignidade, privacidade e pudor", "isCorrect": true}]'::jsonb,
    'O respeito abrange direitos humanos, dignidade, privacidade e pudor do cliente.',
    'medium', 1.0, ARRAY[v_migration_tag, 'código de ética']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O registro histórico dos tratamentos deve ser mantido com:',
    'multiple_choice',
    '[{"text": "Divulgação pública dos casos clínicos", "isCorrect": false}, {"text": "Compartilhamento entre profissionais sem autorização", "isCorrect": false}, {"text": "Respeito à confidencialidade das informações", "isCorrect": true}, {"text": "Acesso irrestrito aos demais clientes", "isCorrect": false}]'::jsonb,
    'Prontuários e registros exigem sigilo e confidencialidade das informações.',
    'medium', 1.0, ARRAY[v_migration_tag, 'código de ética']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Em relação à comunicação com o cliente, o terapeuta deve:',
    'multiple_choice',
    '[{"text": "Fazer promessas de cura", "isCorrect": false}, {"text": "Alimentar expectativas irreais", "isCorrect": false}, {"text": "Omitir informações sobre o tratamento", "isCorrect": false}, {"text": "Informar o andamento do tratamento com discrição", "isCorrect": true}]'::jsonb,
    'Deve-se informar com honestidade e discrição, sem promessas infundadas.',
    'medium', 1.0, ARRAY[v_migration_tag, 'código de ética']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Sobre medicamentos alopáticos, o Código de Ética determina que o profissional:',
    'multiple_choice',
    '[{"text": "Pode prescrever livremente", "isCorrect": false}, {"text": "Deve administrar medicamentos sempre que necessário", "isCorrect": false}, {"text": "Não deve prescrever, salvo se sua formação permitir ou houver orientação médica", "isCorrect": true}, {"text": "Deve substituir medicamentos naturais por alopáticos", "isCorrect": false}]'::jsonb,
    'Prescrição de alopáticos só é permitida com formação habilitada ou orientação médica.',
    'medium', 1.0, ARRAY[v_migration_tag, 'código de ética']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O Código de Ética recomenda que o tratamento seja:',
    'multiple_choice',
    '[{"text": "Restrito a clientes particulares", "isCorrect": false}, {"text": "Exclusivamente gratuito", "isCorrect": false}, {"text": "Direcionado apenas à elite social", "isCorrect": false}, {"text": "Acessível ao público em geral", "isCorrect": true}]'::jsonb,
    'O acesso ao tratamento deve ser democrático e disponível ao público em geral.',
    'medium', 1.0, ARRAY[v_migration_tag, 'código de ética']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'O profissional deve assegurar ao cliente um atendimento livre de:',
    'multiple_choice',
    '[{"text": "Filosofia oriental", "isCorrect": false}, {"text": "Imperícia, negligência ou imprudência", "isCorrect": true}, {"text": "Avaliação clínica", "isCorrect": false}, {"text": "Encaminhamentos terapêuticos", "isCorrect": false}]'::jsonb,
    'O cliente tem direito a atendimento competente, sem imperícia, negligência ou imprudência.',
    'medium', 1.0, ARRAY[v_migration_tag, 'código de ética']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Exercer a profissão com justiça, competência e honestidade corresponde ao:',
    'multiple_choice',
    '[{"text": "Artigo 43", "isCorrect": true}, {"text": "Artigo 12", "isCorrect": false}, {"text": "Artigo 1º", "isCorrect": false}, {"text": "Artigo 14", "isCorrect": false}]'::jsonb,
    'O Artigo 43 do Código de Ética trata do exercício com justiça, competência e honestidade.',
    'hard', 1.0, ARRAY[v_migration_tag, 'código de ética']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Segundo o Código de Ética, os trabalhos do acupunturista devem fundamentar-se:',
    'multiple_choice',
    '[{"text": "Apenas em conhecimentos anatômicos", "isCorrect": false}, {"text": "Exclusivamente em estudos laboratoriais", "isCorrect": false}, {"text": "Na Filosofia Oriental", "isCorrect": true}, {"text": "Apenas em práticas energéticas modernas", "isCorrect": false}]'::jsonb,
    'A prática fundamenta-se na filosofia e nos princípios da medicina oriental.',
    'medium', 1.0, ARRAY[v_migration_tag, 'código de ética']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Sobre os instrumentos utilizados, o profissional deve:',
    'multiple_choice',
    '[{"text": "Utilizar materiais compartilhados sem higienização", "isCorrect": false}, {"text": "Utilizar agulhas individuais ou descartáveis", "isCorrect": true}, {"text": "Reutilizar agulhas sempre que possível", "isCorrect": false}, {"text": "Priorizar apenas materiais reutilizáveis", "isCorrect": false}]'::jsonb,
    'Biossegurança exige agulhas individuais ou descartáveis em cada atendimento.',
    'easy', 1.0, ARRAY[v_migration_tag, 'código de ética', 'biossegurança']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Entre os objetivos do ambulatório está:',
    'multiple_choice',
    '[{"text": "Limitar a atuação prática dos alunos", "isCorrect": false}, {"text": "Reduzir o contato com pacientes", "isCorrect": false}, {"text": "Observar e vivenciar a realidade da atuação do acupunturista", "isCorrect": true}, {"text": "Trabalhar apenas conteúdos teóricos", "isCorrect": false}]'::jsonb,
    'O ambulatório permite vivenciar a prática profissional sob supervisão.',
    'medium', 1.0, ARRAY[v_migration_tag, 'ambulatório']
  );

  INSERT INTO public.exercise_questions (disciplina_id, course_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id, v_course_id,
    'Para colocar em prática o aprendizado no ambulatório, é necessário:',
    'multiple_choice',
    '[{"text": "Focar nos estudos constantemente desde as primeiras aulas", "isCorrect": true}, {"text": "Priorizar apenas experiências práticas", "isCorrect": false}, {"text": "Estudar apenas antes dos atendimentos", "isCorrect": false}, {"text": "Evitar conteúdos teóricos", "isCorrect": false}]'::jsonb,
    'A preparação para o ambulatório exige estudo contínuo desde o início da formação.',
    'medium', 1.0, ARRAY[v_migration_tag, 'ambulatório']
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
    'Exercício sobre ética profissional e Código de Ética do Acupunturista.',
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
    7,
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
