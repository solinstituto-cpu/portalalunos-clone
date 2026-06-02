-- =============================================================================
-- Migração: Avaliação Final — Acupuntura na Medicina Tradicional Chinesa
-- Disciplina alvo: "Prova" do curso "Acupuntura na Medicina Tradicional Chinesa"
-- 80 questões de múltipla escolha (a–e).
-- =============================================================================
-- Como rodar:
--   1) Garanta que existe a coluna image_url (rode supabase-exam-questions-image.sql).
--   2) Se já rodou o lote anterior de 20 questões
--      (supabase-exam-questions-acupuntura-avaliacao-final.sql),
--      DESCOMENTE o bloco de DELETE abaixo para evitar duplicação.
--      ATENÇÃO: o DELETE apaga TODAS as questões da disciplina "Prova"
--      do curso "Acupuntura na Medicina Tradicional Chinesa".
--      Se houver outras questões dessa disciplina que você quer preservar,
--      NÃO descomente — exclua antes manualmente pelo Banco de Questões.
--   3) Rode este script no SQL Editor do Supabase.
--   4) As questões com imagem (5, 6, 8, 9) ficam marcadas com
--      [QUESTÃO COM IMAGEM] no enunciado — depois edite a questão pela tela
--      "Provas → Banco de Questões" e anexe a imagem.
-- =============================================================================

DO $$
DECLARE
  v_course_id uuid;
  v_disc_id   uuid;
