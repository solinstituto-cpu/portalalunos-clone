-- =============================================================================
-- Migração: Massagem com Pedras Quentes & Pindas Chinesas — Massoterapia Integrativa
-- Disciplina: "Massagem com Pedras Quentes & Pindas Chinesas"
-- Curso:    "Massoterapia Integrativa"
-- 40 questões de múltipla escolha (a–d), questões 1–40.
-- Questões 41–80: ver supabase-exam-questions-massagem-pedras-pindas-41-80.sql
-- =============================================================================
-- Como rodar:
--   1) Garanta que a disciplina existe no curso (Gestão → Disciplinas).
--   2) Rode este script no SQL Editor do Supabase.
--   3) Para reimportar do zero, descomente o bloco DELETE abaixo.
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

  -- Reimportação segura: descomente para apagar questões antigas desta disciplina
  -- DELETE FROM public.exam_questions WHERE disciplina_id = v_disc_id;

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  VALUES
  (
    v_disc_id,
    'A Massagem com Pedras Quentes é uma técnica que combina:',
    ARRAY[
      'O uso de agulhas e calor intenso.',
      'O calor suave das pedras aquecidas com manobras tradicionais de massagem.',
      'Apenas óleos essenciais aplicados no corpo.',
      'Exclusivamente pedras frias sobre pontos energéticos.'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'As Pindas Chinesas são:',
    ARRAY[
      'Trouxinhas de tecido contendo ervas aromáticas e especiarias.',
      'Pedras vulcânicas utilizadas na reflexologia.',
      'Instrumentos metálicos aquecidos.',
      'Bastões de bambu usados para percussão.'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'Qual civilização antiga registrou o uso terapêutico de pedras aquecidas durante a Dinastia Shang?',
    ARRAY[
      'Egípcia',
      'Grega',
      'Chinesa',
      'Persa'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'Na Roma Antiga, o mármore frio era utilizado após os banhos quentes para:',
    ARRAY[
      'Aumentar a circulação linfática exclusivamente.',
      'Tratar doenças respiratórias.',
      'Promover aquecimento corporal.',
      'Aliviar dores musculares e favorecer o relaxamento.'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'Segundo o material, quem foi citada como uma das responsáveis pela disseminação da técnica no Brasil?',
    ARRAY[
      'Ala Szerman',
      'Hipócrates',
      'Florence Nightingale',
      'Marie Curie'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'Os monges japoneses e tibetanos utilizavam pedras quentes sobre o abdômen para:',
    ARRAY[
      'Estimular hipertrofia muscular.',
      'Reduzir gases e dores intestinais.',
      'Produzir sudorese intensa.',
      'Melhorar a resistência física.'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'O principal recurso terapêutico compartilhado pelas pedras quentes e pelas pindas chinesas é:',
    ARRAY[
      'Vibração sonora',
      'Frio terapêutico',
      'Eletricidade',
      'Calor'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'O calor aplicado corretamente promove:',
    ARRAY[
      'Vasoconstrição intensa.',
      'Rigidez muscular.',
      'Relaxamento muscular e melhora da circulação.',
      'Diminuição do fluxo sanguíneo.'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'As pindas chinesas unem em um único recurso terapêutico:',
    ARRAY[
      'Frio, pressão e ventosidade.',
      'Calor, aroma, toque e propriedades das plantas.',
      'Pedras vulcânicas e eletroestimulação.',
      'Alongamento e crioterapia.'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'O efeito energético das pedras quentes favorece:',
    ARRAY[
      'Estado de alerta constante.',
      'Agitação emocional.',
      'Sensação de acolhimento e equilíbrio.',
      'Tensão muscular.'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'O sistema responsável pelos movimentos e sustentação corporal é o:',
    ARRAY[
      'Sistema muscular',
      'Sistema respiratório',
      'Sistema digestivo',
      'Sistema endócrino'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'O principal tipo muscular trabalhado na massagem é o:',
    ARRAY[
      'Liso',
      'Cardíaco',
      'Estriado esquelético',
      'Visceral'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'A massagem terapêutica atua principalmente:',
    ARRAY[
      'Apenas na epiderme.',
      'Em músculos tensos e sobrecarregados.',
      'Somente em órgãos internos.',
      'Apenas em articulações.'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'O fenômeno “text neck” está relacionado principalmente à região:',
    ARRAY[
      'Lombar',
      'Cervical',
      'Glútea',
      'Plantar'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'O trapézio se estende:',
    ARRAY[
      'Dos joelhos até os pés.',
      'Da lombar até o abdômen.',
      'Da nuca até os ombros e costas.',
      'Do punho até o cotovelo.'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'A função importante da região dorsal inclui:',
    ARRAY[
      'Sustentação postural.',
      'Produção hormonal.',
      'Digestão alimentar.',
      'Controle renal.'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'A região lombar é frequentemente acometida por dores porque:',
    ARRAY[
      'Não possui musculatura.',
      'Sustenta o tronco e transmite forças corporais.',
      'Não recebe irrigação sanguínea.',
      'É composta apenas por tecido adiposo.'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'Os músculos frequentemente sobrecarregados em pessoas que permanecem muito tempo em pé são:',
    ARRAY[
      'Masseter e temporal',
      'Bíceps e tríceps',
      'Quadríceps e gastrocnêmio',
      'Intercostais e diafragma'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'O sistema circulatório é composto por:',
    ARRAY[
      'Pulmões e traqueia',
      'Ossos e cartilagens',
      'Coração, artérias, veias e capilares',
      'Linfonodos e nervos'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'A massagem favorece o sistema circulatório por meio da:',
    ARRAY[
      'Vasodilatação periférica',
      'Vasoconstrição extrema',
      'Interrupção sanguínea',
      'Redução do oxigênio tecidual'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'O sistema linfático diferencia-se do circulatório porque:',
    ARRAY[
      'Possui coração próprio.',
      'Não possui bomba central.',
      'Transporta apenas oxigênio.',
      'Não participa da eliminação de toxinas.'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'O sistema nervoso divide-se em:',
    ARRAY[
      'Superior e inferior',
      'Digestivo e respiratório',
      'Motor e hormonal',
      'Central e periférico'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'O hormônio relacionado ao estresse que pode ser reduzido pela massagem é:',
    ARRAY[
      'Insulina',
      'Cortisol',
      'Testosterona',
      'Glucagon'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'A ativação do sistema nervoso parassimpático favorece:',
    ARRAY[
      'Estado de luta e fuga',
      'Aumento abrupto da tensão',
      'Repouso e recuperação',
      'Hipervigilância'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'Na prática, reduzir a hipertonia significa:',
    ARRAY[
      'Aumentar a rigidez muscular.',
      'Produzir dor intensa.',
      'Reduzir a flexibilidade.',
      'Diminuir a rigidez dos tecidos.'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'As rochas mais utilizadas por sua retenção térmica são:',
    ARRAY[
      'Rochas sedimentares frágeis',
      'Rochas artificiais plásticas',
      'Rochas magmáticas vulcânicas',
      'Rochas calcárias leves'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'Uma pedra bastante utilizada no Brasil é a:',
    ARRAY[
      'Ágata',
      'Turquesa',
      'Jade',
      'Opala'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'O quartzo é frequentemente utilizado em:',
    ARRAY[
      'Drenagem profunda',
      'Massagem esportiva intensa',
      'Tratamentos ortopédicos',
      'Práticas faciais'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'Durante o preparo do atendimento, é indispensável:',
    ARRAY[
      'Trabalhar sem avaliação inicial.',
      'Ignorar a sensibilidade térmica.',
      'Realizar anamnese completa.',
      'Utilizar calor máximo.'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'A anamnese tem como objetivo principal:',
    ARRAY[
      'Apenas registrar pagamentos.',
      'Garantir segurança e personalizar o atendimento.',
      'Avaliar desempenho esportivo.',
      'Definir somente horários.'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'Durante o aquecimento das pedras, o terapeuta deve:',
    ARRAY[
      'Aplicá-las diretamente sem teste prévio.',
      'Utilizar temperaturas extremas.',
      'Resfriar as pedras rapidamente.',
      'Testar sempre a temperatura antes da aplicação.'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'Qual das situações abaixo representa contraindicação absoluta?',
    ARRAY[
      'Febre',
      'Estresse leve',
      'Cansaço mental',
      'Sedentarismo'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'A sensibilidade térmica deve receber atenção especial principalmente em:',
    ARRAY[
      'Pessoas jovens saudáveis',
      'Atletas de alto rendimento',
      'Pessoas com diabetes e alterações neurológicas',
      'Crianças saudáveis'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'O terapeuta deve manter confidencialidade porque:',
    ARRAY[
      'O sigilo faz parte da ética profissional.',
      'Evita preenchimento da ficha.',
      'Dispensa documentação.',
      'Substitui a anamnese.'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'A preparação adequada do ambiente inclui:',
    ARRAY[
      'Luz intensa e ruídos altos',
      'Ambiente acolhedor e higienizado',
      'Temperatura desconfortável',
      'Interrupções frequentes'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'Entre os materiais necessários estão:',
    ARRAY[
      'Aquecedor térmico e pedras higienizadas',
      'Apenas algodão seco',
      'Equipamentos cirúrgicos',
      'Gelo terapêutico exclusivamente'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'O movimento abdominal deve ser realizado:',
    ARRAY[
      'Em sentido anti-horário',
      'Apenas verticalmente',
      'Em movimentos rápidos',
      'Em sentido horário'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'Na sequência prática dorsal, o atendimento inicia-se pela região:',
    ARRAY[
      'Lombar',
      'Cervical',
      'Cabeça e face',
      'Glútea'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'Ao mudar para decúbito ventral, o terapeuta deve:',
    ARRAY[
      'Ignorar o conforto do cliente',
      'Ajustar toalhas e reorganizar materiais',
      'Aplicar calor imediatamente',
      'Encerrar a sessão'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'As compressões suaves têm como finalidade principal:',
    ARRAY[
      'Produzir dor intensa',
      'Relaxar e preparar os tecidos',
      'Substituir toda a massagem',
      'Estimular inflamação'
    ],
    1,
    'medium'
  );

  RAISE NOTICE 'Inseridas 40 questões na disciplina "Massagem com Pedras Quentes & Pindas Chinesas" (curso Massoterapia Integrativa).';
END $$;

-- Conferência:
-- SELECT COUNT(*) FROM exam_questions
-- WHERE disciplina_id = (
--   SELECT d.id FROM disciplinas d
--   JOIN courses c ON c.id = d.course_id
--   WHERE lower(trim(d.name)) = lower(trim('Massagem com Pedras Quentes & Pindas Chinesas'))
--     AND lower(trim(c.name)) = lower(trim('Massoterapia Integrativa'))
--   LIMIT 1
-- );
