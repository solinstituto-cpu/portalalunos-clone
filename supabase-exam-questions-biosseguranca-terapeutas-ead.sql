-- =============================================================================
-- PROVA (banco de questões): Biossegurança dos terapeutas
-- Disciplina: EAD - Biossegurança dos terapeutas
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
  WHERE lower(trim(name)) = lower(trim('EAD - Biossegurança dos terapeutas'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('EAD - Biossegurança dos terapeutas'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "EAD - Biossegurança dos terapeutas" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Qual é a definição correta de Biossegurança?',
    'De acordo com a RDC nº 50/02, qual o tamanho mínimo permitido para a área de atendimento e uma restrição importante?',
    'Sobre a vacinação do terapeuta, qual é o protocolo correto indicado?',
    'A higienização das mãos tem como objetivo principal:',
    'No processo de higienização, a "Limpeza" é responsável por qual redução da carga microbiológica?',
    'Qual o agente químico e a redução microbiológica esperada no processo de "Desinfecção"?',
    'O processo que garante 100% de redução da carga microbiológica é a:',
    'São exemplos de Equipamentos de Proteção Individual (EPI) citados no material:',
    'Segundo o material, quais itens são classificados como Equipamentos de Proteção Coletiva (EPC)?',
    'Sobre as regras de higiene pessoal do terapeuta, assinale a alternativa correta:',
    'Segundo o material, quais são as limitações do álcool 70% como desinfetante?',
    'Para a esterilização física em autoclave, quais os parâmetros de tempo e temperatura indicados?',
    'Qual o protocolo de desinfecção correto para as Ventosas após o uso?',
    'Materiais de metal, como pinças e aplicadores, devem ser desinfetados com:',
    'Após a utilização de materiais de plástico ou silicone, como cubetas e espátulas, qual é o procedimento recomendado?',
    'Os resíduos do Grupo A (infectantes) são identificados por:',
    'O que caracteriza os resíduos do Grupo D?',
    'Onde devem ser descartados os materiais perfurocortantes (Grupo E)?',
    'Na lavagem das mãos, qual o procedimento correto após ensaboar as palmas?',
    'Qual é a conduta preventiva recomendada pelo material em relação a pacientes com histórico de convulsões?'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Qual é a definição correta de Biossegurança?', ARRAY['É apenas o ato de lavar as mãos antes de tocar o paciente.', 'Conjunto de ações voltadas para a prevenção, minimização ou eliminação de riscos inerentes às atividades voltadas à saúde.', 'Um conjunto de regras exclusivas para médicos e enfermeiros em ambiente hospitalar.', 'Uma norma que define apenas o valor das consultas de naturopatia.']::TEXT[], 1, 'easy'),
  ('De acordo com a RDC nº 50/02, qual o tamanho mínimo permitido para a área de atendimento e uma restrição importante?', ARRAY['Área mínima de 10 m² e permissão para plantas ornamentais.', 'Área mínima de 5 m² e paredes de material poroso para absorver umidade.', 'Área mínima de 7,5 m² e não é permitido o uso de plantas no ambiente.', 'Área mínima de 7,5 m² com obrigatoriedade de carpete no piso.']::TEXT[], 2, 'easy'),
  ('Sobre a vacinação do terapeuta, qual é o protocolo correto indicado?', ARRAY['Hepatite B em 3 doses e Tétano a cada 10 anos.', 'Tétano a cada 5 anos e Hepatite B em dose única.', 'Gripe anualmente e Hepatite B em 2 doses.', 'A vacinação não é necessária para terapeutas holísticos.']::TEXT[], 0, 'easy'),
  ('A higienização das mãos tem como objetivo principal:', ARRAY['Deixar as mãos com perfume agradável para o paciente.', 'Prevenir a transmissão cruzada de microrganismos.', 'Substituir o uso de luvas em todos os procedimentos.', 'Hidratar a pele do terapeuta após o uso de óleos.']::TEXT[], 1, 'easy'),
  ('No processo de higienização, a "Limpeza" é responsável por qual redução da carga microbiológica?', ARRAY['50%', '95%', '80%', '100%']::TEXT[], 2, 'easy'),
  ('Qual o agente químico e a redução microbiológica esperada no processo de "Desinfecção"?', ARRAY['Água e sabão; redução de 80%.', 'Álcool 70% ou Hipoclorito de sódio; redução de 95%.', 'Autoclave; redução de 100%.', 'Detergente enzimático; redução de 99%.']::TEXT[], 1, 'medium'),
  ('O processo que garante 100% de redução da carga microbiológica é a:', ARRAY['Esterilização, geralmente realizada em autoclave.', 'Limpeza com hipoclorito a 1%.', 'Desinfecção com álcool 70%.', 'Lavagem das mãos com sabonete antisséptico.']::TEXT[], 0, 'medium'),
  ('São exemplos de Equipamentos de Proteção Individual (EPI) citados no material:', ARRAY['Lençol de papel para maca e bandeja.', 'Descapack e escada.', 'Luvas, jalecos de manga comprida e sapato fechado.', 'Anéis, pulseiras e relógios.']::TEXT[], 2, 'medium'),
  ('Segundo o material, quais itens são classificados como Equipamentos de Proteção Coletiva (EPC)?', ARRAY['Luvas e máscara.', 'Jaleco e sapato fechado.', 'Álcool 70% e algodão.', 'Descapack, lençol de papel para maca e bandeja para materiais.']::TEXT[], 3, 'medium'),
  ('Sobre as regras de higiene pessoal do terapeuta, assinale a alternativa correta:', ARRAY['É permitido o uso de anéis, desde que sejam pequenos.', 'As unhas podem ser longas se estiverem pintadas.', 'Deve-se retirar adereços, manter unhas curtas e cabelos presos.', 'O cabelo pode ficar solto para passar uma imagem mais natural.']::TEXT[], 2, 'medium'),
  ('Segundo o material, quais são as limitações do álcool 70% como desinfetante?', ARRAY['Alto custo e odor desagradável.', 'Necessita de aquecimento para utilização.', 'Não possui ação antimicrobiana.', 'Não possui ação residual e pode danificar materiais de acrílico e borracha.']::TEXT[], 3, 'hard'),
  ('Para a esterilização física em autoclave, quais os parâmetros de tempo e temperatura indicados?', ARRAY['100°C por 60 minutos.', '150°C por 10 minutos.', '121°C por 15 a 20 minutos sob pressão (1,02 atm).', '121°C por 5 minutos sem pressão.']::TEXT[], 2, 'hard'),
  ('Qual o protocolo de desinfecção correto para as Ventosas após o uso?', ARRAY['Lavar apenas com um pano seco.', 'Lavar com água e sabão e passar álcool 70%.', 'Colocar diretamente na autoclave sem lavar.', 'Lavar com água e sabão e deixar imerso em hipoclorito de sódio a 1% por 30 minutos.']::TEXT[], 3, 'hard'),
  ('Materiais de metal, como pinças e aplicadores, devem ser desinfetados com:', ARRAY['Apenas água corrente.', 'Álcool 70% utilizando algodão ou gaze.', 'Hipoclorito de sódio por 2 horas.', 'Detergente comum e secagem com toalha de pano.']::TEXT[], 1, 'hard'),
  ('Após a utilização de materiais de plástico ou silicone, como cubetas e espátulas, qual é o procedimento recomendado?', ARRAY['Lavar com água e sabão e desinfetar com álcool 70%.', 'Apenas enxaguar em água corrente.', 'Esterilizar obrigatoriamente em autoclave.', 'Limpar apenas com papel descartável.']::TEXT[], 0, 'hard'),
  ('Os resíduos do Grupo A (infectantes) são identificados por:', ARRAY['Sacos pretos ou cinzas sem símbolo.', 'Símbolo de reciclagem com fundo verde.', 'Uma caixa amarela exclusiva para metais.', 'Símbolo de substância infectante, rótulos de fundo branco e contornos pretos.']::TEXT[], 3, 'hard'),
  ('O que caracteriza os resíduos do Grupo D?', ARRAY['Resíduos comuns, incluindo materiais recicláveis e não infectantes.', 'Materiais perfurocortantes infectados.', 'Órgãos e tecidos humanos resultantes de cirurgias.', 'Agulhas e lâminas de bisturi.']::TEXT[], 0, 'hard'),
  ('Onde devem ser descartados os materiais perfurocortantes (Grupo E)?', ARRAY['No saco branco de lixo infectante.', 'No lixo reciclável de cor amarela.', 'No coletor rígido específico (ex.: Descapack).', 'Diretamente no lixo comum orgânico.']::TEXT[], 2, 'hard'),
  ('Na lavagem das mãos, qual o procedimento correto após ensaboar as palmas?', ARRAY['Enxaguar imediatamente.', 'Friccionar o dorso das mãos e os espaços entre os dedos.', 'Secar com a própria roupa.', 'Passar álcool em gel sem retirar o sabão.']::TEXT[], 1, 'hard'),
  ('Qual é a conduta preventiva recomendada pelo material em relação a pacientes com histórico de convulsões?', ARRAY['Evitar qualquer tipo de atendimento terapêutico.', 'Administrar medicamentos preventivos antes da sessão.', 'Solicitar jejum de pelo menos 12 horas antes do tratamento.', 'Questionar previamente sobre o histórico de convulsões e observar rigorosamente o paciente durante o atendimento.']::TEXT[], 3, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (EAD - Biossegurança dos terapeutas).', 20;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Biossegurança%terapeutas%';
