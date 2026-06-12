-- =============================================================================
-- PROVA (banco de questões): EAD - Acupuntura coreana
-- Disciplina: EAD - Acupuntura coreana
-- Curso: Acupuntura na Medicina Tradicional Chinesa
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
  WHERE lower(trim(name)) = lower(trim('Acupuntura na Medicina Tradicional Chinesa'))
  LIMIT 1;

  IF v_course_id IS NULL THEN
    RAISE EXCEPTION 'Curso "Acupuntura na Medicina Tradicional Chinesa" não encontrado.';
  END IF;

  SELECT id INTO v_disciplina_id
  FROM public.disciplinas
  WHERE lower(trim(name)) = lower(trim('EAD - Acupuntura coreana'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('EAD - Acupuntura coreana'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "EAD - Acupuntura coreana" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Qual é o foco principal de estudo da Acupuntura Constitucional Coreana?',
    'Quantos biótipos básicos de constituição foram originalmente descritos no Cânone Chinês?',
    'Qual mestre coreano propôs a acupuntura específica para cada biótipo constitucional?',
    'Na classificação constitucional, qual etapa envolve a análise de tendências mentais e comportamentais?',
    'Qual é uma das vantagens da Acupuntura Constitucional Coreana?',
    'O biótipo Tipo I corresponde a qual constituição?',
    'O biótipo Tipo II corresponde a qual constituição?',
    'O biótipo Tipo III corresponde a qual constituição?',
    'O biótipo Tipo IV corresponde a qual constituição?',
    'Qual temperamento é associado ao Tipo I (Tai Yang)?',
    'Qual temperamento caracteriza o Tipo II (Shao Yang)?',
    'Qual temperamento caracteriza o Tipo III (Tai Yin)?',
    'Qual temperamento caracteriza o Tipo IV (Shao Yin)?',
    'Uma característica física marcante do Tipo I (Tai Yang) é:',
    'Qual característica física é frequentemente observada no Tipo II (Shao Yang)?',
    'Qual característica física é típica do Tipo III (Tai Yin)?',
    'O Tipo IV (Shao Yin) caracteriza-se fisicamente por:',
    'Segundo a apostila, qual tipo constitucional apresenta a maior frequência populacional?',
    'Qual é a frequência aproximada dos tipos mistos na população?',
    'Na pulsologia constitucional, o dedo indicador do terapeuta corresponde à:',
    'Para o Tipo I (Tai Yang), qual grupo de alimentos é considerado mais adequado?',
    'No Tipo II (Shao Yang), qual desequilíbrio energético é encontrado nos Rins?',
    'Qual característica clínica é frequentemente observada no Tipo III (Tai Yin)?',
    'Qual característica psicológica é típica do Tipo IV (Shao Yin)?',
    'No teste terapêutico do Tipo I, qual ponto deve ser tonificado por aproximadamente 5 minutos?',
    'No teste terapêutico do Tipo III, qual procedimento é utilizado para confirmação do biótipo?',
    'Se o paciente apresenta melhora após a sedação de R1, qual biótipo tende a ser confirmado?',
    'No Tipo I (Tai Yang), qual desequilíbrio energético principal é descrito?',
    'No Tipo I (Tai Yang), qual é o princípio terapêutico básico utilizado no tratamento constitucional?',
    'No protocolo do Tipo II (Shao Yang), quais pontos são utilizados para tonificar o Rim (Água)?',
    'Qual é o eixo principal de desequilíbrio energético do Tipo III (Tai Yin)?',
    'No tratamento complementar para membros superiores (MMSS), qual é o objetivo da associação entre sedação de P7 e tonificação de CS6?',
    'Segundo o O''Ring Test, quais alimentos tendem a aumentar a energia do Tipo III?',
    'Qual método é utilizado como um dos recursos para auxiliar a identificação do tipo constitucional?',
    'Qual tipo apresenta hiperfunção da Água associada à deficiência relativa do Fogo?',
    'No tratamento complementar para MMSS do Tipo III, qual procedimento é recomendado?',
    'Entre os critérios utilizados para a classificação constitucional, pode-se considerar:',
    'No Tipo IV (Shao Yin), a neurastenia está relacionada principalmente a:',
    'Na terapia complementar do Tipo II, qual ponto é utilizado para ajudar a limpar o Fogo Superior e clarear a visão?',
    'A classificação constitucional coreana é realizada a partir da análise de:'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Qual é o foco principal de estudo da Acupuntura Constitucional Coreana?', ARRAY['Apenas os sintomas agudos do paciente.', 'Somente a dieta alimentar.', 'A constituição do indivíduo e genes herdados dos ancestrais.', 'A influência exclusiva dos fatores climáticos externos.']::TEXT[], 2, 'easy'),
  ('Quantos biótipos básicos de constituição foram originalmente descritos no Cânone Chinês?', ARRAY['5 biótipos.', '2 biótipos.', '8 biótipos.', '12 biótipos.']::TEXT[], 0, 'easy'),
  ('Qual mestre coreano propôs a acupuntura específica para cada biótipo constitucional?', ARRAY['Hipócrates.', 'Dr. Je Ma Lee.', 'Galeno.', 'Dr. Eu Won Lee.']::TEXT[], 1, 'easy'),
  ('Na classificação constitucional, qual etapa envolve a análise de tendências mentais e comportamentais?', ARRAY['Características físicas.', 'Pulsologia constitucional.', 'Teste terapêutico.', 'Características psicológicas.']::TEXT[], 3, 'easy'),
  ('Qual é uma das vantagens da Acupuntura Constitucional Coreana?', ARRAY['Tratar com eficiência e rapidez utilizando poucos pontos.', 'Necessidade de utilizar muitos pontos por sessão.', 'Focar exclusivamente na doença.', 'Desconsiderar os Cinco Elementos.']::TEXT[], 0, 'easy'),
  ('O biótipo Tipo I corresponde a qual constituição?', ARRAY['Shao Yang.', 'Tai Yin.', 'Shao Yin.', 'Tai Yang.']::TEXT[], 3, 'easy'),
  ('O biótipo Tipo II corresponde a qual constituição?', ARRAY['Shao Yin.', 'Tai Yang.', 'Shao Yang.', 'Tai Yin.']::TEXT[], 2, 'easy'),
  ('O biótipo Tipo III corresponde a qual constituição?', ARRAY['Tai Yang.', 'Shao Yin.', 'Shao Yang.', 'Tai Yin.']::TEXT[], 3, 'easy'),
  ('O biótipo Tipo IV corresponde a qual constituição?', ARRAY['Tai Yang.', 'Shao Yin.', 'Tai Yin.', 'Shao Yang.']::TEXT[], 1, 'easy'),
  ('Qual temperamento é associado ao Tipo I (Tai Yang)?', ARRAY['Neo-sanguíneo.', 'Neo-colérico.', 'Neo-melancólico.', 'Neo-fleumático.']::TEXT[], 0, 'easy'),
  ('Qual temperamento caracteriza o Tipo II (Shao Yang)?', ARRAY['Neo-sanguíneo.', 'Neo-melancólico.', 'Neo-fleumático.', 'Neo-colérico.']::TEXT[], 3, 'easy'),
  ('Qual temperamento caracteriza o Tipo III (Tai Yin)?', ARRAY['Neo-fleumático.', 'Neo-sanguíneo.', 'Neo-melancólico.', 'Neo-colérico.']::TEXT[], 2, 'easy'),
  ('Qual temperamento caracteriza o Tipo IV (Shao Yin)?', ARRAY['Neo-colérico.', 'Neo-melancólico.', 'Neo-fleumático.', 'Neo-sanguíneo.']::TEXT[], 2, 'easy'),
  ('Uma característica física marcante do Tipo I (Tai Yang) é:', ARRAY['Tronco curto e pernas longas.', 'Mãos e pés pequenos e delicados.', 'Parte superior do corpo mais desenvolvida, ombros largos e cintura fina.', 'Abdome proeminente e quadris largos.']::TEXT[], 2, 'easy'),
  ('Qual característica física é frequentemente observada no Tipo II (Shao Yang)?', ARRAY['Mãos grandes e úmidas.', 'Tronco curto e quadris largos.', 'Olhar meigo e pele muito fina.', 'Tórax desenvolvido em forma de barril e voz clara e aguda.']::TEXT[], 3, 'easy'),
  ('Qual característica física é típica do Tipo III (Tai Yin)?', ARRAY['Pele fina e macia.', 'Esqueleto robusto, tronco comprido e abdome proeminente.', 'Estatura pequena e harmoniosa.', 'Parte superior do corpo mais desenvolvida.']::TEXT[], 1, 'easy'),
  ('O Tipo IV (Shao Yin) caracteriza-se fisicamente por:', ARRAY['Pele fina, mãos e pés pequenos e olhar meigo.', 'Ombros largos e cintura fina.', 'Grande desenvolvimento muscular.', 'Tórax em forma de barril.']::TEXT[], 0, 'easy'),
  ('Segundo a apostila, qual tipo constitucional apresenta a maior frequência populacional?', ARRAY['Tipo I (Tai Yang).', 'Tipo IV (Shao Yin).', 'Tipo III (Tai Yin).', 'Tipo II (Shao Yang).']::TEXT[], 2, 'easy'),
  ('Qual é a frequência aproximada dos tipos mistos na população?', ARRAY['15%.', '5%.', '10%.', '30%.']::TEXT[], 0, 'easy'),
  ('Na pulsologia constitucional, o dedo indicador do terapeuta corresponde à:', ARRAY['Segunda posição.', 'Terceira posição.', 'Primeira posição.', 'Quarta posição.']::TEXT[], 2, 'easy'),
  ('Para o Tipo I (Tai Yang), qual grupo de alimentos é considerado mais adequado?', ARRAY['Proteínas animais e frituras.', 'Frutos do mar, peixes, frutas ácidas, verduras e legumes cozidos.', 'Açúcares e alimentos refinados.', 'Alimentos picantes e condimentados.']::TEXT[], 1, 'medium'),
  ('No Tipo II (Shao Yang), qual desequilíbrio energético é encontrado nos Rins?', ARRAY['Excesso de Fogo do Coração.', 'Deficiência de Terra.', 'Hipofunção da Água.', 'Hiperfunção da Água.']::TEXT[], 2, 'medium'),
  ('Qual característica clínica é frequentemente observada no Tipo III (Tai Yin)?', ARRAY['Tendência à obesidade e distúrbios hepatobiliares.', 'Hipotensão arterial crônica.', 'Grande sensibilidade ao frio por deficiência de Yang.', 'Tendência a cabelos finos e quebradiços.']::TEXT[], 0, 'medium'),
  ('Qual característica psicológica é típica do Tipo IV (Shao Yin)?', ARRAY['Extroversão intensa e impulsividade.', 'Liderança natural e centralização.', 'Introversão, sensibilidade e organização.', 'Excessiva autoconfiança.']::TEXT[], 2, 'medium'),
  ('No teste terapêutico do Tipo I, qual ponto deve ser tonificado por aproximadamente 5 minutos?', ARRAY['R7.', 'F8.', 'F2.', 'R1.']::TEXT[], 1, 'medium'),
  ('No teste terapêutico do Tipo III, qual procedimento é utilizado para confirmação do biótipo?', ARRAY['Tonificar F8.', 'Tonificar R7.', 'Sedar R1.', 'Sedar F2.']::TEXT[], 3, 'medium'),
  ('Se o paciente apresenta melhora após a sedação de R1, qual biótipo tende a ser confirmado?', ARRAY['Tipo II.', 'Tipo I.', 'Tipo IV.', 'Tipo III.']::TEXT[], 2, 'medium'),
  ('No Tipo I (Tai Yang), qual desequilíbrio energético principal é descrito?', ARRAY['Hiperfunção de Água e hipofunção de Fogo.', 'Hiperfunção de Metal e hipofunção de Madeira.', 'Hiperfunção de Terra e deficiência de Água.', 'Hiperfunção de Madeira e deficiência de Metal.']::TEXT[], 1, 'medium'),
  ('No Tipo I (Tai Yang), qual é o princípio terapêutico básico utilizado no tratamento constitucional?', ARRAY['Tonificar Água e sedar Fogo.', 'Tonificar Terra e sedar Metal.', 'Tonificar Madeira e sedar Metal.', 'Tonificar Madeira e sedar Água.']::TEXT[], 2, 'medium'),
  ('No protocolo do Tipo II (Shao Yang), quais pontos são utilizados para tonificar o Rim (Água)?', ARRAY['R3 e BP3.', 'C7 e BP3.', 'F2 e C8.', 'R7 e P8.']::TEXT[], 3, 'medium'),
  ('Qual é o eixo principal de desequilíbrio energético do Tipo III (Tai Yin)?', ARRAY['Água e Fogo.', 'Terra e Água.', 'Terra e Metal.', 'Metal e Madeira.']::TEXT[], 3, 'medium'),
  ('No tratamento complementar para membros superiores (MMSS), qual é o objetivo da associação entre sedação de P7 e tonificação de CS6?', ARRAY['Produzir hiperatividade do Yang.', 'Aumentar o Fogo do Coração.', 'Equilibrar o organismo.', 'Intensificar a energia do Pulmão.']::TEXT[], 2, 'medium'),
  ('Segundo o O''Ring Test, quais alimentos tendem a aumentar a energia do Tipo III?', ARRAY['Pepino e acelga.', 'Cenoura e pepino.', 'Nabo e acelga.', 'Cebola e nabo.']::TEXT[], 1, 'medium'),
  ('Qual método é utilizado como um dos recursos para auxiliar a identificação do tipo constitucional?', ARRAY['Termografia corporal.', 'Eletroacupuntura segmentar.', 'Pulsologia constitucional.', 'Moxabustão diagnóstica.']::TEXT[], 2, 'medium'),
  ('Qual tipo apresenta hiperfunção da Água associada à deficiência relativa do Fogo?', ARRAY['Tipo IV.', 'Tipo I.', 'Tipo II.', 'Tipo III.']::TEXT[], 0, 'hard'),
  ('No tratamento complementar para MMSS do Tipo III, qual procedimento é recomendado?', ARRAY['Tonificar P7.', 'Sedar CS6.', 'Tonificar CS6.', 'Sedar P7.']::TEXT[], 1, 'hard'),
  ('Entre os critérios utilizados para a classificação constitucional, pode-se considerar:', ARRAY['Somente os hábitos alimentares atuais.', 'Perfil psicológico, antecedentes patológicos e resposta terapêutica.', 'Apenas a constituição física do paciente.', 'Exclusivamente idade e sexo.']::TEXT[], 1, 'hard'),
  ('No Tipo IV (Shao Yin), a neurastenia está relacionada principalmente a:', ARRAY['Excesso de Yang.', 'Excesso de Umidade.', 'Falta de Yang.', 'Excesso de Fogo do Estômago.']::TEXT[], 2, 'hard'),
  ('Na terapia complementar do Tipo II, qual ponto é utilizado para ajudar a limpar o Fogo Superior e clarear a visão?', ARRAY['R1.', 'F8.', 'CS6.', 'P7.']::TEXT[], 2, 'hard'),
  ('A classificação constitucional coreana é realizada a partir da análise de:', ARRAY['Apenas características físicas.', 'Características físicas, psicológicas, pulsologia e teste terapêutico.', 'Apenas características psicológicas.', 'Somente pulsologia constitucional.']::TEXT[], 1, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (EAD - Acupuntura coreana).', 40;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Acupuntura%coreana%';
