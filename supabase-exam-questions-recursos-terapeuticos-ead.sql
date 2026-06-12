-- =============================================================================
-- PROVA (banco de questões): Recursos Terapêuticos
-- Disciplina: 05. Recursos Terapêuticos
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
  WHERE lower(trim(name)) = lower(trim('05. Recursos Terapêuticos'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('05. Recursos Terapêuticos'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "05. Recursos Terapêuticos" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Qual é a planta principal utilizada na confecção da moxa?',
    'Qual é a principal finalidade da técnica de Moxabustão?',
    'Qual substância é usada como anteparo na moxa indireta para tratar sintomas de debilidade do Estômago e Baço-Pâncreas?',
    'A aplicação de moxa indireta com Sal é realizada especificamente em qual local?',
    'Na técnica de Agulha Térmica (Wen Zhen), o objetivo principal é:',
    'É uma contraindicação importante para o uso da moxa direta:',
    'O principal mecanismo terapêutico da ventosa é produzido por:',
    'As primeiras ventosas utilizadas eram confeccionadas com:',
    'Após a aplicação da ventosa, uma coloração roxa escura geralmente indica:',
    'Qual técnica de ventosa é indicada para parestesias e fraqueza muscular associadas à deficiência?',
    'A ventosa com sangria é especialmente indicada para:',
    'É uma contraindicação para a ventosaterapia:',
    'A principal finalidade da sangria é:',
    'Qual técnica consiste em agulhar rapidamente ao redor de uma área dolorosa ou inchada?',
    'A sangria é utilizada para diminuir:',
    'Em casos de desmaio e perda súbita de consciência, a sangria pode ser realizada nos pontos:',
    'Qual condição representa contraindicação para a sangria?',
    'O termo Gua Shá significa:',
    'O mecanismo de ação do Gua Shá inclui:',
    'Qual das alternativas representa uma indicação clássica do Gua Shá?'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Qual é a planta principal utilizada na confecção da moxa?', ARRAY['Panax ginseng', 'Artemisia vulgaris', 'Zingiber officinale', 'Allium sativum']::TEXT[], 1, 'easy'),
  ('Qual é a principal finalidade da técnica de Moxabustão?', ARRAY['Resfriar o sangue e dispersar o calor', 'Promover a paralisia muscular', 'Aquecer o Qi e o Xue dos Meridianos', 'Retirar a umidade sem aquecer']::TEXT[], 2, 'easy'),
  ('Qual substância é usada como anteparo na moxa indireta para tratar sintomas de debilidade do Estômago e Baço-Pâncreas?', ARRAY['Sal', 'Alho', 'Gengibre', 'Argila']::TEXT[], 2, 'easy'),
  ('A aplicação de moxa indireta com Sal é realizada especificamente em qual local?', ARRAY['E36', 'VC8 (umbigo)', 'VG20', 'B23']::TEXT[], 1, 'easy'),
  ('Na técnica de Agulha Térmica (Wen Zhen), o objetivo principal é:', ARRAY['Esfriar o ponto de acupuntura', 'Facilitar a circulação de Qi e Xue', 'Produzir sangria', 'Sedar o Yang do Fígado']::TEXT[], 1, 'easy'),
  ('É uma contraindicação importante para o uso da moxa direta:', ARRAY['Região lombar', 'Doenças por frio', 'Fadiga crônica', 'Face e regiões muito vascularizadas']::TEXT[], 3, 'easy'),
  ('O principal mecanismo terapêutico da ventosa é produzido por:', ARRAY['Calor', 'Compressão', 'Vácuo (sucção)', 'Vibração']::TEXT[], 2, 'easy'),
  ('As primeiras ventosas utilizadas eram confeccionadas com:', ARRAY['Vidro', 'Bambu', 'Chifres de animais', 'Cerâmica']::TEXT[], 2, 'easy'),
  ('Após a aplicação da ventosa, uma coloração roxa escura geralmente indica:', ARRAY['Boa circulação', 'Estagnação de sangue e presença de toxinas', 'Deficiência de Yin', 'Reação alérgica']::TEXT[], 1, 'medium'),
  ('Qual técnica de ventosa é indicada para parestesias e fraqueza muscular associadas à deficiência?', ARRAY['Ventosa fixa', 'Ventosa com sangria', 'Ventosa de bambu', 'Colocação e retirada alternadas']::TEXT[], 3, 'medium'),
  ('A ventosa com sangria é especialmente indicada para:', ARRAY['Deficiência de Qi', 'Entorses agudos com estase sanguínea', 'Anemia', 'Insônia']::TEXT[], 1, 'medium'),
  ('É uma contraindicação para a ventosaterapia:', ARRAY['Lombalgia', 'Cefaleia', 'Regiões ósseas sem massa muscular adequada', 'Estagnação de Qi']::TEXT[], 2, 'medium'),
  ('A principal finalidade da sangria é:', ARRAY['Tonificar o Yang', 'Nutrir o Yin', 'Fortalecer os músculos', 'Promover a circulação de Qi e Xue e eliminar fatores patogênicos']::TEXT[], 3, 'medium'),
  ('Qual técnica consiste em agulhar rapidamente ao redor de uma área dolorosa ou inchada?', ARRAY['Dian Ci', 'Wei Ci', 'San Ci', 'Cong Ci']::TEXT[], 1, 'medium'),
  ('A sangria é utilizada para diminuir:', ARRAY['Deficiência de Sangue', 'Frio Interno', 'Calor excessivo e excesso de Yang', 'Deficiência de Yin']::TEXT[], 2, 'hard'),
  ('Em casos de desmaio e perda súbita de consciência, a sangria pode ser realizada nos pontos:', ARRAY['Mu', 'Shu', 'Ting', 'Luo']::TEXT[], 2, 'hard'),
  ('Qual condição representa contraindicação para a sangria?', ARRAY['Estagnação de Sangue', 'Hipertensão', 'Hemofilia e doenças hemorrágicas', 'Cefaleia']::TEXT[], 2, 'hard'),
  ('O termo Gua Shá significa:', ARRAY['Massagear profundamente', 'Aquecer os meridianos', 'Eliminar a umidade', 'Raspar para eliminar a energia perversa']::TEXT[], 3, 'hard'),
  ('O mecanismo de ação do Gua Shá inclui:', ARRAY['Vasoconstrição local', 'Imobilização muscular', 'Vasodilatação e mobilização do Xue estagnado', 'Resfriamento dos tecidos']::TEXT[], 2, 'hard'),
  ('Qual das alternativas representa uma indicação clássica do Gua Shá?', ARRAY['Fratura recente', 'Crise convulsiva', 'Reumatismo, enxaqueca e dores lombares', 'Tumores']::TEXT[], 2, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (05. Recursos Terapêuticos).', 20;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Recursos Terap%';
