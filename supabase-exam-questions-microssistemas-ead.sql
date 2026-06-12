-- =============================================================================
-- PROVA (banco de questões): Microssistemas
-- Disciplina: 15. Microssistemas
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
  WHERE lower(trim(name)) = lower(trim('15. Microssistemas'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('15. Microssistemas'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "15. Microssistemas" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Quem foi o responsável pela invenção e desenvolvimento da técnica de Punho e Tornozelo?',
    'Qual é o ângulo de inserção atualmente recomendado para o agulhamento subcutâneo na técnica de Punho e Tornozelo?',
    'Quantos pontos de estímulo existem em cada membro na técnica de Punho e Tornozelo?',
    'Qual é uma das principais vantagens da técnica de Punho e Tornozelo?',
    'Ao tratar alterações localizadas nos próprios punhos ou tornozelos, a ponta da agulha deve ser direcionada:',
    'Qual ponto do tornozelo deve ser evitado durante o período menstrual e no primeiro trimestre da gravidez?',
    'A sigla ECIWO significa:',
    'Segundo a teoria ECIWO, cada célula do organismo:',
    'Quem desenvolveu a Acupuntura do Segundo Metacarpo?',
    'Onde estão localizados os pontos de tratamento da Acupuntura do 2º Metacarpo?',
    'Quantos pontos de tratamento compõem aproximadamente o microssistema do 2º Metacarpo?',
    'Na representação do homúnculo do 2º Metacarpo, a região mais distal corresponde à:',
    'Qual teoria sustenta que cada parte contém a informação do todo?',
    'Qual método é utilizado para localizar precisamente os pontos do 2º Metacarpo?',
    'Quem criou a técnica Koryo Sooji Chim?',
    'Como ocorreu a descoberta inicial da técnica Koryo Sooji Chim?',
    'Quantos micromeridianos (Kimeks) e pontos existem na mão segundo o Koryo Sooji Chim?',
    'Na correspondência corporal da mão, o dedo médio representa:',
    'Qual micromeridiano corresponde ao Vaso Concepção (VC)?',
    'Qual micromeridiano possui o maior número de pontos segundo o material?'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Quem foi o responsável pela invenção e desenvolvimento da técnica de Punho e Tornozelo?', ARRAY['Dr. Tae Woo Yoo', 'Dr. Yoshio Manaka', 'Professor Yingqing Zhang', 'Dr. Zhang Xin Shu']::TEXT[], 3, 'easy'),
  ('Qual é o ângulo de inserção atualmente recomendado para o agulhamento subcutâneo na técnica de Punho e Tornozelo?', ARRAY['15º', '45º', '90º', '30º']::TEXT[], 0, 'easy'),
  ('Quantos pontos de estímulo existem em cada membro na técnica de Punho e Tornozelo?', ARRAY['12', '6', '8', '14']::TEXT[], 1, 'easy'),
  ('Qual é uma das principais vantagens da técnica de Punho e Tornozelo?', ARRAY['Necessita obtenção intensa de De Qi.', 'Utiliza exclusivamente eletroestimulação.', 'Exige exposição de grandes áreas corporais.', 'Possui inserção praticamente indolor.']::TEXT[], 3, 'easy'),
  ('Ao tratar alterações localizadas nos próprios punhos ou tornozelos, a ponta da agulha deve ser direcionada:', ARRAY['Proximalmente', 'Distalmente', 'Medialmente', 'Perpendicularmente']::TEXT[], 1, 'easy'),
  ('Qual ponto do tornozelo deve ser evitado durante o período menstrual e no primeiro trimestre da gravidez?', ARRAY['Inferior 5', 'Inferior 3', 'Inferior 1', 'Inferior 6']::TEXT[], 2, 'easy'),
  ('A sigla ECIWO significa:', ARRAY['Energia Central de Informação do Organismo', 'Embryonic Cellular Integration of Whole Organs', 'Elemento Central Integrado do Organismo', 'Embryo Containing Information of the Whole Organism']::TEXT[], 3, 'medium'),
  ('Segundo a teoria ECIWO, cada célula do organismo:', ARRAY['Mantém potencial para autocura e regeneração', 'Atua isoladamente do restante do corpo', 'Contém apenas informações do órgão onde está localizada', 'Perde sua capacidade regenerativa após a especialização']::TEXT[], 0, 'medium'),
  ('Quem desenvolveu a Acupuntura do Segundo Metacarpo?', ARRAY['Yoshio Manaka', 'Yingqing Zhang', 'Zhang Xin Shu', 'Tae Woo Yoo']::TEXT[], 1, 'medium'),
  ('Onde estão localizados os pontos de tratamento da Acupuntura do 2º Metacarpo?', ARRAY['Aspecto ulnar do segundo metacarpo', 'Centro da palma da mão', 'Ponta do dedo indicador', 'Aspecto radial do segundo metacarpo']::TEXT[], 3, 'medium'),
  ('Quantos pontos de tratamento compõem aproximadamente o microssistema do 2º Metacarpo?', ARRAY['11 a 12 pontos', '20 pontos', '6 pontos', '24 pontos']::TEXT[], 0, 'medium'),
  ('Na representação do homúnculo do 2º Metacarpo, a região mais distal corresponde à:', ARRAY['Cintura', 'Cabeça', 'Abdome', 'Pé']::TEXT[], 1, 'hard'),
  ('Qual teoria sustenta que cada parte contém a informação do todo?', ARRAY['Teoria dos Canais e Colaterais', 'Teoria Isofásica', 'Teoria do Holograma', 'Teoria dos Cinco Elementos']::TEXT[], 2, 'hard'),
  ('Qual método é utilizado para localizar precisamente os pontos do 2º Metacarpo?', ARRAY['Medição fixa por cun', 'Aparelho eletrônico obrigatório', 'Observação visual da pele', 'Palpação das áreas mais sensíveis']::TEXT[], 3, 'hard'),
  ('Quem criou a técnica Koryo Sooji Chim?', ARRAY['Dr. Tae Woo Yoo', 'Yoshio Manaka', 'Zhang Xin Shu', 'Yingqing Zhang']::TEXT[], 0, 'hard'),
  ('Como ocorreu a descoberta inicial da técnica Koryo Sooji Chim?', ARRAY['Estudo dos clássicos chineses', 'Alívio de dor de cabeça ao pressionar um ponto do dedo médio', 'Pesquisa com eletroacupuntura', 'Observação dos meridianos auriculares']::TEXT[], 1, 'hard'),
  ('Quantos micromeridianos (Kimeks) e pontos existem na mão segundo o Koryo Sooji Chim?', ARRAY['12 Kimeks e 365 pontos', '6 Kimeks e 120 pontos', '14 Kimeks e 345 pontos', '14 Kimeks e 120 pontos']::TEXT[], 2, 'hard'),
  ('Na correspondência corporal da mão, o dedo médio representa:', ARRAY['Tronco', 'Membros inferiores', 'Membros superiores', 'Cabeça e pescoço']::TEXT[], 3, 'hard'),
  ('Qual micromeridiano corresponde ao Vaso Concepção (VC)?', ARRAY['Kimek A', 'Kimek B', 'Kimek C', 'Kimek E']::TEXT[], 0, 'hard'),
  ('Qual micromeridiano possui o maior número de pontos segundo o material?', ARRAY['Kimek A', 'Kimek J', 'Kimek N', 'Kimek E']::TEXT[], 3, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (15. Microssistemas).', 20;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Microssistemas%';
