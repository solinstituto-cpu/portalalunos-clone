-- =============================================================================
-- Importação: Curso Naturopatia e Terapias Holísticas (12 meses)
-- Curso "Terapias Holísticas" + disciplinas com nome, carga horária e conteúdo
-- Execute no SQL Editor do Supabase
--
-- Comportamento:
-- 1) Cria o curso "Terapias Holísticas" se ainda não existir.
-- 2) Se a disciplina JÁ EXISTE (mesmo nome): atualiza description, hours e course_id.
-- 3) Se NÃO EXISTE: insere nova linha.
-- 4) Todas as disciplinas ficam vinculadas ao curso Terapias Holísticas.
-- Pode rodar mais de uma vez sem criar duplicatas.
-- =============================================================================

-- Curso: Terapias Holísticas (criar se não existir)
INSERT INTO courses (name, description, duration_months, status)
SELECT 'Terapias Holísticas', 'Curso de Naturopatia e Terapias Holísticas (12 meses).', 12, 'active'
WHERE NOT EXISTS (SELECT 1 FROM courses WHERE name = 'Terapias Holísticas');

-- Disciplinas (conteúdo programático + carga horária)

-- Cromoterapia (32h)
INSERT INTO disciplinas (name, description, hours, status, has_practical_grade, grade_composition, prova_weight, pratica_weight)
SELECT 'Cromoterapia', 'Introdução à Cromoterapia; Física da cor; A fisiologia da visão. Cores primárias e secundárias; Estudo das cores; Estudo dos Chakras; Solarização da água e Esquema de tratamento com Cromoterapia; Atividades práticas de cromoterapia com modelos indicados pelos alunos. Avaliação teórica online.', 32, 'ativa', false, 'prova_only', 100, 0
WHERE NOT EXISTS (SELECT 1 FROM disciplinas WHERE name = 'Cromoterapia');
UPDATE disciplinas SET description = 'Introdução à Cromoterapia; Física da cor; A fisiologia da visão. Cores primárias e secundárias; Estudo das cores; Estudo dos Chakras; Solarização da água e Esquema de tratamento com Cromoterapia; Atividades práticas de cromoterapia com modelos indicados pelos alunos. Avaliação teórica online.', hours = 32 WHERE name = 'Cromoterapia';

-- Aromaterapia (32h)
INSERT INTO disciplinas (name, description, hours, status, has_practical_grade, grade_composition, prova_weight, pratica_weight)
SELECT 'Aromaterapia', 'Introdução à Aromaterapia; Composição química e as propriedades dos óleos essenciais; Métodos de extração; diferença entre essência e óleo essencial; Formas de absorção dos óleos essenciais e principais formas de usos dos mesmos; Carreadores e sinergias para óleos essenciais; Propriedades Terapêuticas dos Principais Óleos Essenciais; Aromaterapia, Chakras e Medicina Tradicional Chinesa; Atividades práticas de aromaterapia com modelos indicados pelos alunos. Avaliação teórica online.', 32, 'ativa', false, 'prova_only', 100, 0
WHERE NOT EXISTS (SELECT 1 FROM disciplinas WHERE name = 'Aromaterapia');
UPDATE disciplinas SET description = 'Introdução à Aromaterapia; Composição química e as propriedades dos óleos essenciais; Métodos de extração; diferença entre essência e óleo essencial; Formas de absorção dos óleos essenciais e principais formas de usos dos mesmos; Carreadores e sinergias para óleos essenciais; Propriedades Terapêuticas dos Principais Óleos Essenciais; Aromaterapia, Chakras e Medicina Tradicional Chinesa; Atividades práticas de aromaterapia com modelos indicados pelos alunos. Avaliação teórica online.', hours = 32 WHERE name = 'Aromaterapia';

