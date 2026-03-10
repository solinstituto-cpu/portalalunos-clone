-- =============================================
-- QUESTÕES DE EXERCÍCIOS: Introdução à Acupuntura
-- =============================================
-- Execute no Supabase SQL Editor
-- IMPORTANTE: Substitua 'SEU_DISCIPLINA_ID' pelo ID real da disciplina "Introdução à Acupuntura"

-- Para descobrir o ID da disciplina, execute:
-- SELECT id, name FROM disciplinas WHERE name ILIKE '%acupuntura%';

DO $$
DECLARE
  v_disciplina_id UUID;
BEGIN
  -- Buscar ID da disciplina (ajuste o nome se necessário)
  SELECT id INTO v_disciplina_id FROM disciplinas WHERE name ILIKE '%Introdução%Acupuntura%' LIMIT 1;
  
  IF v_disciplina_id IS NULL THEN
    RAISE NOTICE 'Disciplina não encontrada. Inserindo questões sem vínculo de disciplina.';
  END IF;

  -- ============= QUESTÕES FÁCEIS (10) =============

  -- Q1 - Fácil - História
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'Em qual país a acupuntura teve sua origem?',
    'multiple_choice',
    '[{"text": "Japão", "isCorrect": false}, {"text": "China", "isCorrect": true}, {"text": "Coreia", "isCorrect": false}, {"text": "Índia", "isCorrect": false}]'::jsonb,
    'A acupuntura é uma prática terapêutica tradicional chinesa com mais de 2.000 anos de história, originada na China antiga.',
    'easy',
    1.0,
    ARRAY['história', 'origem']
  );

  -- Q2 - Fácil - Conceitos Básicos
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'O que significa "Qi" na Medicina Tradicional Chinesa?',
    'multiple_choice',
    '[{"text": "Sangue", "isCorrect": false}, {"text": "Energia vital", "isCorrect": true}, {"text": "Órgão interno", "isCorrect": false}, {"text": "Meridiano", "isCorrect": false}]'::jsonb,
    'Qi (pronuncia-se "chi") é o conceito de energia vital que flui pelo corpo através dos meridianos. É fundamental para todas as funções vitais.',
    'easy',
    1.0,
    ARRAY['qi', 'conceitos básicos']
  );

  -- Q3 - Fácil - Yin Yang
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'Qual das características abaixo é associada ao Yang?',
    'multiple_choice',
    '[{"text": "Frio", "isCorrect": false}, {"text": "Escuridão", "isCorrect": false}, {"text": "Calor", "isCorrect": true}, {"text": "Repouso", "isCorrect": false}]'::jsonb,
    'Yang representa calor, luz, atividade, expansão e movimento. Já Yin representa frio, escuridão, repouso e contração.',
    'easy',
    1.0,
    ARRAY['yin yang', 'teoria básica']
  );

  -- Q4 - Fácil - V/F
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, correct_answer, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'Os meridianos são canais por onde circula o Qi no corpo humano.',
    'true_false',
    'true',
    'Correto! Os meridianos (também chamados de canais ou jing luo) são vias energéticas por onde o Qi circula pelo corpo.',
    'easy',
    1.0,
    ARRAY['meridianos', 'qi']
  );

  -- Q5 - Fácil - Meridianos
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'Quantos meridianos principais existem no corpo humano?',
    'multiple_choice',
    '[{"text": "8", "isCorrect": false}, {"text": "10", "isCorrect": false}, {"text": "12", "isCorrect": true}, {"text": "14", "isCorrect": false}]'::jsonb,
    'Existem 12 meridianos principais (regulares) que correspondem aos órgãos e vísceras: Pulmão, Intestino Grosso, Estômago, Baço, Coração, Intestino Delgado, Bexiga, Rim, Pericárdio, Triplo Aquecedor, Vesícula Biliar e Fígado.',
    'easy',
    1.0,
    ARRAY['meridianos', 'anatomia energética']
  );

  -- Q6 - Fácil - Cinco Elementos
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'Qual dos seguintes NÃO é um dos Cinco Elementos da MTC?',
    'multiple_choice',
    '[{"text": "Madeira", "isCorrect": false}, {"text": "Ar", "isCorrect": true}, {"text": "Fogo", "isCorrect": false}, {"text": "Terra", "isCorrect": false}]'::jsonb,
    'Os Cinco Elementos (Wu Xing) são: Madeira, Fogo, Terra, Metal e Água. O elemento "Ar" não faz parte desta teoria.',
    'easy',
    1.0,
    ARRAY['cinco elementos', 'wu xing']
  );

  -- Q7 - Fácil - V/F
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, correct_answer, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'Yin e Yang são forças opostas e complementares que estão em constante transformação.',
    'true_false',
    'true',
    'Correto! Yin e Yang são interdependentes, se transformam mutuamente e mantêm o equilíbrio dinâmico no universo e no corpo humano.',
    'easy',
    1.0,
    ARRAY['yin yang', 'teoria básica']
  );

  -- Q8 - Fácil - Instrumentos
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'Qual instrumento é utilizado na prática da acupuntura tradicional?',
    'multiple_choice',
    '[{"text": "Bisturi", "isCorrect": false}, {"text": "Agulha filiform", "isCorrect": true}, {"text": "Seringa", "isCorrect": false}, {"text": "Pinça", "isCorrect": false}]'::jsonb,
    'A acupuntura utiliza agulhas filiformes (muito finas) inseridas em pontos específicos do corpo para estimular o fluxo de Qi.',
    'easy',
    1.0,
    ARRAY['instrumentos', 'técnica']
  );

  -- Q9 - Fácil - Conceitos
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'O que são "acupontos"?',
    'multiple_choice',
    '[{"text": "Tipos de agulhas", "isCorrect": false}, {"text": "Pontos específicos no corpo onde se aplicam as agulhas", "isCorrect": true}, {"text": "Órgãos internos", "isCorrect": false}, {"text": "Técnicas de massagem", "isCorrect": false}]'::jsonb,
    'Acupontos são pontos específicos localizados ao longo dos meridianos onde a energia (Qi) pode ser acessada e manipulada através da inserção de agulhas.',
    'easy',
    1.0,
    ARRAY['acupontos', 'conceitos básicos']
  );

  -- Q10 - Fácil - V/F
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, correct_answer, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'A Organização Mundial da Saúde (OMS) reconhece a acupuntura como método terapêutico.',
    'true_false',
    'true',
    'Correto! A OMS reconhece a acupuntura e publicou lista de condições para as quais a acupuntura pode ser eficaz.',
    'easy',
    1.0,
    ARRAY['história', 'reconhecimento']
  );

  -- ============= QUESTÕES MÉDIAS (12) =============

  -- Q11 - Médio - Meridianos
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'Qual meridiano está relacionado ao elemento Madeira?',
    'multiple_choice',
    '[{"text": "Meridiano do Coração", "isCorrect": false}, {"text": "Meridiano do Fígado", "isCorrect": true}, {"text": "Meridiano do Rim", "isCorrect": false}, {"text": "Meridiano do Pulmão", "isCorrect": false}]'::jsonb,
    'O Fígado e a Vesícula Biliar estão associados ao elemento Madeira. O Coração pertence ao Fogo, o Rim à Água e o Pulmão ao Metal.',
    'medium',
    1.0,
    ARRAY['meridianos', 'cinco elementos']
  );

  -- Q12 - Médio - Cinco Elementos
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'Na teoria dos Cinco Elementos, qual elemento "controla" a Madeira?',
    'multiple_choice',
    '[{"text": "Água", "isCorrect": false}, {"text": "Fogo", "isCorrect": false}, {"text": "Metal", "isCorrect": true}, {"text": "Terra", "isCorrect": false}]'::jsonb,
    'No ciclo de Controle (Ke), o Metal controla a Madeira (como um machado corta a árvore). A sequência é: Metal→Madeira→Terra→Água→Fogo→Metal.',
    'medium',
    1.0,
    ARRAY['cinco elementos', 'ciclos']
  );

  -- Q13 - Médio - Yin Yang
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'Quais órgãos são considerados Yin (Zang)?',
    'multiple_choice',
    '[{"text": "Estômago, Intestinos, Bexiga", "isCorrect": false}, {"text": "Coração, Fígado, Rim, Pulmão, Baço", "isCorrect": true}, {"text": "Vesícula Biliar, Triplo Aquecedor", "isCorrect": false}, {"text": "Apenas o Coração e o Rim", "isCorrect": false}]'::jsonb,
    'Os órgãos Zang (Yin) são sólidos e armazenam substâncias: Coração, Fígado, Rim, Pulmão, Baço e Pericárdio. Os Fu (Yang) são ocos e transformam/transportam.',
    'medium',
    1.0,
    ARRAY['yin yang', 'zang fu']
  );

  -- Q14 - Médio - Pontos
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'O ponto Zusanli (E36) está localizado em qual região do corpo?',
    'multiple_choice',
    '[{"text": "Mão", "isCorrect": false}, {"text": "Perna", "isCorrect": true}, {"text": "Costas", "isCorrect": false}, {"text": "Cabeça", "isCorrect": false}]'::jsonb,
    'Zusanli (E36) está localizado na perna, 3 cun abaixo da patela, lateral à tíbia. É um dos pontos mais importantes da acupuntura.',
    'medium',
    1.0,
    ARRAY['pontos', 'localização']
  );

  -- Q15 - Médio - V/F
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, correct_answer, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'O meridiano Du Mai (Vaso Governador) percorre a linha média anterior do corpo.',
    'true_false',
    'false',
    'Falso! O Du Mai (Vaso Governador) percorre a linha média POSTERIOR do corpo (coluna vertebral). O Ren Mai (Vaso Concepção) é que percorre a linha anterior.',
    'medium',
    1.0,
    ARRAY['meridianos extraordinários', 'du mai']
  );

  -- Q16 - Médio - Técnicas
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'O que é "De Qi" na prática da acupuntura?',
    'multiple_choice',
    '[{"text": "Um tipo de agulha especial", "isCorrect": false}, {"text": "A sensação de chegada do Qi ao manipular a agulha", "isCorrect": true}, {"text": "Uma técnica de massagem", "isCorrect": false}, {"text": "Um meridiano extraordinário", "isCorrect": false}]'::jsonb,
    'De Qi é a sensação que o paciente sente quando a agulha atinge o ponto correto e o Qi é mobilizado. Pode ser descrita como peso, dormência, distensão ou formigamento.',
    'medium',
    1.0,
    ARRAY['técnica', 'de qi']
  );

  -- Q17 - Médio - Cinco Elementos
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'No ciclo de Geração (Sheng), qual elemento "gera" a Terra?',
    'multiple_choice',
    '[{"text": "Água", "isCorrect": false}, {"text": "Madeira", "isCorrect": false}, {"text": "Fogo", "isCorrect": true}, {"text": "Metal", "isCorrect": false}]'::jsonb,
    'No ciclo de Geração: Madeira→Fogo→Terra→Metal→Água→Madeira. O Fogo gera a Terra (as cinzas do fogo nutrem a terra).',
    'medium',
    1.0,
    ARRAY['cinco elementos', 'ciclo sheng']
  );

  -- Q18 - Médio - Diagnóstico
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'Qual dos seguintes NÃO é um dos Quatro Métodos de Diagnóstico da MTC?',
    'multiple_choice',
    '[{"text": "Inspeção (Wang)", "isCorrect": false}, {"text": "Auscultação e Olfação (Wen)", "isCorrect": false}, {"text": "Radiografia (Fang)", "isCorrect": true}, {"text": "Palpação (Qie)", "isCorrect": false}]'::jsonb,
    'Os Quatro Métodos são: Inspeção (Wang), Auscultação/Olfação (Wen), Interrogatório (Wen) e Palpação (Qie). Radiografia é método moderno ocidental.',
    'medium',
    1.0,
    ARRAY['diagnóstico', 'quatro métodos']
  );

  -- Q19 - Médio - Meridianos
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'Os meridianos Yin da mão terminam onde?',
    'multiple_choice',
    '[{"text": "Nos pés", "isCorrect": false}, {"text": "Na cabeça", "isCorrect": false}, {"text": "Nos dedos das mãos", "isCorrect": true}, {"text": "No tórax", "isCorrect": false}]'::jsonb,
    'Os 3 meridianos Yin da mão (Pulmão, Coração, Pericárdio) começam no tórax e terminam nos dedos das mãos.',
    'medium',
    1.0,
    ARRAY['meridianos', 'trajeto']
  );

  -- Q20 - Médio - V/F
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, correct_answer, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'O elemento Água está associado à estação do Inverno e ao órgão Rim.',
    'true_false',
    'true',
    'Correto! Na teoria dos Cinco Elementos, a Água corresponde ao Inverno, ao Rim e Bexiga, à cor preta, ao sabor salgado e à emoção medo.',
    'medium',
    1.0,
    ARRAY['cinco elementos', 'correspondências']
  );

  -- Q21 - Médio - Pontos
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'Qual é a unidade de medida usada para localizar os acupontos?',
    'multiple_choice',
    '[{"text": "Centímetros", "isCorrect": false}, {"text": "Cun (polegada chinesa)", "isCorrect": true}, {"text": "Milímetros", "isCorrect": false}, {"text": "Palmos", "isCorrect": false}]'::jsonb,
    'O Cun é a unidade de medida proporcional ao corpo do próprio paciente. 1 cun = largura do polegar ou largura da falange média do dedo médio.',
    'medium',
    1.0,
    ARRAY['localização', 'cun']
  );

  -- Q22 - Médio - Conceitos
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'O que significa "Xue" na Medicina Tradicional Chinesa?',
    'multiple_choice',
    '[{"text": "Energia vital", "isCorrect": false}, {"text": "Sangue", "isCorrect": true}, {"text": "Meridianos", "isCorrect": false}, {"text": "Pontos de acupuntura", "isCorrect": false}]'::jsonb,
    'Xue significa Sangue na MTC. O Sangue (Xue) é produzido pelo Baço e armazenado pelo Fígado, circulando junto com o Qi pelos meridianos.',
    'medium',
    1.0,
    ARRAY['xue', 'substâncias vitais']
  );

  -- ============= QUESTÕES DIFÍCEIS (8) =============

  -- Q23 - Difícil - Meridianos
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'Qual a sequência correta do fluxo de Qi nos meridianos, começando pelo Pulmão?',
    'multiple_choice',
    '[{"text": "Pulmão → Coração → Baço → Rim", "isCorrect": false}, {"text": "Pulmão → Intestino Grosso → Estômago → Baço", "isCorrect": true}, {"text": "Pulmão → Fígado → Vesícula Biliar → Estômago", "isCorrect": false}, {"text": "Pulmão → Bexiga → Rim → Pericárdio", "isCorrect": false}]'::jsonb,
    'A sequência é: Pulmão→Intestino Grosso→Estômago→Baço→Coração→Intestino Delgado→Bexiga→Rim→Pericárdio→Triplo Aquecedor→Vesícula Biliar→Fígado→Pulmão.',
    'hard',
    1.0,
    ARRAY['meridianos', 'ciclo circadiano']
  );

  -- Q24 - Difícil - Pontos
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'Qual ponto é conhecido como o "Mar de Sangue" e é indicado para distúrbios do sangue?',
    'multiple_choice',
    '[{"text": "Hegu (IG4)", "isCorrect": false}, {"text": "Xuehai (BP10)", "isCorrect": true}, {"text": "Zusanli (E36)", "isCorrect": false}, {"text": "Sanyinjiao (BP6)", "isCorrect": false}]'::jsonb,
    'Xuehai (BP10) significa literalmente "Mar de Sangue". Está localizado na coxa e é usado para tratar problemas relacionados ao sangue, como irregularidades menstruais e doenças de pele.',
    'hard',
    1.0,
    ARRAY['pontos', 'indicações']
  );

  -- Q25 - Difícil - Teoria
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'De acordo com a teoria Zang-Fu, qual órgão "governa" o Sangue?',
    'multiple_choice',
    '[{"text": "Rim", "isCorrect": false}, {"text": "Baço", "isCorrect": false}, {"text": "Coração", "isCorrect": true}, {"text": "Pulmão", "isCorrect": false}]'::jsonb,
    'O Coração governa o Sangue e os vasos sanguíneos. O Baço produz o Sangue, o Fígado armazena o Sangue, mas é o Coração que o governa e propele.',
    'hard',
    1.0,
    ARRAY['zang fu', 'coração']
  );

  -- Q26 - Difícil - Meridianos Extraordinários
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'Quantos meridianos extraordinários existem e quais são os dois mais importantes?',
    'multiple_choice',
    '[{"text": "6 meridianos; Chong Mai e Dai Mai", "isCorrect": false}, {"text": "8 meridianos; Du Mai e Ren Mai", "isCorrect": true}, {"text": "4 meridianos; Yang Qiao e Yin Qiao", "isCorrect": false}, {"text": "12 meridianos; Wei Mai e Jiao Mai", "isCorrect": false}]'::jsonb,
    'Existem 8 meridianos extraordinários (Qi Jing Ba Mai). Os dois mais importantes são Du Mai (Vaso Governador) e Ren Mai (Vaso Concepção), que possuem pontos próprios.',
    'hard',
    1.0,
    ARRAY['meridianos extraordinários', 'qi jing ba mai']
  );

  -- Q27 - Difícil - Pontos Especiais
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'O que são pontos Shu-Dorsais (Bei Shu)?',
    'multiple_choice',
    '[{"text": "Pontos localizados nas extremidades dos meridianos", "isCorrect": false}, {"text": "Pontos nas costas que se conectam diretamente com órgãos e vísceras", "isCorrect": true}, {"text": "Pontos de reunião dos meridianos Yang", "isCorrect": false}, {"text": "Pontos usados exclusivamente para moxabustão", "isCorrect": false}]'::jsonb,
    'Os pontos Bei Shu (Shu-Dorsais) estão localizados nas costas, no meridiano da Bexiga, e cada um se conecta diretamente a um órgão/víscera específico. São usados para tonificar e diagnosticar.',
    'hard',
    1.0,
    ARRAY['pontos especiais', 'bei shu']
  );

  -- Q28 - Difícil - Cinco Elementos
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'Se o elemento Madeira está em excesso, qual tratamento seria adequado segundo a teoria dos Cinco Elementos?',
    'multiple_choice',
    '[{"text": "Tonificar a Água (mãe da Madeira)", "isCorrect": false}, {"text": "Tonificar o Metal (controla a Madeira)", "isCorrect": true}, {"text": "Sedar o Fogo (filho da Madeira)", "isCorrect": false}, {"text": "Tonificar a Terra (controlada pela Madeira)", "isCorrect": false}]'::jsonb,
    'Quando um elemento está em excesso, pode-se tonificar o elemento que o controla. O Metal controla a Madeira no ciclo Ke, então tonificar o Metal ajuda a regular o excesso de Madeira.',
    'hard',
    1.0,
    ARRAY['cinco elementos', 'tratamento']
  );

  -- Q29 - Difícil - Substâncias Vitais
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'Quais são as três formas de Qi no corpo humano?',
    'multiple_choice',
    '[{"text": "Qi Original, Qi Nutritivo e Qi Defensivo", "isCorrect": true}, {"text": "Qi do Coração, Qi do Fígado e Qi do Rim", "isCorrect": false}, {"text": "Qi Yin, Qi Yang e Qi Neutro", "isCorrect": false}, {"text": "Qi Superior, Qi Médio e Qi Inferior", "isCorrect": false}]'::jsonb,
    'As três formas principais são: Yuan Qi (Original - do Rim), Ying Qi (Nutritivo - circula nos meridianos) e Wei Qi (Defensivo - protege a superfície do corpo).',
    'hard',
    1.0,
    ARRAY['qi', 'substâncias vitais']
  );

  -- Q30 - Difícil - Diagnóstico
  INSERT INTO exercise_questions (disciplina_id, question_text, question_type, options, explanation, difficulty, points, tags)
  VALUES (
    v_disciplina_id,
    'Na palpação do pulso (Mai), o pulso "escorregadio" (Hua Mai) geralmente indica:',
    'multiple_choice',
    '[{"text": "Deficiência de Yang", "isCorrect": false}, {"text": "Presença de Fleuma ou Umidade, frequentemente gravidez", "isCorrect": true}, {"text": "Estagnação de Sangue", "isCorrect": false}, {"text": "Deficiência de Yin do Rim", "isCorrect": false}]'::jsonb,
    'O pulso escorregadio (Hua Mai) sente-se como pérolas rolando sob os dedos. É encontrado em condições de Umidade, Fleuma, retenção de alimentos e frequentemente em gravidez.',
    'hard',
    1.0,
    ARRAY['diagnóstico', 'pulso']
  );

  RAISE NOTICE 'Inseridas 30 questões de Introdução à Acupuntura com sucesso!';
END $$;

-- Verificar as questões inseridas
SELECT 
  id,
  LEFT(question_text, 60) as questao,
  question_type as tipo,
  difficulty as dificuldade,
  points as pontos
FROM exercise_questions 
WHERE disciplina_id = (SELECT id FROM disciplinas WHERE name ILIKE '%Introdução%Acupuntura%' LIMIT 1)
ORDER BY difficulty, created_at;
