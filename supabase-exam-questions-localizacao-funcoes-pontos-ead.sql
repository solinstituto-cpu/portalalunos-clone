-- =============================================================================
-- PROVA (banco de questões): Localização e Funções de Pontos
-- Disciplina: 04. Localização e Funções de Pontos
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
  WHERE lower(trim(name)) = lower(trim('04. Localização e Funções de Pontos'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('04. Localização e Funções de Pontos'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "04. Localização e Funções de Pontos" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Qual é a medida correspondente à largura da falange distal do polegar utilizada para localização de pontos?',
    'O ponto de entrada do meridiano tem como função principal:',
    'Qual é o horário de pico energético do Meridiano do Fígado?',
    'Qual é o ponto Fonte (Yuan) do Pulmão?',
    'Os Pontos Xi (Fenda) são especialmente indicados para:',
    'Em casos de bronquite aguda, o ponto Xi do Pulmão (P6) pode ser combinado com qual ponto de influência respiratória?',
    'Qual é o ângulo característico de uma inserção perpendicular da agulha?',
    'O ponto IG4 (Hegu) apresenta contraindicação clássica em:',
    'Qual é o ponto de assentimento (Bei-Shu) dos Rins?',
    'No Método Lo-Fonte, quando o Pulmão está deficiente, pode-se combinar P9 com:',
    'Qual ponto é conhecido por acalmar o Shen (Mente/Espírito)?',
    'Qual é o ponto de influência (Hui) dos tendões?',
    'O ponto R1 (Yongquan) é tradicionalmente utilizado para:',
    'Qual é o ponto Mu (Alarme) do Estômago?',
    'O ponto E36 (Zusanli) localiza-se aproximadamente:',
    'Segundo o Nan Jing, o Qi Original (Yuan Qi) tem sua raiz:',
    'Qual ponto é conhecido por auxiliar na correção da posição fetal e facilitar o parto?',
    'Qual é a principal função energética do ponto F3 (Taichong)?',
    'Qual é o ponto Luo do Estômago, considerado um dos principais para tratar fleuma?',
    'No diagnóstico pelos pontos Fonte, depressão, palidez ou flacidez indicam:'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Qual é a medida correspondente à largura da falange distal do polegar utilizada para localização de pontos?', ARRAY['0,5 cun', '1 cun', '1,5 cun', '2 cun']::TEXT[], 1, 'easy'),
  ('O ponto de entrada do meridiano tem como função principal:', ARRAY['Sedar a energia do meridiano', 'Eliminar calor perverso', 'Tonificar a energia do meridiano e do elemento correspondente', 'Regular o Sangue (Xue)']::TEXT[], 2, 'easy'),
  ('Qual é o horário de pico energético do Meridiano do Fígado?', ARRAY['23:00h às 01:00h', '01:00h às 03:00h', '03:00h às 05:00h', '11:00h às 13:00h']::TEXT[], 1, 'easy'),
  ('Qual é o ponto Fonte (Yuan) do Pulmão?', ARRAY['P7', 'P6', 'P11', 'P9']::TEXT[], 3, 'easy'),
  ('Os Pontos Xi (Fenda) são especialmente indicados para:', ARRAY['Tonificação do Qi Original', 'Tratamento de doenças agudas e diagnóstico por palpação', 'Nutrição do Sangue', 'Tratamento exclusivo de doenças crônicas']::TEXT[], 1, 'easy'),
  ('Em casos de bronquite aguda, o ponto Xi do Pulmão (P6) pode ser combinado com qual ponto de influência respiratória?', ARRAY['VC12', 'B13', 'VC17', 'VG14']::TEXT[], 2, 'medium'),
  ('Qual é o ângulo característico de uma inserção perpendicular da agulha?', ARRAY['15°', '45°', '60°', '90°']::TEXT[], 3, 'medium'),
  ('O ponto IG4 (Hegu) apresenta contraindicação clássica em:', ARRAY['Cefaleia frontal', 'Odontalgia', 'Paralisia facial', 'Gravidez']::TEXT[], 3, 'medium'),
  ('Qual é o ponto de assentimento (Bei-Shu) dos Rins?', ARRAY['B18', 'B20', 'B23', 'B28']::TEXT[], 2, 'medium'),
  ('No Método Lo-Fonte, quando o Pulmão está deficiente, pode-se combinar P9 com:', ARRAY['P7', 'IG6', 'E40', 'BP4']::TEXT[], 1, 'medium'),
  ('Qual ponto é conhecido por acalmar o Shen (Mente/Espírito)?', ARRAY['C7', 'E36', 'VB34', 'R1']::TEXT[], 0, 'medium'),
  ('Qual é o ponto de influência (Hui) dos tendões?', ARRAY['B11', 'VC17', 'VB34', 'F13']::TEXT[], 2, 'hard'),
  ('O ponto R1 (Yongquan) é tradicionalmente utilizado para:', ARRAY['Tratar gastrite', 'Recuperar a consciência e restaurar o colapso do Yang', 'Tonificar a visão', 'Tratar dor no ombro']::TEXT[], 1, 'hard'),
  ('Qual é o ponto Mu (Alarme) do Estômago?', ARRAY['VC4', 'VC12', 'VC14', 'VC17']::TEXT[], 1, 'hard'),
  ('O ponto E36 (Zusanli) localiza-se aproximadamente:', ARRAY['Na face interna da coxa', 'No dorso do pé', '3 cun abaixo do joelho, lateral à tíbia', 'Ao lado do umbigo']::TEXT[], 2, 'hard'),
  ('Segundo o Nan Jing, o Qi Original (Yuan Qi) tem sua raiz:', ARRAY['No Pulmão', 'No Coração', 'No Baço', 'Entre os dois Rins']::TEXT[], 3, 'hard'),
  ('Qual ponto é conhecido por auxiliar na correção da posição fetal e facilitar o parto?', ARRAY['B67', 'B40', 'E42', 'TA5']::TEXT[], 0, 'hard'),
  ('Qual é a principal função energética do ponto F3 (Taichong)?', ARRAY['Tonificar o Qi do Pulmão', 'Resolver a Umidade do Baço', 'Dominar o Yang do Fígado e dispersar o Vento Interno', 'Nutrir o Sangue do Coração']::TEXT[], 2, 'hard'),
  ('Qual é o ponto Luo do Estômago, considerado um dos principais para tratar fleuma?', ARRAY['E36', 'E40', 'E42', 'E44']::TEXT[], 1, 'hard'),
  ('No diagnóstico pelos pontos Fonte, depressão, palidez ou flacidez indicam:', ARRAY['Calor', 'Excesso', 'Estagnação', 'Deficiência']::TEXT[], 3, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (04. Localização e Funções de Pontos).', 20;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Localização e Funções de Pontos%';