-- Fitoterapia Brasileira (32h)
INSERT INTO disciplinas (name, description, hours, status, has_practical_grade, grade_composition, prova_weight, pratica_weight)
SELECT 'Fitoterapia Brasileira', 'Introdução à Fitoterapia brasileira; Legislação Vigente. Modos de Preparo das Drogas Vegetais. Compostos Químicos; Ervas Medicinais e suas Propriedades. Preparação de Tinturas - Aula Prática. Introdução à Fitoterapia Chinesa. Compostos Fitoterápicos; Bloco de Recomendação. Fitoterápicos na gestação e amamentação e no Emagrecimento. Atividades práticas de fitoterapia com modelos indicados pelos alunos. Avaliação teórica online.', 32, 'ativa', false, 'prova_only', 100, 0
WHERE NOT EXISTS (SELECT 1 FROM disciplinas WHERE name = 'Fitoterapia Brasileira');
UPDATE disciplinas SET description = 'Introdução à Fitoterapia brasileira; Legislação Vigente. Modos de Preparo das Drogas Vegetais. Compostos Químicos; Ervas Medicinais e suas Propriedades. Preparação de Tinturas - Aula Prática. Introdução à Fitoterapia Chinesa. Compostos Fitoterápicos; Bloco de Recomendação. Fitoterápicos na gestação e amamentação e no Emagrecimento. Atividades práticas de fitoterapia com modelos indicados pelos alunos. Avaliação teórica online.', hours = 32 WHERE name = 'Fitoterapia Brasileira';

-- Cristaloterapia e Argiloterapia (32h)
INSERT INTO disciplinas (name, description, hours, status, has_practical_grade, grade_composition, prova_weight, pratica_weight)
SELECT 'Cristaloterapia e Argiloterapia', 'Introdução à Cristaloterapia: História e Princípios da Geologia; Propriedades Energéticas dos Sistemas Cristalinos; Os cristais e os chakras; Pedras amorfas; Tipos de cristais e seu uso terapêutico; Limpeza e energização dos cristais; Elixires e Essências cristalinas; Métodos para utilização dos cristais; Cristais para o tratamento de patologias. Introdução à Argiloterapia; Tipos de Argilas e Indicações; Aplicações terapêuticas da Argiloterapia. Atividades práticas de cristaloterapia e argiloterapia com modelos indicados pelos alunos. Avaliação teórica online.', 32, 'ativa', false, 'prova_only', 100, 0
WHERE NOT EXISTS (SELECT 1 FROM disciplinas WHERE name = 'Cristaloterapia e Argiloterapia');
UPDATE disciplinas SET description = 'Introdução à Cristaloterapia: História e Princípios da Geologia; Propriedades Energéticas dos Sistemas Cristalinos; Os cristais e os chakras; Pedras amorfas; Tipos de cristais e seu uso terapêutico; Limpeza e energização dos cristais; Elixires e Essências cristalinas; Métodos para utilização dos cristais; Cristais para o tratamento de patologias. Introdução à Argiloterapia; Tipos de Argilas e Indicações; Aplicações terapêuticas da Argiloterapia. Atividades práticas de cristaloterapia e argiloterapia com modelos indicados pelos alunos. Avaliação teórica online.', hours = 32 WHERE name = 'Cristaloterapia e Argiloterapia';

-- Florais de Bach (32h)
INSERT INTO disciplinas (name, description, hours, status, has_practical_grade, grade_composition, prova_weight, pratica_weight)
SELECT 'Florais de Bach', 'A terapia vibracional; Biografia de Edward Bach; Essências Florais - o sistema floral; Os florais reativos; Os 38 Florais de Bach e suas indicações; Como preparar e utilizar os Florais de Bach; Leis e Regulamentações. Atividades práticas de florais de Bach com modelos indicados pelos alunos. Avaliação teórica online.', 32, 'ativa', false, 'prova_only', 100, 0
WHERE NOT EXISTS (SELECT 1 FROM disciplinas WHERE name = 'Florais de Bach');
UPDATE disciplinas SET description = 'A terapia vibracional; Biografia de Edward Bach; Essências Florais - o sistema floral; Os florais reativos; Os 38 Florais de Bach e suas indicações; Como preparar e utilizar os Florais de Bach; Leis e Regulamentações. Atividades práticas de florais de Bach com modelos indicados pelos alunos. Avaliação teórica online.', hours = 32 WHERE name = 'Florais de Bach';

