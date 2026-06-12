-- =============================================================================
-- PROVA (banco de questões): EAD - Acupuntura aplicada a Ortopedia
-- Disciplina: EAD - Acupuntura aplicada a Ortopedia
-- Curso: Acupuntura na Medicina Tradicional Chinesa
-- Tabela: exam_questions (Gestão → Provas → Banco de Questões)
-- =============================================================================
-- Como rodar:
--   1) Execute no SQL Editor do Supabase.
--   2) correct_answer: índice 0-based (A=0, B=1, C=2, D=3).
--   3) Reexecução: remove as questões desta prova (por enunciado) e reinsere.
--   4) Depois crie a prova por turma em Gestão → Provas.
-- NOTA: Questões 3 e 13 foram inferidas (enunciados ausentes na importação).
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
  WHERE lower(trim(name)) = lower(trim('EAD - Acupuntura aplicada a Ortopedia'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('EAD - Acupuntura aplicada a Ortopedia'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "EAD - Acupuntura aplicada a Ortopedia" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Quantas vértebras compõem a região cervical da coluna vertebral?',
    'Qual é a principal função do corpo vertebral?',
    'O processo transverso da vértebra tem como função principal:',
    'A coluna vertebral articula-se superiormente com qual osso?',
    'A "fóvea costal", faceta articular para as costelas, é uma característica de qual região da coluna?',
    'Como é chamada popularmente a osteofitose?',
    'Qual o termo técnico para a dor localizada na região do pescoço?',
    'O que caracteriza a Hérnia de Disco?',
    'Quantas vértebras compõem a região torácica?',
    'Qual estrutura anatômica passa pelo forame vertebral e é protegida por ele?',
    'Qual é a definição de Espondilólise?',
    'A Espondilolistese ocorre mais habitualmente em qual região?',
    'O sacro resulta da fusão de quantos segmentos vertebrais sacrais?',
    'Quais são os principais sintomas de uma hérnia de disco lombar?',
    'Qual exame é tipicamente utilizado para o diagnóstico de Espondilólise?',
    'Segundo a MTC, a Hipercifose está relacionada a qual condição?',
    'Na visão da MTC, a Hiperlordose é decorrente principalmente de:',
    'Qual é a maior causa de Trauma Raquimedular (TRM)?',
    'Sobre o TRM, qual sexo e faixa etária são mais comumente afetados?',
    'Qual alteração postural é descrita como um desvio lateral em formato de "C" ou "S"?',
    'Quais são os vasos maravilhosos que possuem acupontos próprios?',
    'No tratamento do Du Mai, qual é o acuponto de abertura?',
    'Qual sintoma é essencial no acometimento do Dai Mai?',
    'Qual é o acuponto de abertura utilizado no tratamento do Yang Qiao Mai?',
    'De acordo com a MTC, a atrofia muscular está ligada à deficiência de:',
    'Qual dos seguintes sinais ou sintomas pode estar presente na lombalgia causada pelo acometimento do Vaso Maravilhoso Yin Qiao Mai?',
    'Qual combinação de pontos é a mais indicada na Técnica de 3 Agulhas para Lombalgia Aguda?',
    'Qual dos seguintes sintomas é característico do acometimento do Vaso Maravilhoso Chong Mai?',
    'Para eliminar Umidade-Calor da Bexiga, qual destes pontos foi utilizado?',
    'Qual dos seguintes sintomas é característico do acometimento do Vaso Maravilhoso Yang Wei Mai?',
    'Qual vaso conecta todos os canais Yang?',
    'A dor lombar em barra associada a alterações menstruais é típica de qual vaso?',
    'Qual é o ponto de abertura do Ren Mai?',
    'Na técnica de Três Agulhas para Ombro, qual é o ponto principal, além de IG-15 e Jian Qian?',
    'Qual é o ponto de abertura do Dai Mai?',
    'Qual combinação é utilizada para Lombalgia Aguda?',
    'O ponto R-9 é o ponto de acúmulo de qual vaso?',
    'Segundo a MTC, qual padrão energético pode estar relacionado ao desenvolvimento da escoliose?',
    'Na técnica de três agulhas para Joelho, quais pontos são utilizados?',
    'Qual é o ponto acoplado do Yin Wei Mai?'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Quantas vértebras compõem a região cervical da coluna vertebral?', ARRAY['7 vértebras', '5 vértebras', '12 vértebras', '4 vértebras']::TEXT[], 0, 'easy'),
  ('Qual é a principal função do corpo vertebral?', ARRAY['Movimentação', 'Sustentação', 'Proteção da medula', 'Articulação']::TEXT[], 1, 'easy'),
  ('O processo transverso da vértebra tem como função principal:', ARRAY['Produzir movimento articular', 'Armazenar a medula espinhal', 'Servir de ponto de fixação para músculos e ligamentos', 'Formar o canal vertebral']::TEXT[], 2, 'easy'),
  ('A coluna vertebral articula-se superiormente com qual osso?', ARRAY['Escápula', 'Esterno', 'Osso ilíaco', 'Osso occipital']::TEXT[], 3, 'easy'),
  ('A "fóvea costal", faceta articular para as costelas, é uma característica de qual região da coluna?', ARRAY['Torácica', 'Cervical', 'Lombar', 'Sacral']::TEXT[], 0, 'easy'),
  ('Como é chamada popularmente a osteofitose?', ARRAY['Hérnia de disco', 'Bico de papagaio', 'Escoliose', 'Torcicolo']::TEXT[], 1, 'easy'),
  ('Qual o termo técnico para a dor localizada na região do pescoço?', ARRAY['Dorsalgia', 'Lombalgia', 'Cervicalgia', 'Lombociatalgia']::TEXT[], 2, 'easy'),
  ('O que caracteriza a Hérnia de Disco?', ARRAY['Deslizamento de uma vértebra sobre a outra', 'Crescimento de pontas ósseas na vértebra', 'Fusão de vértebras sacrais', 'Projeção do núcleo pulposo para além de seus limites normais']::TEXT[], 3, 'easy'),
  ('Quantas vértebras compõem a região torácica?', ARRAY['12', '5', '7', '8']::TEXT[], 0, 'easy'),
  ('Qual estrutura anatômica passa pelo forame vertebral e é protegida por ele?', ARRAY['Disco intervertebral', 'Medula espinhal', 'Ligamentos vertebrais', 'Músculos paravertebrais']::TEXT[], 1, 'easy'),
  ('Qual é a definição de Espondilólise?', ARRAY['Deslizamento anterior da quinta vértebra lombar sobre o sacro', 'Inflamação das raízes nervosas cervicais', 'Perda de continuidade óssea entre os processos articulares superior e inferior', 'Desidratação severa do disco intervertebral']::TEXT[], 2, 'easy'),
  ('A Espondilolistese ocorre mais habitualmente em qual região?', ARRAY['C1 sobre C2', 'T12 sobre L1', 'S1 sobre o cóccix', 'L5 sobre S1']::TEXT[], 3, 'easy'),
  ('O sacro resulta da fusão de quantos segmentos vertebrais sacrais?', ARRAY['5', '7', '3', '12']::TEXT[], 0, 'easy'),
  ('Quais são os principais sintomas de uma hérnia de disco lombar?', ARRAY['Rigidez na nuca e dor exclusiva nos ombros', 'Dor lombar, no quadril e nas coxas, irradiando-se para a panturrilha e o tornozelo', 'Dificuldade de movimentação apenas dos braços', 'Perda de memória e zumbidos']::TEXT[], 1, 'medium'),
  ('Qual exame é tipicamente utilizado para o diagnóstico de Espondilólise?', ARRAY['Ultrassonografia', 'Apenas exame visual', 'Raio-X', 'Anamnese psíquica']::TEXT[], 2, 'medium'),
  ('Segundo a MTC, a Hipercifose está relacionada a qual condição?', ARRAY['Estagnação de Qi do Fígado', 'Umidade-Calor na Bexiga', 'Excesso de Yang', 'Declínio da Essência do Rim']::TEXT[], 3, 'medium'),
  ('Na visão da MTC, a Hiperlordose é decorrente principalmente de:', ARRAY['Deficiência do Rim', 'Invasão de Vento-Frio', 'Estase de Sangue', 'Excesso de energia Yang']::TEXT[], 0, 'medium'),
  ('Qual é a maior causa de Trauma Raquimedular (TRM)?', ARRAY['Quedas de altura', 'Acidentes automobilísticos', 'Ferimentos por arma de fogo', 'Mergulho em águas rasas']::TEXT[], 1, 'medium'),
  ('Sobre o TRM, qual sexo e faixa etária são mais comumente afetados?', ARRAY['Feminino entre 20 e 50 anos', 'Crianças até 10 anos', 'Masculino entre 15 e 40 anos', 'Idosos acima de 70 anos']::TEXT[], 2, 'medium'),
  ('Qual alteração postural é descrita como um desvio lateral em formato de "C" ou "S"?', ARRAY['Hipercifose', 'Hiperlordose', 'Retificação', 'Escoliose']::TEXT[], 3, 'medium'),
  ('Quais são os vasos maravilhosos que possuem acupontos próprios?', ARRAY['Du Mai e Ren Mai', 'Chong Mai e Dai Mai', 'Yang Qiao Mai e Yin Wei Mai', 'Todos os oito vasos maravilhosos']::TEXT[], 0, 'medium'),
  ('No tratamento do Du Mai, qual é o acuponto de abertura?', ARRAY['B-62', 'ID-3', 'P-7', 'VB-41']::TEXT[], 1, 'medium'),
  ('Qual sintoma é essencial no acometimento do Dai Mai?', ARRAY['Convulsões e epilepsia', 'Alterações menstruais intensas', 'Dor lombar em faixa ou cinta', 'Insônia e frio nos pés']::TEXT[], 2, 'medium'),
  ('Qual é o acuponto de abertura utilizado no tratamento do Yang Qiao Mai?', ARRAY['TA-5', 'BP-4', 'R-6', 'B-62']::TEXT[], 3, 'medium'),
  ('De acordo com a MTC, a atrofia muscular está ligada à deficiência de:', ARRAY['Qi do Baço', 'Qi do Rim', 'Sangue do Coração', 'Essência do Fígado']::TEXT[], 0, 'medium'),
  ('Qual dos seguintes sinais ou sintomas pode estar presente na lombalgia causada pelo acometimento do Vaso Maravilhoso Yin Qiao Mai?', ARRAY['Sensação de frio incontrolável e alternância de febre e calafrios.', 'Dor irradiada para a genitália externa e dores de localização imprecisa que mudam de lugar no corpo.', 'Dor lombar em faixa associada à sensação de estar sentado na água.', 'Rigidez da coluna associada a epilepsia e convulsões.']::TEXT[], 1, 'hard'),
  ('Qual combinação de pontos é a mais indicada na Técnica de 3 Agulhas para Lombalgia Aguda?', ARRAY['B-23, B-25 e B-40', 'B-23, Yao Yan e Shiqizui', 'B-60, ID-3 e VG-26', 'VB-30, B-53 e B-54']::TEXT[], 2, 'hard'),
  ('Qual dos seguintes sintomas é característico do acometimento do Vaso Maravilhoso Chong Mai?', ARRAY['Sensação de frio incontrolável.', 'Rigidez da coluna e torcicolo.', 'Dor irradiada para a genitália externa.', 'Dor lombar em barra associada a alterações menstruais.']::TEXT[], 3, 'hard'),
  ('Para eliminar Umidade-Calor da Bexiga, qual destes pontos foi utilizado?', ARRAY['B-28', 'DU-16', 'P-7', 'BP-4']::TEXT[], 0, 'hard'),
  ('Qual dos seguintes sintomas é característico do acometimento do Vaso Maravilhoso Yang Wei Mai?', ARRAY['Alterações menstruais associadas à lombalgia intensa.', 'Dor na face lateral da coxa e da perna acompanhada de alternância de febre e calafrios.', 'Dor lombar irradiando para a genitália externa.', 'Sensação de estar sentado ou flutuando na água.']::TEXT[], 1, 'hard'),
  ('Qual vaso conecta todos os canais Yang?', ARRAY['Dai Mai', 'Ren Mai', 'Yang Wei Mai', 'Yin Wei Mai']::TEXT[], 2, 'hard'),
  ('A dor lombar em barra associada a alterações menstruais é típica de qual vaso?', ARRAY['Du Mai', 'Yang Wei Mai', 'Yin Qiao Mai', 'Chong Mai']::TEXT[], 3, 'hard'),
  ('Qual é o ponto de abertura do Ren Mai?', ARRAY['P-7', 'R-6', 'BP-4', 'CS-6']::TEXT[], 0, 'hard'),
  ('Na técnica de Três Agulhas para Ombro, qual é o ponto principal, além de IG-15 e Jian Qian?', ARRAY['TA-14', 'Jian Hou', 'IG-16', 'IG-11']::TEXT[], 1, 'hard'),
  ('Qual é o ponto de abertura do Dai Mai?', ARRAY['TA-5', 'F-13', 'VB-41', 'VB-26']::TEXT[], 2, 'hard'),
  ('Qual combinação é utilizada para Lombalgia Aguda?', ARRAY['B-23, B-25 e B-40', 'VB-30, B-53 e B-54', 'R-3, B-60 e E-41', 'B-60, ID-3 e VG-26']::TEXT[], 3, 'hard'),
  ('O ponto R-9 é o ponto de acúmulo de qual vaso?', ARRAY['Yin Wei Mai', 'Yin Qiao Mai', 'Chong Mai', 'Ren Mai']::TEXT[], 0, 'hard'),
  ('Segundo a MTC, qual padrão energético pode estar relacionado ao desenvolvimento da escoliose?', ARRAY['Deficiência de Qi do Pulmão', 'Estagnação de Qi do Fígado', 'Deficiência de Yang do Coração', 'Excesso de Qi do Estômago']::TEXT[], 1, 'hard'),
  ('Na técnica de três agulhas para Joelho, quais pontos são utilizados?', ARRAY['BP-6, E-36 e F-3', 'R-3, B-60 e E-41', 'Xiyan, E-34 e BP-10', 'B-11, E-32 e VB-31']::TEXT[], 2, 'hard'),
  ('Qual é o ponto acoplado do Yin Wei Mai?', ARRAY['CS-6', 'P-7', 'R-6', 'BP-4']::TEXT[], 3, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (EAD - Acupuntura aplicada a Ortopedia).', 40;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Ortopedia%';
