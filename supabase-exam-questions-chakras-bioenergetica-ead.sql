-- =============================================================================
-- PROVA (banco de questões): Chakras e a Bioenergética
-- Disciplina: EAD - Chakras e a Bioenergética
-- Curso: Naturopatia e Terapias Holísticas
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
  WHERE lower(trim(name)) = lower(trim('Naturopatia e Terapias Holísticas'))
  LIMIT 1;

  IF v_course_id IS NULL THEN
    RAISE EXCEPTION 'Curso "Naturopatia e Terapias Holísticas" não encontrado.';
  END IF;

  SELECT id INTO v_disciplina_id
  FROM public.disciplinas
  WHERE lower(trim(name)) = lower(trim('EAD - Chakras e a Bioenergética'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('EAD - Chakras e a Bioenergética'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "EAD - Chakras e a Bioenergética" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Qual é a função psicológica fundamental do primeiro chakra (Muladhara - Básico)?',
    'Qual é o mantra associado ao Chakra Muladhara (Básico)?',
    'No Chakra Swadhisthana (Umbilical) encontram-se principalmente quais aspectos da experiência humana?',
    'Qual cor é utilizada para tonificar o terceiro chakra, o Manipura (Plexo solar)?',
    'O Chakra Anahata (Cardíaco) está fisicamente relacionado a qual glândula?',
    'Qual é o mantra do quinto chakra, o Vishuddha (Laríngeo)?',
    'O sexto chakra, Ajna (Frontal), é popularmente conhecido como:',
    'Qual é a cor característica para sedar o Chakra Sahashara (Coronário)?',
    'Quantas pétalas simbolizam o Chakra Sahashara (Coronário) na tradição indiana?',
    'O Chakra Manipura (Plexo solar) localiza-se em qual região do corpo?',
    'Qual elemento está relacionado ao Chakra Muladhara (Básico)?',
    'Sentimentos de culpa e dificuldade em sentir prazer são bloqueios típicos de qual chakra?',
    'No nível psicológico, o Chakra Manipura (Plexo solar) refere-se a:',
    'A dificuldade de confiar nas pessoas e o medo da rejeição são disfunções do:',
    'O Chakra Vishuddha (Laríngeo) rege a capacidade de:',
    'Disfunções físicas como problemas de visão, cefaleia e cansaço mental estão ligadas ao:',
    'Quando equilibrado, o Chakra Sahashara (Coronário) favorece principalmente:',
    'Qual cristal é recomendado para o equilíbrio do Chakra Anahata (Cardíaco)?',
    'O excesso de racionalidade, rigidez e presunção são características de desequilíbrio no:',
    'Fisicamente, o Chakra Vishuddha (Laríngeo) está relacionado a quais estruturas?',
    'O Chakra Ajna (Frontal), quando bem desenvolvido, indica:',
    'O sentimento de "Vergonha" é o polo negativo de qual chakra?',
    'Qual elemento é regido pelo Chakra Anahata (Cardíaco)?',
    'A falta de fé, o cinismo e o materialismo excessivo são sintomas de bloqueio no:',
    'O movimento e a mudança são características essenciais de qual centro energético?',
    'O corpo físico, composto de músculos, ossos e sangue, é chamado no Yoga de:',
    'O Prana Maya Kosha é responsável por:',
    'Qual corpo é considerado o "assento das emoções e sentimentos" e realiza a função do pensamento?',
    'O Vignanamaya Kosha também é conhecido como:',
    'Em qual estado de consciência a percepção do corpo físico desvanece e se estabelece o mundo dos conteúdos mentais (sonhos)?',
    'O Ananda Maya Kosha é o corpo causal, onde se experimenta a dimensão:',
    'O "Corpo Buddhi" é composto por três "Almas". Quais são elas?',
    'Qual a função da "Alma Consciencial" dentro do Corpo Buddhi?',
    'O "Corpo Átmico" é definido como:',
    'Nesse contexto, os "cinco elementos" que constituem a matéria são chamados de:',
    'No Prana Maya Kosha, as modificações do Prana no corpo físico são conhecidas como Vayus. Quantos são os principais?',
    'O processo de combinação dos cinco elementos para criar a matéria chama-se:',
    'Onde se localiza o "Eu Cósmico" ou a "Mônada"?',
    'Qual corpo sutil trabalha com os dados adquiridos pelos órgãos do sentido e a memória?',
    'A "Alma Moral" tem como principal atributo:'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Qual é a função psicológica fundamental do primeiro chakra (Muladhara - Básico)?', ARRAY['Comunicação', 'Sobrevivência', 'Imaginação', 'Amor']::TEXT[], 1, 'easy'),
  ('Qual é o mantra associado ao Chakra Muladhara (Básico)?', ARRAY['Lam', 'Vam', 'Ram', 'Yam']::TEXT[], 0, 'easy'),
  ('No Chakra Swadhisthana (Umbilical) encontram-se principalmente quais aspectos da experiência humana?', ARRAY['Comunicação, expressão e verdade', 'Intuição, percepção e consciência', 'Sobrevivência, segurança e proteção', 'Prazer, emoções, sexualidade e movimento']::TEXT[], 3, 'easy'),
  ('Qual cor é utilizada para tonificar o terceiro chakra, o Manipura (Plexo solar)?', ARRAY['Verde', 'Azul', 'Amarelo', 'Violeta']::TEXT[], 2, 'easy'),
  ('O Chakra Anahata (Cardíaco) está fisicamente relacionado a qual glândula?', ARRAY['Pineal', 'Timo', 'Supra-renais', 'Tireoide']::TEXT[], 1, 'easy'),
  ('Qual é o mantra do quinto chakra, o Vishuddha (Laríngeo)?', ARRAY['Om', 'Sham', 'Ram', 'Ham']::TEXT[], 3, 'easy'),
  ('O sexto chakra, Ajna (Frontal), é popularmente conhecido como:', ARRAY['Chakra da Coroa', 'Chakra da Base', 'Terceiro Olho', 'Chakra do Plexo Solar']::TEXT[], 2, 'easy'),
  ('Qual é a cor característica para sedar o Chakra Sahashara (Coronário)?', ARRAY['Magenta e arco-íris', 'Vermelho', 'Azul Royal', 'Laranja']::TEXT[], 0, 'medium'),
  ('Quantas pétalas simbolizam o Chakra Sahashara (Coronário) na tradição indiana?', ARRAY['Duas', 'Dezesseis', 'Doze', 'Mil']::TEXT[], 3, 'medium'),
  ('O Chakra Manipura (Plexo solar) localiza-se em qual região do corpo?', ARRAY['Topo da cabeça', 'No abdome, acima do umbigo', 'Garganta', 'Entre as sobrancelhas']::TEXT[], 1, 'medium'),
  ('Qual elemento está relacionado ao Chakra Muladhara (Básico)?', ARRAY['Terra', 'Água', 'Fogo', 'Ar']::TEXT[], 0, 'medium'),
  ('Sentimentos de culpa e dificuldade em sentir prazer são bloqueios típicos de qual chakra?', ARRAY['Vishuddha (Laríngeo)', 'Manipura (Plexo solar)', 'Swadhisthana (Umbilical)', 'Ajna (Frontal)']::TEXT[], 2, 'medium'),
  ('No nível psicológico, o Chakra Manipura (Plexo solar) refere-se a:', ARRAY['Amor incondicional e gratidão', 'Verdade e mentira', 'Sobrevivência e medo', 'Identidade pessoal, poder de escolha e autoconfiança']::TEXT[], 3, 'medium'),
  ('A dificuldade de confiar nas pessoas e o medo da rejeição são disfunções do:', ARRAY['Chakra Frontal', 'Chakra Cardíaco', 'Chakra Básico', 'Chakra Laríngeo']::TEXT[], 1, 'hard'),
  ('O Chakra Vishuddha (Laríngeo) rege a capacidade de:', ARRAY['Expressar pensamentos, sentimentos e intuições', 'Sentir prazer sexual', 'Digestão e eliminação de alimentos', 'Conexão com o divino e transcendência']::TEXT[], 0, 'hard'),
  ('Disfunções físicas como problemas de visão, cefaleia e cansaço mental estão ligadas ao:', ARRAY['Swadhisthana (Umbilical)', 'Manipura (Plexo solar)', 'Ajna (Frontal)', 'Anahata (Cardíaco)']::TEXT[], 2, 'hard'),
  ('Quando equilibrado, o Chakra Sahashara (Coronário) favorece principalmente:', ARRAY['A expressão dos sentimentos e da comunicação', 'O fortalecimento da autoestima e do poder pessoal', 'A vivência do prazer e da criatividade', 'A conexão espiritual, a sabedoria e a transcendência']::TEXT[], 3, 'hard'),
  ('Qual cristal é recomendado para o equilíbrio do Chakra Anahata (Cardíaco)?', ARRAY['Citrino', 'Quartzo rosa', 'Jaspe-vermelho', 'Lápis-lazúli']::TEXT[], 1, 'hard'),
  ('O excesso de racionalidade, rigidez e presunção são características de desequilíbrio no:', ARRAY['Manipura (Plexo solar)', 'Muladhara (Básico)', 'Swadhisthana (Umbilical)', 'Anahata (Cardíaco)']::TEXT[], 0, 'hard'),
  ('Fisicamente, o Chakra Vishuddha (Laríngeo) está relacionado a quais estruturas?', ARRAY['Coração e pulmões', 'Rins e bexiga', 'Garganta, tireoide e cordas vocais', 'Olhos e nariz']::TEXT[], 2, 'hard'),
  ('O Chakra Ajna (Frontal), quando bem desenvolvido, indica:', ARRAY['Acúmulo de bens materiais', 'Grande força física', 'Dominação sobre os outros', 'Capacidade intuitiva e percepção sutil']::TEXT[], 3, 'hard'),
  ('O sentimento de "Vergonha" é o polo negativo de qual chakra?', ARRAY['Cardíaco (Anahata)', 'Plexo Solar (Manipura)', 'Laríngeo (Vishuddha)', 'Básico (Muladhara)']::TEXT[], 1, 'hard'),
  ('Qual elemento é regido pelo Chakra Anahata (Cardíaco)?', ARRAY['Água', 'Terra', 'Ar', 'Fogo']::TEXT[], 2, 'hard'),
  ('A falta de fé, o cinismo e o materialismo excessivo são sintomas de bloqueio no:', ARRAY['Chakra Coronário', 'Chakra Frontal', 'Chakra Sexual', 'Chakra Umbilical']::TEXT[], 0, 'hard'),
  ('O movimento e a mudança são características essenciais de qual centro energético?', ARRAY['Vishuddha (Frontal)', 'Muladhara (Básico)', 'Ajna (Frontal)', 'Swadhisthana (Umbilical)']::TEXT[], 3, 'hard'),
  ('O corpo físico, composto de músculos, ossos e sangue, é chamado no Yoga de:', ARRAY['Mano Maya Kosha', 'Anna Maya Kosha', 'Prana Maya Kosha', 'Ananda Maya Kosha']::TEXT[], 1, 'hard'),
  ('O Prana Maya Kosha é responsável por:', ARRAY['Guardar a centelha divina', 'Realizar o discernimento moral', 'Sustentar o corpo físico através da energia vital', 'Processar pensamentos e memórias']::TEXT[], 2, 'hard'),
  ('Qual corpo é considerado o "assento das emoções e sentimentos" e realiza a função do pensamento?', ARRAY['Mano Maya Kosha', 'Vignanamaya Kosha', 'Corpo Átmico', 'Anna Maya Kosha']::TEXT[], 0, 'hard'),
  ('O Vignanamaya Kosha também é conhecido como:', ARRAY['Corpo de Felicidade', 'Corpo Causal', 'Corpo de Alimento', 'Corpo Psíquico ou Intuitivo']::TEXT[], 3, 'hard'),
  ('Em qual estado de consciência a percepção do corpo físico desvanece e se estabelece o mundo dos conteúdos mentais (sonhos)?', ARRAY['Jagrat', 'Swapna', 'Sushupti', 'Samadhi']::TEXT[], 1, 'hard'),
  ('O Ananda Maya Kosha é o corpo causal, onde se experimenta a dimensão:', ARRAY['Da fala e comunicação', 'Da dor física', 'Onde não há tempo, espaço nem individualidade', 'Dos desejos sexuais']::TEXT[], 2, 'hard'),
  ('O "Corpo Buddhi" é composto por três "Almas". Quais são elas?', ARRAY['Moral, Intuitiva e Consciencial', 'Vital, Astral e Mental', 'Física, Etérica e Espiritual', 'Divina, Humana e Animal']::TEXT[], 0, 'hard'),
  ('Qual a função da "Alma Consciencial" dentro do Corpo Buddhi?', ARRAY['Discernimento do bem e do mal', 'Produzir energia para os músculos', 'Captar informações do cosmo', 'Centro da individualidade espiritual e coordenadora da vida']::TEXT[], 3, 'hard'),
  ('O "Corpo Átmico" é definido como:', ARRAY['O veículo das emoções negativas', 'A Centelha Divina, o "Nada e o Tudo"', 'A camada mais densa do ser humano', 'O responsável pela memória de curto prazo']::TEXT[], 1, 'hard'),
  ('Nesse contexto, os "cinco elementos" que constituem a matéria são chamados de:', ARRAY['Chakras', 'Nadis', 'Tattwas', 'Vayus']::TEXT[], 2, 'hard'),
  ('No Prana Maya Kosha, as modificações do Prana no corpo físico são conhecidas como Vayus. Quantos são os principais?', ARRAY['Cinco', 'Sete', 'Três', 'Doze']::TEXT[], 0, 'hard'),
  ('O processo de combinação dos cinco elementos para criar a matéria chama-se:', ARRAY['Karma', 'Dharma', 'Maya', 'Panchikara']::TEXT[], 3, 'hard'),
  ('Onde se localiza o "Eu Cósmico" ou a "Mônada"?', ARRAY['No Chakra Básico', 'No Corpo Átmico', 'No Prana Maya Kosha', 'No Baço']::TEXT[], 1, 'hard'),
  ('Qual corpo sutil trabalha com os dados adquiridos pelos órgãos do sentido e a memória?', ARRAY['Corpo Buddhi', 'Anna Maya Kosha', 'Mano Maya Kosha', 'Ananda Maya Kosha']::TEXT[], 2, 'hard'),
  ('A "Alma Moral" tem como principal atributo:', ARRAY['O discernimento do bem e do mal sob o ponto de vista individual', 'A manifestação de talentos musicais', 'A regência do sistema circulatório', 'O controle da respiração involuntária']::TEXT[], 0, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (EAD - Chakras e a Bioenergética).', 40;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Chakras%Bioenerg%';
