-- =============================================================================
-- PROVA (banco de questões): Acupuntura Japonesa
-- Disciplina: 12. Acupuntura Japonesa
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
  WHERE lower(trim(name)) = lower(trim('12. Acupuntura Japonesa'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('12. Acupuntura Japonesa'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "12. Acupuntura Japonesa" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Uma das principais características da Acupuntura Japonesa é:',
    'Além da pulsologia, qual método de avaliação recebe grande destaque na Acupuntura Japonesa?',
    'Na Acupuntura Japonesa, o uso do Shinkan tem como objetivo principal:',
    'Segundo Yoshio Manaka, qual deve ser a primeira etapa do tratamento?',
    'Qual foi a principal contribuição de Yoshio Manaka para a Acupuntura Japonesa?',
    'Segundo a apostila, a palpação abdominal (Hara) é utilizada:',
    'O método de Shudo Denmei caracteriza-se por:',
    'Para qual finalidade Yoshio Manaka desenvolveu inicialmente os fios de bombeamento iônico?',
    'O Fio de Diodo de Manaka permite:',
    'Segundo Manaka, o terminal preto do Fio de Diodo possui função:',
    'No sistema dos Canais Principais, o Qi flui do Triplo Aquecedor para:',
    'Ao tratar parestesia com o Fio de Diodo, deve-se posicionar:',
    'Segundo Akabane, um meridiano Yin ou deficiente apresenta:',
    'No método original de Akabane, qual instrumento era utilizado para testar os pontos Ting?',
    'As agulhas intradérmicas (Hinaishin) são inseridas:',
    'Os Canais Distintos também são conhecidos como:',
    'Quantas confluências formam o sistema dos Canais Distintos?',
    'A Primeira Confluência dos Canais Distintos corresponde ao par:',
    'Qual é o ponto de abertura do Vaso Maravilhoso Dai Mai?',
    'Para cervicalgia, ombralgia e insônia, a combinação de Vasos Maravilhosos indicada na apostila é:'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Uma das principais características da Acupuntura Japonesa é:', ARRAY['Utilizar apenas moxabustão como tratamento principal', 'Empregar estímulos mais suaves e agulhas mais finas', 'Trabalhar exclusivamente com eletroacupuntura', 'Utilizar somente pontos Ashi']::TEXT[], 1, 'easy'),
  ('Além da pulsologia, qual método de avaliação recebe grande destaque na Acupuntura Japonesa?', ARRAY['Avaliação radiológica', 'Termografia clínica', 'Palpação, especialmente abdominal (Hara)', 'Testes laboratoriais']::TEXT[], 2, 'easy'),
  ('Na Acupuntura Japonesa, o uso do Shinkan tem como objetivo principal:', ARRAY['Aquecer a agulha durante a inserção', 'Facilitar e tornar mais suave a inserção da agulha', 'Medir a profundidade da puntura', 'Realizar estimulação elétrica dos pontos']::TEXT[], 1, 'easy'),
  ('Segundo Yoshio Manaka, qual deve ser a primeira etapa do tratamento?', ARRAY['Controlar os sintomas principais', 'Regular o sistema na parte anterior (Yin) do corpo', 'Tratar exclusivamente os meridianos afetados', 'Corrigir alterações musculoesqueléticas']::TEXT[], 1, 'easy'),
  ('Qual foi a principal contribuição de Yoshio Manaka para a Acupuntura Japonesa?', ARRAY['Desenvolvimento da técnica Dashin', 'Criação das agulhas intradérmicas', 'Desenvolvimento da terapia dos meridianos', 'Criação do sistema de Bombeamento Iônico com Fio Diodo']::TEXT[], 3, 'easy'),
  ('Segundo a apostila, a palpação abdominal (Hara) é utilizada:', ARRAY['Como método diagnóstico e terapêutico', 'Apenas para doenças digestivas', 'Somente para avaliação muscular', 'Exclusivamente em crianças']::TEXT[], 0, 'medium'),
  ('O método de Shudo Denmei caracteriza-se por:', ARRAY['Sangrias frequentes', 'Retenção prolongada das agulhas', 'Estímulo rápido e preciso de diversos pontos', 'Uso exclusivo de moxa direta']::TEXT[], 2, 'medium'),
  ('Para qual finalidade Yoshio Manaka desenvolveu inicialmente os fios de bombeamento iônico?', ARRAY['Tratamento de lombalgia', 'Tratamento de queimaduras', 'Paralisia facial', 'Insônia']::TEXT[], 1, 'medium'),
  ('O Fio de Diodo de Manaka permite:', ARRAY['Fluxo elétrico nos dois sentidos', 'Bloqueio completo da corrente', 'Fluxo de elétrons em um único sentido', 'Conversão de corrente alternada']::TEXT[], 2, 'medium'),
  ('Segundo Manaka, o terminal preto do Fio de Diodo possui função:', ARRAY['Dispersora (anodo)', 'Tonificante', 'Neutra', 'Exclusivamente diagnóstica']::TEXT[], 0, 'medium'),
  ('No sistema dos Canais Principais, o Qi flui do Triplo Aquecedor para:', ARRAY['Pulmão', 'Estômago', 'Vesícula Biliar', 'Rim']::TEXT[], 2, 'hard'),
  ('Ao tratar parestesia com o Fio de Diodo, deve-se posicionar:', ARRAY['O terminal preto na área afetada', 'O terminal vermelho na área da parestesia', 'Ambos os terminais na área afetada', 'Ambos os terminais na área saudável']::TEXT[], 1, 'hard'),
  ('Segundo Akabane, um meridiano Yin ou deficiente apresenta:', ARRAY['Menor tolerância térmica', 'Maior tolerância ao calor', 'Dor intensa ao toque', 'Maior sensibilidade elétrica']::TEXT[], 1, 'hard'),
  ('No método original de Akabane, qual instrumento era utilizado para testar os pontos Ting?', ARRAY['Agulha aquecida', 'Laser', 'Incenso', 'Eletroestimulador']::TEXT[], 2, 'hard'),
  ('As agulhas intradérmicas (Hinaishin) são inseridas:', ARRAY['Horizontalmente, cerca de 1 a 2 mm na derme', 'Verticalmente até o músculo', 'Apenas em pontos Ashi', 'Exclusivamente na orelha']::TEXT[], 0, 'hard'),
  ('Os Canais Distintos também são conhecidos como:', ARRAY['Vasos Maravilhosos', 'Canais Divergentes', 'Canais Luo', 'Canais Tendinomusculares']::TEXT[], 1, 'hard'),
  ('Quantas confluências formam o sistema dos Canais Distintos?', ARRAY['Quatro', 'Cinco', 'Seis', 'Oito']::TEXT[], 2, 'hard'),
  ('A Primeira Confluência dos Canais Distintos corresponde ao par:', ARRAY['Fígado e Vesícula Biliar', 'Bexiga e Rim', 'Coração e Intestino Delgado', 'Pulmão e Intestino Grosso']::TEXT[], 1, 'hard'),
  ('Qual é o ponto de abertura do Vaso Maravilhoso Dai Mai?', ARRAY['TA-5', 'ID-3', 'VB-41', 'P-7']::TEXT[], 2, 'hard'),
  ('Para cervicalgia, ombralgia e insônia, a combinação de Vasos Maravilhosos indicada na apostila é:', ARRAY['Chong Mai + Yin Wei Mai', 'Dai Mai + Yang Wei Mai', 'Ren Mai + Yin Qiao Mai', 'Yang Qiao Mai (B-62) + Du Mai (ID-3)']::TEXT[], 3, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (12. Acupuntura Japonesa).', 20;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Acupuntura Japonesa%';
