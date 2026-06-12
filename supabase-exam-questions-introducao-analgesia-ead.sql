-- =============================================================================
-- PROVA (banco de questões): Introdução à Analgesia
-- Disciplina: 16. Introdução à Analgesia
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
  WHERE lower(trim(name)) = lower(trim('16. Introdução à Analgesia'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('16. Introdução à Analgesia'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "16. Introdução à Analgesia" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Em que ano a acupuntura foi utilizada pela primeira vez para analgesia em trocas de curativos e pós-operatórios de tonsilectomia?',
    'Qual ponto de acupuntura é considerado o mais eficaz entre os pontos Yang para aumentar o limiar de dor na cabeça e no dorso?',
    'De acordo com os dados neurofisiológicos, a analgesia por acupuntura atua essencialmente como um método de:',
    'Quais são os principais opioides endógenos relacionados à modulação da dor?',
    'Qual é a frequência recomendada para estimulação de pontos distantes durante a anestesia por acupuntura?',
    'Segundo Omura, qual frequência elétrica é recomendada por estar sincronizada com o ritmo cardíaco?',
    'Segundo os estudos de Han, a eletroacupuntura a 100 Hz favorece principalmente a liberação de:',
    'O fenômeno de resistência à acupuntura após sessões repetidas está relacionado principalmente à ação de:',
    'Qual receptor opioide apresenta maior afinidade pelas encefalinas e endorfinas, promovendo analgesia mais duradoura?',
    'Qual o efeito da eletroacupuntura sobre os níveis centrais de serotonina?',
    'Qual é a principal função dos pontos Ting (Shu Antigos)?',
    'Os pontos IUUN (Fonte) são tradicionalmente utilizados para:',
    'Qual canal unitário é formado pelos meridianos Intestino Delgado e Bexiga?',
    'Onde se localizam geralmente os Pontos de Acúmulo (Xi)?',
    'Na dinâmica do fluxo do Qi, onde se encontra o potencial energético máximo?',
    'Em quadros de dor aguda, qual é a recomendação para a sequência de inserção das agulhas?',
    'Na epicondilite lateral (cotovelo de tenista), qual meridiano é geralmente acometido?',
    'Qual característica corresponde a uma dor causada por deficiência de Yang?',
    'Qual é uma contraindicação absoluta para a analgesia por acupuntura descrita na apostila?',
    'Qual estrutura energética é considerada a primeira barreira do organismo contra Energias Perversas?'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Em que ano a acupuntura foi utilizada pela primeira vez para analgesia em trocas de curativos e pós-operatórios de tonsilectomia?', ARRAY['1950', '1975', '1965', '1958']::TEXT[], 3, 'easy'),
  ('Qual ponto de acupuntura é considerado o mais eficaz entre os pontos Yang para aumentar o limiar de dor na cabeça e no dorso?', ARRAY['E36', 'B40', 'IG4', 'VG20']::TEXT[], 2, 'easy'),
  ('De acordo com os dados neurofisiológicos, a analgesia por acupuntura atua essencialmente como um método de:', ARRAY['Seleção, filtração e inibição dos impulsos dolorosos no SNC', 'Interrupção da circulação sanguínea local', 'Bloqueio total dos nervos periféricos', 'Estimulação exclusiva de fibras nociceptivas']::TEXT[], 0, 'easy'),
  ('Quais são os principais opioides endógenos relacionados à modulação da dor?', ARRAY['Serotonina e Dopamina', 'Endorfinas, Dinorfinas e Encefalinas', 'Adrenalina e Noradrenalina', 'Substância P e CCK-8']::TEXT[], 1, 'easy'),
  ('Qual é a frequência recomendada para estimulação de pontos distantes durante a anestesia por acupuntura?', ARRAY['50 a 100 Hz', '15 a 30 Hz', '2 a 5 Hz', 'Acima de 1000 Hz']::TEXT[], 2, 'easy'),
  ('Segundo Omura, qual frequência elétrica é recomendada por estar sincronizada com o ritmo cardíaco?', ARRAY['10 Hz', '1 a 2 Hz', '50 Hz', '6 Hz']::TEXT[], 1, 'medium'),
  ('Segundo os estudos de Han, a eletroacupuntura a 100 Hz favorece principalmente a liberação de:', ARRAY['Endorfinas', 'Encefalinas', 'Substância P', 'Dinorfinas']::TEXT[], 3, 'medium'),
  ('O fenômeno de resistência à acupuntura após sessões repetidas está relacionado principalmente à ação de:', ARRAY['CCK-8', 'Serotonina', 'Encefalina', 'Dopamina']::TEXT[], 0, 'medium'),
  ('Qual receptor opioide apresenta maior afinidade pelas encefalinas e endorfinas, promovendo analgesia mais duradoura?', ARRAY['Kappa', 'Mu e Delta', 'Serotoninérgico', 'Dopaminérgico']::TEXT[], 1, 'medium'),
  ('Qual o efeito da eletroacupuntura sobre os níveis centrais de serotonina?', ARRAY['Aumenta seus níveis no cérebro e na medula', 'Não altera significativamente', 'Bloqueia sua produção', 'Diminui seus níveis']::TEXT[], 0, 'medium'),
  ('Qual é a principal função dos pontos Ting (Shu Antigos)?', ARRAY['Fortalecer a energia ancestral', 'Tratar doenças crônicas', 'Atuar principalmente em urgências', 'Regular os órgãos internos']::TEXT[], 2, 'hard'),
  ('Os pontos IUUN (Fonte) são tradicionalmente utilizados para:', ARRAY['Tratar apenas dores musculares', 'Sangrias terapêuticas', 'Sedação exclusiva dos meridianos Yang', 'Avaliar e regular estados de excesso ou deficiência energética']::TEXT[], 3, 'hard'),
  ('Qual canal unitário é formado pelos meridianos Intestino Delgado e Bexiga?', ARRAY['Yang Ming', 'Jue Yin', 'Tai Yang', 'Tai Yin']::TEXT[], 2, 'hard'),
  ('Onde se localizam geralmente os Pontos de Acúmulo (Xi)?', ARRAY['Apenas no tronco', 'Entre dedos e cotovelos/joelhos', 'Exclusivamente na cabeça', 'Somente nos pés']::TEXT[], 1, 'hard'),
  ('Na dinâmica do fluxo do Qi, onde se encontra o potencial energético máximo?', ARRAY['Cabeça', 'Tórax', 'Abdômen', 'Pés']::TEXT[], 0, 'hard'),
  ('Em quadros de dor aguda, qual é a recomendação para a sequência de inserção das agulhas?', ARRAY['Primeiro o ponto local', 'Apenas pontos auriculares', 'Apenas pontos fonte', 'Primeiro os pontos distais']::TEXT[], 3, 'hard'),
  ('Na epicondilite lateral (cotovelo de tenista), qual meridiano é geralmente acometido?', ARRAY['Pulmão', 'Rim', 'Intestino Grosso', 'Coração']::TEXT[], 2, 'hard'),
  ('Qual característica corresponde a uma dor causada por deficiência de Yang?', ARRAY['Dor ardente e em queimação', 'Dor que melhora com o movimento', 'Dor agravada por pressão', 'Dor que melhora com o repouso']::TEXT[], 1, 'hard'),
  ('Qual é uma contraindicação absoluta para a analgesia por acupuntura descrita na apostila?', ARRAY['Idosos', 'Cardiopatias leves', 'Grandes queimados', 'Hipertensão acima de 20x10']::TEXT[], 3, 'hard'),
  ('Qual estrutura energética é considerada a primeira barreira do organismo contra Energias Perversas?', ARRAY['Meridianos Tendino-Musculares', 'Vasos Maravilhosos', 'Canais Unitários', 'Meridianos Distintos']::TEXT[], 0, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (16. Introdução à Analgesia).', 20;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Introdução à Analgesia%';
