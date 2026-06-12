-- =============================================================================
-- PROVA (banco de questões): EAD - Acupuntura aplicada a Neurologia
-- Disciplina: EAD - Acupuntura aplicada a Neurologia
-- Curso: Acupuntura na Medicina Tradicional Chinesa
-- Tabela: exam_questions (Gestão → Provas → Banco de Questões)
-- =============================================================================
-- Como rodar:
--   1) Execute no SQL Editor do Supabase.
--   2) correct_answer: índice 0-based (A=0, B=1, C=2, D=3).
--   3) Reexecução: remove as questões desta prova (por enunciado) e reinsere.
--   4) Depois crie a prova por turma em Gestão → Provas.
-- NOTA: Questões 10, 11, 18, 24, 26 e 28 foram inferidas (enunciados ausentes).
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
  WHERE lower(trim(name)) = lower(trim('EAD - Acupuntura aplicada a Neurologia'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('EAD - Acupuntura aplicada a Neurologia'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "EAD - Acupuntura aplicada a Neurologia" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Qual é a função principal dos dendritos no neurônio?',
    'Qual lobo cerebral é responsável pelo processamento da informação visual?',
    'O cerebelo atua principalmente como:',
    'Na Medicina Tradicional Chinesa, o cérebro é considerado:',
    'O AVC isquêmico ocorre principalmente por:',
    'Na MTC, o AVC é conhecido como:',
    'Qual alteração da língua pode ser um sinal prodrômico importante do Golpe de Vento?',
    'Qual é um dos sinais motores clássicos da Doença de Parkinson?',
    'A Doença de Alzheimer caracteriza-se principalmente por:',
    'Na MTC, convulsões e epilepsia estão frequentemente associadas a:',
    'Segundo a MTC, o Shen (Mente) habita principalmente no:',
    'Na visão da MTC, qual hemisfério cerebral está relacionado ao Yin?',
    'Segundo a MTC, os Rins possuem importante relação com o cérebro porque:',
    'A fase flácida do AVC caracteriza-se por:',
    'Qual fator alimentar favorece a formação de Fleuma e Mucosidade?',
    'No padrão "Chama do Fogo do Fígado em Ascendência", o princípio terapêutico é:',
    'Segundo os Oito Princípios, o AVC é predominantemente uma condição:',
    'Segundo a MTC, o Mar da Medula está diretamente relacionado aos:',
    'O termo Agnosia refere-se à:',
    'O sabor amargo possui como principal função:',
    'O ponto VB39 é considerado importante na neurologia por:',
    'No AVC, o ataque aos Zang Fu diferencia-se do ataque aos Jing Luo porque:',
    'Uma língua vermelho-púrpura em pacientes com Golpe de Vento indica principalmente:',
    'No Golpe de Vento por ascensão do Yang do Fígado, o pulso tende a ser:',
    'A principal ação da erva Fu Ling (Poria cocos) é:',
    'Na MTC, a memória e as funções cognitivas dependem fundamentalmente dos:',
    'Na relação Água-Fogo dos Cinco Elementos, a deficiência do Yin do Rim pode levar a:',
    'Na fase espástica do AVC, o princípio terapêutico principal é:',
    'Qual ponto do meridiano do Fígado corresponde ao elemento Filho (Fogo) e pode ser utilizado para sedar excesso?',
    'A principal diferença entre Ascensão do Yang do Fígado e Chama do Fogo do Fígado é que:',
    'No tratamento da Fleuma que obscurece a Mente, um dos principais pontos utilizados é:',
    'Quando o Baço retém Umidade por deficiência, pode ocorrer:',
    'O ponto IG18 é conhecido como:',
    'A combinação clássica conhecida como "Quatro Portais" é formada por:',
    'Segundo a MTC, a Doença de Alzheimer está frequentemente relacionada a:',
    'A erva Ju Hua (Flor do Crisântemo) é utilizada para:',
    'Um cuidado importante com a erva Ban Xia é que ela:',
    'A principal ação da erva Dan Shen é:',
    'A erva Chai Hu é contraindicada quando há grande deficiência de Yin porque:',
    'A erva Zhi Zi é indicada para:'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Qual é a função principal dos dendritos no neurônio?', ARRAY['Transmissão de informações', 'Recepção de informações', 'Isolamento elétrico', 'Fagocitose de resíduos']::TEXT[], 1, 'easy'),
  ('Qual lobo cerebral é responsável pelo processamento da informação visual?', ARRAY['Lobo Temporal', 'Lobo Frontal', 'Lobo Parietal', 'Lobo Occipital']::TEXT[], 3, 'easy'),
  ('O cerebelo atua principalmente como:', ARRAY['Coordenador dos movimentos corporais', 'Centro de produção hormonal', 'Centro respiratório principal', 'Regulador da digestão']::TEXT[], 0, 'easy'),
  ('Na Medicina Tradicional Chinesa, o cérebro é considerado:', ARRAY['Um órgão Zang', 'Uma víscera Fu', 'Uma Víscera Extraordinária', 'Um meridiano curioso']::TEXT[], 2, 'easy'),
  ('O AVC isquêmico ocorre principalmente por:', ARRAY['Oclusão de um vaso sanguíneo cerebral', 'Ruptura de um vaso sanguíneo cerebral', 'Infecção do sistema nervoso central', 'Degeneração neuronal espontânea']::TEXT[], 0, 'easy'),
  ('Na MTC, o AVC é conhecido como:', ARRAY['Ataque de Frio', 'Síndrome de Fleuma', 'Ascensão do Yang do Pulmão', 'Golpe de Vento (Zhong Feng)']::TEXT[], 3, 'easy'),
  ('Qual alteração da língua pode ser um sinal prodrômico importante do Golpe de Vento?', ARRAY['Língua fina e seca', 'Língua rígida', 'Língua muito pálida', 'Língua com fissura central']::TEXT[], 1, 'easy'),
  ('Qual é um dos sinais motores clássicos da Doença de Parkinson?', ARRAY['Convulsões frequentes', 'Perda auditiva', 'Tremor de repouso', 'Atrofia muscular aguda']::TEXT[], 2, 'easy'),
  ('A Doença de Alzheimer caracteriza-se principalmente por:', ARRAY['Perda progressiva das funções cognitivas e da memória', 'Paralisia flácida dos membros inferiores', 'Alterações visuais exclusivas', 'Perda da sensibilidade tátil']::TEXT[], 0, 'easy'),
  ('Na MTC, convulsões e epilepsia estão frequentemente associadas a:', ARRAY['Deficiência exclusiva de Yang do Rim', 'Excesso de Calor no Estômago', 'Deficiência de Qi do Pulmão', 'Vento interno e Fleuma obscurecendo a Mente']::TEXT[], 3, 'easy'),
  ('Segundo a MTC, o Shen (Mente) habita principalmente no:', ARRAY['Pulmão', 'Coração', 'Rim', 'Fígado']::TEXT[], 1, 'easy'),
  ('Na visão da MTC, qual hemisfério cerebral está relacionado ao Yin?', ARRAY['Direito', 'Esquerdo', 'Ambos igualmente', 'Nenhum dos dois']::TEXT[], 0, 'easy'),
  ('Segundo a MTC, os Rins possuem importante relação com o cérebro porque:', ARRAY['Produzem neurotransmissores', 'Controlam diretamente os hemisférios cerebrais', 'Originam o Mar da Medula', 'Produzem o líquido cefalorraquidiano']::TEXT[], 2, 'easy'),
  ('A fase flácida do AVC caracteriza-se por:', ARRAY['Hipertonia e hiperreflexia', 'Hipotonia e reflexos diminuídos', 'Rigidez muscular intensa', 'Tremores constantes']::TEXT[], 1, 'easy'),
  ('Qual fator alimentar favorece a formação de Fleuma e Mucosidade?', ARRAY['Consumo excessivo de frutas', 'Dieta rica em proteínas magras', 'Ingestão abundante de água', 'Excesso de doces, gorduras e laticínios']::TEXT[], 3, 'easy'),
  ('No padrão "Chama do Fogo do Fígado em Ascendência", o princípio terapêutico é:', ARRAY['Nutrir o Sangue', 'Tonificar o Rim', 'Sedar o Fígado e eliminar o Fogo', 'Aquecer o Yang']::TEXT[], 2, 'medium'),
  ('Segundo os Oito Princípios, o AVC é predominantemente uma condição:', ARRAY['Interna e de Calor', 'Externa e Fria', 'Externa e de Umidade', 'Interna e de Frio']::TEXT[], 0, 'medium'),
  ('Segundo a MTC, o Mar da Medula está diretamente relacionado aos:', ARRAY['Pulmão', 'Fígado', 'Baço', 'Rins']::TEXT[], 3, 'medium'),
  ('O termo Agnosia refere-se à:', ARRAY['Incapacidade de falar', 'Perda da capacidade de reconhecer objetos', 'Incapacidade de escrever', 'Perda do equilíbrio']::TEXT[], 1, 'medium'),
  ('O sabor amargo possui como principal função:', ARRAY['Produzir líquidos orgânicos', 'Tonificar o Yang', 'Reduzir calor e drenar fluidos', 'Estimular a Fleuma']::TEXT[], 2, 'medium'),
  ('O ponto VB39 é considerado importante na neurologia por:', ARRAY['Ser o ponto Fonte da Vesícula Biliar', 'Tonificar diretamente o Qi do Pulmão', 'Ser o ponto Luo da Vesícula Biliar', 'Favorecer a renovação e regulação do LCR (Mar da Medula)']::TEXT[], 3, 'medium'),
  ('No AVC, o ataque aos Zang Fu diferencia-se do ataque aos Jing Luo porque:', ARRAY['Os Zang Fu são mais graves e podem comprometer a consciência', 'Os Jing Luo causam mais alterações de consciência', 'Os Jing Luo provocam coma profundo', 'Os Zang Fu afetam apenas a musculatura facial']::TEXT[], 0, 'medium'),
  ('Uma língua vermelho-púrpura em pacientes com Golpe de Vento indica principalmente:', ARRAY['Deficiência de Sangue', 'Frio Interno', 'Estase de Sangue associada a Calor/Fogo', 'Deficiência de Yang']::TEXT[], 2, 'medium'),
  ('No Golpe de Vento por ascensão do Yang do Fígado, o pulso tende a ser:', ARRAY['Fino e fraco', 'Em corda ou longo-teso', 'Lento e profundo', 'Deslizante e lento']::TEXT[], 1, 'medium'),
  ('A principal ação da erva Fu Ling (Poria cocos) é:', ARRAY['Promover a diurese e fortalecer o Baço', 'Aquecer o Yang do Rim', 'Revigorar o Sangue', 'Eliminar Vento-Calor']::TEXT[], 0, 'medium'),
  ('Na MTC, a memória e as funções cognitivas dependem fundamentalmente dos:', ARRAY['Pulmão e Baço', 'Fígado e Coração', 'Estômago e Intestinos', 'Rins e do Mar da Medula']::TEXT[], 3, 'medium'),
  ('Na relação Água-Fogo dos Cinco Elementos, a deficiência do Yin do Rim pode levar a:', ARRAY['Deficiência do Yang do Pulmão', 'Aumento do Calor Vazio do Coração', 'Excesso de Frio no Coração', 'Deficiência de Qi do Estômago']::TEXT[], 1, 'medium'),
  ('Na fase espástica do AVC, o princípio terapêutico principal é:', ARRAY['Apenas tonificar o Yang do Rim', 'Nutrir exclusivamente o Sangue', 'Sedar o Vento, eliminar a Fleuma e regular o Qi e Sangue', 'Aquecer o Estômago e o Baço']::TEXT[], 2, 'medium'),
  ('Qual ponto do meridiano do Fígado corresponde ao elemento Filho (Fogo) e pode ser utilizado para sedar excesso?', ARRAY['F2 (Xingjian)', 'F3 (Taichong)', 'F8 (Ququan)', 'F13 (Zhangmen)']::TEXT[], 0, 'hard'),
  ('A principal diferença entre Ascensão do Yang do Fígado e Chama do Fogo do Fígado é que:', ARRAY['Ambos representam exatamente o mesmo padrão', 'A Ascensão do Yang do Fígado é sempre causada por Frio', 'O Fogo do Fígado é um padrão de deficiência', 'A Chama do Fogo do Fígado é um padrão de excesso pleno que consome fluidos']::TEXT[], 3, 'hard'),
  ('No tratamento da Fleuma que obscurece a Mente, um dos principais pontos utilizados é:', ARRAY['R3 (Taixi)', 'PC5 (Jianshi)', 'E25 (Tianshu)', 'B13 (Feishu)']::TEXT[], 1, 'hard'),
  ('Quando o Baço retém Umidade por deficiência, pode ocorrer:', ARRAY['Deficiência do Jing Ancestral', 'Excesso de Sangue no Fígado', 'Transformação da Umidade em Fleuma', 'Deficiência de Wei Qi']::TEXT[], 2, 'hard'),
  ('O ponto IG18 é conhecido como:', ARRAY['Janela do Vento', 'Mar da Energia', 'Ponto Hui do Sangue', 'Ponto de Alarme do Pulmão']::TEXT[], 0, 'hard'),
  ('A combinação clássica conhecida como "Quatro Portais" é formada por:', ARRAY['E36 e BP6', 'VG20 e Yintang', 'PC6 e C7', 'IG4 e F3']::TEXT[], 3, 'hard'),
  ('Segundo a MTC, a Doença de Alzheimer está frequentemente relacionada a:', ARRAY['Excesso de Sangue do Fígado', 'Déficit do Yang da cabeça e excesso de Fleuma', 'Deficiência exclusiva do Pulmão', 'Invasão de Vento-Frio']::TEXT[], 1, 'hard'),
  ('A erva Ju Hua (Flor do Crisântemo) é utilizada para:', ARRAY['Aquecer o Yang do Rim', 'Tonificar o Qi do Baço', 'Extinguir o Vento e acalmar o Yang do Fígado', 'Eliminar Umidade-Frio']::TEXT[], 2, 'hard'),
  ('Um cuidado importante com a erva Ban Xia é que ela:', ARRAY['Deve ser utilizada processada devido à toxicidade da forma crua', 'Não possui toxicidade conhecida', 'Deve ser utilizada apenas in natura', 'É exclusiva para uso externo']::TEXT[], 0, 'hard'),
  ('A principal ação da erva Dan Shen é:', ARRAY['Aquecer o Yang do Rim', 'Tonificar o Qi do Pulmão', 'Eliminar Fleuma-Frio', 'Revigorar a circulação do Sangue, resfriar o Sangue e acalmar o Shen']::TEXT[], 3, 'hard'),
  ('A erva Chai Hu é contraindicada quando há grande deficiência de Yin porque:', ARRAY['É excessivamente tonificante', 'É excessivamente dispersante', 'Produz Fleuma', 'Bloqueia a circulação de Qi']::TEXT[], 1, 'hard'),
  ('A erva Zhi Zi é indicada para:', ARRAY['Aquecer o Aquecedor Médio', 'Nutrir o Jing do Rim', 'Eliminar o Calor e o Fogo do Coração', 'Tonificar o Yang do Baço']::TEXT[], 2, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (EAD - Acupuntura aplicada a Neurologia).', 40;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Neurologia%';