BEGIN
  SELECT id INTO v_course_id
  FROM public.courses
  WHERE lower(name) = lower('Acupuntura na Medicina Tradicional Chinesa')
  LIMIT 1;

  IF v_course_id IS NULL THEN
    RAISE EXCEPTION 'Curso "Acupuntura na Medicina Tradicional Chinesa" não encontrado.';
  END IF;

  SELECT id INTO v_disc_id
  FROM public.disciplinas
  WHERE lower(name) = lower('Prova')
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disc_id IS NULL THEN
    SELECT id INTO v_disc_id
    FROM public.disciplinas
    WHERE lower(name) = lower('Prova')
    LIMIT 1;
  END IF;

  IF v_disc_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "Prova" não encontrada.';
  END IF;

  -- -----------------------------------------------------------------------
  -- LIMPEZA OPCIONAL — descomente para apagar lote anterior antes de inserir.
  -- DELETE FROM public.exam_questions WHERE disciplina_id = v_disc_id;
  -- -----------------------------------------------------------------------

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  VALUES
  -- 1
  (
    v_disc_id,
    'Quais palavras preenchem respectivamente de maneira correta as lacunas no texto abaixo: O Sangue (Xue) tem sua origem no Baço-Pâncreas (Pi), que extrai o ____________ com o auxílio do Estômago (Wei). O Qi dos Alimentos (Gu Qi) ____________ para os Pulmões (Fei), onde une-se ao ____________ formando o ____________ no Aquecedor Superior.',
    ARRAY[
      'Qi Original (Yuan Qi), descende, Qi dos Alimentos (Gu Qi), Qi Puro do Ar (Qing Qi)',
      'Qi dos Alimentos (Gu Qi), descende, Qi Original (Yuan Qi), Qi Torácico (Zhong Qi)',
      'Qi Nutritivo (Ying Qi), descende, Qi Puro do Ar (Qing Qi), Qi Verdadeiro (Zheng Qi)',
      'Qi dos Alimentos (Gu Qi), ascende, Qi Puro do Ar (Qing Qi), Qi Torácico (Zhong Qi)',
      'Qi Defensivo (Wei Qi), ascende, Qi Puro do Ar (Qing Qi), Qi Verdadeiro (Zheng Qi)'
    ],
    3,
    'medium'
  ),
  -- 2
  (
    v_disc_id,
    'Com relação às funções dos Órgãos e Vísceras, qual das alternativas abaixo está INCORRETA?',
    ARRAY[
      'A função "Controla o livre fluxo e a propagação do Qi" é atribuída ao Fígado.',
      'A função "Manter o Sangue (Xue) dentro dos vasos" é atribuída ao Baço.',
      'A função "Armazena a Essência" é atribuída ao Rim.',
      'A função "Governar a transformação e o transporte" é atribuída ao Coração.',
      'A função "Governar o Qi" é atribuída ao Pulmão.'
    ],
    3,
    'medium'
  ),
  -- 3
  (
    v_disc_id,
    'Com relação às características de cada elemento, assinale a alternativa INCORRETA:',
    ARRAY[
      'O elemento Madeira está associado à primavera, ao vento, ao azedo, ao verde, à alma etérea e aos olhos.',
      'O elemento Terra está associado à canícula, à umidade, ao doce, ao pensamento e à boca.',
      'O elemento Água está associado ao inverno, ao frio, ao salgado, à força de vontade e aos ouvidos.',
      'O elemento Fogo está associado ao verão, ao calor, ao picante, à mente e à língua.',
      'O elemento Metal está associado ao outono, à secura, ao picante, à alma corpórea e ao nariz.'
    ],
    3,
    'medium'
  ),
  -- 4
  (
    v_disc_id,
    'Com relação às polaridades Yin e Yang, qual das alternativas abaixo NÃO faz a correta correspondência?',
    ARRAY[
      'Externo - Yang; Superior - Yang; Cabeça - Yang; Tronco - Yin; Interno - Yin; Inferior - Yang.',
      'Superfície póstero-lateral - Yang; Superfície ântero-medial - Yin; Costas - Yang; Frente - Yin.',
      'Interno - Yin; Inferior - Yin; Superfície ântero-medial - Yin; Costas - Yang; Frente - Yin.',
      'Calor - Yang; Frio - Yin; Dia - Yang; Noite - Yin; Céu - Yang; Atividade - Yang.',
      'Terra - Yin; Descanso - Yin; Matéria - Yin; Energia - Yang.'
    ],
    0,
    'medium'
  ),
  -- 5  (COM IMAGEM)
  (
    v_disc_id,
    '[QUESTÃO COM IMAGEM — anexe a figura editando a questão] Conforme figura abaixo, marque a alternativa correta das respectivas relações das posições dos sistemas energéticos na pulsologia chinesa e as letras da figura.',
    ARRAY[
      'A = C e ID; B = F e VB; C = PC e TA; D = P e IG; E = BP e E; F = R e B',
      'A = P e IG; B = F e VB; C = R e B; D = C e ID; E = BP e E; F = PC e TA',
      'A = C e ID; B = BP e E; C = R e B; D = P e IG; E = F e VB; F = PC e TA',
      'A = C e ID; B = F e VB; C = R e B; D = P e IG; E = BP e E; F = PC e TA',
      'A = C e ID; B = F e VB; C = R e B; D = PC e TA; E = BP e E; F = P e IG'
    ],
    3,
    'medium'
  ),
  -- 6  (COM IMAGEM)
  (
    v_disc_id,
    '[QUESTÃO COM IMAGEM — anexe a figura editando a questão] Com relação à figura da língua, assinale a alternativa que traz a correta correspondência entre as áreas da língua e os respectivos sistemas energéticos.',
    ARRAY[
      'A = Rim, Bexiga, Intestino Delgado e Grosso; B = Fígado e Vesícula; C = Baço e Estômago; D = Fígado e Vesícula; E = Pulmão; F = Coração',
      'A = Rim, Bexiga, Intestino Delgado e Grosso; B = Baço e Estômago; C = Fígado e Vesícula; D = Baço e Estômago; E = Pulmão; F = Coração',
      'A = Coração; B = Fígado e Vesícula; C = Pulmão; D = Fígado e Vesícula; E = Baço e Estômago; F = Rim',
      'A = Rim, Bexiga, Pericárdio e Triplo Aquecedor; B = Fígado e Vesícula; C = Baço e Estômago; D = Fígado e Vesícula; E = Pulmão; F = Coração',
      'A = Rim, Bexiga, Intestino Delgado e Grosso; B = Fígado e Vesícula; C = Baço e Estômago; D = Pericárdio e Triplo Aquecedor; E = Pulmão; F = Coração'
    ],
    0,
    'medium'
  ),
  -- 7
  (
    v_disc_id,
    'Quais das síndromes energéticas abaixo NÃO justificam um quadro de escoliose?',
    ARRAY[
      'Deficiência da Essência do Rim',
      'Deficiência do Qi do Baço',
      'Estagnação do Qi do Fígado',
      'Ascensão do Yang do Fígado',
      'Estase de Sangue'
    ],
    3,
    'medium'
  ),
  -- 8  (COM IMAGEM)
  (
    v_disc_id,
    '[QUESTÃO COM IMAGEM — anexe a figura editando a questão] Paciente relata dor intensa nas costas, nas áreas entre T9 e T10. Segundo a Medicina Chinesa, qual sistema energético está envolvido nesse desequilíbrio?',
    ARRAY[
      'Baço',
      'Coração',
      'Pulmão',
      'Fígado',
      'Rim'
    ],
    3,
    'medium'
  ),
  -- 9  (COM IMAGEM)
  (
    v_disc_id,
    '[QUESTÃO COM IMAGEM — anexe a figura editando a questão] Com relação aos pontos de alarme (Mo), assinale a alternativa que faz a correta correspondência destes com seus respectivos sistemas energéticos.',
    ARRAY[
      'A = Baço; B = Coração; C = Estômago; D = Intestino Grosso; E = Bexiga',
      'A = Pulmão; B = Pericárdio; C = Estômago; D = Intestino Grosso; E = Bexiga',
      'A = Pulmão; B = Coração; C = Baço; D = Estômago; E = Intestino Grosso',
      'A = Coração; B = Pulmão; C = Fígado; D = Intestino Grosso; E = Bexiga',
      'A = Pulmão; B = Pericárdio; C = Estômago; D = Fígado; E = Intestino Delgado'
    ],
    1,
    'medium'
  ),
  -- 10
  (
    v_disc_id,
    'A Mente (Shen) para a medicina chinesa é dividida em 5 aspectos. Quanto a estas estruturas, assinale a alternativa INCORRETA:',
    ARRAY[
      'A Alma Etérea está associada ao Fígado e relaciona-se aos sonhos, planejamento e criatividade.',
      'A Alma Corpórea está associada ao Pulmão e relaciona-se aos sentidos e instintos.',
      'O Pensamento está associado ao Baço e relaciona-se à memória, concentração e estudos.',
      'A Força de Vontade está associada ao Rim e relaciona-se à determinação, perseverança e criatividade.',
      'A Consciência está associada ao Coração e coordena as demais esferas psíquicas.'
    ],
    3,
    'medium'
  ),
  -- 11
  (
    v_disc_id,
    'Em relação à Moxaterapia, qual das alternativas abaixo está INCORRETA?',
    ARRAY[
      'Pode-se utilizar gengibre fatiado e previamente perfurado como suporte ao cone de moxa.',
      'A moxabustão pode ser utilizada na região lombar em pacientes com síndromes de deficiência por frio e doenças crônicas.',
      'A aplicação da moxaterapia é indicada principalmente para tratar síndromes de calor pleno e calor perverso.',
      'Nas mulheres grávidas, deve-se evitar o uso da moxa na região abdominal, lombar e em pontos contraindicados na gestação.',
      'Pode-se utilizar a moxabustão para aquecer a agulha durante o tratamento de acupuntura.'
    ],
    2,
    'medium'
  ),
  -- 12
  (
    v_disc_id,
    'Em relação à Ventosaterapia, qual das alternativas abaixo está INCORRETA?',
    ARRAY[
      'A ventosaterapia aplicada ao trajeto do meridiano da Bexiga pode auxiliar na identificação de áreas de tensão, dor e possíveis estagnações energéticas.',
      'A intensidade da coloração deixada pela ventosa pode variar conforme o tempo de aplicação, a intensidade da sucção, a circulação local e a sensibilidade tecidual do paciente.',
      'Marcas mais escuras após a aplicação podem estar relacionadas a quadros de estagnação de Qi e Xue, devendo a avaliação ser realizada em conjunto com os demais sinais clínicos do paciente.',
      'O surgimento de bolhas durante ou após a ventosaterapia pode ocorrer em casos de sucção excessiva ou maior sensibilidade cutânea, sendo necessários cuidados locais adequados.',
      'A coloração produzida pela ventosaterapia permite diagnosticar com precisão o nível de intoxicação do organismo e comprova a eliminação de toxinas pela pele.'
    ],
    4,
    'medium'
  ),
  -- 13
  (
    v_disc_id,
    'Em relação à técnica de Gua Sha, qual das alternativas abaixo está INCORRETA?',
    ARRAY[
      'O Gua Sha pode complementar técnicas terapêuticas como massagem, moxabustão e acupuntura.',
      'O Gua Sha não deve ser realizado sobre feridas abertas ou lesões cutâneas importantes.',
      'O Gua Sha pode ser realizado com instrumentos específicos como jade, osso polido ou resina.',
      'O Gua Sha auxilia na circulação de Qi e Xue, reduzindo estagnações.',
      'O Gua Sha substitui completamente o uso de agulhas em qualquer tratamento de acupuntura.'
    ],
    4,
    'medium'
  ),
  -- 14
  (
    v_disc_id,
    'Com relação às categorias de pontos, qual das alternativas abaixo está INCORRETA?',
    ARRAY[
      'Os Pontos Fonte são locais de manifestação do Qi Original.',
      'Os Pontos de Conexão ligam meridianos acoplados.',
      'Os Pontos Xi são utilizados especialmente em condições agudas e dolorosas.',
      'Os Pontos Bei Shu localizam-se na região dorsal do corpo.',
      'Os Pontos Bei Shu localizam-se na região anterior do tronco.'
    ],
    4,
    'medium'
  ),
  -- 15
  (
    v_disc_id,
    'Em relação à técnica de Sangria, qual das alternativas abaixo está INCORRETA?',
    ARRAY[
      'A técnica pode ser utilizada em casos de estagnação de Qi e Xue associados ao calor e excesso.',
      'A sangria auxilia na mobilização do Xue e dispersão do calor.',
      'A técnica consiste na perfuração superficial de vasos ou capilares específicos.',
      'A sangria nunca pode ser realizada com agulhas de acupuntura tradicionais.',
      'A técnica pode contribuir para o equilíbrio energético e circulação do Qi e Xue.'
    ],
    3,
    'medium'
  ),
  -- 16
  (
    v_disc_id,
    'Com relação às técnicas de agulhamento, assinale a alternativa INCORRETA:',
    ARRAY[
      'Pinçar, pressionar, esticar e combinar as mãos são métodos clássicos de agulhamento.',
      'As nove agulhas clássicas possuem diferentes aplicações terapêuticas.',
      'Inserir a agulha no sentido do fluxo energético do meridiano pode favorecer a circulação do Qi.',
      'Em diversas escolas de acupuntura, a rotação horária está associada à tonificação.',
      'O tempo de retenção das agulhas é fixo e obrigatoriamente deve permanecer por 40 minutos em todos os tratamentos de tonificação.'
    ],
    4,
    'medium'
  ),
  -- 17
  (
    v_disc_id,
    'Com relação aos vasos maravilhosos é incorreto afirmar:',
    ARRAY[
      'São indicados quando há problemas simultâneos em vários canais.',
      'São indicados quando há condições simples, agudas e com apenas um sistema acometido.',
      'São indicados para envolvimento de órgão interno com canal diferente.',
      'São indicados para alguns problemas mentais e neurológicos.',
      'São indicados para situações confusas de Calor/Frio e Deficiência/Excesso.'
    ],
    1,
    'medium'
  ),
  -- 18
  (
    v_disc_id,
    'Qual das combinações Shu-Mo-Yuan abaixo NÃO está correta?',
    ARRAY[
      'B18, F14 e F3 correspondem respectivamente aos pontos Shu dorsal, Mo frontal e Yuan do sistema energético do Fígado.',
      'B15, VC17 e C7 correspondem respectivamente aos pontos Shu dorsal, Mo frontal e Yuan do sistema energético do Coração.',
      'B23, VB25 e R3 correspondem respectivamente aos pontos Shu dorsal, Mo frontal e Yuan do sistema energético do Rim.',
      'B20, F13 e BP3 correspondem respectivamente aos pontos Shu dorsal, Mo frontal e Yuan do sistema energético do Baço.',
      'B13, P1 e P9 correspondem respectivamente aos pontos Shu dorsal, Mo frontal e Yuan do sistema energético do Pulmão.'
    ],
    1,
    'medium'
  ),
  -- 19
  (
    v_disc_id,
    'Os sintomas: respiração fraca, corpo frio, temor ao frio, melhorado pelo calor, mente abatida, rosto descorado e desejo de bebidas quentes são típicos de qual síndrome energética?',
    ARRAY[
      'Excesso de Yin',
      'Deficiência de Yin',
      'Excesso de Yang',
      'Deficiência de Yang',
      'Excesso simultâneo de Yin e Yang'
    ],
    3,
    'medium'
  ),
  -- 20
  (
    v_disc_id,
    'O entendimento dos desequilíbrios emocionais nos ajuda a perceber quais elementos estão em desequilíbrio. Assinale a alternativa correta:',
    ARRAY[
      'Medo - Rim; Tristeza - Pulmão; Raiva - Fígado; Pensamentos Fixos - Rim; Agitação - Coração.',
      'Alegria - Fígado; Preocupação - Baço; Depressão - Pulmão; Medo - Rim.',
      'Medo - Rim; Tristeza - Baço; Raiva - Fígado; Pensamentos Fixos - Baço; Nervosismo - Coração.',
      'Raiva - Fígado; Euforia - Coração; Preocupação - Baço; Melancolia - Pulmão; Pânico - Rim.',
      'Ressentimento - Fígado; Alegria - Coração; Medo - Pulmão; Ansiedade - Coração; Preocupação - Baço.'
    ],
    3,
    'medium'
  ),
  -- 21
  (
    v_disc_id,
    'Sobre a Teoria do Yin e Yang, assinale a alternativa CORRETA:',
    ARRAY[
      'Yin e Yang são forças totalmente independentes e sem relação entre si.',
      'O Yang representa exclusivamente matéria, enquanto o Yin representa energia.',
      'Yin e Yang são aspectos opostos, complementares e interdependentes da mesma realidade.',
      'O Yin nunca pode transformar-se em Yang.',
      'O equilíbrio absoluto entre Yin e Yang representa o máximo de atividade energética.'
    ],
    2,
    'medium'
  ),
  -- 22
  (
    v_disc_id,
    'Em relação ao Taoísmo, assinale a alternativa INCORRETA:',
    ARRAY[
      'O Taoísmo enfatiza a harmonia com o Tao.',
      'O Tao pode ser compreendido completamente pela lógica racional.',
      'O Taoísmo valoriza a espontaneidade e a não violência.',
      'O Tao é considerado a origem de todas as coisas.',
      'O Taoísmo influenciou profundamente a Medicina Tradicional Chinesa.'
    ],
    1,
    'medium'
  ),
  -- 23
  (
    v_disc_id,
    'Complete corretamente: Segundo a Medicina Tradicional Chinesa, o homem é considerado o elo entre o __________ e a __________.',
    ARRAY[
      'Yang / Água',
      'Céu / Terra',
      'Shen / Essência',
      'Qi / Xue',
      'Yin / Madeira'
    ],
    1,
    'medium'
  ),
  -- 24
  (
    v_disc_id,
    'Em relação aos Oito Princípios Diagnósticos (Ba Gang), assinale a alternativa CORRETA:',
    ARRAY[
      'Frio e Calor referem-se à localização da doença.',
      'Yin e Yang representam apenas aspectos emocionais.',
      'Interior e Exterior definem a profundidade da desarmonia.',
      'Deficiência e Excesso definem exclusivamente doenças mentais.',
      'Yin e Yang não se relacionam aos demais princípios diagnósticos.'
    ],
    2,
    'medium'
  ),
  -- 25
  (
    v_disc_id,
    'Assinale a alternativa INCORRETA sobre padrões exteriores:',
    ARRAY[
      'Afetam inicialmente pele, músculos e canais.',
      'Geralmente possuem início agudo.',
      'Podem ser provocados por fatores climáticos externos.',
      'São sempre doenças crônicas e profundas.',
      'Podem manifestar aversão ao frio e febre.'
    ],
    3,
    'medium'
  ),
  -- 26
  (
    v_disc_id,
    'Sobre a invasão de Vento-Frio, assinale a alternativa CORRETA:',
    ARRAY[
      'Sudorese intensa e sede excessiva são sinais clássicos.',
      'Aversão ao frio e rigidez cervical podem estar presentes.',
      'A língua apresenta revestimento amarelo espesso.',
      'O pulso tende a ser rápido e escorregadio.',
      'O paciente apresenta forte sensação de calor.'
    ],
    1,
    'medium'
  ),
  -- 27
  (
    v_disc_id,
    'Em relação aos padrões de Calor por Excesso, assinale a alternativa INCORRETA:',
    ARRAY[
      'Pode ocorrer irritabilidade e insônia.',
      'A língua pode apresentar coloração vermelha.',
      'O pulso tende a ser rápido.',
      'Sensação de frio intenso é manifestação típica.',
      'Pode haver constipação e urina escura.'
    ],
    3,
    'medium'
  ),
  -- 28
  (
    v_disc_id,
    'Sobre os fatores patogênicos externos, assinale a alternativa CORRETA:',
    ARRAY[
      'O Vento está relacionado apenas a doenças internas.',
      'A Umidade caracteriza-se exclusivamente por secura corporal.',
      'O Frio tende a provocar contração e lentificação.',
      'O Calor provoca ausência total de sede.',
      'O Vento nunca se associa a outros fatores patogênicos.'
    ],
    2,
    'medium'
  ),
  -- 29
  (
    v_disc_id,
    'Assinale a alternativa INCORRETA sobre o Qi:',
    ARRAY[
      'O Qi participa das funções fisiológicas do organismo.',
      'O Qi pode sofrer estagnação.',
      'O Qi é completamente independente do Sangue (Xue).',
      'A circulação adequada do Qi está relacionada à saúde.',
      'O Qi pode apresentar estados de deficiência.'
    ],
    2,
    'medium'
  ),
  -- 30
  (
    v_disc_id,
    'Sobre o Sangue (Xue), assinale a alternativa CORRETA:',
    ARRAY[
      'O Sangue não possui relação com o Qi.',
      'O Sangue nutre e umedece o organismo.',
      'O Sangue é produzido exclusivamente pelo Pulmão.',
      'O Sangue não participa das funções mentais.',
      'O Sangue não pode sofrer estase.'
    ],
    1,
    'medium'
  ),
  -- 31
  (
    v_disc_id,
    'Em relação aos Cinco Elementos, assinale a alternativa CORRETA:',
    ARRAY[
      'Madeira controla Água.',
      'Fogo gera Madeira.',
      'Metal controla Madeira.',
      'Terra gera Fogo.',
      'Água controla Terra.'
    ],
    2,
    'medium'
  ),
  -- 32
  (
    v_disc_id,
    'Assinale a alternativa INCORRETA sobre o elemento Água:',
    ARRAY[
      'Relaciona-se ao Rim e à Bexiga.',
      'Está associado ao inverno.',
      'Relaciona-se ao medo.',
      'Seu sabor é o amargo.',
      'Relaciona-se aos ouvidos.'
    ],
    3,
    'medium'
  ),
  -- 33
  (
    v_disc_id,
    'Complete corretamente: Na circulação energética dos meridianos, o canal do Pulmão acopla-se ao meridiano do __________.',
    ARRAY[
      'Estômago',
      'Baço',
      'Intestino Grosso',
      'Rim',
      'Fígado'
    ],
    2,
    'medium'
  ),
  -- 34
  (
    v_disc_id,
    'Sobre os meridianos Yang da mão, assinale a alternativa CORRETA:',
    ARRAY[
      'Pulmão, Pericárdio e Coração.',
      'Estômago, Baço e Rim.',
      'Intestino Grosso, Triplo Aquecedor e Intestino Delgado.',
      'Fígado, Rim e Baço.',
      'Vesícula Biliar, Fígado e Pulmão.'
    ],
    2,
    'medium'
  ),
  -- 35
  (
    v_disc_id,
    'Em relação às medidas em cun, assinale a alternativa CORRETA:',
    ARRAY[
      'A largura do polegar corresponde aproximadamente a 1 cun.',
      'A largura de quatro dedos corresponde a 1 cun.',
      'O cun possui medida fixa igual para todos os indivíduos.',
      'O dedo médio nunca é utilizado como referência de medida.',
      'O método de cun não é utilizado em acupuntura.'
    ],
    0,
    'medium'
  ),
  -- 36
  (
    v_disc_id,
    'Sobre as técnicas de introdução de agulhas, assinale a alternativa INCORRETA:',
    ARRAY[
      'Pode-se utilizar pressão da unha para facilitar a inserção.',
      'Pode-se utilizar tubo guia para introdução da agulha.',
      'A pele pode ser esticada durante a inserção.',
      'Todas as agulhas devem obrigatoriamente ser inseridas a 90°.',
      'Algumas regiões exigem angulações específicas.'
    ],
    3,
    'medium'
  ),
  -- 37
  (
    v_disc_id,
    'Em relação aos ângulos de inserção das agulhas, assinale a alternativa CORRETA:',
    ARRAY[
      'A inserção perpendicular corresponde aproximadamente a 90°.',
      'Inserções oblíquas nunca são utilizadas.',
      'Inserções superficiais são sempre proibidas.',
      'Todos os pontos utilizam o mesmo ângulo de inserção.',
      'A anatomia da região não interfere no ângulo utilizado.'
    ],
    0,
    'medium'
  ),
  -- 38
  (
    v_disc_id,
    'Sobre a pulsologia chinesa, assinale a alternativa CORRETA:',
    ARRAY[
      'O pulso é avaliado em apenas um ponto do punho.',
      'Cada dedo do examinador avalia regiões energéticas específicas.',
      'O pulso profundo corresponde exclusivamente ao Yang.',
      'O pulso superficial nunca é utilizado na avaliação.',
      'O exame de pulso não possui relação com os órgãos internos.'
    ],
    1,
    'medium'
  ),
  -- 39
  (
    v_disc_id,
    'Em relação às profundidades do pulso, assinale a alternativa INCORRETA:',
    ARRAY[
      'O nível superficial relaciona-se ao Yang.',
      'O nível profundo relaciona-se ao Yin.',
      'O nível médio pode relacionar-se ao Sangue.',
      'O pulso profundo é avaliado com pressão mais intensa.',
      'O nível superficial é avaliado com pressão máxima.'
    ],
    4,
    'medium'
  ),
  -- 40
  (
    v_disc_id,
    'Sobre o exame da língua, assinale a alternativa CORRETA:',
    ARRAY[
      'A ponta da língua relaciona-se ao Rim.',
      'As laterais relacionam-se ao Fígado e Vesícula Biliar.',
      'A raiz da língua relaciona-se ao Pulmão.',
      'O centro da língua relaciona-se ao Coração.',
      'A língua não possui relação diagnóstica com os órgãos internos.'
    ],
    1,
    'medium'
  ),
  -- 41
  (
    v_disc_id,
    'Em relação ao Shen, assinale a alternativa CORRETA:',
    ARRAY[
      'O Shen não possui relação com o Coração.',
      'Alterações do Shen podem refletir-se no estado mental e emocional.',
      'O Shen relaciona-se exclusivamente ao sistema respiratório.',
      'O Shen não sofre influência do Sangue.',
      'O Shen é avaliado apenas pela palpação.'
    ],
    1,
    'medium'
  ),
  -- 42
  (
    v_disc_id,
    'Sobre os Zang Fu, assinale a alternativa INCORRETA:',
    ARRAY[
      'Os órgãos Zang possuem natureza predominantemente Yin.',
      'As vísceras Fu possuem natureza predominantemente Yang.',
      'O Fígado pertence aos órgãos Zang.',
      'O Estômago pertence às vísceras Fu.',
      'O Coração pertence às vísceras Fu.'
    ],
    4,
    'medium'
  ),
  -- 43
  (
    v_disc_id,
    'Assinale a alternativa CORRETA sobre o Baço:',
    ARRAY[
      'Governa os tendões.',
      'Controla o livre fluxo do Qi.',
      'Governa a transformação e o transporte.',
      'Armazena a Essência.',
      'Abre-se nos ouvidos.'
    ],
    2,
    'medium'
  ),
  -- 44
  (
    v_disc_id,
    'Em relação ao Fígado, assinale a alternativa CORRETA:',
    ARRAY[
      'Armazena a Essência.',
      'Governa o Sangue e o livre fluxo do Qi.',
      'Governa exclusivamente os ossos.',
      'Não possui relação com emoções.',
      'Relaciona-se ao elemento Metal.'
    ],
    1,
    'medium'
  ),
  -- 45
  (
    v_disc_id,
    'Sobre o Rim, assinale a alternativa INCORRETA:',
    ARRAY[
      'Armazena a Essência.',
      'Relaciona-se ao crescimento e reprodução.',
      'Governa os ossos.',
      'Abre-se nos ouvidos.',
      'Pertence ao elemento Fogo.'
    ],
    4,
    'medium'
  ),
  -- 46
  (
    v_disc_id,
    'Complete corretamente: Na Medicina Tradicional Chinesa, o Pulmão abre-se no(a) __________.',
    ARRAY[
      'ouvido',
      'nariz',
      'boca',
      'olhos',
      'língua'
    ],
    1,
    'medium'
  ),
  -- 47
  (
    v_disc_id,
    'Sobre os pontos Yuan, assinale a alternativa CORRETA:',
    ARRAY[
      'São utilizados apenas em síndromes agudas.',
      'Não possuem relação com o Qi Original.',
      'Podem ser utilizados em excesso e deficiência.',
      'Localizam-se apenas no dorso.',
      'Nunca são associados aos pontos Luo.'
    ],
    2,
    'medium'
  ),
  -- 48
  (
    v_disc_id,
    'Em relação aos pontos Luo, assinale a alternativa CORRETA:',
    ARRAY[
      'Fazem ligação entre meridianos acoplados.',
      'São utilizados apenas para dor muscular.',
      'Não possuem função energética.',
      'Localizam-se exclusivamente nos pés.',
      'Não podem ser utilizados em distúrbios emocionais.'
    ],
    0,
    'medium'
  ),
  -- 49
  (
    v_disc_id,
    'Sobre Auriculoterapia Chinesa, assinale a alternativa CORRETA:',
    ARRAY[
      'O pavilhão auricular não possui representação corporal.',
      'A Auriculoterapia é considerada um microssistema terapêutico.',
      'Apenas agulhas podem ser utilizadas na auriculoterapia.',
      'A auriculoterapia não possui relação com a MTC.',
      'O diagnóstico auricular não possui valor clínico.'
    ],
    1,
    'medium'
  ),
  -- 50
  (
    v_disc_id,
    'Em relação aos materiais utilizados na Auriculoterapia, assinale a alternativa INCORRETA:',
    ARRAY[
      'Podem ser utilizadas sementes.',
      'Podem ser utilizadas esferas metálicas.',
      'Pode-se utilizar micropore.',
      'Não há necessidade de higienização do pavilhão auricular.',
      'Podem ser utilizadas agulhas específicas.'
    ],
    3,
    'medium'
  ),
  -- 51
  (
    v_disc_id,
    'Em relação à Auriculoterapia Chinesa, assinale a alternativa CORRETA:',
    ARRAY[
      'O pavilhão auricular possui relação apenas com o sistema nervoso central.',
      'A auriculoterapia atua exclusivamente em doenças emocionais.',
      'O pavilhão auricular apresenta correspondência reflexa com todo o organismo.',
      'Apenas médicos podem aplicar auriculoterapia.',
      'A auriculoterapia não utiliza diagnóstico energético.'
    ],
    2,
    'medium'
  ),
  -- 52
  (
    v_disc_id,
    'Sobre os mecanismos de ação da Auriculoterapia, assinale a alternativa INCORRETA:',
    ARRAY[
      'Relaciona-se ao sistema nervoso central.',
      'Relaciona-se aos canais e colaterais.',
      'Relaciona-se ao sistema neurovegetativo.',
      'Atua exclusivamente por efeito placebo.',
      'Pode relacionar-se ao sistema Zang Fu.'
    ],
    3,
    'medium'
  ),
  -- 53
  (
    v_disc_id,
    'Em relação aos fatores patogênicos, assinale a alternativa CORRETA:',
    ARRAY[
      'O Vento caracteriza-se por fixidez dos sintomas.',
      'A Umidade costuma gerar sensação de leveza corporal.',
      'O Frio tende a provocar contração e dor.',
      'O Calor reduz a atividade metabólica.',
      'A Secura aumenta excessivamente os líquidos corporais.'
    ],
    2,
    'medium'
  ),
  -- 54
  (
    v_disc_id,
    'Assinale a alternativa INCORRETA sobre o fator patogênico Vento:',
    ARRAY[
      'O Vento pode migrar pelo corpo.',
      'O Vento frequentemente associa-se a outros fatores patogênicos.',
      'O Vento pode provocar tremores e espasmos.',
      'O Vento caracteriza-se exclusivamente por sintomas fixos.',
      'O Vento costuma acometer a parte superior do corpo.'
    ],
    3,
    'medium'
  ),
  -- 55
  (
    v_disc_id,
    'Sobre o fator patogênico Umidade, assinale a alternativa CORRETA:',
    ARRAY[
      'Provoca sintomas leves e secos.',
      'Relaciona-se frequentemente à sensação de peso corporal.',
      'Produz melhora rápida e imediata.',
      'Está sempre associada ao Calor.',
      'Nunca acomete articulações.'
    ],
    1,
    'medium'
  ),
  -- 56
  (
    v_disc_id,
    'Complete corretamente: O fator patogênico que tende a consumir líquidos corporais e provocar ressecamento é a(o) __________.',
    ARRAY[
      'Umidade',
      'Frio',
      'Vento',
      'Secura',
      'Água'
    ],
    3,
    'medium'
  ),
  -- 57
  (
    v_disc_id,
    'Em relação ao Calor Interior, assinale a alternativa CORRETA:',
    ARRAY[
      'Pode manifestar sede intensa e irritabilidade.',
      'Produz língua pálida e úmida.',
      'Produz pulso lento.',
      'Está sempre relacionado ao Frio.',
      'Nunca provoca insônia.'
    ],
    0,
    'medium'
  ),
  -- 58
  (
    v_disc_id,
    'Sobre Deficiência de Yang, assinale a alternativa CORRETA:',
    ARRAY[
      'Sensação intensa de calor é manifestação típica.',
      'O paciente apresenta preferência por bebidas geladas.',
      'Pode ocorrer frio corporal e cansaço.',
      'O pulso tende a ser rápido e cheio.',
      'Não há relação com deficiência funcional.'
    ],
    2,
    'medium'
  ),
  -- 59
  (
    v_disc_id,
    'Em relação à Deficiência de Yin, assinale a alternativa CORRETA:',
    ARRAY[
      'Caracteriza-se exclusivamente por excesso de frio.',
      'Pode apresentar calor vazio e sudorese noturna.',
      'Produz língua espessa e oleosa.',
      'Produz ausência completa de sede.',
      'Não possui relação com ressecamento.'
    ],
    1,
    'medium'
  ),
  -- 60
  (
    v_disc_id,
    'Assinale a alternativa INCORRETA sobre Estagnação de Qi:',
    ARRAY[
      'Pode causar distensão e dor.',
      'Pode sofrer influência emocional.',
      'O Fígado frequentemente participa desse padrão.',
      'A dor tende a ser fixa e perfurante exclusivamente.',
      'Pode provocar alterações digestivas.'
    ],
    3,
    'medium'
  ),
  -- 61
  (
    v_disc_id,
    'Sobre Estase de Sangue (Xue), assinale a alternativa CORRETA:',
    ARRAY[
      'A dor costuma ser fixa e localizada.',
      'A língua tende a ser extremamente pálida.',
      'Não possui relação com traumas.',
      'Nunca ocorre em doenças crônicas.',
      'Não pode coexistir com estagnação de Qi.'
    ],
    0,
    'medium'
  ),
  -- 62
  (
    v_disc_id,
    'Em relação ao Triplo Aquecedor, assinale a alternativa CORRETA:',
    ARRAY[
      'É considerado um órgão Zang.',
      'Não possui relação com circulação energética.',
      'Participa da transformação e circulação dos líquidos.',
      'Relaciona-se exclusivamente ao sistema digestório.',
      'Não pertence aos meridianos Yang.'
    ],
    2,
    'medium'
  ),
  -- 63
  (
    v_disc_id,
    'Sobre o meridiano do Estômago, assinale a alternativa CORRETA:',
    ARRAY[
      'É um meridiano Yin do pé.',
      'Inicia-se no tórax.',
      'Pertence aos meridianos Yang do pé.',
      'Acopla-se ao Pulmão.',
      'Não possui relação com digestão.'
    ],
    2,
    'medium'
  ),
  -- 64
  (
    v_disc_id,
    'Assinale a alternativa INCORRETA sobre o meridiano da Bexiga:',
    ARRAY[
      'É um meridiano Yang do pé.',
      'Possui trajeto posterior no corpo.',
      'Relaciona-se ao elemento Água.',
      'Acopla-se ao Rim.',
      'É um meridiano Yin da mão.'
    ],
    4,
    'medium'
  ),
  -- 65
  (
    v_disc_id,
    'Em relação aos meridianos Yin do pé, assinale a alternativa CORRETA:',
    ARRAY[
      'Intestino Grosso, Triplo Aquecedor e Intestino Delgado.',
      'Baço, Fígado e Rim.',
      'Pulmão, Coração e Pericárdio.',
      'Estômago, Bexiga e Vesícula Biliar.',
      'Coração, Estômago e Rim.'
    ],
    1,
    'medium'
  ),
  -- 66
  (
    v_disc_id,
    'Sobre Biossegurança em Acupuntura, assinale a alternativa CORRETA:',
    ARRAY[
      'As agulhas podem ser reutilizadas após limpeza simples.',
      'O uso de álcool 70% pode auxiliar na assepsia da pele.',
      'Não há necessidade de higienização das mãos.',
      'O descarte de agulhas pode ser feito no lixo comum.',
      'Luvas nunca são necessárias.'
    ],
    1,
    'medium'
  ),
  -- 67
  (
    v_disc_id,
    'Assinale a alternativa INCORRETA sobre agulhas de acupuntura:',
    ARRAY[
      'Existem diferentes tamanhos e espessuras.',
      'Devem ser estéreis e descartáveis.',
      'Podem variar conforme a região tratada.',
      'Todas possuem exatamente o mesmo comprimento.',
      'A escolha depende da técnica utilizada.'
    ],
    3,
    'medium'
  ),
  -- 68
  (
    v_disc_id,
    'Em relação à técnica de tonificação, assinale a alternativa CORRETA:',
    ARRAY[
      'É utilizada apenas em síndromes de excesso.',
      'Busca fortalecer condições de deficiência energética.',
      'Tem como objetivo dispersar calor pleno exclusivamente.',
      'Nunca utiliza moxabustão.',
      'Não possui relação com o Qi.'
    ],
    1,
    'medium'
  ),
  -- 69
  (
    v_disc_id,
    'Sobre a técnica de dispersão, assinale a alternativa CORRETA:',
    ARRAY[
      'Busca reduzir condições de excesso energético.',
      'É utilizada exclusivamente em deficiência de Yang.',
      'Não pode utilizar rotação da agulha.',
      'Não possui relação com estagnações.',
      'É proibida em dores.'
    ],
    0,
    'medium'
  ),
  -- 70
  (
    v_disc_id,
    'Em relação ao diagnóstico pela língua, assinale a alternativa INCORRETA:',
    ARRAY[
      'A língua pode refletir condições internas do organismo.',
      'A coloração do corpo da língua possui importância diagnóstica.',
      'O revestimento lingual pode auxiliar na identificação de padrões.',
      'A língua não sofre influência do estado energético interno.',
      'A umidade da língua pode ser observada durante a avaliação.'
    ],
    3,
    'medium'
  ),
  -- 71
  (
    v_disc_id,
    'Sobre o elemento Madeira, assinale a alternativa CORRETA:',
    ARRAY[
      'Relaciona-se ao Pulmão.',
      'Relaciona-se à emoção da raiva.',
      'Possui sabor amargo.',
      'Está associado ao outono.',
      'Relaciona-se ao nariz.'
    ],
    1,
    'medium'
  ),
  -- 72
  (
    v_disc_id,
    'Complete corretamente: O elemento associado ao Coração e ao verão é o elemento __________.',
    ARRAY[
      'Água',
      'Terra',
      'Metal',
      'Madeira',
      'Fogo'
    ],
    4,
    'medium'
  ),
  -- 73
  (
    v_disc_id,
    'Em relação ao elemento Metal, assinale a alternativa CORRETA:',
    ARRAY[
      'Relaciona-se ao Fígado.',
      'Relaciona-se ao inverno.',
      'Relaciona-se ao Pulmão e Intestino Grosso.',
      'Seu sabor é o salgado.',
      'Relaciona-se à emoção do medo.'
    ],
    2,
    'medium'
  ),
  -- 74
  (
    v_disc_id,
    'Assinale a alternativa INCORRETA sobre o elemento Terra:',
    ARRAY[
      'Relaciona-se ao Baço e Estômago.',
      'Relaciona-se à Umidade.',
      'Relaciona-se ao pensamento excessivo.',
      'Relaciona-se ao sabor doce.',
      'Relaciona-se ao inverno.'
    ],
    4,
    'medium'
  ),
  -- 75
  (
    v_disc_id,
    'Sobre os pontos Mu (Alarme), assinale a alternativa CORRETA:',
    ARRAY[
      'Localizam-se predominantemente na região dorsal.',
      'Relacionam-se aos órgãos e vísceras na região anterior do corpo.',
      'Não possuem valor diagnóstico.',
      'São utilizados apenas em doenças agudas.',
      'Não possuem relação com os Zang Fu.'
    ],
    1,
    'medium'
  ),
  -- 76
  (
    v_disc_id,
    'Em relação aos pontos Shu dorsais, assinale a alternativa CORRETA:',
    ARRAY[
      'Localizam-se predominantemente na região posterior do tronco.',
      'São exclusivos dos membros inferiores.',
      'Não possuem relação com órgãos internos.',
      'Localizam-se apenas no abdome.',
      'Não podem ser dolorosos à palpação.'
    ],
    0,
    'medium'
  ),
  -- 77
  (
    v_disc_id,
    'Assinale a alternativa CORRETA sobre os pontos Xi (Fenda):',
    ARRAY[
      'São utilizados especialmente em condições agudas e dolorosas.',
      'Não possuem relação com Sangue.',
      'São utilizados exclusivamente em deficiência.',
      'Localizam-se apenas no tórax.',
      'Não possuem aplicação clínica.'
    ],
    0,
    'medium'
  ),
  -- 78
  (
    v_disc_id,
    'Sobre o ciclo de geração dos Cinco Elementos, assinale a alternativa CORRETA:',
    ARRAY[
      'Água gera Metal.',
      'Madeira gera Fogo.',
      'Metal gera Fogo.',
      'Terra gera Água diretamente.',
      'Fogo gera Madeira.'
    ],
    1,
    'medium'
  ),
  -- 79
  (
    v_disc_id,
    'Em relação ao ciclo de controle dos Cinco Elementos, assinale a alternativa CORRETA:',
    ARRAY[
      'Água controla Fogo.',
      'Madeira controla Metal.',
      'Fogo controla Água.',
      'Metal controla Fogo.',
      'Terra controla Madeira.'
    ],
    0,
    'medium'
  ),
  -- 80
  (
    v_disc_id,
    'Assinale a alternativa INCORRETA sobre Medicina Tradicional Chinesa:',
    ARRAY[
      'Considera a integração entre corpo, mente e energia.',
      'Utiliza métodos diagnósticos como língua e pulso.',
      'Baseia-se apenas em exames laboratoriais.',
      'Utiliza conceitos como Yin-Yang e Cinco Elementos.',
      'Considera o equilíbrio energético fundamental para a saúde.'
    ],
    2,
    'medium'
  );

  RAISE NOTICE 'Inseridas 80 questões na disciplina "Prova" (curso Acupuntura na Medicina Tradicional Chinesa).';
END $$;
