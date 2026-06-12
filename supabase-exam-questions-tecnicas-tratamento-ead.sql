-- =============================================================================
-- PROVA (banco de questões): Técnicas de Tratamento
-- Disciplina: 07. Técnicas de Tratamento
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
  WHERE lower(trim(name)) = lower(trim('07. Técnicas de Tratamento'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('07. Técnicas de Tratamento'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "07. Técnicas de Tratamento" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Qual é o nome clássico da agulha utilizada para punção superficial com método de sangramento e tratamento de doenças febris?',
    'O termo "De Qi", fundamental para o sucesso do tratamento, pode ser traduzido como:',
    'Qual é o ponto de abertura do Vaso Diretor (Ren Mai)?',
    'Qual órgão da Medicina Tradicional Chinesa abriga o Shen (Mente)?',
    'A Síndrome Bi caracteriza-se principalmente por:',
    'Qual emoção está diretamente relacionada ao Pulmão?',
    'Qual é o ponto de abertura do Vaso Governador (Du Mai)?',
    'Na Síndrome Bi, qual tipo apresenta dor migratória e aversão ao vento?',
    'Qual é o ângulo recomendado para uma inserção superficial da agulha?',
    'Qual energia circula predominantemente pelos Vasos Maravilhosos?',
    'A hiperlordose, segundo a MTC, está associada principalmente à deficiência de:',
    'Qual Vaso Maravilhoso é conhecido como o "Mar do Sangue"?',
    'Para o acupunturista, a sensação de De Qi é percebida como:',
    'Qual combinação de pontos VG e VC é indicada para ansiedade grave por deficiência de Yin do Rim?',
    'O Dai Mai influencia principalmente:',
    'Qual órgão conserva o sangue e o libera conforme a necessidade do organismo?',
    'A alma Hun está associada a qual órgão?',
    'Qual é a principal característica da Síndrome Bi Fixa?',
    'Qual erva é indicada para o padrão respiratório de Vento-Frio?',
    'Segundo a MTC, o ciclo biológico feminino ocorre em períodos de:'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Qual é o nome clássico da agulha utilizada para punção superficial com método de sangramento e tratamento de doenças febris?', ARRAY['Hao (Filiforme)', 'Yuan (Ovoide)', 'Da (Grande)', 'Chai (Ponta de Flecha)']::TEXT[], 3, 'easy'),
  ('O termo "De Qi", fundamental para o sucesso do tratamento, pode ser traduzido como:', ARRAY['Dispersão do Qi', 'Estagnação do Sangue', 'Perda da consciência', 'Chegada ou obtenção do Qi']::TEXT[], 3, 'easy'),
  ('Qual é o ponto de abertura do Vaso Diretor (Ren Mai)?', ARRAY['P-7', 'ID-3', 'BP-4', 'VB-41']::TEXT[], 0, 'easy'),
  ('Qual órgão da Medicina Tradicional Chinesa abriga o Shen (Mente)?', ARRAY['Fígado', 'Rim', 'Coração', 'Baço']::TEXT[], 2, 'easy'),
  ('A Síndrome Bi caracteriza-se principalmente por:', ARRAY['Deficiência de Sangue', 'Obstrução da circulação de Qi e Xue', 'Excesso de Yang', 'Ascensão do Fogo do Fígado']::TEXT[], 1, 'easy'),
  ('Qual emoção está diretamente relacionada ao Pulmão?', ARRAY['Tristeza', 'Raiva', 'Medo', 'Preocupação']::TEXT[], 0, 'easy'),
  ('Qual é o ponto de abertura do Vaso Governador (Du Mai)?', ARRAY['CS-6', 'ID-3', 'R-6', 'B-62']::TEXT[], 1, 'easy'),
  ('Na Síndrome Bi, qual tipo apresenta dor migratória e aversão ao vento?', ARRAY['Bi Doloroso', 'Bi Fixo', 'Bi Febril', 'Bi Migratório']::TEXT[], 3, 'medium'),
  ('Qual é o ângulo recomendado para uma inserção superficial da agulha?', ARRAY['90°', '30° a 50°', '5° a 15°', '180°']::TEXT[], 2, 'medium'),
  ('Qual energia circula predominantemente pelos Vasos Maravilhosos?', ARRAY['Yuan Qi', 'Zong Qi', 'Wei Qi', 'Ying Qi']::TEXT[], 0, 'medium'),
  ('A hiperlordose, segundo a MTC, está associada principalmente à deficiência de:', ARRAY['Pulmão', 'Estômago', 'Coração', 'Rim']::TEXT[], 3, 'medium'),
  ('Qual Vaso Maravilhoso é conhecido como o "Mar do Sangue"?', ARRAY['Dai Mai', 'Yang Wei Mai', 'Chong Mai', 'Yin Qiao Mai']::TEXT[], 2, 'medium'),
  ('Para o acupunturista, a sensação de De Qi é percebida como:', ARRAY['Sensação de aperto ou tensão ao redor da agulha', 'Choque elétrico intenso', 'Calor excessivo', 'Dormência da mão']::TEXT[], 0, 'medium'),
  ('Qual combinação de pontos VG e VC é indicada para ansiedade grave por deficiência de Yin do Rim?', ARRAY['VG19 + VC15', 'VG24 + VC4', 'VG20 + VC15', 'VG13 + VC2']::TEXT[], 1, 'hard'),
  ('O Dai Mai influencia principalmente:', ARRAY['Tórax e coração', 'Face e olhos', 'Braços e mãos', 'Genitais, cintura e quadris']::TEXT[], 3, 'hard'),
  ('Qual órgão conserva o sangue e o libera conforme a necessidade do organismo?', ARRAY['Fígado', 'Baço', 'Coração', 'Rim']::TEXT[], 0, 'hard'),
  ('A alma Hun está associada a qual órgão?', ARRAY['Pulmão', 'Baço', 'Fígado', 'Rim']::TEXT[], 2, 'hard'),
  ('Qual é a principal característica da Síndrome Bi Fixa?', ARRAY['Dor migratória', 'Sensação de peso e edema local', 'Febre alta', 'Dor aliviada pelo calor']::TEXT[], 1, 'hard'),
  ('Qual erva é indicada para o padrão respiratório de Vento-Frio?', ARRAY['Sang Ye', 'Ju Hua', 'Bo He', 'Ma Huang']::TEXT[], 3, 'hard'),
  ('Segundo a MTC, o ciclo biológico feminino ocorre em períodos de:', ARRAY['7 anos', '5 anos', '8 anos', '10 anos']::TEXT[], 0, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (07. Técnicas de Tratamento).', 20;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Técnicas de Tratamento%';
