-- =============================================================================
-- PROVA (banco de questões): EAD - Acupuntura aplicada a Alergias e Dermatologia
-- Disciplina: EAD - Acupuntura aplicada a Alergias e Dermatologia
-- Curso: Acupuntura na Medicina Tradicional Chinesa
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
  WHERE lower(trim(name)) = lower(trim('Acupuntura na Medicina Tradicional Chinesa'))
  LIMIT 1;

  IF v_course_id IS NULL THEN
    RAISE EXCEPTION 'Curso "Acupuntura na Medicina Tradicional Chinesa" não encontrado.';
  END IF;

  SELECT id INTO v_disciplina_id
  FROM public.disciplinas
  WHERE lower(trim(name)) = lower(trim('EAD - Acupuntura aplicada a Alergias e Dermatologia'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('EAD - Acupuntura aplicada a Alergias e Dermatologia'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "EAD - Acupuntura aplicada a Alergias e Dermatologia" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'O principal papel fisiológico do sistema imunológico é:',
    'A reação de hipersensibilidade imediata ocorre em:',
    'Qual anticorpo está diretamente envolvido nas alergias?',
    'O choque anafilático pode levar a:',
    'Entre os alimentos mais comuns que causam anafilaxia estão:',
    'A rinite alérgica é frequentemente associada a:',
    'A psoríase é caracterizada por:',
    'A pele é considerada na MTC como:',
    'A acne pode gerar:',
    'A comunicação entre SNC e sistema imunológico é:',
    'O Pulmão (Fei) na MTC é responsável por:',
    'A deficiência de Qi do Pulmão causa:',
    'O Baço/Pâncreas (Pi), segundo a MTC, tem importante função de:',
    'O Coração (Xin) governa:',
    'O estado energético do Coração reflete-se:',
    'O Fígado (Gan) controla:',
    'O desequilíbrio do Qi do Fígado pode causar:',
    'O Espírito (Shen) depende principalmente de:',
    'A Alma Corpórea relaciona-se com:',
    'O sono depende principalmente do estado de:',
    'Na alopecia por calor no sangue e vento, a língua apresenta:',
    'A obstrução e estase de Qi e sangue podem ser causadas por:',
    'A deficiência de Qi, sangue e essência (Jing) pode estar ligada a:',
    'Na alopecia por deficiência de sangue gerando vento, o pulso é:',
    'O tratamento da alopecia por obstrução e estase de sangue inclui:',
    'A alopecia por deficiência de Qi e sangue apresenta:',
    'Na alopecia por deficiência de Rim e Fígado, os cabelos são:',
    'O ponto VB-20 é utilizado em:',
    'A língua pálida com revestimento branco e fino indica:',
    'O Pulmão (Fei), segundo a MTC, é considerado:',
    'O Baço/Pâncreas (Pi) é responsável por manter:',
    'O Fígado (Gan) está associado ao aparecimento de:',
    'A relação entre pele e emoções na MTC mostra que:',
    'A acne pode gerar:',
    'A Alma Corpórea, segundo a MTC, relaciona-se com:',
    'A memória recente é associada a qual órgão na MTC?',
    'A memória do passado é associada a:',
    'O Espírito (Shen) depende diretamente de:',
    'O ponto VG-20 é indicado para:',
    'A deficiência de Rim e Fígado na alopecia pode causar:'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('O principal papel fisiológico do sistema imunológico é:', ARRAY['Produzir hormônios', 'Regular o sono', 'Defender contra microrganismos infecciosos', 'Controlar a digestão']::TEXT[], 2, 'easy'),
  ('A reação de hipersensibilidade imediata ocorre em:', ARRAY['2 a 24 horas', '5 a 30 minutos', '48 horas', '7 dias']::TEXT[], 1, 'easy'),
  ('Qual anticorpo está diretamente envolvido nas alergias?', ARRAY['IgA', 'IgM', 'IgE', 'IgG']::TEXT[], 2, 'easy'),
  ('O choque anafilático pode levar a:', ARRAY['Hiperglicemia', 'Queda da pressão arterial', 'Aumento da temperatura corporal', 'Hipertrofia muscular']::TEXT[], 1, 'easy'),
  ('Entre os alimentos mais comuns que causam anafilaxia estão:', ARRAY['Arroz e feijão', 'Amendoim e frutos do mar', 'Batata e cenoura', 'Carne bovina']::TEXT[], 1, 'easy'),
  ('A rinite alérgica é frequentemente associada a:', ARRAY['Hepatite', 'Gastrite', 'Conjuntivite alérgica', 'Artrite']::TEXT[], 2, 'easy'),
  ('A psoríase é caracterizada por:', ARRAY['Lesões vesiculares', 'Placas bem demarcadas na pele', 'Máculas hipocrômicas', 'Pústulas purulentas']::TEXT[], 1, 'easy'),
  ('A pele é considerada na MTC como:', ARRAY['Apenas barreira física', 'Órgão isolado', 'Órgão de imunovigilância avançada', 'Sem relação com emoções']::TEXT[], 2, 'easy'),
  ('A acne pode gerar:', ARRAY['Hipertensão', 'Hepatite', 'Isolamento e depressão', 'Gastrite nervosa']::TEXT[], 2, 'easy'),
  ('A comunicação entre SNC e sistema imunológico é:', ARRAY['Unidirecional', 'Bidirecional', 'Inexistente', 'Apenas hormonal']::TEXT[], 1, 'easy'),
  ('O Pulmão (Fei) na MTC é responsável por:', ARRAY['Ossos', 'Olhos', 'Pele e cabelo', 'Estômago']::TEXT[], 2, 'easy'),
  ('A deficiência de Qi do Pulmão causa:', ARRAY['Pele oleosa', 'Lesões purulentas', 'Pele áspera e seca', 'Eritema multiforme']::TEXT[], 2, 'easy'),
  ('O Baço/Pâncreas (Pi), segundo a MTC, tem importante função de:', ARRAY['Produzir hormônios sexuais', 'Sustentar a pele e contribuir para a formação do sangue que a nutre', 'Regular o sono', 'Controlar o fluxo das emoções']::TEXT[], 1, 'easy'),
  ('O Coração (Xin) governa:', ARRAY['Ossos', 'Pulmões', 'O sangue nos vasos sanguíneos', 'O estômago']::TEXT[], 2, 'easy'),
  ('O estado energético do Coração reflete-se:', ARRAY['Nos ossos', 'Nos músculos', 'Na face corada e lustrosa', 'No estômago']::TEXT[], 2, 'medium'),
  ('O Fígado (Gan) controla:', ARRAY['O sono', 'A digestão', 'O fluxo das emoções', 'A respiração']::TEXT[], 2, 'medium'),
  ('O desequilíbrio do Qi do Fígado pode causar:', ARRAY['Gastrite', 'Bronquite', 'Vitiligo, melasma e psoríase', 'Hepatite viral']::TEXT[], 2, 'medium'),
  ('O Espírito (Shen) depende principalmente de:', ARRAY['Pulmão', 'Fígado', 'Coração', 'Baço']::TEXT[], 2, 'medium'),
  ('A Alma Corpórea relaciona-se com:', ARRAY['Coração', 'Fígado', 'Pulmão e pele', 'Estômago']::TEXT[], 2, 'medium'),
  ('O sono depende principalmente do estado de:', ARRAY['Pulmão', 'Fígado', 'Coração e Mente', 'Baço']::TEXT[], 2, 'medium'),
  ('Na alopecia por calor no sangue e vento, a língua apresenta:', ARRAY['Pálida com saburra branca', 'Vermelha ou vermelho-escura com revestimento amarelo', 'Azulada com saburra espessa', 'Sem alterações']::TEXT[], 1, 'medium'),
  ('A obstrução e estase de Qi e sangue podem ser causadas por:', ARRAY['Excesso de alimentos frios', 'Trauma físico na cabeça ou doença crônica', 'Deficiência de Rim', 'Excesso de sono']::TEXT[], 1, 'medium'),
  ('A deficiência de Qi, sangue e essência (Jing) pode estar ligada a:', ARRAY['Excesso de exercícios leves', 'Partos frequentes e atividade sexual excessiva', 'Consumo de frutas cítricas', 'Falta de exposição solar']::TEXT[], 1, 'medium'),
  ('Na alopecia por deficiência de sangue gerando vento, o pulso é:', ARRAY['Cheio e forte', 'Fino e fraco', 'Rápido e em corda', 'Lento e irregular']::TEXT[], 1, 'medium'),
  ('O tratamento da alopecia por obstrução e estase de sangue inclui:', ARRAY['VB-20, BP-6, C-7', 'VB-20, pontos locais, F-3, BP-10, B-17, VG-14', 'VG-20, B-15, BP-20', 'R-3, BP-10, BP-6']::TEXT[], 1, 'medium'),
  ('A alopecia por deficiência de Qi e sangue apresenta:', ARRAY['Queda súbita em grandes áreas', 'Queda gradual e desigual, com fadiga e palidez', 'Queda acompanhada de dor intensa no couro cabeludo', 'Queda apenas em idosos']::TEXT[], 1, 'medium'),
  ('Na alopecia por deficiência de Rim e Fígado, os cabelos são:', ARRAY['Oleosos e grossos', 'Frágeis e finos, com envelhecimento precoce', 'Espessos e resistentes', 'Sem alterações']::TEXT[], 1, 'medium'),
  ('O ponto VB-20 é utilizado em:', ARRAY['Tratamento de eczema crônico', 'Alopecia por calor no sangue e vento', 'Psoríase severa', 'Rinite alérgica']::TEXT[], 1, 'medium'),
  ('A língua pálida com revestimento branco e fino indica:', ARRAY['Calor no sangue', 'Deficiência de sangue gerando vento', 'Estase de Qi', 'Excesso de Yang']::TEXT[], 1, 'hard'),
  ('O Pulmão (Fei), segundo a MTC, é considerado:', ARRAY['A raiz do Yin', 'O órgão responsável pela pele e cabelo', 'O controlador das emoções', 'O armazenador da Essência']::TEXT[], 1, 'hard'),
  ('O Baço/Pâncreas (Pi) é responsável por manter:', ARRAY['O fluxo das emoções', 'O sangue dentro dos vasos sanguíneos', 'A respiração regular', 'O calor corporal']::TEXT[], 1, 'hard'),
  ('O Fígado (Gan) está associado ao aparecimento de:', ARRAY['Gastrite e úlcera', 'Vitiligo, melasma e psoríase', 'Bronquite crônica', 'Alopecia androgenética']::TEXT[], 1, 'hard'),
  ('A relação entre pele e emoções na MTC mostra que:', ARRAY['A pele não se relaciona com o SNC', 'Existe comunicação bidirecional entre SNC e sistema imunológico', 'Apenas fatores externos afetam a pele', 'Emoções não influenciam doenças dermatológicas']::TEXT[], 1, 'hard'),
  ('A acne pode gerar:', ARRAY['Hipertensão arterial', 'Isolamento, tristeza e depressão', 'Hepatite viral', 'Gastrite nervosa']::TEXT[], 1, 'hard'),
  ('A Alma Corpórea, segundo a MTC, relaciona-se com:', ARRAY['O coração e o sangue', 'O Pulmão e as sensações da pele', 'O Rim e a memória recente', 'O Baço e a concentração']::TEXT[], 1, 'hard'),
  ('A memória recente é associada a qual órgão na MTC?', ARRAY['Coração', 'Pulmão', 'Rim', 'Fígado']::TEXT[], 2, 'hard'),
  ('A memória do passado é associada a:', ARRAY['Pulmão', 'Rim', 'Coraçã', 'Baço']::TEXT[], 1, 'hard'),
  ('O Espírito (Shen) depende diretamente de:', ARRAY['Pulmão', 'Fígado', 'Coração', 'Baço']::TEXT[], 2, 'hard'),
  ('O ponto VG-20 é indicado para:', ARRAY['Psoríase severa', 'Alopecia por deficiência de sangue gerando vento', 'Rinite alérgica', 'Dermatite seborreica']::TEXT[], 1, 'hard'),
  ('A deficiência de Rim e Fígado na alopecia pode causar:', ARRAY['Hipertrofia muscular', 'Hipotensão arterial', 'Insônia, tontura e sonhos excessivos', 'Gastrite crônica']::TEXT[], 2, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (EAD - Acupuntura aplicada a Alergias e Dermatologia).', 40;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Alergias%Dermatologia%';
