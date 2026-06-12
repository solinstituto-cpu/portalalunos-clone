-- =============================================================================
-- PROVA (banco de questões): Craniopuntura Chinesa
-- Disciplina: 08. Craniopuntura Chinesa
-- Curso: Acupuntura - EAD
-- Tabela: exam_questions (Gestão → Provas → Banco de Questões)
-- =============================================================================
-- Como rodar:
--   1) Execute no SQL Editor do Supabase.
--   2) correct_answer: índice 0-based (A=0, B=1, C=2, D=3).
--   3) Reexecução: remove as questões desta prova (por enunciado) e reinsere.
--   4) Depois crie a prova por turma em Gestão → Provas.
-- =============================================================================

DO $$
DECLARE
  v_course_id UUID;
  v_disciplina_id UUID;
BEGIN
  SELECT id INTO v_course_id
  FROM public.courses
  WHERE lower(trim(name)) = lower(trim('Acupuntura - EAD'))
  LIMIT 1;

  IF v_course_id IS NULL THEN
    RAISE EXCEPTION 'Curso "Acupuntura - EAD" não encontrado.';
  END IF;

  SELECT id INTO v_disciplina_id
  FROM public.disciplinas
  WHERE lower(trim(name)) = lower(trim('08. Craniopuntura Chinesa'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('08. Craniopuntura Chinesa'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "08. Craniopuntura Chinesa" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Quem é o neurocirurgião chinês creditado pela criação da Craniopuntura Chinesa?',
    'Qual a principal base teórica da Craniopuntura Chinesa?',
    'Qual o ângulo de inserção recomendado para as agulhas na técnica de Craniopuntura?',
    'Qual o tempo médio recomendado para deixar as agulhas após a estimulação?',
    'A Craniopuntura é especialmente indicada para o tratamento de sequelas de qual condição?',
    'Na Medicina Tradicional Chinesa (MTC), o AVC é conhecido como:',
    'Como é definida a Linha Média Ântero-Posterior?',
    'Na Área Motora, qual região corresponde aos membros inferiores e tronco?',
    'Para tratar paralisia facial central e afasia motora, qual parte da Área Motora deve ser estimulada?',
    'Onde se localiza a Área de Controle de Tremores por Coreia?',
    'A Segunda Área da Fala é especificamente indicada para:',
    'A Terceira Área da Fala é indicada para:',
    'A Área Sensitivo-Motora do Pé é indicada para:',
    'A Área Visual é indicada para:',
    'A Área de Equilíbrio localiza-se próxima a qual estrutura anatômica?',
    'A Área Vasomotora é indicada para:',
    'O ponto MS1 (Linha do Meio da Testa) é indicado para:',
    'Qual é o neurotransmissor que apresenta deficiência na Doença de Parkinson?',
    'A bradicinesia, característica da Doença de Parkinson, corresponde a:',
    'Na visão da MTC, o Alzheimer por deficiência está relacionado principalmente a quais órgãos?'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Quem é o neurocirurgião chinês creditado pela criação da Craniopuntura Chinesa?', ARRAY['Sun Simiao', 'Chiao Shun Fa/ Jiao Shun Fa', 'Huang Di', 'Li Shi Zhen']::TEXT[], 1, 'easy'),
  ('Qual a principal base teórica da Craniopuntura Chinesa?', ARRAY['Apenas nos Cinco Elementos', 'Exclusivamente nos meridianos dos pés', 'Na Anatomia e Fisiologia Cerebral', 'Na teoria do I Ching']::TEXT[], 2, 'easy'),
  ('Qual o ângulo de inserção recomendado para as agulhas na técnica de Craniopuntura?', ARRAY['30º (oblíqua)', '90º (perpendicular)', '15º (intradérmica)', '45º']::TEXT[], 0, 'easy'),
  ('Qual o tempo médio recomendado para deixar as agulhas após a estimulação?', ARRAY['2 a 5 minutos', '60 minutos', 'Não deve haver retenção', '10 a 20 minutos']::TEXT[], 3, 'easy'),
  ('A Craniopuntura é especialmente indicada para o tratamento de sequelas de qual condição?', ARRAY['Gastrite aguda', 'Acidente Vascular Encefálico (AVE)', 'Fraturas ósseas', 'Gripe comum']::TEXT[], 1, 'easy'),
  ('Na Medicina Tradicional Chinesa (MTC), o AVC é conhecido como:', ARRAY['Bi Zheng', 'Wei Zheng', 'Zhong Feng (Lesão pelo Vento)', 'Xiao Ke']::TEXT[], 2, 'easy'),
  ('Como é definida a Linha Média Ântero-Posterior?', ARRAY['Liga o ponto médio entre as sobrancelhas à protuberância occipital externa', 'Circunda a base do crânio', 'Liga o ápice da orelha ao queixo', 'Liga os dois ápices das orelhas']::TEXT[], 0, 'medium'),
  ('Na Área Motora, qual região corresponde aos membros inferiores e tronco?', ARRAY['Duas quintas partes médias', 'Duas quintas partes inferiores', 'Metade inferior da linha', 'Quinta parte superior']::TEXT[], 3, 'medium'),
  ('Para tratar paralisia facial central e afasia motora, qual parte da Área Motora deve ser estimulada?', ARRAY['Quinta parte superior', 'Duas quintas partes médias', 'Duas quintas partes inferiores', 'Área visual']::TEXT[], 2, 'medium'),
  ('Onde se localiza a Área de Controle de Tremores por Coreia?', ARRAY['Sobre a área motora', 'Paralela e a 1,5 cm à frente da área motora', 'Atrás da área sensitiva', 'Na região occipital']::TEXT[], 1, 'medium'),
  ('A Segunda Área da Fala é especificamente indicada para:', ARRAY['Afasia nominal', 'Perda total da voz', 'Gagueira infantil', 'Dor de garganta']::TEXT[], 0, 'medium'),
  ('A Terceira Área da Fala é indicada para:', ARRAY['Afasia motora', 'Disfagia', 'Disartria', 'Afasia sensorial']::TEXT[], 3, 'hard'),
  ('A Área Sensitivo-Motora do Pé é indicada para:', ARRAY['Distúrbios auditivos', 'Distúrbios da fala', 'Dor, intumescimento e paralisia dos membros inferiores do lado oposto', 'Distúrbios visuais']::TEXT[], 2, 'hard'),
  ('A Área Visual é indicada para:', ARRAY['Surdez', 'Distúrbios visuais corticais', 'Tremores nas mãos', 'Dor lombar']::TEXT[], 1, 'hard'),
  ('A Área de Equilíbrio localiza-se próxima a qual estrutura anatômica?', ARRAY['Protuberância occipital externa', 'Tubérculo parietal', 'Ápice da orelha', 'Sobrancelha']::TEXT[], 0, 'hard'),
  ('A Área Vasomotora é indicada para:', ARRAY['Apenas paralisia', 'Perda de memória', 'Distúrbios gástricos', 'Edemas de origem cortical e hipertensão']::TEXT[], 3, 'hard'),
  ('O ponto MS1 (Linha do Meio da Testa) é indicado para:', ARRAY['Paralisia das pernas', 'Gastrite e úlcera', 'Distúrbios psicoemocionais e doenças nasais', 'Problemas ginecológicos']::TEXT[], 2, 'hard'),
  ('Qual é o neurotransmissor que apresenta deficiência na Doença de Parkinson?', ARRAY['Serotonina', 'Dopamina', 'Adrenalina', 'Acetilcolina']::TEXT[], 1, 'hard'),
  ('A bradicinesia, característica da Doença de Parkinson, corresponde a:', ARRAY['Lentidão na execução do movimento voluntário', 'Tremor rápido nas extremidades', 'Ausência total de movimentos', 'Aceleração involuntária do passo']::TEXT[], 0, 'hard'),
  ('Na visão da MTC, o Alzheimer por deficiência está relacionado principalmente a quais órgãos?', ARRAY['Coração e Pulmão', 'Estômago e Intestino Delgado', 'Bexiga e Triplo Aquecedor', 'Fígado, Baço e Rim']::TEXT[], 3, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (08. Craniopuntura Chinesa).', 20;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Craniopuntura Chinesa%';