-- Radiestesia e Radiônica (16h)
INSERT INTO disciplinas (name, description, hours, status, has_practical_grade, grade_composition, prova_weight, pratica_weight)
SELECT 'Radiestesia e Radiônica', 'História, conceito e aplicação da Radiestesia e Radiônica. Pêndulo: preparo, uso e práticas com o pêndulo egípcio. Testemunhos: objetivos, impregnação, desimpregnação; Chakras e a Radiestesia. Gráficos em radiestesia e radiônica: definição, estudo dos gráficos mais utilizados, formas de uso e montagem dos gráficos na prática. Atividades práticas de radiestesia e radiônica com modelos indicados pelos alunos. Avaliação teórica online.', 16, 'ativa', false, 'prova_only', 100, 0
WHERE NOT EXISTS (SELECT 1 FROM disciplinas WHERE name = 'Radiestesia e Radiônica');
UPDATE disciplinas SET description = 'História, conceito e aplicação da Radiestesia e Radiônica. Pêndulo: preparo, uso e práticas com o pêndulo egípcio. Testemunhos: objetivos, impregnação, desimpregnação; Chakras e a Radiestesia. Gráficos em radiestesia e radiônica: definição, estudo dos gráficos mais utilizados, formas de uso e montagem dos gráficos na prática. Atividades práticas de radiestesia e radiônica com modelos indicados pelos alunos. Avaliação teórica online.', hours = 16 WHERE name = 'Radiestesia e Radiônica';

-- Auriculoterapia chinesa (32h)
INSERT INTO disciplinas (name, description, hours, status, has_practical_grade, grade_composition, prova_weight, pratica_weight)
SELECT 'Auriculoterapia chinesa', 'Fundamentos da Medicina Chinesa. Terapias energéticas e Histórico da Auriculoterapia. Mecanismos de ação e tipo de estímulos na Auriculoterapia. Diagnóstico em Auriculoterapia. Localização e função dos pontos auriculares. Grupos de pontos e protocolos de tratamento. Atividades práticas de auriculoterapia com modelos indicados pelos alunos. Avaliação teórica online.', 32, 'ativa', false, 'prova_only', 100, 0
WHERE NOT EXISTS (SELECT 1 FROM disciplinas WHERE name = 'Auriculoterapia chinesa');
UPDATE disciplinas SET description = 'Fundamentos da Medicina Chinesa. Terapias energéticas e Histórico da Auriculoterapia. Mecanismos de ação e tipo de estímulos na Auriculoterapia. Diagnóstico em Auriculoterapia. Localização e função dos pontos auriculares. Grupos de pontos e protocolos de tratamento. Atividades práticas de auriculoterapia com modelos indicados pelos alunos. Avaliação teórica online.', hours = 32 WHERE name = 'Auriculoterapia chinesa';

-- Meditação e autocura (16h)
INSERT INTO disciplinas (name, description, hours, status, has_practical_grade, grade_composition, prova_weight, pratica_weight)
SELECT 'Meditação e autocura', 'Introdução a Auto Cura; Corpo Físico na Meditação; Respiração na Meditação; Técnicas mais conhecidas (Zazen; Vipassana; Ativa; Transcedental; Mindfulness; Raja Yoga). Ação da Meditação no Cérebro e Fisiologia da Meditação; Exercícios práticos de meditação.', 16, 'ativa', false, 'prova_only', 100, 0
WHERE NOT EXISTS (SELECT 1 FROM disciplinas WHERE name = 'Meditação e autocura');
UPDATE disciplinas SET description = 'Introdução a Auto Cura; Corpo Físico na Meditação; Respiração na Meditação; Técnicas mais conhecidas (Zazen; Vipassana; Ativa; Transcedental; Mindfulness; Raja Yoga). Ação da Meditação no Cérebro e Fisiologia da Meditação; Exercícios práticos de meditação.', hours = 16 WHERE name = 'Meditação e autocura';

