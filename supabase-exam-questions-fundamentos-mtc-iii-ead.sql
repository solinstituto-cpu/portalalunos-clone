-- =============================================================================
-- PROVA (banco de questões): Fundamentos da MTC - III
-- Disciplina: 01. Fundamentos da MTC - III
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
  WHERE lower(trim(name)) = lower(trim('01. Fundamentos da MTC - III'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('01. Fundamentos da MTC - III'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "01. Fundamentos da MTC - III" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'De acordo com a nova terminologia da Organização Mundial da Saúde (OMS), a Acupuntura é classificada como:',
    'O livro fundamental da Medicina Tradicional Chinesa, atribuído ao Imperador Amarelo, é dividido em Su Wen e Ling Shu e chama-se:',
    'Na Teoria do Yin-Yang, qual das alternativas representa uma característica Yang?',
    'Quais substâncias formam os chamados Três Tesouros (San Bao)?',
    'Qual o órgão responsável por armazenar a Essência (Jing)?',
    'A emoção relacionada ao Fígado é:',
    'Qual é a principal função do Wei Qi (Qi Defensivo)?',
    'A Essência Pré-Celestial (Jing) caracteriza-se por ser:',
    'O Sangue (Xue) deriva principalmente:',
    'Qual é uma das principais funções dos Zang Fu?',
    'No Ciclo de Geração (Shen), a mãe da Terra é:',
    'No Ciclo de Controle (Ko), a Água domina:',
    'Qual víscera é conhecida como o “Mar dos Alimentos”?',
    'O Hun (Alma Etérea) está abrigado no:',
    'Quando o Sangue é abundante e o Coração está forte, a compleição será:',
    'Qual fator patogênico é considerado o principal Qi da Primavera?',
    'O Frio (Han) caracteriza-se por:',
    'A Umidade (Shi) é o Qi predominante da:',
    'A Secura (Zao) afeta principalmente qual órgão?',
    'Qual é a função mais importante do Pulmão segundo a MTC?'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('De acordo com a nova terminologia da Organização Mundial da Saúde (OMS), a Acupuntura é classificada como:', ARRAY['Medicina alternativa exclusiva.', 'Método de tratamento complementar.', 'Técnica mística de cura.', 'Procedimento médico invasivo de urgência.']::TEXT[], 1, 'easy'),
  ('O livro fundamental da Medicina Tradicional Chinesa, atribuído ao Imperador Amarelo, é dividido em Su Wen e Ling Shu e chama-se:', ARRAY['Shanghan Lun.', 'Ben Cao Gang Um.', 'Nei Jing.', 'Zhen Jiu Da Cheng.']::TEXT[], 2, 'easy'),
  ('Na Teoria do Yin-Yang, qual das alternativas representa uma característica Yang?', ARRAY['Escuridão.', 'Descanso.', 'Substância.', 'Atividade.']::TEXT[], 3, 'easy'),
  ('Quais substâncias formam os chamados Três Tesouros (San Bao)?', ARRAY['Xue, Jin Ye e Qi.', 'Jing, Shen e Qi.', 'Yin, Yang e Tao.', 'Madeira, Fogo e Terra.']::TEXT[], 1, 'easy'),
  ('Qual o órgão responsável por armazenar a Essência (Jing)?', ARRAY['Fígado.', 'Coração.', 'Rim.', 'Pulmão.']::TEXT[], 2, 'easy'),
  ('A emoção relacionada ao Fígado é:', ARRAY['Alegria.', 'Raiva.', 'Tristeza.', 'Medo.']::TEXT[], 1, 'easy'),
  ('Qual é a principal função do Wei Qi (Qi Defensivo)?', ARRAY['Proteger o organismo contra fatores patogênicos externos.', 'Produzir sangue.', 'Armazenar a Essência.', 'Controlar a memória.']::TEXT[], 0, 'easy'),
  ('A Essência Pré-Celestial (Jing) caracteriza-se por ser:', ARRAY['Produzida pelo Estômago após o nascimento.', 'Reabastecida pela respiração.', 'Herdada dos pais na concepção.', 'Produzida exclusivamente pelo Baço.']::TEXT[], 2, 'medium'),
  ('O Sangue (Xue) deriva principalmente:', ARRAY['Do suor.', 'Do Qi dos alimentos produzido pelo Baço.', 'Da urina.', 'Da bile.']::TEXT[], 1, 'medium'),
  ('Qual é uma das principais funções dos Zang Fu?', ARRAY['Produzir apenas emoções.', 'Armazenar somente o Wei Qi.', 'Receber, transformar e separar o puro do impuro.', 'Controlar apenas os músculos.']::TEXT[], 2, 'medium'),
  ('No Ciclo de Geração (Shen), a mãe da Terra é:', ARRAY['Fogo.', 'Metal.', 'Madeira.', 'Água.']::TEXT[], 0, 'medium'),
  ('No Ciclo de Controle (Ko), a Água domina:', ARRAY['Metal.', 'Fogo.', 'Madeira.', 'Terra.']::TEXT[], 1, 'medium'),
  ('Qual víscera é conhecida como o “Mar dos Alimentos”?', ARRAY['Intestino Delgado.', 'Vesícula Biliar.', 'Bexiga.', 'Estômago.']::TEXT[], 3, 'medium'),
  ('O Hun (Alma Etérea) está abrigado no:', ARRAY['Fígado.', 'Coração.', 'Baço.', 'Rim.']::TEXT[], 0, 'hard'),
  ('Quando o Sangue é abundante e o Coração está forte, a compleição será:', ARRAY['Pálida e opaca.', 'Púrpura e estagnada.', 'Rosada e lustrosa.', 'Amarela e murcha.']::TEXT[], 2, 'hard'),
  ('Qual fator patogênico é considerado o principal Qi da Primavera?', ARRAY['Frio.', 'Vento.', 'Umidade.', 'Secura.']::TEXT[], 1, 'hard'),
  ('O Frio (Han) caracteriza-se por:', ARRAY['Produzir febre alta.', 'Provocar sudorese intensa.', 'Causar urticária generalizada.', 'Bloquear a circulação de Qi e Sangue.']::TEXT[], 3, 'hard'),
  ('A Umidade (Shi) é o Qi predominante da:', ARRAY['Primavera.', 'Verão.', 'Canícula (5ª estação).', 'Inverno.']::TEXT[], 2, 'hard'),
  ('A Secura (Zao) afeta principalmente qual órgão?', ARRAY['Pulmão.', 'Fígado.', 'Rim.', 'Baço.']::TEXT[], 0, 'hard'),
  ('Qual é a função mais importante do Pulmão segundo a MTC?', ARRAY['Armazenar a Essência.', 'Governar o Sangue.', 'Abrigar o pensamento.', 'Governar o Qi da respiração.']::TEXT[], 3, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (01. Fundamentos da MTC - III).', 20;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Fundamentos da MTC - III%';
