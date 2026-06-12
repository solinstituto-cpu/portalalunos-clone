-- =============================================================================
-- PROVA (banco de questões): Feng Shui
-- Disciplina: EAD - Feng Shui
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
  WHERE lower(trim(name)) = lower(trim('EAD - Feng Shui'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('EAD - Feng Shui'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "EAD - Feng Shui" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Qual o significado literal do termo chinês "Feng Shui"?',
    'O Feng Shui é uma técnica milenar desenvolvida há mais de quantos anos?',
    'Como é denominada a energia vital que existe em nós e no meio ambiente?',
    'Na Escola da Forma, qual animal representa a proteção infinita e deve ficar posicionado atrás da construção?',
    'Qual cor é associada ao elemento Fogo e simboliza entusiasmo e paixão?',
    'O que representa o símbolo "Flor de Lótus" para os chineses?',
    'Segundo a tabela de cristais do Feng Shui, qual pedra é indicada para fortalecer a área do Trabalho?',
    'Segundo o Feng Shui, como o CH''I deve fluir pelos espaços?',
    'Qual o principal instrumento da Escola do Chapéu Negro para avaliar os ambientes?',
    'Qual planta é recomendada especificamente para a área do Sucesso?',
    'Quantas áreas de interesse da vida (Guás) compõem o Bá-Guá?',
    'O elemento "Madeira" é representado por qual forma geométrica?',
    'Qual aroma é indicado para trazer prosperidade ao local?',
    'No Ciclo Construtivo dos cinco elementos, a Madeira produz o:',
    'O que são as chamadas "setas invisíveis" ou "venenosas" no Feng Shui?',
    'Qual é a cura recomendada para vigas de sustentação que "empurram" o CH''I para baixo?',
    'Na radiestesia aplicada ao Feng Shui, o termo "Aesthesis" significa:',
    'O gráfico radiestésico Luxor é indicado para:',
    'Para ativar a área da Prosperidade, quais objetos podem ser utilizados?',
    'Qual a recomendação correta para a mesa de jantar, visando a harmonia na sala?',
    'Em relação à cozinha, o que deve haver entre a pia e o fogão para equilibrar os elementos Água e Fogo?',
    'Qual cristal é recomendado para fortalecer a área dos Amigos e Viagens no Bá-Guá?',
    'Qual cor é considerada a "ausência de cor" e deve ser usada apenas em detalhes para não tornar o ambiente opressivo?',
    'O símbolo "Sapo - Kaeru" deve ser posicionado de que forma?',
    'Qual é a função do gráfico radiestésico SCAP (Símbolo Compensador André Philippe)?',
    'Na Escola do Chapéu Negro, como se alinha o Bá-Guá no imóvel?',
    'No Ciclo Destrutivo (ou de controle), o Metal corta a:',
    'De acordo com a numerologia do Feng Shui, qual número necessita de "cura" por ter uma energia não receptiva?',
    'Quais são os componentes que formam os "Três Segredos" no Feng Shui do Budismo Tântrico Tibetano?',
    'O mantra sagrado das seis sílabas utilizado para reforço dos Três Segredos é:',
    'Segundo a numerologia aplicada ao Feng Shui, como se realiza a cura de um número considerado desfavorável?',
    'Na tradição dos Envelopes Vermelhos, quantos envelopes devem ser dados para cada conhecimento transcendental fornecido?',
    'Qual é o procedimento correto ao utilizar o mantra e o pedido escrito para reforço?',
    'Sobre o uso de espelhos na cozinha, onde é recomendado colá-lo?',
    'Qual cuidado deve-se ter com plantas na área do Relacionamento?',
    'O Bá-Guá com Dragão é uma cura para qual finalidade?',
    'Na área da Espiritualidade, qual elemento e qual cor predominam?',
    'O que deve ser evitado no posicionamento da cama para garantir um bom sono?',
    'Qual a recomendação para a limpeza e manutenção de cristais e pedras do Bá-Guá?',
    'Em terrenos ou casas com "áreas faltantes" no Bá-Guá, qual a cura indicada?'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Qual o significado literal do termo chinês "Feng Shui"?', ARRAY['Terra e Fogo.', 'Vento e Água.', 'Céu e Montanha.', 'Energia e Movimento.']::TEXT[], 1, 'easy'),
  ('O Feng Shui é uma técnica milenar desenvolvida há mais de quantos anos?', ARRAY['1000 anos.', '2500 anos.', '6000 anos.', '4000 anos.']::TEXT[], 3, 'easy'),
  ('Como é denominada a energia vital que existe em nós e no meio ambiente?', ARRAY['CH''I.', 'Yin.', 'Yang.', 'SHA.']::TEXT[], 0, 'easy'),
  ('Na Escola da Forma, qual animal representa a proteção infinita e deve ficar posicionado atrás da construção?', ARRAY['Dragão.', 'Tigre.', 'Tartaruga.', 'Fênix.']::TEXT[], 2, 'easy'),
  ('Qual cor é associada ao elemento Fogo e simboliza entusiasmo e paixão?', ARRAY['Amarelo.', 'Vermelho.', 'Laranja.', 'Roxo.']::TEXT[], 1, 'easy'),
  ('O que representa o símbolo "Flor de Lótus" para os chineses?', ARRAY['Pureza, perfeição e o assento sagrado do Buda.', 'Sorte financeira e proteção contra roubos.', 'A união entre o céu e a terra.', 'O ciclo de destruição dos elementos.']::TEXT[], 0, 'easy'),
  ('Segundo a tabela de cristais do Feng Shui, qual pedra é indicada para fortalecer a área do Trabalho?', ARRAY['Ametista.', 'Quartzo Rosa.', 'Hematita.', 'Ônix.']::TEXT[], 3, 'easy'),
  ('Segundo o Feng Shui, como o CH''I deve fluir pelos espaços?', ARRAY['Em linha reta e rápida.', 'De forma ondulante e suave.', 'De forma estagnada e circular.', 'Apenas pelas janelas.']::TEXT[], 1, 'medium'),
  ('Qual o principal instrumento da Escola do Chapéu Negro para avaliar os ambientes?', ARRAY['Bússola (Luo Pan).', 'I Ching.', 'Bá-Guá.', 'Gráficos Radiestésicos.']::TEXT[], 2, 'medium'),
  ('Qual planta é recomendada especificamente para a área do Sucesso?', ARRAY['Bromélias.', 'Lírio-da-paz.', 'Avenca.', 'Jiboia.']::TEXT[], 0, 'medium'),
  ('Quantas áreas de interesse da vida (Guás) compõem o Bá-Guá?', ARRAY['5 áreas.', '7 áreas.', '8 áreas.', '9 áreas.']::TEXT[], 3, 'medium'),
  ('O elemento "Madeira" é representado por qual forma geométrica?', ARRAY['Oval.', 'Triangular.', 'Quadrada.', 'Redonda.']::TEXT[], 0, 'medium'),
  ('Qual aroma é indicado para trazer prosperidade ao local?', ARRAY['Patchouli.', 'Lavanda.', 'Camomila.', 'Canela.']::TEXT[], 3, 'medium'),
  ('No Ciclo Construtivo dos cinco elementos, a Madeira produz o:', ARRAY['Fogo.', 'Metal.', 'Terra.', 'Água.']::TEXT[], 0, 'hard'),
  ('O que são as chamadas "setas invisíveis" ou "venenosas" no Feng Shui?', ARRAY['Vazamentos de água escondidos.', 'Colunas, pilares e cantos de armários apontados para as pessoas.', 'Fiação elétrica exposta.', 'Janelas grandes demais.']::TEXT[], 1, 'hard'),
  ('Qual é a cura recomendada para vigas de sustentação que "empurram" o CH''I para baixo?', ARRAY['Pintar a viga de vermelho.', 'Colocar um espelho embaixo da viga.', 'Colocar duas flautas de bambu logo abaixo da viga.', 'Cobrir a viga com tecido preto.']::TEXT[], 2, 'hard'),
  ('Na radiestesia aplicada ao Feng Shui, o termo "Aesthesis" significa:', ARRAY['Radiação.', 'Sensibilidade.', 'Equilíbrio.', 'Cura.']::TEXT[], 1, 'hard'),
  ('O gráfico radiestésico Luxor é indicado para:', ARRAY['Atrair prosperidade financeira.', 'Ativar a área dos relacionamentos.', 'Neutralizar energias negativas provenientes do solo e promover proteção energética.', 'Potencializar aparelhos eletrônicos.']::TEXT[], 2, 'hard'),
  ('Para ativar a área da Prosperidade, quais objetos podem ser utilizados?', ARRAY['Sino-de-vento, moedas chinesas e objetos dourados.', 'Fotos de amigos e guias espirituais.', 'Velas decorativas e luminárias.', 'Objetos de cerâmica e anjos.']::TEXT[], 0, 'hard'),
  ('Qual a recomendação correta para a mesa de jantar, visando a harmonia na sala?', ARRAY['Deve ser retangular para marcar hierarquias.', 'Deve ter formato redondo ou oval e estar preferencialmente no centro.', 'Deve ficar de costas para a porta de entrada.', 'Deve ser feita de metal escuro.']::TEXT[], 1, 'hard'),
  ('Em relação à cozinha, o que deve haver entre a pia e o fogão para equilibrar os elementos Água e Fogo?', ARRAY['Um cristal de quartzo rosa.', 'Um espelho pequeno.', 'Um objeto de metal.', 'Uma planta ou objeto de madeira.']::TEXT[], 3, 'hard'),
  ('Qual cristal é recomendado para fortalecer a área dos Amigos e Viagens no Bá-Guá?', ARRAY['Quartzo Rosa.', 'Quartzo Azul.', 'Hematita.', 'Ametista.']::TEXT[], 2, 'hard'),
  ('Qual cor é considerada a "ausência de cor" e deve ser usada apenas em detalhes para não tornar o ambiente opressivo?', ARRAY['Cinza.', 'Branco.', 'Azul-marinho.', 'Preto.']::TEXT[], 3, 'hard'),
  ('O símbolo "Sapo - Kaeru" deve ser posicionado de que forma?', ARRAY['Próximo à entrada ou no caixa, com a boca virada para a porta.', 'De costas para a porta de entrada.', 'Dentro do banheiro.', 'Embaixo da cama.']::TEXT[], 0, 'hard'),
  ('Qual é a função do gráfico radiestésico SCAP (Símbolo Compensador André Philippe)?', ARRAY['Absorver e acumular a nocividade de aparelhos elétricos e eletrônicos.', 'Representar o nome de Jesus para proteção.', 'Curar áreas faltantes do Bá-Guá.', 'Aumentar a clarividência do morador.']::TEXT[], 0, 'hard'),
  ('Na Escola do Chapéu Negro, como se alinha o Bá-Guá no imóvel?', ARRAY['Usando o norte magnético da bússola.', 'Tomando como referência a porta de entrada principal.', 'Pelo posicionamento do sol ao meio-dia.', 'Pela localização do quarto de dormir.']::TEXT[], 1, 'hard'),
  ('No Ciclo Destrutivo (ou de controle), o Metal corta a:', ARRAY['Terra.', 'Água.', 'Fogo.', 'Madeira.']::TEXT[], 3, 'hard'),
  ('De acordo com a numerologia do Feng Shui, qual número necessita de "cura" por ter uma energia não receptiva?', ARRAY['Nº 1.', 'Nº 3.', 'Nº 4.', 'Nº 9.']::TEXT[], 2, 'hard'),
  ('Quais são os componentes que formam os "Três Segredos" no Feng Shui do Budismo Tântrico Tibetano?', ARRAY['Radiestesia, Cromoterapia e Aromaterapia.', 'Mudra (gesto), Mantra (oração) e Mente (intenção).', 'Sal grosso, Água e Espelho.', 'Planta, Cristal e Luz.']::TEXT[], 1, 'hard'),
  ('O mantra sagrado das seis sílabas utilizado para reforço dos Três Segredos é:', ARRAY['Nam Myoho Renge Kyo.', 'Om Shanti Shanti.', 'Gate Gate Paragate.', 'Om Mani Padme Hum.']::TEXT[], 3, 'hard'),
  ('Segundo a numerologia aplicada ao Feng Shui, como se realiza a cura de um número considerado desfavorável?', ARRAY['Acrescentando uma letra ao lado do número para modificar sua soma vibracional.', 'Alterando a cor da porta principal do imóvel.', 'Instalando um espelho na entrada principal.', 'Posicionando cristais multifacetados próximos ao número.']::TEXT[], 0, 'hard'),
  ('Na tradição dos Envelopes Vermelhos, quantos envelopes devem ser dados para cada conhecimento transcendental fornecido?', ARRAY['Apenas 1.', '2, 4 ou 8.', '1, 3 ou 9.', 'Sempre 7.']::TEXT[], 2, 'hard'),
  ('Qual é o procedimento correto ao utilizar o mantra e o pedido escrito para reforço?', ARRAY['Escrever a caneta vermelha e guardar na carteira.', 'Escrever a lápis 3 vezes o mantra e o pedido na afirmativa, colocando sob o colchão.', 'Queimar o papel imediatamente após escrever.', 'Enterrar o papel em um vaso de flores.']::TEXT[], 1, 'hard'),
  ('Sobre o uso de espelhos na cozinha, onde é recomendado colá-lo?', ARRAY['De frente para a porta da cozinha.', 'Dentro do armário de mantimentos.', 'Embaixo da pia.', 'Na parede de trás do fogão, refletindo as chamas.']::TEXT[], 3, 'hard'),
  ('Qual cuidado deve-se ter com plantas na área do Relacionamento?', ARRAY['Usar apenas plantas de cor azul.', 'Usar plantas de alturas variadas como o Fícus.', 'Nunca utilizar elementos ou plantas pontiagudas nesse local.', 'Usar apenas plantas aquáticas.']::TEXT[], 2, 'hard'),
  ('O Bá-Guá com Dragão é uma cura para qual finalidade?', ARRAY['Melhorar o sono.', 'Neutralizar energias negativas e atrair sorte pessoal (ativar o Sucesso).', 'Curar banheiros.', 'Limpar a energia de eletrônicos.']::TEXT[], 1, 'hard'),
  ('Na área da Espiritualidade, qual elemento e qual cor predominam?', ARRAY['Elemento Terra e cor Azul.', 'Elemento Água e cor Preta.', 'Elemento Madeira e cor Verde.', 'Elemento Metal e cor Branca.']::TEXT[], 0, 'hard'),
  ('O que deve ser evitado no posicionamento da cama para garantir um bom sono?', ARRAY['Ficar de frente para a janela.', 'Usar lençóis de algodão.', 'Ficar encostada na parede do banheiro.', 'Ter visão da porta do quarto.']::TEXT[], 2, 'hard'),
  ('Qual a recomendação para a limpeza e manutenção de cristais e pedras do Bá-Guá?', ARRAY['Limpar apenas uma vez por ano.', 'Ferver em água corrente.', 'Limpar no máximo a cada 3 meses e reforçar a intenção.', 'Deixar sempre expostos ao sol do meio-dia.']::TEXT[], 2, 'hard'),
  ('Em terrenos ou casas com "áreas faltantes" no Bá-Guá, qual a cura indicada?', ARRAY['Construir um muro mais alto.', 'Pintar a casa toda de branco.', 'Mudar a porta de entrada de lugar.', 'Colocação de espelhos, cristais multifacetados ou plantas naturais.']::TEXT[], 3, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (EAD - Feng Shui).', 40;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Feng Shui%';