-- Reiki nível I e II (32h)
INSERT INTO disciplinas (name, description, hours, status, has_practical_grade, grade_composition, prova_weight, pratica_weight)
SELECT 'Reiki nível I e II', 'O que é Reiki (significado, símbolos, método de cura, atuação); História do Reiki; O aprendizado do Reiki e as respectivas sintonizações. O processo de sintonização ou iniciação, os 21 dias; O que o Reiki pode oferecer (benefícios); CHO KU REI; SEI HE KI; HON SHA ZE SHO NEN. Os chakras (representação, quadro dos chakras); os três pilares do Reiki; aplicação do Reiki. A técnica Byosen; Carta energética (auto aplicação); TÉCNICAS DE CURA A DISTÂNCIA; Programações especiais; Iniciação e prática. Atividades práticas de Reiki com modelos indicados pelos alunos. Avaliação teórica online.', 32, 'ativa', false, 'prova_only', 100, 0
WHERE NOT EXISTS (SELECT 1 FROM disciplinas WHERE name = 'Reiki nível I e II');
UPDATE disciplinas SET description = 'O que é Reiki (significado, símbolos, método de cura, atuação); História do Reiki; O aprendizado do Reiki e as respectivas sintonizações. O processo de sintonização ou iniciação, os 21 dias; O que o Reiki pode oferecer (benefícios); CHO KU REI; SEI HE KI; HON SHA ZE SHO NEN. Os chakras (representação, quadro dos chakras); os três pilares do Reiki; aplicação do Reiki. A técnica Byosen; Carta energética (auto aplicação); TÉCNICAS DE CURA A DISTÂNCIA; Programações especiais; Iniciação e prática. Atividades práticas de Reiki com modelos indicados pelos alunos. Avaliação teórica online.', hours = 32 WHERE name = 'Reiki nível I e II';

-- Reflexologia podal (16h)
INSERT INTO disciplinas (name, description, hours, status, has_practical_grade, grade_composition, prova_weight, pratica_weight)
SELECT 'Reflexologia podal', 'Histórico e fundamentos da técnica Reflexologia podal; Indicações e Contraindicações. Localização e indicação dos Pontos Reflexos do Pé. Sequência da Massagem reflexológica dos Pés. Aplicação da Reflexologia em Doenças; Revisão geral. Atividades práticas de reflexologia podal com modelos indicados pelos alunos. Avaliação teórica online.', 16, 'ativa', false, 'prova_only', 100, 0
WHERE NOT EXISTS (SELECT 1 FROM disciplinas WHERE name = 'Reflexologia podal');
UPDATE disciplinas SET description = 'Histórico e fundamentos da técnica Reflexologia podal; Indicações e Contraindicações. Localização e indicação dos Pontos Reflexos do Pé. Sequência da Massagem reflexológica dos Pés. Aplicação da Reflexologia em Doenças; Revisão geral. Atividades práticas de reflexologia podal com modelos indicados pelos alunos. Avaliação teórica online.', hours = 16 WHERE name = 'Reflexologia podal';

