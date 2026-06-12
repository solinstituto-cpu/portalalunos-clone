-- =============================================================================
-- PROVA (banco de questões): Craniopuntura Japonesa
-- Disciplina: 09. Craniopuntura Japonesa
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
  WHERE lower(trim(name)) = lower(trim('09. Craniopuntura Japonesa'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('09. Craniopuntura Japonesa'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "09. Craniopuntura Japonesa" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Quem desenvolveu a Craniopuntura Japonesa conhecida como YNSA?',
    'A YNSA é classificada como um:',
    'Os pontos da YNSA são divididos em quatro grupos principais. Quais são eles?',
    'Os Pontos Básicos atuam principalmente sobre:',
    'Qual ponto básico está relacionado à coluna cervical?',
    'Qual ponto básico está relacionado à cintura escapular e espádua?',
    'O Ponto Básico C representa principalmente:',
    'O Ponto Básico D está relacionado principalmente a:',
    'Qual ponto básico representa o tórax e os órgãos internos torácicos?',
    'O Ponto Básico G está associado principalmente a qual articulação?',
    'Quantos segmentos possui o Ponto Básico C?',
    'Os Pontos Sensoriais são utilizados principalmente para tratar:',
    'Qual ponto sensorial é indicado para zumbidos e outras alterações auditivas?',
    'Em relação ao ponto do Olho, o ponto do Nariz localiza-se:',
    'Quantos Pontos Y existem na YNSA?',
    'Os Pontos Y representam principalmente:',
    'O diagnóstico abdominal da YNSA utiliza:',
    'Após um agulhamento correto, espera-se que ocorra:',
    'Qual Ponto Y é indicado para diabetes e pancreatite?',
    'Segundo a apostila, qual foi o pesquisador francês cuja cartografia auricular influenciou o desenvolvimento dos microssistemas?'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Quem desenvolveu a Craniopuntura Japonesa conhecida como YNSA?', ARRAY['Paul Nogier', 'Chiao Shun Fa', 'Sun Simiao', 'Toshikatsu Yamamoto']::TEXT[], 3, 'easy'),
  ('A YNSA é classificada como um:', ARRAY['Sistema de meridianos tradicionais', 'Método de auriculoterapia', 'Microssistema terapêutico', 'Sistema de ventos e colaterais']::TEXT[], 2, 'easy'),
  ('Os pontos da YNSA são divididos em quatro grupos principais. Quais são eles?', ARRAY['Luo, Yuan, Xi e Mu', 'Pontos Básicos, Cerebrais, Sensoriais e Y', 'Yin, Yang, Jing e Luo', 'Frontais, Temporais, Occipitais e Parietais']::TEXT[], 1, 'easy'),
  ('Os Pontos Básicos atuam principalmente sobre:', ARRAY['Aparelho locomotor', 'Sistema nervoso central', 'Órgãos internos', 'Sistema endócrino']::TEXT[], 0, 'easy'),
  ('Qual ponto básico está relacionado à coluna cervical?', ARRAY['Ponto B', 'Ponto D', 'Ponto A', 'Ponto E']::TEXT[], 2, 'easy'),
  ('Qual ponto básico está relacionado à cintura escapular e espádua?', ARRAY['Ponto C', 'Ponto B', 'Ponto D', 'Ponto E']::TEXT[], 1, 'easy'),
  ('O Ponto Básico C representa principalmente:', ARRAY['Coluna lombar', 'Tórax', 'Joelho', 'Extremidades superiores']::TEXT[], 3, 'medium'),
  ('O Ponto Básico D está relacionado principalmente a:', ARRAY['Ombro', 'Joelho', 'Coluna lombar e extremidades inferiores', 'Tórax']::TEXT[], 2, 'medium'),
  ('Qual ponto básico representa o tórax e os órgãos internos torácicos?', ARRAY['Ponto E', 'Ponto B', 'Ponto C', 'Ponto D']::TEXT[], 0, 'medium'),
  ('O Ponto Básico G está associado principalmente a qual articulação?', ARRAY['Ombro', 'Cotovelo', 'Tornozelo', 'Joelho']::TEXT[], 3, 'medium'),
  ('Quantos segmentos possui o Ponto Básico C?', ARRAY['7', '9', '11', '12']::TEXT[], 2, 'medium'),
  ('Os Pontos Sensoriais são utilizados principalmente para tratar:', ARRAY['Doenças digestivas', 'Afecções dos órgãos dos sentidos', 'Distúrbios cardíacos', 'Distúrbios hormonais']::TEXT[], 1, 'hard'),
  ('Qual ponto sensorial é indicado para zumbidos e outras alterações auditivas?', ARRAY['Olho', 'Nariz', 'Boca', 'Ouvido']::TEXT[], 3, 'hard'),
  ('Em relação ao ponto do Olho, o ponto do Nariz localiza-se:', ARRAY['1 cm abaixo', '1 cm acima', '2 cm lateralmente', 'No mesmo nível']::TEXT[], 0, 'hard'),
  ('Quantos Pontos Y existem na YNSA?', ARRAY['8', '10', '12', '14']::TEXT[], 2, 'hard'),
  ('Os Pontos Y representam principalmente:', ARRAY['Órgãos internos', 'Articulações', 'Nervos periféricos', 'Segmentos vertebrais']::TEXT[], 0, 'hard'),
  ('O diagnóstico abdominal da YNSA utiliza:', ARRAY['5 zonas diagnósticas', '12 zonas diagnósticas', '8 zonas diagnósticas', '10 zonas diagnósticas']::TEXT[], 1, 'hard'),
  ('Após um agulhamento correto, espera-se que ocorra:', ARRAY['Neutralização da hipersensibilidade à pressão', 'Formação de hematoma', 'Aumento da sensibilidade local', 'Edema local']::TEXT[], 0, 'hard'),
  ('Qual Ponto Y é indicado para diabetes e pancreatite?', ARRAY['Estômago', 'Fígado', 'Rim', 'Baço-Pâncreas']::TEXT[], 3, 'hard'),
  ('Segundo a apostila, qual foi o pesquisador francês cuja cartografia auricular influenciou o desenvolvimento dos microssistemas?', ARRAY['Noguchi', 'Paul Nogier', 'Wang', 'Kim Bong Han']::TEXT[], 1, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (09. Craniopuntura Japonesa).', 20;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Craniopuntura Japonesa%';
