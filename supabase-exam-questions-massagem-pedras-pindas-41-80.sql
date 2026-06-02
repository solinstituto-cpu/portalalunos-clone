-- =============================================================================
-- Migração: Massagem com Pedras Quentes & Pindas Chinesas — questões 41 a 80
-- Disciplina: "Massagem com Pedras Quentes & Pindas Chinesas"
-- Curso:    "Massoterapia Integrativa"
-- 40 questões de múltipla escolha (a–d). Gabarito: A=0, B=1, C=2, D=3
-- =============================================================================
-- Como rodar:
--   1) Garanta que a disciplina existe no curso (Gestão → Disciplinas).
--   2) Rode este script no SQL Editor do Supabase (após o script das questões 1–40).
--   3) Para reimportar só este bloco, descomente o DELETE com filtro por texto abaixo.
-- =============================================================================

DO $$
DECLARE
  v_course_id uuid;
  v_disc_id uuid;
BEGIN
  SELECT id INTO v_course_id
  FROM public.courses
  WHERE lower(trim(name)) = lower(trim('Massoterapia Integrativa'))
  LIMIT 1;

  IF v_course_id IS NULL THEN
    RAISE EXCEPTION 'Curso "Massoterapia Integrativa" não encontrado. Cadastre o curso antes de rodar este script.';
  END IF;

  SELECT id INTO v_disc_id
  FROM public.disciplinas
  WHERE lower(trim(name)) = lower(trim('Massagem com Pedras Quentes & Pindas Chinesas'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disc_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "Massagem com Pedras Quentes & Pindas Chinesas" não encontrada no curso "Massoterapia Integrativa".';
  END IF;

  -- Reimportação: descomente para apagar apenas questões deste lote (41–80)
  -- DELETE FROM public.exam_questions
  -- WHERE disciplina_id = v_disc_id
  --   AND question LIKE '%contraindicação absoluta para a massagem com pedras quentes%';

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  VALUES
  (
    v_disc_id,
    'Qual das opções abaixo representa uma contraindicação absoluta para a massagem com pedras quentes?',
    ARRAY[
      'Tensão muscular',
      'Ansiedade leve',
      'Insônia',
      'Trombose'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'Em clientes com sensibilidade aumentada ao calor, o terapeuta deve:',
    ARRAY[
      'Utilizar temperaturas mais seguras e atenção redobrada',
      'Aumentar rapidamente a temperatura das pedras',
      'Aplicar apenas pressão profunda',
      'Evitar qualquer tipo de toque'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'A avaliação da pele é importante para identificar:',
    ARRAY[
      'Apenas ressecamento cutâneo',
      'Feridas, irritações e infecções',
      'Apenas cicatrizes antigas',
      'Somente oleosidade'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'A gestação exige:',
    ARRAY[
      'Atendimento obrigatório sem adaptações',
      'Exclusivamente pedras frias',
      'Aplicação de calor intenso',
      'Recomendação por escrito do médico obstetra, avaliação cuidadosa e possíveis adaptações'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'A escuta terapêutica deve ser:',
    ARRAY[
      'Distante emocionalmente',
      'Limitada ao preenchimento da ficha',
      'Acolhedora, respeitosa e profissional',
      'Rápida e objetiva apenas'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'A ficha de anamnese também funciona como:',
    ARRAY[
      'Receita médica',
      'Documento de registro profissional',
      'Comprovante bancário',
      'Contrato comercial obrigatório'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'Qual informação abaixo deve constar na ficha de anamnese?',
    ARRAY[
      'Preferência musical apenas',
      'Signo astrológico obrigatoriamente',
      'Nome de familiares distantes',
      'Dados pessoais e contato de emergência'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'A investigação sobre medicamentos é importante porque:',
    ARRAY[
      'Todo medicamento impede a massagem',
      'Apenas antibióticos possuem relevância',
      'Alguns medicamentos podem influenciar a segurança do atendimento',
      'O terapeuta deve suspender os medicamentos do cliente'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'O ambiente terapêutico adequado favorece:',
    ARRAY[
      'Excesso de estímulos sensoriais',
      'Relaxamento e acolhimento',
      'Aumento da ansiedade',
      'Distrações constantes'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'A higienização das pedras deve ocorrer:',
    ARRAY[
      'Apenas quando houver sujeira visível',
      'Somente mensalmente',
      'Apenas antes da primeira utilização',
      'Antes e após os atendimentos'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'O aquecimento gradual das pedras é importante para:',
    ARRAY[
      'Resfriar rapidamente a pele',
      'Evitar desconforto e queimaduras',
      'Diminuir a retenção térmica',
      'Endurecer os tecidos musculares'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'Durante a aplicação das pindas chinesas, os movimentos devem ser:',
    ARRAY[
      'Sempre profundos',
      'Bruscos e rápidos',
      'Ritmados e suaves',
      'Exclusivamente percussivos'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'Qual das regiões abaixo costuma acumular bastante tensão emocional e física?',
    ARRAY[
      'Punhos',
      'Trapézio',
      'Abdome inferior',
      'Tornozelos'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'O calor terapêutico auxilia na musculatura porque:',
    ARRAY[
      'Impede a oxigenação tecidual',
      'Favorece vasodilatação e relaxamento',
      'Provoca rigidez muscular',
      'Bloqueia totalmente a circulação'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'No preparo inicial da sessão, o terapeuta deve:',
    ARRAY[
      'Evitar explicar a técnica ao cliente',
      'Trabalhar sem toalhas ou lençóis',
      'Preparar ambiente e materiais previamente',
      'Aplicar as pedras imediatamente'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'Na sequência prática, os movimentos circulares nas têmporas têm como objetivo principal:',
    ARRAY[
      'Gerar estimulação dolorosa',
      'Ativar hipertonia muscular',
      'Aumentar tensão cervical',
      'Promover relaxamento'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'As compressões palmares nas mãos ajudam a:',
    ARRAY[
      'Limitar a mobilidade articular',
      'Produzir inflamação tecidual',
      'Relaxar e estimular a circulação local',
      'Endurecer a musculatura'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'No abdome, os movimentos devem respeitar:',
    ARRAY[
      'Exclusivamente movimentos verticais',
      'O sentido horário fisiológico',
      'O sentido anti-horário obrigatório',
      'Apenas a direção da circulação venosa'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'No decúbito ventral, o atendimento inicia-se normalmente pelos:',
    ARRAY[
      'Trapézio',
      'Glúteos',
      'Pés',
      'Ombros'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'Os movimentos ritmados com pindas favorecem:',
    ARRAY[
      'Hipertensão arterial',
      'Agitação emocional',
      'Rigidez articular',
      'Relaxamento físico e sensorial'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'A região cervical costuma sofrer tensão devido a:',
    ARRAY[
      'Alimentação leve',
      'Uso excessivo de dispositivos eletrônicos',
      'Sono adequado',
      'Atividade física moderada'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'O conhecimento anatômico permite ao terapeuta:',
    ARRAY[
      'Aplicar pressão igual em todos os clientes',
      'Trabalhar sem avaliação corporal',
      'Ignorar limites articulares',
      'Adaptar intensidade e direção das manobras'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'A principal ação do sistema linfático é:',
    ARRAY[
      'Produzir impulsos nervosos',
      'Realizar digestão',
      'Eliminar toxinas e equilibrar líquidos',
      'Produzir hormônios'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'O sistema nervoso participa da massagem porque:',
    ARRAY[
      'Atua apenas na digestão',
      'Coordena respostas corporais e sensoriais',
      'Não possui relação com o relaxamento',
      'Controla somente os ossos'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'O calor aplicado corretamente aumenta:',
    ARRAY[
      'A tensão muscular',
      'A inflamação aguda',
      'O fluxo sanguíneo local',
      'A rigidez articular'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'Uma das funções do sistema esquelético é:',
    ARRAY[
      'Filtrar toxinas do sangue',
      'Produzir impulsos elétricos',
      'Delimitar suporte e movimento corporal',
      'Controlar emoções'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'A aplicação estática das pedras quentes pode auxiliar:',
    ARRAY[
      'Na produção de febre',
      'No relaxamento muscular profundo',
      'No bloqueio da circulação',
      'Na perda da sensibilidade permanente'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'As ervas presentes nas pindas liberam princípios ativos por meio:',
    ARRAY[
      'Da exposição ao vento',
      'Do aquecimento',
      'Do congelamento das ervas',
      'Da vibração mecânica'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'O aroma das ervas contribui principalmente para:',
    ARRAY[
      'Produção de dor muscular',
      'Rigidez articular',
      'Relaxamento emocional',
      'Aumento do estado de alerta'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'Qual das opções abaixo faz parte da preparação do ambiente terapêutico?',
    ARRAY[
      'Música excessivamente alta',
      'Falta de privacidade',
      'Temperatura agradável',
      'Iluminação desconfortável'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'A massagem pode favorecer o bem-estar geral porque integra:',
    ARRAY[
      'Somente circulação e respiração',
      'Apenas postura corporal',
      'Corpo, mente e energia',
      'Apenas músculos e articulações'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'O uso do calor nas terapias corporais promove:',
    ARRAY[
      'Resfriamento muscular profundo',
      'Bloqueio circulatório',
      'Vasodilatação',
      'Perda permanente da elasticidade'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'A avaliação de sensibilidade térmica é especialmente importante em:',
    ARRAY[
      'Atletas exclusivamente',
      'Pessoas com alterações circulatórias severas',
      'Clientes jovens sem queixas',
      'Pessoas sem qualquer histórico clínico'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'As pedras excessivamente quentes podem causar:',
    ARRAY[
      'Maior retenção térmica segura',
      'Apenas desconforto leve',
      'Relaxamento profundo imediato',
      'Queimaduras'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'O terapeuta deve orientar o cliente sobre a técnica para:',
    ARRAY[
      'Garantir clareza e conforto durante o atendimento',
      'Produzir insegurança',
      'Evitar perguntas durante a sessão',
      'Substituir a anamnese'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'As manobras suaves na região cervical devem respeitar:',
    ARRAY[
      'Exclusivamente o tempo da sessão',
      'A velocidade máxima dos movimentos',
      'A mobilidade e sensibilidade do cliente',
      'Apenas a força do terapeuta'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'Os movimentos lentos com pindas chinesas favorecem:',
    ARRAY[
      'Rigidez muscular',
      'Dor aguda localizada',
      'Agitação do sistema nervoso',
      'Sensação de acolhimento e relaxamento'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'O atendimento terapêutico deve sempre priorizar:',
    ARRAY[
      'Intensidade máxima de pressão',
      'Segurança e individualidade do cliente',
      'Padronização rígida de manobras',
      'Velocidade acima do conforto'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'A associação entre pedras quentes e pindas chinesas pode:',
    ARRAY[
      'Impedir o relaxamento muscular',
      'Reduzir a experiência sensorial',
      'Limitar os efeitos terapêuticos',
      'Ampliar os resultados do atendimento'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'A massagem com pedras quentes e pindas chinesas é considerada uma prática:',
    ARRAY[
      'Restrita ao ambiente hospitalar',
      'Exclusivamente estética',
      'Cirúrgica minimamente invasiva',
      'Integrativa e complementar'
    ],
    3,
    'medium'
  );

  RAISE NOTICE 'Inseridas 40 questões (41–80) na disciplina "Massagem com Pedras Quentes & Pindas Chinesas".';
END $$;

-- Conferência (total esperado após 1–40 + 41–80: 80 questões):
-- SELECT COUNT(*) FROM exam_questions
-- WHERE disciplina_id = (
--   SELECT d.id FROM disciplinas d
--   JOIN courses c ON c.id = d.course_id
--   WHERE lower(trim(d.name)) = lower(trim('Massagem com Pedras Quentes & Pindas Chinesas'))
--     AND lower(trim(c.name)) = lower(trim('Massoterapia Integrativa'))
--   LIMIT 1
-- );