-- Ventosa, magneto e stiper (16h)
INSERT INTO disciplinas (name, description, hours, status, has_practical_grade, grade_composition, prova_weight, pratica_weight)
SELECT 'Ventosa, magneto e stiper', 'Ventosaterapia: Efeitos fisiológicos e benefícios das ventosas; Tipos de ventosas e métodos de uso; Diagnóstico, indicações e contraindicações; Exemplos de tratamentos da ventosaterapia; atividades práticas. Magnetoterapia: Características dos magnetos e unidades de medida; Efeitos fisiológicos e adversos dos magnetos; Métodos e cuidados de uso dos magnetos; Água imantada; atividades. Stiperterapia: Silício no corpo humano; Efeitos fisiológicos e métodos de uso do Stiper; Associação do stiper com outras técnicas; atividades práticas. Atividades práticas de ventosa, magneto e stiper com modelos indicados pelos alunos. Avaliação teórica online.', 16, 'ativa', false, 'prova_only', 100, 0
WHERE NOT EXISTS (SELECT 1 FROM disciplinas WHERE name = 'Ventosa, magneto e stiper');
UPDATE disciplinas SET description = 'Ventosaterapia: Efeitos fisiológicos e benefícios das ventosas; Tipos de ventosas e métodos de uso; Diagnóstico, indicações e contraindicações; Exemplos de tratamentos da ventosaterapia; atividades práticas. Magnetoterapia: Características dos magnetos e unidades de medida; Efeitos fisiológicos e adversos dos magnetos; Métodos e cuidados de uso dos magnetos; Água imantada; atividades. Stiperterapia: Silício no corpo humano; Efeitos fisiológicos e métodos de uso do Stiper; Associação do stiper com outras técnicas; atividades práticas. Atividades práticas de ventosa, magneto e stiper com modelos indicados pelos alunos. Avaliação teórica online.', hours = 16 WHERE name = 'Ventosa, magneto e stiper';

-- Chakras e a Bioenergética (20h)
INSERT INTO disciplinas (name, description, hours, status, has_practical_grade, grade_composition, prova_weight, pratica_weight)
SELECT 'Chakras e a Bioenergética', 'Aborda a Anatomia energética e os Sistemas de Chakras.', 20, 'ativa', false, 'prova_only', 100, 0
WHERE NOT EXISTS (SELECT 1 FROM disciplinas WHERE name = 'Chakras e a Bioenergética');
UPDATE disciplinas SET description = 'Aborda a Anatomia energética e os Sistemas de Chakras.', hours = 20 WHERE name = 'Chakras e a Bioenergética';

-- Empreendedorismo (20h)
INSERT INTO disciplinas (name, description, hours, status, has_practical_grade, grade_composition, prova_weight, pratica_weight)
SELECT 'Empreendedorismo', 'Conceitos de empreendedorismo e marketing, Plano de negócios e análise de mercado, Marketing pessoal e marketing de serviços, Legislação em Naturopatia e Terapias holísticas e Formalização do Negócio.', 20, 'ativa', false, 'prova_only', 100, 0
WHERE NOT EXISTS (SELECT 1 FROM disciplinas WHERE name = 'Empreendedorismo');
UPDATE disciplinas SET description = 'Conceitos de empreendedorismo e marketing, Plano de negócios e análise de mercado, Marketing pessoal e marketing de serviços, Legislação em Naturopatia e Terapias holísticas e Formalização do Negócio.', hours = 20 WHERE name = 'Empreendedorismo';

-- Introdução à Psicossomática (20h)
INSERT INTO disciplinas (name, description, hours, status, has_practical_grade, grade_composition, prova_weight, pratica_weight)
SELECT 'Introdução à Psicossomática', 'Autoconhecimento e expansão da consciência; Saúde e Doença; Bases da Psicossomática.', 20, 'ativa', false, 'prova_only', 100, 0
WHERE NOT EXISTS (SELECT 1 FROM disciplinas WHERE name = 'Introdução à Psicossomática');
UPDATE disciplinas SET description = 'Autoconhecimento e expansão da consciência; Saúde e Doença; Bases da Psicossomática.', hours = 20 WHERE name = 'Introdução à Psicossomática';

