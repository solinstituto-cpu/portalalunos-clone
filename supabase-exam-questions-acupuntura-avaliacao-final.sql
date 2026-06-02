-- =============================================================================
-- Migração: Avaliação Final — Acupuntura na Medicina Tradicional Chinesa
-- Disciplina alvo: "Prova" do curso "Acupuntura na Medicina Tradicional Chinesa"
-- 20 questões de múltipla escolha (a–e).
-- =============================================================================
-- Como rodar:
--   1) Garanta que existe a coluna image_url (rode supabase-exam-questions-image.sql).
--   2) Rode este script no SQL Editor do Supabase.
--   3) As questões com imagem (5, 6, 9) ficam marcadas com [QUESTÃO COM IMAGEM]
--      no enunciado — depois edite a questão pela tela "Provas → Banco de
--      Questões" e anexe a imagem (campo "Imagem da pergunta").
-- =============================================================================

DO $$
DECLARE
  v_course_id uuid;
  v_disc_id uuid;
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

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  VALUES
  (
    v_disc_id,
    'Quais palavras preenchem respectivamente de maneira correta as lacunas no texto abaixo: O Sangue (Xue) tem sua origem no Baço-Pâncreas (Pi) que extrai o ____________ com o auxílio do Estômago (Wei). O Qi dos Alimentos (Gu Qi) ____________ para os Pulmões (Fei) onde une-se ao ____________ formando o ____________ no Aquecedor Superior.',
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
  (
    v_disc_id,
    'Com relação às funções dos Órgãos e Vísceras, qual das alternativas abaixo está INCORRETA?',
    ARRAY[
      'A função "Controla o livre fluxo e a propagação do Qi" é atribuída ao Fígado.',
      'A função "Manter o sangue (Xue) dentro dos vasos" é atribuída ao Baço.',
      'A função "Armazena a Essência" é atribuída ao Rim.',
      'A função "Governar a transformação e o transporte" é atribuída ao Coração.',
      'A função "Governar o Qi" é atribuída ao Pulmão.'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'Com relação às características de cada elemento, assinale a alternativa INCORRETA:',
    ARRAY[
      'O elemento Madeira está associado à primavera, ao vento, ao azedo, ao verde, a alma etérea e aos olhos.',
      'O elemento Terra está associado à canícula, a umidade, ao doce, ao pensamento e à boca.',
      'O elemento Água está associado ao inverno, ao frio, ao salgado, à força de vontade e aos ouvidos.',
      'O elemento Fogo está associado ao verão, ao calor, ao picante, à mente e à fala.',
      'O elemento Metal está associado ao outono, à secura, ao picante, à alma corpórea e ao nariz.'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'Com relação às polaridades Yin e Yang, qual das alternativas abaixo NÃO faz a correta correspondência?',
    ARRAY[
      'Externo - Yang; Superior - Yang; Cabeça - Yang; Tronco - Yin; Interno - Yin; Inferior - Yang;',
      'Superfície póstero-lateral - Yang; Superfície ântero-medial - Yin; Costas - Yang; Frente - Yin;',
      'Interno - Yin; Inferior - Yin; Superfície ântero-medial - Yin; Costas - Yang; Frente - Yin;',
      'Calor - Yang; Frio - Yin; Dia - Yang; Noite - Yin; Céu - Yang; Atividade - Yang;',
      'Terra - Yin; Descanso - Yin; Matéria - Yin; Energia - Yang.'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    '[QUESTÃO COM IMAGEM — anexe a figura editando a questão] Conforme a figura, marque a alternativa correta das respectivas relações das posições dos sistemas energéticos na pulsologia chinesa e as letras da figura.',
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
  (
    v_disc_id,
    '[QUESTÃO COM IMAGEM — anexe a figura editando a questão] Com relação à figura, assinale a alternativa que traz a correta correspondência entre as áreas da língua e os respectivos sistemas energéticos.',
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
  (
    v_disc_id,
    'Quais das síndromes energéticas abaixo NÃO justificam um quadro de escoliose?',
    ARRAY[
      'Deficiência da Essência do Rim;',
      'Deficiência do Qi do Baço;',
      'Estagnação do Qi do Fígado;',
      'Ascensão do Yang do Rim;',
      'Estase de Sangue.'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'Paciente relata dor intensa nas costas, nas áreas entre T9 e T10. Segundo a Medicina Chinesa, qual sistema energético está envolvido nesse desequilíbrio?',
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
  (
    v_disc_id,
    '[QUESTÃO COM IMAGEM — anexe a figura editando a questão] Com relação aos pontos de alarme (Mo), de acordo com a figura, assinale a alternativa que faz a correta correspondência destes com seus respectivos sistemas energéticos.',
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
  (
    v_disc_id,
    'A Mente (Shen) para a medicina chinesa é dividida em 5 aspectos, cada um relacionado a um dos elementos da medicina chinesa. Quanto a estas estruturas, assinale a alternativa INCORRETA:',
    ARRAY[
      'A Alma Etérea é responsável pelo sono, sonhos, desejos, planejamento e projeções e está associada ao Fígado.',
      'A Alma Corpórea é responsável pelos sentidos, atividade fisiológica e a infância e está associada ao Pulmão.',
      'O Pensamento é responsável pela memória, estudos, concentração, foco e está associado ao Baço.',
      'A Força de Vontade está responsável pela determinação, coerência, perseverança, criatividade e está associada ao Rim.',
      'A Consciência age como maestra das outras esferas psíquicas, está associada ao elemento fogo e a ansiedade.'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'Em relação à Moxaterapia, qual das alternativas abaixo está INCORRETA?',
    ARRAY[
      'Pode-se utilizar o gengibre fatiado e previamente furado como suporte ao cone de moxa.',
      'Pode-se utilizar moxabustão na região da lombar em pacientes com sinais de deficiência e doenças crônicas.',
      'A aplicação da moxaterapia tem por finalidade combater doenças provocadas pelo calor perverso.',
      'Nas mulheres grávidas, não devemos usar a moxa na região do abdome e lombar, nem nos pontos proibidos para as grávidas.',
      'Pode-se utilizar a moxabustão para aquecer a agulha nos pontos da acupuntura.'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'Em relação à Ventosaterapia, qual das alternativas abaixo está INCORRETA?',
    ARRAY[
      'A prática da ventosa aplicada nas costas no trajeto do meridiano da bexiga pode ser utilizada para o diagnóstico.',
      'Após a prática da ventosa a coloração varia de laranja fraco ao azul escuro. Quanto mais saudável for a pessoa, mais fraca a coloração. Quanto mais intoxicado e doente, mais forte a tonalidade, levando mais tempo para desaparecer.',
      'Após a prática da ventosa, verificando a localização das manchas roxas, é possível diagnosticar os órgãos em estagnação de sangue.',
      'Após a prática da ventosa é comum o aparecimento de bolhas que devem ser tratadas como se fossem queimaduras.',
      'As pessoas que fazem este tratamento pela primeira vez devem ser orientadas em relação ao possível surgimento de manchas que indicam que as toxinas já estão sendo eliminadas, e o corpo em breve estará saudável.'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'Em relação à técnica de Gua Shá, qual das alternativas abaixo está INCORRETA?',
    ARRAY[
      'O Gua Shá tem efeitos tão benéficos como o da massagem, da Moxabustão ou das terapias de oxigenação e da estimulação do sistema imunológico.',
      'O Gua Shá pode ser feito com cuidado onde haja presença de lesões internas na pele.',
      'Os estímulos do Gua Shá podem ser realizados com o uso específico de pequenas placas de jade, osso polido ou mesmo com as mãos.',
      'O Gua Shá complementa bem as técnicas de terapias manuais e a acupuntura, podendo ser utilizada substituindo o uso de agulhas.',
      'Gua Shá é uma popular técnica terapêutica chinesa, que consiste em estimular a superfície da pele (epiderme) para mobilizar o Qi (Bioenergia), Xue (Energia Sanguínea), para assim promover a eliminação da energia perversa.'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'Com relação às categorias de pontos, qual das alternativas abaixo está INCORRETA?',
    ARRAY[
      'Os Pontos Fontes são o local onde o Qi Original permanece e podem ser usados em casos de excesso e deficiência.',
      'Os Pontos de Conexão fazem as conexões entre os meridianos acoplados e devem ser usados junto com os pontos fontes.',
      'Os Pontos Xi (fenda) são o local onde há o acúmulo de energia quando os meridianos estão com distúrbios energéticos e os órgãos que lhes são correspondentes apresentam problemas agudos, sendo sensíveis e dolorosos à palpação, por isso podem ser utilizados para diagnóstico.',
      'Os Pontos Bei Shu (assentimentos) são pontos reflexos na região frontal do corpo. Podem ser usados para a regulação de órgão ou víscera. Em síndromes de excesso ou falta.',
      'Os pontos Ho (reunião inferior) são os pontos situados nos canais de Energia Yang dos membros inferiores e que correspondem às seis vísceras, sendo usados para tratá-las.'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'Em relação à técnica de Sangria, qual das alternativas abaixo está INCORRETA?',
    ARRAY[
      'A indicação da sangria é aplicada principalmente para casos de estagnação de Qi (Energia Vital) e do Xue (porção energética do sangue) que geram quadros de excesso de calor, tratando doenças causadas pela estagnação de energias perversas.',
      'O papel dessa técnica de sangria é drenar o calor do corpo, ativar a circulação do sangue (Xue) e diminuir o edema, aliviando as dores.',
      'A técnica de Sangria consiste na perfuração dos capilares dos vasos sanguíneos ou das veias superficiais.',
      'A sangria não pode ser feita com as agulhas tradicionais finas e longas.',
      'Promove o equilíbrio geral do paciente, o ajuste energético entre a circulação do Qi (bioenergético) e do sangue (Xue).'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'Com relação às técnicas de agulhamento, assinale a alternativa INCORRETA:',
    ARRAY[
      'Pinçar com a mão esquerda, pressionar com a mão esquerda, esticar com a mão esquerda, combinar a mão direita com a mão esquerda são os 4 métodos geralmente descritos.',
      'São 9 as agulhas clássicas, cada uma tem uma finalidade terapêutica diferente.',
      'Quando a agulha é inserida a favor do fluxo energético do meridiano há uma facilitação da circulação de energia pelo meridiano.',
      'Há um estímulo de tonificação quando agulha inserida é rotacionada em sentido horário.',
      'Com relação ao tempo de permanência das agulhas no paciente, deve deixar um período maior (cerca de 40 minutos) quando o objetivo for tonificar os pontos de acupuntura.'
    ],
    4,
    'medium'
  ),
  (
    v_disc_id,
    'Com relação aos vasos maravilhosos é incorreto afirmar:',
    ARRAY[
      'São indicados quando há problemas simultâneos em vários canais.',
      'São indicados quando há condições simples, agudas e com apenas um sistema acometido.',
      'São indicados para envolvimento de um órgão interno com um canal diferente.',
      'São indicados para alguns problemas mentais e neurológicos.',
      'São indicados para situações confusas de Calor/Frio e Deficiência/Excesso.'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'Qual das combinações das técnicas Shu-Mo-Yuan NÃO está correta?',
    ARRAY[
      'B18, F14 e F3 para tratar o Fígado.',
      'B15, VC17 e C7 para tratar o Coração.',
      'B23, VB25 e R3 para tratar o Rim.',
      'B20, F13 e BP3 para tratar o Baço.',
      'B13, P1 e P9 para tratar o Pulmão.'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'Os sintomas: respiração fraca, corpo frio, temor ao frio, melhorado pelo calor, mente abatida, rosto descorado, desejo de bebidas quentes são típicos de qual síndrome energética?',
    ARRAY[
      'Excesso de Yin',
      'Deficiência de Yin',
      'Excesso de Yang',
      'Deficiência de Yang',
      'Excesso de Yin e Yang'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'O entendimento dos desequilíbrios emocionais nos ajuda a percebermos quais elementos estão em desequilíbrio. Baseando-se nisso, assinale a alternativa que relacione de forma correta as emoções a seus respectivos sistemas energéticos.',
    ARRAY[
      'Medo - Rim; Tristeza - Pulmão; Raiva - Fígado; Pensamentos Fixos - Rim; Agitação - Coração.',
      'Alegria - Fígado; Preocupação - Baço; Depressão - Pulmão; Medo - Rim.',
      'Medo - Rim; Tristeza - Baço; Raiva - Fígado; Pensamentos Fixos - Baço; Nervosismo - Coração.',
      'Raiva - Fígado; Euforia - Coração; Preocupação - Baço; Melancolia - Pulmão; Pânico - Rim.',
      'Ressentimento - Fígado; Alegria - Coração; Medo - Pulmão; Ansiedade - Coração; Preocupação - Baço.'
    ],
    3,
    'medium'
  );

  RAISE NOTICE 'Inseridas 20 questões na disciplina % (curso %).', v_disc_id, v_course_id;
END $$;
