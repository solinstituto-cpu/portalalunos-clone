-- =============================================================================
-- Prova: Massagem Desportiva (94 questoes, multipla escolha A-D)
-- Disciplina alvo: "Massagem Desportiva"
-- Execute no SQL Editor do Supabase (apos existir tabela exam_questions).
--
-- Numeracao original do material: faltam itens 9, 15, 16, 19, 26 e 42.
-- correct_answer: indice 0-based (A=0, B=1, C=2, D=3).
-- Idempotencia: remove todas as questoes desta disciplina antes de inserir (reexecucao segura).
-- =============================================================================

INSERT INTO disciplinas (name, description, status)
SELECT
  'Massagem Desportiva',
  'Massagem desportiva: preparacao, manutencao e recuperacao musculoesqueletica.',
  'ativa'
WHERE NOT EXISTS (
  SELECT 1 FROM disciplinas WHERE name = 'Massagem Desportiva'
);

DELETE FROM exam_questions
WHERE disciplina_id = (SELECT id FROM disciplinas WHERE name = 'Massagem Desportiva' LIMIT 1);

INSERT INTO exam_questions (disciplina_id, question, options, correct_answer, difficulty)
SELECT d.id, q.question, q.options, q.correct_answer, q.difficulty
FROM (
  SELECT id FROM disciplinas WHERE name = 'Massagem Desportiva' LIMIT 1
) d
CROSS JOIN (VALUES
  ('Qual é a principal finalidade da massagem desportiva em indivíduos fisicamente ativos?', ARRAY['Tratar doenças infecciosas', 'Atuar na preparação, manutenção e recuperação do sistema musculoesquelético', 'Substituir o treinamento físico', 'Proporcionar apenas relaxamento profundo']::TEXT[], 1, 'medium'),
  ('Quem foi o precursor da massagem sueca, que influenciou as técnicas modernas de massagem?', ARRAY['Hipócrates', 'Aristóteles', 'Pehr Henrik Ling', 'Jack Meagher']::TEXT[], 2, 'medium'),
  ('A massagem desportiva promove no sistema circulatório:', ARRAY['Redução da oxigenação celular', 'Estagnação metabólica', 'Redução da circulação sanguínea', 'Aumento do fluxo sanguíneo local e auxílio no retorno venoso']::TEXT[], 3, 'medium'),
  ('Durante o exercício físico ocorre produção de metabólitos como:', ARRAY['Lactato', 'Melatonina', 'Colágeno', 'Insulina']::TEXT[], 0, 'medium'),
  ('A massagem aplicada antes da atividade física possui objetivo de:', ARRAY['Imobilizar articulações', 'Induzir sono profundo', 'Preparar músculos e circulação para o exercício', 'Reduzir totalmente o tônus muscular']::TEXT[], 2, 'medium'),
  ('É considerada contraindicação absoluta para massagem desportiva:', ARRAY['Rigidez pós-treino', 'Pequenas tensões musculares', 'Cansaço muscular leve', 'Neoplasias malignas']::TEXT[], 3, 'medium'),
  ('Por que o cálculo renal contraindica massagem intensa na região lombar?', ARRAY['Porque pode deslocar cálculos e agravar o quadro', 'Porque altera a temperatura corporal', 'Porque reduz a circulação', 'Porque diminui a elasticidade muscular']::TEXT[], 0, 'medium'),
  ('Ao identificar condição fora do seu escopo profissional, o terapeuta deve:', ARRAY['Ignorar a condição', 'Encaminhar ao médico ou fisioterapeuta', 'Realizar atendimento sem avaliação complementar', 'Intensificar as manobras']::TEXT[], 1, 'medium'),
  ('O deslizamento superficial é utilizado principalmente para:', ARRAY['Produzir dor terapêutica', 'Quebrar aderências profundas', 'Aquecer tecidos e distribuir óleo ou creme', 'Substituir alongamentos']::TEXT[], 2, 'medium'),
  ('Na fricção, o profissional:', ARRAY['Mobiliza o tecido subcutâneo sem escorregar sobre a pele', 'Trabalha apenas estruturas ósseas', 'Utiliza apenas antebraços', 'Desliza superficialmente sobre a pele']::TEXT[], 0, 'medium'),
  ('A fricção cruzada é indicada principalmente para:', ARRAY['Hipertensão', 'Relaxamento mental', 'Insônia', 'Tendinopatias e aderências']::TEXT[], 3, 'medium'),
  ('A manobra que realiza compressão, elevação e torção do músculo é chamada de:', ARRAY['Vibração', 'Mobilização', 'Amassamento', 'Tapotagem']::TEXT[], 2, 'medium'),
  ('O amassamento auxilia:', ARRAY['Na remoção de resíduos metabólicos', 'Na diminuição da elasticidade', 'Na redução do fluxo sanguíneo', 'Na formação de aderências']::TEXT[], 0, 'medium'),
  ('As manobras de alargamento têm como objetivo:', ARRAY['Gerar inflamação local', 'Produzir microlesões', 'Reduzir circulação', 'Aumentar comprimento funcional muscular']::TEXT[], 3, 'medium'),
  ('Pontos gatilho são:', ARRAY['Nódulos hiperirritáveis em bandas musculares tensas', 'Regiões de ausência de sensibilidade', 'Áreas ósseas dolorosas', 'Cicatrizes superficiais']::TEXT[], 0, 'medium'),
  ('Na mobilização passiva, o movimento é realizado:', ARRAY['Apenas pelo cliente', 'Pelo terapeuta e cliente simultaneamente', 'Apenas pelo terapeuta', 'Pelo cliente com aparelhos']::TEXT[], 2, 'medium'),
  ('O alongamento passivo no pós-evento auxilia:', ARRAY['Na perda de mobilidade', 'Na substituição da hidratação', 'Na rigidez muscular', 'Na recuperação do comprimento muscular']::TEXT[], 3, 'medium'),
  ('O músculo responsável pelo movimento principal é chamado de:', ARRAY['Agonista', 'Antagonista', 'Estabilizador', 'Sinergista secundário']::TEXT[], 0, 'medium'),
  ('Na flexão do cotovelo, o antagonista do bíceps braquial é:', ARRAY['Braquiorradial', 'Deltoide', 'Peitoral maior', 'Tríceps braquial']::TEXT[], 3, 'medium'),
  ('As fibras superiores do trapézio realizam:', ARRAY['Flexão do quadril', 'Depressão escapular', 'Elevação e rotação da escápula', 'Extensão do punho']::TEXT[], 2, 'medium'),
  ('A estabilidade glenoumeral depende principalmente do:', ARRAY['Manguito rotador', 'Abdome', 'Gastrocnêmio', 'Quadríceps']::TEXT[], 0, 'medium'),
  ('O latíssimo do dorso participa de:', ARRAY['Dorsiflexão do pé', 'Flexão cervical', 'Abdução do quadril', 'Extensão, adução e rotação interna do braço']::TEXT[], 3, 'medium'),
  ('O quadrado lombar atua principalmente na:', ARRAY['Flexão lateral do tronco', 'Extensão do cotovelo', 'Rotação do ombro', 'Flexão plantar']::TEXT[], 0, 'medium'),
  ('O músculo responsável pela estabilização profunda abdominal é:', ARRAY['Deltoide', 'Peitoral maior', 'Transverso abdominal', 'Bíceps femoral']::TEXT[], 2, 'medium'),
  ('O glúteo médio atua principalmente na:', ARRAY['Flexão cervical', 'Extensão do cotovelo', 'Flexão do joelho', 'Estabilização pélvica']::TEXT[], 3, 'medium'),
  ('O único músculo biarticular do quadríceps é:', ARRAY['Vasto lateral', 'Reto femoral', 'Vasto intermédio', 'Vasto medial']::TEXT[], 1, 'medium'),
  ('Os isquiotibiais realizam:', ARRAY['Rotação cervical', 'Extensão do joelho', 'Flexão do joelho e extensão do quadril', 'Abdução do ombro']::TEXT[], 2, 'medium'),
  ('O tríceps sural é formado por:', ARRAY['Gastrocnêmio e sóleo', 'Quadríceps e sartório', 'Tibial anterior e fibulares', 'Bíceps e tríceps']::TEXT[], 0, 'medium'),
  ('O músculo responsável pela dorsiflexão do pé é:', ARRAY['Adutor magno', 'Glúteo máximo', 'Sóleo', 'Tibial anterior']::TEXT[], 3, 'medium'),
  ('A fáscia é:', ARRAY['Uma manobra de percussão', 'Um tecido conjuntivo que envolve músculos e órgãos', 'Uma articulação', 'Um tecido ósseo']::TEXT[], 1, 'medium'),
  ('Variações de temperatura tecidual podem indicar:', ARRAY['Relaxamento mental', 'Apenas biotipo corporal', 'Inflamação ativa ou hipoperfusão', 'Sono']::TEXT[], 2, 'medium'),
  ('A anamnese deve ser realizada antes da massagem para:', ARRAY['Identificar riscos e contraindicações', 'Relaxar o cliente', 'Organizar toalhas', 'Aquecer os cremes']::TEXT[], 0, 'medium'),
  ('Na anamnese, o histórico de lesões auxilia na identificação de:', ARRAY['Tipo sanguíneo', 'Temperatura corporal', 'Preferências alimentares', 'Sobrecargas e limitações funcionais']::TEXT[], 3, 'medium'),
  ('A avaliação visual permite identificar:', ARRAY['Taxa hormonal', 'Assimetrias e compensações posturais', 'Pressão intracraniana', 'Glicemia']::TEXT[], 1, 'medium'),
  ('Na palpação, o terapeuta pode identificar:', ARRAY['Capacidade pulmonar', 'Tipo sanguíneo', 'Temperatura tecidual e aderências', 'Doenças infecciosas específicas']::TEXT[], 2, 'medium'),
  ('O ambiente terapêutico ideal deve ser:', ARRAY['Organizado, confortável e tranquilo', 'Sem privacidade', 'Excessivamente iluminado', 'Frio e barulhento']::TEXT[], 0, 'medium'),
  ('Durante a sessão, o cliente deve ser orientado a:', ARRAY['Falar constantemente', 'Respirar rapidamente', 'Prender a respiração', 'Manter respiração lenta e consciente']::TEXT[], 3, 'medium'),
  ('No abdome, os movimentos em espiral devem seguir:', ARRAY['Movimento vertical', 'Movimento diagonal', 'Sentido horário', 'Sentido anti-horário']::TEXT[], 2, 'medium'),
  ('Em decúbito ventral, a sequência inicia-se:', ARRAY['Pela lombar', 'Pelos pés', 'Pela cabeça', 'Pelo abdome']::TEXT[], 1, 'medium'),
  ('Na região lombar deve-se evitar:', ARRAY['Pressão direta sobre processos espinhosos', 'Uso de creme', 'Deslizamentos suaves', 'Movimentos lentos']::TEXT[], 0, 'medium'),
  ('A manobra de finalização indicada para integração e relaxamento é:', ARRAY['Compressão intensa cervical', 'Tapotagem vigorosa', 'Fricção profunda estimulante', 'Deslizamento suave em todo corpo']::TEXT[], 3, 'medium'),
  ('Após a sessão, recomenda-se:', ARRAY['Restrição hídrica', 'Exercício máximo imediato', 'Hidratação adequada e repouso relativo', 'Treino intenso imediato']::TEXT[], 2, 'medium'),
  ('Os alongamentos complementares devem ser realizados de forma:', ARRAY['Dolorosa', 'Lenta, estável e progressiva', 'Brusca e rápida', 'Aleatória']::TEXT[], 1, 'medium'),
  ('Óleos com arnica ou aloe vera são utilizados por:', ARRAY['Auxiliarem na recuperação tecidual', 'Baixo custo', 'Colorirem a pele', 'Apenas aroma agradável']::TEXT[], 0, 'medium'),
  ('Jack Meagher ficou conhecido por:', ARRAY['Inventar a drenagem linfática', 'Criar a acupuntura', 'Desenvolver a hidroterapia', 'Estruturar a massagem esportiva contemporânea']::TEXT[], 3, 'medium'),
  ('Além do relaxamento muscular, a massagem desportiva pode contribuir para:', ARRAY['Bloqueio completo da atividade muscular', 'Redução da circulação sanguínea', 'Melhora da recuperação e sensação de bem-estar', 'Substituição do treinamento físico']::TEXT[], 2, 'medium'),
  ('Após atividades físicas intensas, a massagem desportiva auxilia principalmente na:', ARRAY['Recuperação muscular e redução da fadiga', 'Diminuição da circulação local', 'Rigidez óssea permanente', 'Perda da mobilidade articular']::TEXT[], 0, 'medium'),
  ('Na aplicação da massagem desportiva antes da atividade física, o principal objetivo é:', ARRAY['Reduzir totalmente o tônus muscular', 'Preparar músculos e circulação para o exercício', 'Imobilizar articulações', 'Promover sono profundo']::TEXT[], 1, 'medium'),
  ('A hemofilia exige cuidados especiais devido:', ARRAY['À redução da elasticidade', 'À fadiga respiratória', 'Ao risco de hipotermia', 'Ao risco aumentado de hematomas']::TEXT[], 3, 'medium'),
  ('Os exteroceptores são responsáveis por perceber:', ARRAY['Frequência cardíaca', 'Glicemia sanguínea', 'Toque e pressão na pele', 'Movimento articular']::TEXT[], 2, 'medium'),
  ('Os proprioceptores informam ao sistema nervoso:', ARRAY['Posição e movimento corporal', 'Frequência respiratória', 'Pressão arterial', 'Temperatura externa']::TEXT[], 0, 'medium'),
  ('Os interoceptores estão relacionados:', ARRAY['À visão', 'Às respostas viscerais e autonômicas', 'À audição', 'À percepção cutânea superficial']::TEXT[], 1, 'medium'),
  ('A massagem desportiva possui caráter:', ARRAY['Apenas estético', 'Exclusivamente relaxante', 'Somente preventivo', 'Funcional e terapêutico']::TEXT[], 3, 'medium'),
  ('O aumento da circulação promovido pela massagem favorece:', ARRAY['Oxigenação celular', 'Rigidez muscular', 'Diminuição do metabolismo', 'Acúmulo de resíduos metabólicos']::TEXT[], 0, 'medium'),
  ('A vibração consiste em:', ARRAY['Alongamentos passivos', 'Compressões estáticas profundas', 'Movimentos rápidos e oscilatórios', 'Movimentos bruscos e aleatórios']::TEXT[], 2, 'medium'),
  ('As sacudidas auxiliam:', ARRAY['No bloqueio articular', 'Na redução da tensão residual', 'Na rigidez muscular', 'Na diminuição da circulação']::TEXT[], 1, 'medium'),
  ('As manobras de tapotagem possuem efeito predominantemente:', ARRAY['Hipnótico', 'Sedativo profundo', 'Anestésico', 'Estimulante']::TEXT[], 3, 'medium'),
  ('A compressão muscular auxilia:', ARRAY['Na circulação local', 'Na perda de flexibilidade', 'Na redução da oxigenação', 'Na rigidez fascial']::TEXT[], 0, 'medium'),
  ('A avaliação palpatória permite identificar:', ARRAY['Frequência cardíaca máxima', 'Doenças infecciosas', 'Contraturas e pontos gatilho', 'Taxa hormonal']::TEXT[], 2, 'medium'),
  ('Na prática desportiva, pequenas alterações musculares podem:', ARRAY['Não gerar consequências', 'Evoluir para lesões importantes', 'Melhorar a performance espontaneamente', 'Diminuir a circulação cerebral']::TEXT[], 1, 'medium'),
  ('A observação postural faz parte:', ARRAY['Apenas da avaliação médica', 'Exclusivamente da fisioterapia', 'Apenas do treinamento esportivo', 'Da avaliação visual em massagem']::TEXT[], 3, 'medium'),
  ('A intensidade das manobras deve considerar:', ARRAY['Sensibilidade e necessidade do cliente', 'Tipo de música ambiente', 'Cor da pele', 'Apenas idade do terapeuta']::TEXT[], 0, 'medium'),
  ('Movimentos lentos tendem a produzir:', ARRAY['Estímulo excessivo', 'Espasmos', 'Relaxamento muscular', 'Aumento de dor']::TEXT[], 2, 'medium'),
  ('Movimentos rápidos tendem a:', ARRAY['Induzir sono', 'Estimular o sistema neuromuscular', 'Reduzir circulação', 'Bloquear articulações']::TEXT[], 1, 'medium'),
  ('O deslizamento profundo atua principalmente:', ARRAY['Nas articulações exclusivamente', 'Nos ossos', 'Na pele superficial apenas', 'Na musculatura e circulação']::TEXT[], 3, 'medium'),
  ('A fricção circular é realizada:', ARRAY['Com movimentos rotatórios dos dedos ou polegares', 'Com socos leves', 'Com vibração contínua', 'Apenas com cotovelos']::TEXT[], 0, 'medium'),
  ('O objetivo da fricção cruzada é:', ARRAY['Sedação nervosa', 'Redução da temperatura corporal', 'Reorganização das fibras teciduais', 'Relaxamento superficial']::TEXT[], 2, 'medium'),
  ('A massagem desportiva auxilia na prevenção de lesões porque:', ARRAY['Aumenta inflamações locais', 'Reduz tensões e melhora recuperação muscular', 'Impede totalmente fadiga', 'Substitui exercícios físicos']::TEXT[], 1, 'medium'),
  ('A região cervical frequentemente apresenta:', ARRAY['Redução de mobilidade óssea', 'Ausência de tensão muscular', 'Baixa sensibilidade', 'Contraturas e pontos gatilho']::TEXT[], 3, 'medium'),
  ('O manguito rotador é composto por músculos responsáveis por:', ARRAY['Estabilidade do ombro', 'Flexão plantar', 'Extensão do joelho', 'Estabilidade do quadril']::TEXT[], 0, 'medium'),
  ('O deltoide participa principalmente da:', ARRAY['Flexão do joelho', 'Dorsiflexão do pé', 'Abdução do braço', 'Rotação cervical']::TEXT[], 2, 'medium'),
  ('O glúteo máximo atua principalmente na:', ARRAY['Flexão do quadril', 'Extensão do quadril', 'Flexão do cotovelo', 'Rotação cervical']::TEXT[], 1, 'medium'),
  ('O sóleo possui função importante relacionada à:', ARRAY['Sustentação postural', 'Flexão do punho', 'Extensão cervical', 'Adução do ombro']::TEXT[], 0, 'medium'),
  ('A panturrilha participa diretamente de:', ARRAY['Mastigação', 'Respiração pulmonar', 'Movimentos oculares', 'Propulsão na corrida e caminhada']::TEXT[], 3, 'medium'),
  ('Na sequência prática em decúbito ventral, o terapeuta inicia:', ARRAY['Pela lombar', 'Pela cabeça', 'Pelos pés', 'Pelo tórax']::TEXT[], 2, 'medium'),
  ('Ao massagear a lombar, deve-se evitar:', ARRAY['Uso de óleo', 'Pressão excessiva sobre a coluna', 'Movimentos lentos', 'Alongamentos suaves']::TEXT[], 1, 'medium'),
  ('O effleurage suave no final da sessão promove:', ARRAY['Integração e relaxamento', 'Estímulo intenso', 'Rigidez muscular', 'Hipersensibilidade']::TEXT[], 0, 'medium'),
  ('Após a massagem, recomenda-se:', ARRAY['Exercício intenso imediato', 'Restrição alimentar severa', 'Privação de sono', 'Hidratação adequada']::TEXT[], 3, 'medium'),
  ('Reconhecer os limites profissionais faz parte da:', ARRAY['Nutrição esportiva', 'Avaliação física competitiva', 'Ética profissional', 'Estética corporal']::TEXT[], 2, 'medium'),
  ('O deslizamento compressivo auxilia na remoção de:', ARRAY['Água intracelular', 'Metabólitos acumulados', 'Colágeno muscular', 'Vitaminas']::TEXT[], 1, 'medium'),
  ('Dor referida significa:', ARRAY['Dor percebida distante do ponto de origem', 'Dor psicológica', 'Dor óssea exclusiva', 'Dor imaginária']::TEXT[], 0, 'medium'),
  ('Os óleos com arnica e aloe vera são valorizados por:', ARRAY['Apenas perfume agradável', 'Baixo custo', 'Alta viscosidade', 'Propriedades regeneradoras']::TEXT[], 3, 'medium'),
  ('A vibração suave ao final da sessão favorece:', ARRAY['Rigidez articular', 'Inflamação muscular', 'Relaxamento neuromuscular', 'Diminuição da circulação']::TEXT[], 2, 'medium'),
  ('A tapotagem "Hacking" utiliza:', ARRAY['Pontas dos dedos', 'Borda ulnar das mãos', 'Punhos cerrados', 'Palmas em concha']::TEXT[], 1, 'medium'),
  ('O quadrado lombar auxilia na:', ARRAY['Flexão lateral do tronco', 'Flexão plantar', 'Rotação do ombro', 'Flexão do cotovelo']::TEXT[], 0, 'medium'),
  ('Na sequência cervical, a tração suave é realizada apoiando as mãos:', ARRAY['Nos ombros apenas', 'No tórax', 'Na testa', 'Na base do occipital']::TEXT[], 3, 'medium'),
  ('O alongamento do peitoral em decúbito dorsal auxilia:', ARRAY['Na rigidez do joelho', 'Na mobilidade do ombro', 'Na flexão plantar', 'Na rotação do quadril']::TEXT[], 1, 'medium'),
  ('A "Postura do 4" é utilizada para alongar principalmente:', ARRAY['Punho', 'Abdome', 'Glúteo e quadril', 'Cervical']::TEXT[], 2, 'medium'),
  ('Um dos objetivos dos alongamentos complementares é:', ARRAY['Melhorar mobilidade e prevenir lesões', 'Reduzir permanentemente o tônus muscular', 'Substituir a massagem', 'Diminuir circulação sanguínea']::TEXT[], 0, 'medium'),
  ('Os proprioceptores estão relacionados:', ARRAY['À digestão', 'À audição', 'À visão', 'À posição corporal']::TEXT[], 3, 'medium'),
  ('A pressão profunda com bracelete consiste em:', ARRAY['Pressionar apenas o tendão', 'Envolver o membro com as mãos em formato de anel', 'Vibrar rapidamente a musculatura', 'Utilizar equipamento metálico']::TEXT[], 1, 'medium'),
  ('Durante os alongamentos complementares, o terapeuta deve:', ARRAY['Produzir dor intensa', 'Realizar movimentos bruscos', 'Respeitar os limites do cliente', 'Forçar a articulação']::TEXT[], 2, 'medium'),
  ('Dor "latejante" ou "em queimação" refere-se:', ARRAY['À característica da dor', 'À intensidade da dor', 'À localização da dor', 'À duração da dor']::TEXT[], 0, 'medium'),
  ('A prática segura da massagem desportiva depende diretamente:', ARRAY['Exclusivamente do uso de cremes', 'Apenas da força física do terapeuta', 'Apenas da experiência esportiva do cliente', 'Do conhecimento anatômico e avaliação adequada']::TEXT[], 3, 'medium')
) AS q(question, options, correct_answer, difficulty);

-- Validacao:
-- SELECT COUNT(*) FROM exam_questions WHERE disciplina_id = (SELECT id FROM disciplinas WHERE name = 'Massagem Desportiva' LIMIT 1);
