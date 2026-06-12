-- =============================================================================
-- PROVA (banco de questões): Auriculoterapia chinesa
-- Disciplina: Auriculoterapia chinesa
-- Curso: Acupuntura na Medicina Tradicional Chinesa
-- Tabela: exam_questions (Gestão → Provas → Banco de Questões)
-- =============================================================================
-- Como rodar:
--   1) Execute no SQL Editor do Supabase.
--   2) correct_answer: índice 0-based (A=0, B=1, C=2, D=3).
--   3) Reexecução: remove as 60 questões desta prova (por enunciado) e reinsere.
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
  WHERE lower(trim(name)) = lower(trim('Auriculoterapia chinesa'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('Auriculoterapia chinesa'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "Auriculoterapia chinesa" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Qual conceito da MTC representa a "Estrutura", o "Interior" e o "Descanso"?',
    'Quem foi o criador do "Triângulo Cibernético" na auriculoterapia brasileira?',
    'Qual a estação do ano relacionada ao Elemento Água?',
    'O pavilhão auricular é constituído primordialmente por qual tipo de tecido?',
    'Na classificação das substâncias vitais, como é chamado o "Sangue" na MTC?',
    'Qual o órgão dos sentidos relacionado ao Elemento Madeira?',
    'Qual destes itens NÃO faz parte do kit básico de auriculoterapia?',
    'A cor vermelha está associada a qual dos Cinco Movimentos?',
    'Qual a principal função da Bexiga segundo a MTC?',
    'A "Essência" (Jing) fica albergada em qual órgão?',
    'Qual o sabor associado ao Elemento Terra?',
    'O ponto "Shenmen" localiza-se em qual região anatômica da orelha?',
    'Quantas sessões de tratamento geralmente constituem um ciclo na auriculoterapia?',
    'Qual a emoção predominante no Elemento Metal?',
    'Qual das alternativas apresenta uma característica típica de um padrão Yin?',
    'Qual víscera (Fu) controla a coragem e as decisões?',
    'O ponto do Coração localiza-se em qual área?',
    'Qual o tempo médio de permanência recomendado para agulhas sistêmicas no pavilhão auricular?',
    'O ponto "Ápice da Orelha" é frequentemente utilizado para qual técnica?',
    'Qual o clima relacionado ao Elemento Madeira?',
    'Em relação à classificação individual, um paciente com "face pálida, fala pouco e baixo e urina abundante e clara" é classificado como:',
    'Manchas brancas verificadas na inspeção auricular sugerem:',
    'O Elemento Metal é a "mãe" de qual elemento no ciclo de geração?',
    'Qual a função do ponto localizado na "Incisura Intertrágica"?',
    'O que indica a presença de "Vasos Azulados" na orelha?',
    'Quais pontos compõem o Triângulo Cibernético, na ordem correta de aplicação?',
    'Qual região auricular corresponde à coluna vertebral (vértebras)?',
    'O ponto do Fígado e da Vesícula Biliar localizam-se especificamente:',
    'Na escala de valores por graus de dor na palpação, o "Grau II" é definido quando o paciente:',
    'Qual a função do Triplo Aquecedor (Sanjiao)?',
    'Onde se localiza o ponto do Estômago?',
    'Para tratar "Zumbido", quais pontos são indicados além do Rim?',
    'A técnica de Moxabustão na orelha é indicada para:',
    'Qual o diagnóstico provável ao encontrar "Escamações" em um ponto específico?',
    'O ponto da "Fome" localiza-se no trago, entre:',
    'O ponto do Baço localiza-se em qual região do pavilhão auricular?',
    'Qual estrutura anatômica divide a orelha em Concha Cimba e Concha Cava?',
    'O que o auriculoterapeuta deve evitar fazer durante a anamnese?',
    'O ponto "Hipotensor" localiza-se na:',
    'No diagnóstico por inspeção, manchas amarronzadas indicam:',
    'Qual das alternativas corresponde a uma das funções do Rim segundo a Medicina Tradicional Chinesa?',
    'Para o tratamento de "Dismenorreia" (cólica menstrual), qual a combinação recomendada?',
    'A "Essência" (Jing) formada na concepção é chamada de:',
    'No tratamento da "Asma", além do Pulmão, quais pontos são essenciais?',
    'Qual grupo de pontos tem função "Hemostática" (parar sangramentos)?',
    'O ponto "Subcórtex" tem como uma de suas funções principais:',
    'Na inspeção auricular, a presença de telangiectasias sugere:',
    'Quais pontos são indicados para "Regular o Qi e eliminar a distensão abdominal"?',
    'O ponto "Occipital" possui as seguintes funções:',
    'Para um diagnóstico de "Diabetes", a apostila sugere quais pontos?',
    'Qual a recomendação correta sobre o descanso entre ciclos de tratamento?',
    'A "Neurastenia" é caracterizada clinicamente por:',
    'O grupo de pontos para "Drenar o Nariz" inclui:',
    'Qual a localização exata do ponto "Pâncreas"?',
    'Qual é a principal função da Moxabustão aplicada na Auriculoterapia?',
    'O ponto "Adrenal" (Suprarrenal) localiza-se no:',
    'Para tratar "Compulsão Alimentar", qual combinação é sugerida?',
    'O ponto do "Diafragma" situa-se na:',
    'O ponto "Simpático" localiza-se:',
    'Qual o cuidado principal em casos de "Pericondrite"?'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Qual conceito da MTC representa a "Estrutura", o "Interior" e o "Descanso"?', ARRAY['Yang', 'Yin', 'Qi', 'Shen']::TEXT[], 1, 'easy'),
  ('Quem foi o criador do "Triângulo Cibernético" na auriculoterapia brasileira?', ARRAY['Huang Li Chun', 'Akabane', 'Ernesto Garcia', 'Prof. Marcelo Pereira de Souza']::TEXT[], 3, 'easy'),
  ('Qual a estação do ano relacionada ao Elemento Água?', ARRAY['Primavera', 'Inverno', 'Verão', 'Outono']::TEXT[], 1, 'easy'),
  ('O pavilhão auricular é constituído primordialmente por qual tipo de tecido?', ARRAY['Tecido muscular estriado', 'Tecido fibrocartilaginoso', 'Tecido epitelial apenas', 'Tecido puramente ósseo']::TEXT[], 1, 'easy'),
  ('Na classificação das substâncias vitais, como é chamado o "Sangue" na MTC?', ARRAY['Jing', 'Jin Ye', 'Xue', 'Qi']::TEXT[], 2, 'easy'),
  ('Qual o órgão dos sentidos relacionado ao Elemento Madeira?', ARRAY['Olhos', 'Língua', 'Boca', 'Nariz']::TEXT[], 0, 'easy'),
  ('Qual destes itens NÃO faz parte do kit básico de auriculoterapia?', ARRAY['Apalpador', 'Sementes de vacaria', 'Agulhas de crochê', 'Pinça']::TEXT[], 2, 'easy'),
  ('A cor vermelha está associada a qual dos Cinco Movimentos?', ARRAY['Terra', 'Fogo', 'Madeira', 'Metal']::TEXT[], 1, 'easy'),
  ('Qual a principal função da Bexiga segundo a MTC?', ARRAY['Estocar a bile', 'Separar o puro do impuro dos alimentos', 'Receber, armazenar e transformar os Líquidos Corporais', 'Aquecer o corpo']::TEXT[], 2, 'easy'),
  ('A "Essência" (Jing) fica albergada em qual órgão?', ARRAY['Coração', 'Pulmão', 'Rim', 'Fígado']::TEXT[], 2, 'easy'),
  ('Qual o sabor associado ao Elemento Terra?', ARRAY['Azedo', 'Amargo', 'Salgado', 'Doce']::TEXT[], 3, 'easy'),
  ('O ponto "Shenmen" localiza-se em qual região anatômica da orelha?', ARRAY['Lóbulo', 'Trago', 'Fossa Triangular', 'Concha Cimba']::TEXT[], 2, 'easy'),
  ('Quantas sessões de tratamento geralmente constituem um ciclo na auriculoterapia?', ARRAY['10 sessões', '5 sessões', '3 sessões', '12 sessões']::TEXT[], 1, 'easy'),
  ('Qual a emoção predominante no Elemento Metal?', ARRAY['Medo', 'Alegria', 'Tristeza', 'Fúria']::TEXT[], 2, 'easy'),
  ('Qual das alternativas apresenta uma característica típica de um padrão Yin?', ARRAY['Face vermelha e sede intensa', 'Urina escura e escassa', 'Insônia e agitação', 'Face pálida, fala pouco e urina abundante e clara']::TEXT[], 3, 'easy'),
  ('Qual víscera (Fu) controla a coragem e as decisões?', ARRAY['Triplo Aquecedor', 'Vesícula Biliar', 'Estômago', 'Intestino Delgado']::TEXT[], 1, 'easy'),
  ('O ponto do Coração localiza-se em qual área?', ARRAY['Ápice da orelha', 'Raiz do hélix', 'Incisura intertrágica', 'Centro da concha cava']::TEXT[], 3, 'easy'),
  ('Qual o tempo médio de permanência recomendado para agulhas sistêmicas no pavilhão auricular?', ARRAY['60 minutos', '10 minutos', '20 minutos', '5 minutos']::TEXT[], 2, 'easy'),
  ('O ponto "Ápice da Orelha" é frequentemente utilizado para qual técnica?', ARRAY['Cromoterapia apenas', 'Sangria', 'Moxabustão', 'Massagem circular']::TEXT[], 1, 'easy'),
  ('Qual o clima relacionado ao Elemento Madeira?', ARRAY['Vento', 'Calor', 'Umidade', 'Secura']::TEXT[], 0, 'easy'),
  ('Em relação à classificação individual, um paciente com "face pálida, fala pouco e baixo e urina abundante e clara" é classificado como:', ARRAY['Yang', 'Yin', 'Neutro', 'Agudo']::TEXT[], 1, 'medium'),
  ('Manchas brancas verificadas na inspeção auricular sugerem:', ARRAY['Disfunções agudas e dor', 'Disfunções crônicas ou deficiências', 'Tumores de mau prognóstico', 'Estagnação de sangue']::TEXT[], 1, 'medium'),
  ('O Elemento Metal é a "mãe" de qual elemento no ciclo de geração?', ARRAY['Madeira', 'Terra', 'Fogo', 'Água']::TEXT[], 3, 'medium'),
  ('Qual a função do ponto localizado na "Incisura Intertrágica"?', ARRAY['Atuar na audição', 'Regular o sistema Endócrino', 'Tratar dores na coluna', 'Tratar o sistema respiratório']::TEXT[], 1, 'medium'),
  ('O que indica a presença de "Vasos Azulados" na orelha?', ARRAY['Processos inflamatórios infecciosos', 'Disfunções crônicas antigas ou estagnações', 'Dor aguda recente', 'Excesso de energia Yang']::TEXT[], 1, 'medium'),
  ('Quais pontos compõem o Triângulo Cibernético, na ordem correta de aplicação?', ARRAY['Shenmen, Fígado e Coração', 'Shenmen, Rim e Simpático', 'Simpático, Adrenal e Fome', 'Rim, Pulmão e Subcórtex']::TEXT[], 1, 'medium'),
  ('Qual região auricular corresponde à coluna vertebral (vértebras)?', ARRAY['Hélix', 'Anti-hélix', 'Fossa escafoide', 'Concha cimba']::TEXT[], 1, 'medium'),
  ('O ponto do Fígado e da Vesícula Biliar localizam-se especificamente:', ARRAY['No lóbulo, linha média', 'No trago, região interna', 'Na orelha direita, na concha cimba, parede do anti-hélix', 'Na concha cava']::TEXT[], 2, 'medium'),
  ('Na escala de valores por graus de dor na palpação, o "Grau II" é definido quando o paciente:', ARRAY['Não apresenta nenhuma reação', 'Refere dor, pisca ou franze as sobrancelhas', 'Apenas refere dor no ponto', 'Geme ou esquiva o pavilhão']::TEXT[], 1, 'medium'),
  ('Qual a função do Triplo Aquecedor (Sanjiao)?', ARRAY['Produzir a bile', 'Controlar os tendões', 'Distribuição e metabolismo dos Jin Ye e aquecimento do corpo', 'Comandar a pele e os pelos']::TEXT[], 2, 'medium'),
  ('Onde se localiza o ponto do Estômago?', ARRAY['Acima da raiz inferior do anti-hélix', 'No final da raiz do hélix', 'Na fossa triangular', 'No centro da concha cava']::TEXT[], 1, 'medium'),
  ('Para tratar "Zumbido", quais pontos são indicados além do Rim?', ARRAY['Útero e Pelve', 'Ouvido interno, Ouvido externo e Sulco do tinido', 'Maxilar e Dente', 'Fome e Sede']::TEXT[], 1, 'medium'),
  ('A técnica de Moxabustão na orelha é indicada para:', ARRAY['Casos de hipertensão severa', 'Tratar manchas avermelhadas agudas', 'Tirar o frio e aquecer os canais em síndromes de deficiência', 'Tirar calor e sedar o Yang']::TEXT[], 2, 'medium'),
  ('Qual o diagnóstico provável ao encontrar "Escamações" em um ponto específico?', ARRAY['Doença curada com sequela', 'Sobrecarga circulatória', 'Tumor eminente', 'Ponto patológico']::TEXT[], 3, 'medium'),
  ('O ponto da "Fome" localiza-se no trago, entre:', ARRAY['Coração e Pulmão', 'Nariz externo e Suprarrenal (Adrenal)', 'Faringe e Esôfago', 'Ápice do trago e Sede']::TEXT[], 1, 'medium'),
  ('O ponto do Baço localiza-se em qual região do pavilhão auricular?', ARRAY['No lóbulo auricular', 'No trago', 'Na orelha esquerda, na concha cava, na parede do anti-hélix', 'Na concha cimba da orelha direita']::TEXT[], 2, 'medium'),
  ('Qual estrutura anatômica divide a orelha em Concha Cimba e Concha Cava?', ARRAY['Trago', 'Raiz do Hélix', 'Anti-hélix', 'Hélix']::TEXT[], 2, 'medium'),
  ('O que o auriculoterapeuta deve evitar fazer durante a anamnese?', ARRAY['Anotar a queixa principal', 'Questionar sobre o sono', 'Perguntar sobre hábitos alimentares', 'Interrupções desnecessárias e reações que inibam o paciente']::TEXT[], 3, 'medium'),
  ('O ponto "Hipotensor" localiza-se na:', ARRAY['Fossa triangular, próximo à cruz superior do anti-hélix', 'Raiz do hélix', 'Parede interna do antitrago', 'Parte inferior do lóbulo']::TEXT[], 0, 'medium'),
  ('No diagnóstico por inspeção, manchas amarronzadas indicam:', ARRAY['Falta de higiene apenas', 'Excesso de energia vital', 'Disfunções crônicas, curadas com sequelas ou estagnações', 'Doenças agudas']::TEXT[], 2, 'medium'),
  ('Qual das alternativas corresponde a uma das funções do Rim segundo a Medicina Tradicional Chinesa?', ARRAY['Controlar exclusivamente a digestão dos alimentos', 'Armazenar o Sangue e controlar os tendões', 'Armazenar a Essência (Jing) e governar a Água', 'Controlar a pele e os pelos']::TEXT[], 2, 'hard'),
  ('Para o tratamento de "Dismenorreia" (cólica menstrual), qual a combinação recomendada?', ARRAY['Boca, Fome, Sede e Endócrino', 'Útero, Ovários, Endócrino, Hipófise, Shenmen, Fígado, Pelve, Simpático e Sanjiao', 'Estômago, Baço e Pulmão', 'Coração, Rim e Cérebro']::TEXT[], 1, 'hard'),
  ('A "Essência" (Jing) formada na concepção é chamada de:', ARRAY['Qi nutritivo', 'Shen do Fígado', 'Jin Ye puro', 'Aspecto ancestral/genético']::TEXT[], 3, 'hard'),
  ('No tratamento da "Asma", além do Pulmão, quais pontos são essenciais?', ARRAY['Brônquios, Traqueia, Simpático, Adrenal, Endócrino, Alergia e ponto da Asma', 'Estômago, Baço e Coração', 'Fígado, Rim e Olho', 'Maxilar, Dente e Língua']::TEXT[], 0, 'hard'),
  ('Qual grupo de pontos tem função "Hemostática" (parar sangramentos)?', ARRAY['Rim, Bexiga e Uretra', 'Adrenal, Hipófise, Diafragma, Baço e zona correspondente', 'Simpático, Coração e Fígado', 'Occipital, Temporal e Vértex']::TEXT[], 1, 'hard'),
  ('O ponto "Subcórtex" tem como uma de suas funções principais:', ARRAY['Tratar apenas problemas de pele', 'Substituir o ponto do Rim', 'Ativar a circulação e atuar como regulador/sedante', 'Aumentar a fome']::TEXT[], 2, 'hard'),
  ('Na inspeção auricular, a presença de telangiectasias sugere:', ARRAY['Dor, sobrecarga ou disfunções circulatórias', 'Doença já curada', 'Deficiência energética crônica', 'Ausência de alterações relevantes']::TEXT[], 0, 'hard'),
  ('Quais pontos são indicados para "Regular o Qi e eliminar a distensão abdominal"?', ARRAY['Ouvido interno e externo', 'Olho, Visão 1 e Visão 2', 'Área de distensão, Abdômen, Fígado, Baço, Estômago, TA, Pulmão, IG e Subcórtex', 'Coração, Rim e Tálamo']::TEXT[], 2, 'hard'),
  ('O ponto "Occipital" possui as seguintes funções:', ARRAY['Apenas tratar problemas nos olhos', 'Tratar cefaleia, vertigem, asma, prurido e ser sedante', 'Aumentar a pressão arterial', 'Estimular a lactação']::TEXT[], 1, 'hard'),
  ('Para um diagnóstico de "Diabetes", a apostila sugere quais pontos?', ARRAY['Útero, Pelve e Ovários', 'Pâncreas, Endócrino, Hipófise, Sanjiao, Subcórtex e Sede', 'Fígado, Rim e Fúria', 'Coração, Pulmão e Tristeza']::TEXT[], 1, 'hard'),
  ('Qual a recomendação correta sobre o descanso entre ciclos de tratamento?', ARRAY['Não há necessidade de descanso', 'Descanso de apenas 2 horas', 'Descanso de 1 mês obrigatório', 'Descanso de 1-2 dias ou 1-2 semanas, conforme a gravidade']::TEXT[], 3, 'hard'),
  ('A "Neurastenia" é caracterizada clinicamente por:', ARRAY['Sono leve, pesadelos e sonhos excessivos', 'Constipação e sede', 'Fome excessiva', 'Dor lombar aguda']::TEXT[], 0, 'hard'),
  ('O grupo de pontos para "Drenar o Nariz" inclui:', ARRAY['Fígado e Vesícula Biliar', 'Nariz interno, Pulmão e Ouvido externo', 'Baço e Coração', 'Olho e Visão 2']::TEXT[], 1, 'hard'),
  ('Qual a localização exata do ponto "Pâncreas"?', ARRAY['Trago, região superior', 'Lóbulo, linha inferior', 'Orelha esquerda, concha cimba, na parede do anti-hélix (mesmo local da VB na direita)', 'Orelha direita, concha cava']::TEXT[], 2, 'hard'),
  ('Qual é a principal função da Moxabustão aplicada na Auriculoterapia?', ARRAY['Sedar o Yang do Fígado', 'Resfriar os canais energéticos', 'Substituir a técnica de sangria', 'Aquecer os canais, retirar o frio e tratar síndromes de deficiência']::TEXT[], 3, 'hard'),
  ('O ponto "Adrenal" (Suprarrenal) localiza-se no:', ARRAY['Trago', 'Lóbulo', 'Ápice da orelha', 'Anti-hélix']::TEXT[], 2, 'hard'),
  ('Para tratar "Compulsão Alimentar", qual combinação é sugerida?', ARRAY['Ombro, Cotovelo e Punho', 'Boca, Fome, Sede, Baço, Estômago, TA e Endócrino', 'Coração, Fígado e Rim', 'Hélix 1 a 6']::TEXT[], 1, 'hard'),
  ('O ponto do "Diafragma" situa-se na:', ARRAY['Cruz superior do anti-hélix', 'Fossa escafoide', 'Raiz do hélix', 'Incisura intertrágica']::TEXT[], 0, 'hard'),
  ('O ponto "Simpático" localiza-se:', ARRAY['No topo do trago', 'No centro do lóbulo', 'Na fossa triangular, porção superior', 'Na cruz inferior do anti-hélix, escondido pelo hélix']::TEXT[], 3, 'hard'),
  ('Qual o cuidado principal em casos de "Pericondrite"?', ARRAY['É uma complicação grave (inflamação da cartilagem) que requer cuidado e prevenção', 'Deve-se aplicar mais agulhas no local', 'Trata-se com moxa diretamente na ferida', 'É uma reação normal e esperada do tratamento']::TEXT[], 0, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (Auriculoterapia chinesa).', 60;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Auriculoterapia%chinesa%';