-- Feng shui (20h)
INSERT INTO disciplinas (name, description, hours, status, has_practical_grade, grade_composition, prova_weight, pratica_weight)
SELECT 'Feng shui', 'Histórico e Introdução ao Feng Shui; Os Cinco elementos e suas Relações; Estudo detalhado do BAGUÁ; Escolas de Feng Shui; Relações entre a Casa e o Corpo Humano; Tabela astrológica chinesa; Numerologia: Pessoal e do imóvel; Cromoterapia e o Feng Shui; Aromaterapia e o Feng Shui.', 20, 'ativa', false, 'prova_only', 100, 0
WHERE NOT EXISTS (SELECT 1 FROM disciplinas WHERE name = 'Feng shui');
UPDATE disciplinas SET description = 'Histórico e Introdução ao Feng Shui; Os Cinco elementos e suas Relações; Estudo detalhado do BAGUÁ; Escolas de Feng Shui; Relações entre a Casa e o Corpo Humano; Tabela astrológica chinesa; Numerologia: Pessoal e do imóvel; Cromoterapia e o Feng Shui; Aromaterapia e o Feng Shui.', hours = 20 WHERE name = 'Feng shui';

-- Biossegurança dos terapeutas (20h)
INSERT INTO disciplinas (name, description, hours, status, has_practical_grade, grade_composition, prova_weight, pratica_weight)
SELECT 'Biossegurança dos terapeutas', 'Definição de biossegurança; ambiente de trabalho; acidentes e reações indesejadas; vacinação do terapeuta; higienização; equipamentos de proteção; desinfetantes químicos; esterilização física - calor úmido; protocolo de desinfecção; kit de primeiros socorros; resíduos.', 20, 'ativa', false, 'prova_only', 100, 0
WHERE NOT EXISTS (SELECT 1 FROM disciplinas WHERE name = 'Biossegurança dos terapeutas');
UPDATE disciplinas SET description = 'Definição de biossegurança; ambiente de trabalho; acidentes e reações indesejadas; vacinação do terapeuta; higienização; equipamentos de proteção; desinfetantes químicos; esterilização física - calor úmido; protocolo de desinfecção; kit de primeiros socorros; resíduos.', hours = 20 WHERE name = 'Biossegurança dos terapeutas';

-- Atividades complementares (12h)
INSERT INTO disciplinas (name, description, hours, status, has_practical_grade, grade_composition, prova_weight, pratica_weight)
SELECT 'Atividades complementares', 'Atividades complementares do curso de Naturopatia e Terapias Holísticas (12h). Também tem como objetivo proporcionar o estudo de outros conteúdos complementares, através da plataforma online de ensino, com textos, artigos científicos, tira-dúvidas, fóruns e discussões, entre outros, para enriquecer o aprendizado do aluno.', 12, 'ativa', false, 'prova_only', 100, 0
WHERE NOT EXISTS (SELECT 1 FROM disciplinas WHERE name = 'Atividades complementares');
UPDATE disciplinas SET description = 'Atividades complementares do curso de Naturopatia e Terapias Holísticas (12h). Também tem como objetivo proporcionar o estudo de outros conteúdos complementares, através da plataforma online de ensino, com textos, artigos científicos, tira-dúvidas, fóruns e discussões, entre outros, para enriquecer o aprendizado do aluno.', hours = 12 WHERE name = 'Atividades complementares';

-- Vincular todas as disciplinas acima ao curso Terapias Holísticas
UPDATE disciplinas
SET course_id = (SELECT id FROM courses WHERE name = 'Terapias Holísticas' LIMIT 1)
WHERE name IN (
  'Cromoterapia',
  'Aromaterapia',
  'Fitoterapia Brasileira',
  'Cristaloterapia e Argiloterapia',
  'Florais de Bach',
  'Radiestesia e Radiônica',
  'Auriculoterapia chinesa',
  'Meditação e autocura',
  'Reiki nível I e II',
  'Reflexologia podal',
  'Ventosa, magneto e stiper',
  'Chakras e a Bioenergética',
  'Empreendedorismo',
  'Introdução à Psicossomática',
  'Feng shui',
  'Biossegurança dos terapeutas',
  'Atividades complementares'
);
