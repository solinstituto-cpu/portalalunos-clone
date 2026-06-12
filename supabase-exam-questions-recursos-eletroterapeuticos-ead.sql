-- =============================================================================
-- PROVA (banco de questões): Recursos Eletroterapêuticos
-- Disciplina: 06. Recursos Eletroterapêuticos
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
  WHERE lower(trim(name)) = lower(trim('06. Recursos Eletroterapêuticos'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('06. Recursos Eletroterapêuticos'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "06. Recursos Eletroterapêuticos" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'O que define a corrente elétrica?',
    'Qual é a unidade de medida da diferença de potencial elétrico (ddp)?',
    'Na eletroacupuntura, qual tipo de corrente é preferencialmente utilizada?',
    'Em relação à pele normal, os pontos de acupuntura apresentam:',
    'Os meridianos com excesso de energia apresentam:',
    'Para obter efeito de tonificação utiliza-se geralmente:',
    'O fenômeno de acomodação neurofisiológica ocorre quando:',
    'Na analgesia cirúrgica, quais frequências são utilizadas nos pontos da área incisional?',
    'O polo negativo (cátodo) caracteriza-se por ser:',
    'Qual onda é amplamente utilizada para tonificação muscular e flacidez?',
    'Como pode ser identificado o polo negativo quando houver dúvida na polaridade?',
    'Qual é o período de indução recomendado para analgesia por eletroacupuntura?',
    'O que caracteriza a técnica Densa-Dispersa?',
    'Qual é o ponto mais importante para analgesia do sistema Yin?',
    'Qual região apresenta contraindicação absoluta para aplicação da eletroestimulação?',
    'Em gestantes, deve-se evitar estímulos principalmente nas regiões:',
    'Qual teoria explica a analgesia pela liberação de substâncias como endorfinas e encefalinas?',
    'Qual é o ponto mais importante para analgesia do sistema Yang?',
    'Qual é a principal vantagem da eletroacupuntura em relação à acupuntura manual?',
    'Ao desligar o aparelho, qual a sequência correta de segurança?'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('O que define a corrente elétrica?', ARRAY['O acúmulo de prótons em um núcleo estável.', 'O movimento de cargas elétricas através de um condutor.', 'A resistência que um material oferece ao calor.', 'A ausência de diferença de potencial entre dois polos.']::TEXT[], 1, 'easy'),
  ('Qual é a unidade de medida da diferença de potencial elétrico (ddp)?', ARRAY['Ampere (A).', 'Volts (V).', 'Ohm (Ω).', 'Hertz (Hz).']::TEXT[], 1, 'easy'),
  ('Na eletroacupuntura, qual tipo de corrente é preferencialmente utilizada?', ARRAY['Corrente contínua.', 'Corrente galvânica.', 'Corrente alternada.', 'Corrente unidirecional.']::TEXT[], 2, 'easy'),
  ('Em relação à pele normal, os pontos de acupuntura apresentam:', ARRAY['Alta impedância elétrica.', 'Resistência infinita.', 'Impedância variável sem padrão.', 'Baixa impedância elétrica.']::TEXT[], 3, 'easy'),
  ('Os meridianos com excesso de energia apresentam:', ARRAY['Resistência elétrica ainda mais baixa.', 'Resistência elétrica elevada.', 'Resistência igual à da pele normal.', 'Ausência de resistência elétrica.']::TEXT[], 0, 'easy'),
  ('Para obter efeito de tonificação utiliza-se geralmente:', ARRAY['Frequências altas e intensidades máximas.', 'Frequências baixas e intensidades menores.', 'Frequências acima de 100 Hz.', 'Apenas corrente contínua.']::TEXT[], 1, 'medium'),
  ('O fenômeno de acomodação neurofisiológica ocorre quando:', ARRAY['O paciente sente dor intensa.', 'A agulha se desloca.', 'O paciente deixa de perceber o estímulo após algum tempo.', 'O aparelho descarrega.']::TEXT[], 2, 'medium'),
  ('Na analgesia cirúrgica, quais frequências são utilizadas nos pontos da área incisional?', ARRAY['2 a 5 Hz.', '5 a 10 Hz.', '1000 Hz.', '50 a 100 Hz.']::TEXT[], 3, 'medium'),
  ('O polo negativo (cátodo) caracteriza-se por ser:', ARRAY['Estimulante e vasodilatador.', 'Sedativo e vasoconstritor.', 'Ácido e desidratante.', 'Germicida intenso.']::TEXT[], 0, 'medium'),
  ('Qual onda é amplamente utilizada para tonificação muscular e flacidez?', ARRAY['Galvânica.', 'Farádica.', 'Senoidal.', 'Retilínea.']::TEXT[], 1, 'medium'),
  ('Como pode ser identificado o polo negativo quando houver dúvida na polaridade?', ARRAY['Pela cor vermelha da garra.', 'Pela cor preta da garra.', 'Pela garra que produz sensação mais intensa em pontos simétricos.', 'Pela menor intensidade percebida.']::TEXT[], 2, 'medium'),
  ('Qual é o período de indução recomendado para analgesia por eletroacupuntura?', ARRAY['5 minutos.', '10 minutos.', '60 minutos.', '20 minutos.']::TEXT[], 3, 'medium'),
  ('O que caracteriza a técnica Densa-Dispersa?', ARRAY['Utilização combinada de frequências altas e baixas.', 'Uso exclusivo de baixas frequências.', 'Uso de apenas um ponto.', 'Uso apenas de pontos auriculares.']::TEXT[], 0, 'hard'),
  ('Qual é o ponto mais importante para analgesia do sistema Yin?', ARRAY['IG4.', 'BP4.', 'E36.', 'VC12.']::TEXT[], 1, 'hard'),
  ('Qual região apresenta contraindicação absoluta para aplicação da eletroestimulação?', ARRAY['Ombro.', 'Joelho.', 'Região precordial em portadores de marca-passo.', 'Tornozelo.']::TEXT[], 2, 'hard'),
  ('Em gestantes, deve-se evitar estímulos principalmente nas regiões:', ARRAY['Cervical e ombros.', 'Punhos e tornozelos.', 'Face e couro cabeludo.', 'Abdominal e dorsal.']::TEXT[], 3, 'hard'),
  ('Qual teoria explica a analgesia pela liberação de substâncias como endorfinas e encefalinas?', ARRAY['Teoria das Endorfinas.', 'Teoria do Portão.', 'Teoria dos Cinco Elementos.', 'Teoria dos Meridianos Curiosos.']::TEXT[], 0, 'hard'),
  ('Qual é o ponto mais importante para analgesia do sistema Yang?', ARRAY['BP4 (Gongsun).', 'IG4 (Hegu).', 'E36 (Zusanli).', 'VC6 (Qihai).']::TEXT[], 1, 'hard'),
  ('Qual é a principal vantagem da eletroacupuntura em relação à acupuntura manual?', ARRAY['Dispensa o uso de agulhas.', 'Não apresenta contraindicações.', 'Produz estímulo mais forte e constante, potencializando os efeitos terapêuticos.', 'Elimina completamente a dor durante a aplicação.']::TEXT[], 2, 'hard'),
  ('Ao desligar o aparelho, qual a sequência correta de segurança?', ARRAY['Desligar o aparelho → retirar os terminais.', 'Retirar os terminais com o aparelho ligado.', 'Aumentar a frequência e desligar.', 'Zerar intensidade → zerar frequência → desconectar terminais → desligar o aparelho.']::TEXT[], 3, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (06. Recursos Eletroterapêuticos).', 20;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Recursos Eletroterap%';
