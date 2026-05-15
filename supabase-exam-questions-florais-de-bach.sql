-- =============================================================================
-- Prova: Florais de Bach (100 questoes, multipla escolha A-D)
-- Disciplina alvo: "Florais de Bach"
-- Execute no SQL Editor do Supabase (apos existir tabela exam_questions).
--
-- correct_answer: indice 0-based na ordem a,b,c,d (conforme gabarito enviado).
-- Idempotencia: remove todas as questoes desta disciplina antes de inserir (reexecucao segura).
-- =============================================================================

INSERT INTO disciplinas (name, description, status)
SELECT
  'Florais de Bach',
  'Terapia vibracional e Florais de Bach (material teorico).',
  'ativa'
WHERE NOT EXISTS (
  SELECT 1 FROM disciplinas WHERE name = 'Florais de Bach'
);

DELETE FROM exam_questions
WHERE disciplina_id = (SELECT id FROM disciplinas WHERE name = 'Florais de Bach' LIMIT 1);

INSERT INTO exam_questions (disciplina_id, question, options, correct_answer, difficulty)
SELECT d.id, q.question, q.options, q.correct_answer, q.difficulty
FROM (
  SELECT id FROM disciplinas WHERE name = 'Florais de Bach' LIMIT 1
) d
CROSS JOIN (VALUES
  ('Segundo o material, a Terapia Vibracional compreende o ser humano como:', ARRAY['Apenas um corpo fisico.', 'Um conjunto harmonico, formado por corpo fisico, mental e emocional.', 'Um organismo separado das emocoes.', 'Um sistema dependente apenas da medicina moderna.']::TEXT[], 1, 'medium'),
  ('Para Edward Bach, a doenca esta relacionada principalmente:', ARRAY['Ao excesso de medicamentos.', 'A falta de alimentacao adequada.', 'Ao conflito entre o Eu Superior e a personalidade.', 'Apenas a heranca genetica.']::TEXT[], 2, 'medium'),
  ('Edward Bach nasceu em:', ARRAY['24 de setembro de 1886.', '27 de novembro de 1936.', '14 de janeiro de 1913.', '1935.']::TEXT[], 0, 'medium'),
  ('Bach formou-se em medicina em:', ARRAY['1906.', '1931.', '1902.', '1912.']::TEXT[], 3, 'medium'),
  ('Antes de desenvolver os florais, Bach trabalhou como:', ARRAY['Fisioterapeuta.', 'Bacteriologista e homeopata.', 'Botanico exclusivamente.', 'Farmaceutico industrial.']::TEXT[], 1, 'medium'),
  ('Bach recebeu forte influencia das ideias de:', ARRAY['Jung.', 'Freud.', 'Hahnemann.', 'Hipocrates.']::TEXT[], 2, 'medium'),
  ('O tratado escrito por Edward Bach em 1931 foi:', ARRAY['Cura-te a ti mesmo.', 'Os Sete Curadores.', 'Liberte-se.', 'Os 38 Florais.']::TEXT[], 0, 'medium'),
  ('Em 1932, Edward Bach escreveu:', ARRAY['Manual de Diagnostico Floral.', 'A Terapia Vibracional.', 'Os Sete Curadores.', 'Liberte-se.']::TEXT[], 3, 'medium'),
  ('A vivenda onde Bach viveu em Oxfordshire, hoje chamada Edward Bach Centre, e:', ARRAY['Usk.', 'Mount Vernon.', 'Moseley.', 'Crickhowell.']::TEXT[], 1, 'medium'),
  ('Os Doze Curadores correspondem:', ARRAY['Aos ultimos florais descobertos por Bach.', 'Aos florais usados somente em emergencias.', 'As primeiras 12 essencias florais ligadas aos tipos de personalidade.', 'Aos florais preparados apenas por fervura.']::TEXT[], 2, 'medium'),
  ('Entre os Doze Curadores estao:', ARRAY['Impatiens, Mimulus e Clematis.', 'Aspen, Larch e Beech.', 'Crab Apple, Mustard e Olive.', 'Walnut, Elm e Pine.']::TEXT[], 0, 'medium'),
  ('Os 4 Auxiliares inicialmente identificados por Bach foram:', ARRAY['Cherry Plum, Rock Rose e Clematis.', 'Vine, Olive e Wild Oat.', 'Impatiens, Mimulus, Clematis e Agrimony.', 'Gorse, Heather, Oak e Rock Water.']::TEXT[], 3, 'medium'),
  ('Depois, Bach acrescentou aos Auxiliares:', ARRAY['Aspen, Beech e Pine.', 'Vine, Olive e Wild Oat.', 'Cherry Plum, Rock Rose e Clematis.', 'Gentian, Cerato e Scleranthus.']::TEXT[], 1, 'medium'),
  ('O Rescue Remedy tambem e chamado de:', ARRAY['Floral Stock.', 'Emergency Water.', 'Five Flowers.', 'Twelve Flowers.']::TEXT[], 2, 'medium'),
  ('O Rescue Remedy e composto por:', ARRAY['5 essencias.', '7 essencias.', '3 essencias.', '12 essencias.']::TEXT[], 0, 'medium'),
  ('Fazem parte do Rescue Remedy:', ARRAY['Crab Apple, Beech, Vine, Vervain e Chicory.', 'Mimulus, Aspen, Red Chestnut, Walnut e Holly.', 'Elm, Oak, Olive, Pine e Willow.', 'Impatiens, Clematis, Rock Rose, Star of Bethlehem e Cherry Plum.']::TEXT[], 3, 'medium'),
  ('Impatiens e indicado principalmente para:', ARRAY['Culpa excessiva.', 'Impaciencia e irritabilidade.', 'Medo conhecido.', 'Nostalgia.']::TEXT[], 1, 'medium'),
  ('A virtude trabalhada por Impatiens e:', ARRAY['Desapego do passado.', 'Esperanca.', 'Aceitacao do ritmo dos outros.', 'Seguranca e coragem.']::TEXT[], 2, 'medium'),
  ('Mimulus e indicado para:', ARRAY['Medos conhecidos do dia a dia.', 'Medo indefinido.', 'Falta de interesse pelo presente.', 'Orgulho e rigidez.']::TEXT[], 0, 'medium'),
  ('Aspen e indicado para:', ARRAY['Excesso de trabalho.', 'Culpa e autocensura.', 'Medo de origem conhecida.', 'Medo indefinido, pressentimentos e ansiedade sem explicacao.']::TEXT[], 3, 'medium'),
  ('Rock Rose e indicado para:', ARRAY['Saudade do passado.', 'Pavor, terror e situacoes de emergencia.', 'Duvida entre duas opcoes.', 'Impaciencia com outras pessoas.']::TEXT[], 1, 'medium'),
  ('Cherry Plum e indicado para:', ARRAY['Medo de perder o controle.', 'Preguica mental.', 'Desanimo passageiro.', 'Sentimento de injustica.']::TEXT[], 0, 'medium'),
  ('Red Chestnut e indicado para:', ARRAY['Orgulho e isolamento.', 'Indecisao entre duas escolhas.', 'Preocupacao excessiva com o bem-estar dos outros.', 'Falta de confianca.']::TEXT[], 2, 'medium'),
  ('Clematis e indicado para:', ARRAY['Pessoas rigidas e perfeccionistas.', 'Pessoas possessivas.', 'Pessoas que sentem odio e inveja.', 'Pessoas sonhadoras, distraidas e voltadas ao futuro.']::TEXT[], 3, 'medium'),
  ('Honeysuckle e indicado para:', ARRAY['Pessoas autoritarias.', 'Pessoas presas ao passado e a nostalgia.', 'Pessoas com medo indefinido.', 'Pessoas que nao sabem dizer nao.']::TEXT[], 1, 'medium'),
  ('Wild Rose e indicado para:', ARRAY['Apatia, resignacao e falta de reacao diante da vida.', 'Excesso de preocupacao com os outros.', 'Trauma emocional.', 'Medo de enlouquecer.']::TEXT[], 0, 'medium'),
  ('Olive e indicado para:', ARRAY['Excesso de entusiasmo.', 'Falta de aprendizado com os erros.', 'Esgotamento fisico e mental profundo.', 'Nostalgia.']::TEXT[], 2, 'medium'),
  ('White Chestnut e indicado para:', ARRAY['Medo conhecido.', 'Raiva e ciumes.', 'Falta de esperanca.', 'Pensamentos repetitivos e indesejados.']::TEXT[], 3, 'medium'),
  ('Mustard e indicado para:', ARRAY['Medo de perder o controle.', 'Depressao profunda sem causa aparente.', 'Choque emocional.', 'Cansaco mental antes de comecar uma tarefa.']::TEXT[], 1, 'medium'),
  ('Chestnut Bud e indicado para:', ARRAY['Quem nao aprende com os erros e repete padroes.', 'Quem vive preso ao passado.', 'Quem sente culpa constante.', 'Quem se isola por orgulho.']::TEXT[], 0, 'medium'),
  ('Cerato e indicado para:', ARRAY['Medo de coisas conhecidas.', 'Preocupacao com familiares.', 'Excesso de responsabilidade.', 'Falta de confianca na propria intuicao.']::TEXT[], 3, 'medium'),
  ('Scleranthus e indicado para:', ARRAY['Panico e terror.', 'Intolerancia aos outros.', 'Indecisao entre duas opcoes.', 'Desanimo apos contratempos.']::TEXT[], 2, 'medium'),
  ('Gentian e indicado para:', ARRAY['Desanimo diante de dificuldades ou contratempos.', 'Orgulho.', 'Impaciencia.', 'Excesso de controle.']::TEXT[], 0, 'medium'),
  ('Gorse e indicado para:', ARRAY['Repeticao de erros.', 'Falta de esperanca e desistencia interior.', 'Preocupacao excessiva com os outros.', 'Medo de perder o controle.']::TEXT[], 1, 'medium'),
  ('Hornbeam e indicado para:', ARRAY['Culpa profunda.', 'Traumas antigos.', 'Esgotamento total apos grande esforco.', 'Cansaco mental antes de iniciar tarefas.']::TEXT[], 3, 'medium'),
  ('Wild Oat e indicado para:', ARRAY['Medo do escuro.', 'Nostalgia.', 'Incerteza quanto ao caminho ou vocacao.', 'Impaciencia.']::TEXT[], 2, 'medium'),
  ('Water Violet e indicado para:', ARRAY['Pessoas reservadas, orgulhosas e isoladas.', 'Pessoas possessivas.', 'Pessoas que nao conseguem dizer nao.', 'Pessoas com pensamentos repetitivos.']::TEXT[], 0, 'medium'),
  ('Heather e indicado para:', ARRAY['Pessoas apaticas.', 'Pessoas que buscam atencao excessiva e falam muito de si.', 'Pessoas com culpa.', 'Pessoas com medo definido.']::TEXT[], 1, 'medium'),
  ('Agrimony e indicado para:', ARRAY['Pessoas autoritarias.', 'Pessoas indecisas entre duas opcoes.', 'Pessoas presas ao passado.', 'Pessoas que escondem angustias atras de alegria aparente.']::TEXT[], 3, 'medium'),
  ('Centaury e indicado para:', ARRAY['Pessoas rigidas e perfeccionistas.', 'Pessoas nostalgicas.', 'Pessoas que nao sabem dizer nao e se deixam explorar.', 'Pessoas com pavor.']::TEXT[], 2, 'medium'),
  ('Walnut e indicado para:', ARRAY['Protecao contra influencias externas e fases de mudanca.', 'Medo de perder o controle.', 'Culpa e autocensura.', 'Raiva fisica.']::TEXT[], 0, 'medium'),
  ('Holly e indicado para:', ARRAY['Falta de energia fisica.', 'Raiva, inveja, ciumes e emocoes negativas intensas.', 'Nostalgia.', 'Desanimo passageiro.']::TEXT[], 1, 'medium'),
  ('Larch e indicado para:', ARRAY['Preocupacao excessiva com os outros.', 'Autoritarismo.', 'Fuga para o futuro.', 'Falta de confianca e sentimento de inferioridade']::TEXT[], 3, 'medium'),
  ('Pine e indicado para:', ARRAY['Indiferenca.', 'Medo conhecido.', 'Culpa excessiva e autocensura.', 'Impaciencia.']::TEXT[], 2, 'medium'),
  ('Elm e indicado para:', ARRAY['Sobrecarga momentanea por excesso de responsabilidade.', 'Falta de esperanca total.', 'Orgulho e isolamento.', 'Possessividade.']::TEXT[], 0, 'medium'),
  ('Sweet Chestnut e indicado para:', ARRAY['Preguica mental.', 'Angustia mental extrema e limite da desolacao.', 'Raiva e inveja.', 'Medo definido.']::TEXT[], 1, 'medium'),
  ('Star of Bethlehem e indicado para:', ARRAY['Excesso de entusiasmo.', 'Indecisao.', 'Dificuldade de dizer nao.', 'Choques e traumas fisicos, mentais ou emocionais.']::TEXT[], 3, 'medium'),
  ('Willow e indicado para:', ARRAY['Medo indefinido.', 'Sonolencia.', 'Ressentimento, amargura e sentimento de injustica.', 'Falta de vocacao.']::TEXT[], 2, 'medium'),
  ('Oak e indicado para:', ARRAY['Pessoas que lutam ate o limite e nao param mesmo esgotadas.', 'Pessoas que vivem no passado.', 'Pessoas que tem medo conhecido.', 'Pessoas que nao aprendem com os erros.']::TEXT[], 0, 'medium'),
  ('Crab Apple e conhecido como:', ARRAY['Remedio da coragem.', 'Remedio da limpeza.', 'Remedio da esperanca.', 'Remedio da paciencia.']::TEXT[], 1, 'medium'),
  ('Crab Apple e indicado para:', ARRAY['Falta de vocacao profissional.', 'Medo de lugares fechados.', 'Excesso de entusiasmo.', 'Sensacao de impureza, necessidade de limpeza e nojo de si mesmo.']::TEXT[], 3, 'medium'),
  ('Chicory e indicado para:', ARRAY['Falta de esperanca.', 'Medo indefinido.', 'Amor possessivo, controle e necessidade de reconhecimento.', 'Desanimo apos contratempos.']::TEXT[], 2, 'medium'),
  ('Vervain e indicado para:', ARRAY['Excesso de entusiasmo, tensao e defesa intensa de ideias.', 'Timidez extrema.', 'Esgotamento fisico.', 'Nostalgia.']::TEXT[], 0, 'medium'),
  ('Vine e indicado para:', ARRAY['Medo do futuro.', 'Autoritarismo, dominacao e imposicao da propria vontade.', 'Falta de confianca.', 'Sonhos excessivos.']::TEXT[], 1, 'medium'),
  ('Beech e indicado para:', ARRAY['Medo conhecido.', 'Preocupacao excessiva.', 'Impaciencia.', 'Intolerancia, critica e julgamento dos outros.']::TEXT[], 3, 'medium'),
  ('Rock Water e indicado para:', ARRAY['Desanimo passageiro.', 'Culpa excessiva.', 'Rigidez, autoexigencia e perfeccionismo consigo mesmo.', 'Medo de perder o controle.']::TEXT[], 2, 'medium'),
  ('O grupo Medo inclui:', ARRAY['Rock Rose, Mimulus, Cherry Plum, Aspen e Red Chestnut.', 'Cerato, Scleranthus e Wild Oat.', 'Water Violet, Heather e Impatiens.', 'Chicory, Vine e Beech.']::TEXT[], 0, 'medium'),
  ('O grupo Indecisao inclui:', ARRAY['Chicory, Vervain e Vine.', 'Cerato, Scleranthus, Gentian, Gorse, Hornbeam e Wild Oat.', 'Mimulus, Aspen e Rock Rose.', 'Agrimony, Walnut e Holly.']::TEXT[], 1, 'medium'),
  ('O grupo Desinteresse inclui:', ARRAY['Water Violet, Heather e Impatiens.', 'Rock Rose, Mimulus e Aspen.', 'Elm, Pine e Oak.', 'Clematis, Honeysuckle, Wild Rose, Olive, White Chestnut, Mustard e Chestnut Bud.']::TEXT[], 3, 'medium'),
  ('O grupo Solidao inclui:', ARRAY['Mimulus, Aspen e Red Chestnut.', 'Walnut, Holly e Agrimony.', 'Water Violet, Impatiens e Heather.', 'Pine, Elm e Oak.']::TEXT[], 2, 'medium'),
  ('O grupo dos influenciaveis inclui:', ARRAY['Agrimony, Centaury, Walnut e Holly.', 'Beech, Vine e Rock Water.', 'Mustard, Olive e Clematis.', 'Mimulus, Aspen e Cherry Plum.']::TEXT[], 0, 'medium'),
  ('O grupo Desespero inclui:', ARRAY['Cerato, Scleranthus e Gentian.', 'Impatiens, Heather e Water Violet.', 'Mimulus, Aspen e Rock Rose.', 'Larch, Pine, Elm, Sweet Chestnut, Star of Bethlehem, Willow, Oak e Crab Apple.']::TEXT[], 3, 'medium'),
  ('O grupo Preocupacao excessiva com os outros inclui:', ARRAY['Agrimony, Walnut e Holly.', 'Chicory, Vervain, Vine, Beech e Rock Water.', 'Clematis, Honeysuckle e Wild Rose.', 'Elm, Oak e Pine.']::TEXT[], 1, 'medium'),
  ('Segundo o material, os Florais de Bach:', ARRAY['Possuem contraindicacoes severas.', 'Sao indicados apenas para adultos.', 'Podem ser usados ate mesmo por criancas e bebes.', 'Devem ser usados somente em hospitais.']::TEXT[], 2, 'medium'),
  ('Os florais considerados no material como reativos podem provocar reacoes porque:', ARRAY['Entram em contato com aspectos inconscientes e podem liberar emocoes reprimidas.', 'Sao toxicos.', 'Tem acao quimica forte.', 'Substituem medicamentos.']::TEXT[], 0, 'medium'),
  ('A reacao de Cherry Plum pode ser intensa porque:', ARRAY['Ele bloqueia emocoes.', 'Ele causa sono profundo.', 'Ele gera esquecimento.', 'Ele abre as comportas em pessoas muito controladas.']::TEXT[], 3, 'medium'),
  ('Water Violet, como floral reativo, pode:', ARRAY['Gerar excesso de fome.', 'Liberar magoa e provocar choro intenso.', 'Provocar euforia constante.', 'Causar esquecimento.']::TEXT[], 1, 'medium'),
  ('A reacao de Agrimony pode ser:', ARRAY['Dormir profundamente.', 'Ficar em silencio absoluto.', 'Falar muito, liberando angustia reprimida.', 'Sentir medo de altura.']::TEXT[], 2, 'medium'),
  ('Holly, como floral reativo, pode evidenciar:', ARRAY['Raiva.', 'Saudade.', 'Preguica.', 'Timidez.']::TEXT[], 0, 'medium'),
  ('Centaury, como floral reativo, pode levar a pessoa a:', ARRAY['Falar sobre o passado.', 'Aumentar a submissao.', 'Sentir medo indefinido.', 'Dizer nao e negar exigencias abusivas.']::TEXT[], 3, 'medium'),
  ('Willow pode liberar a raiva:', ARRAY['Apenas por sonhos.', 'Fisicamente, com dores no corpo, nas juntas ou sintomas como resfriado.', 'Apenas por choro.', 'Sem nenhuma manifestacao.']::TEXT[], 1, 'medium'),
  ('Em reacao ao Mustard, o material orienta:', ARRAY['Dobrar a quantidade de gotas.', 'Suspender imediatamente qualquer floral.', 'Continuar ministrando a cada 15 minutos ate a depressao diminuir.', 'Trocar obrigatoriamente por Rock Rose.']::TEXT[], 2, 'medium'),
  ('Segundo o material, nao se deve ter pressa na cura porque:', ARRAY['O sofrimento pode ter sido estruturado ao longo de muito tempo.', 'Os florais so funcionam depois de anos.', 'A cura depende apenas do terapeuta.', 'A doenca nao tem relacao com a mente.']::TEXT[], 0, 'medium'),
  ('Para preparar um frasco de tratamento de 30 ml, utiliza-se:', ARRAY['Apenas agua da torneira.', 'Frasco transparente e alcool puro.', 'Vinagre e agua quente.', 'Frasco ambar, agua mineral, brandy e gotas das essencias.']::TEXT[], 3, 'medium'),
  ('Quando o floral escolhido for Rescue, no frasco de 30 ml, usam-se:', ARRAY['2 gotas.', '4 gotas.', '10 gotas.', '15 gotas.']::TEXT[], 1, 'medium'),
  ('Para limpeza energetica de ambientes, geralmente usa-se:', ARRAY['Walnut.', 'Chicory.', 'Crab Apple.', 'Elm.']::TEXT[], 2, 'medium'),
  ('Para ambientes, o material indica:', ARRAY['15 gotas de Crab Apple em borrifador de 300 ml e alcool.', '2 gotas de Mimulus em 1 litro de agua.', '20 gotas de Pine em agua fervente.', '6 gotas de Rescue em brandy puro.']::TEXT[], 0, 'medium'),
  ('Apos o uso, o frasco deve ser mantido:', ARRAY['Aberto para ventilacao.', 'Exposto ao sol.', 'Proximo de aparelhos eletronicos.', 'Bem fechado, em local fresco.']::TEXT[], 3, 'medium'),
  ('Deve-se evitar encostar o conta-gotas na boca porque:', ARRAY['Aumenta a potencia do floral.', 'Pode causar contaminacao.', 'Evapora o floral.', 'Altera a cor do frasco.']::TEXT[], 1, 'medium'),
  ('O liquido do frasco pode ficar amarelado devido:', ARRAY['A contaminacao obrigatoria.', 'Ao excesso de agua.', 'Ao conhaque.', 'A luz solar.']::TEXT[], 2, 'medium'),
  ('O material orienta proteger os florais:', ARRAY['Da luz solar, raios X, micro-ondas e dispositivos eletromagneticos.', 'Apenas da agua mineral.', 'Apenas de temperaturas frias.', 'Apenas do contato com plantas.']::TEXT[], 0, 'medium'),
  ('Os florais podem ser usados em animais porque:', ARRAY['Animais nao possuem emocoes.', 'So funcionam em caes.', 'Devem ser usados apenas em filhotes.', 'Tambem apresentam sentimentos e reacoes emocionais.']::TEXT[], 3, 'medium'),
  ('Segundo o material, os animais tendem a reagir aos florais:', ARRAY['Mais lentamente que os humanos.', 'Mais rapidamente que os humanos.', 'Apenas apos muitos meses.', 'Somente quando idosos.']::TEXT[], 1, 'medium'),
  ('Ao indicar floral para um animal, o material orienta:', ARRAY['Nunca tratar o cuidador.', 'Nao considerar comportamento.', 'Observar tambem o dono ou cuidador, que pode precisar de florais.', 'Usar apenas Rescue em todos os casos.']::TEXT[], 2, 'medium'),
  ('Os Florais de Bach podem ser aplicados em plantas:', ARRAY['Na agua da rega ou em borrifador nas folhas e flores.', 'Apenas nas raizes.', 'Apenas em sementes.', 'Apenas misturados ao adubo.']::TEXT[], 0, 'medium'),
  ('Rock Water diferencia-se dos demais porque:', ARRAY['E uma mistura de flores.', 'E feito de folhas secas.', 'E preparado com raiz fervida.', 'E preparado a partir da agua de uma fonte natural.']::TEXT[], 3, 'medium'),
  ('Uma pessoa que se sente sobrecarregada, duvida da propria capacidade e acha que nao dara conta das responsabilidades pode se beneficiar de:', ARRAY['Chicory.', 'Elm.', 'Beech.', 'Mimulus.']::TEXT[], 1, 'medium'),
  ('Uma pessoa que sente culpa excessiva corresponde a:', ARRAY['Walnut.', 'Heather.', 'Pine.', 'Rock Rose.']::TEXT[], 2, 'medium'),
  ('Uma pessoa que teme constantemente pelo bem-estar de familiares corresponde a:', ARRAY['Red Chestnut.', 'Aspen.', 'Wild Oat.', 'Hornbeam.']::TEXT[], 0, 'medium'),
  ('Uma pessoa critica e intolerante corresponde a:', ARRAY['Centaury.', 'Olive.', 'Gentian.', 'Beech.']::TEXT[], 3, 'medium'),
  ('Uma pessoa que luta ate o limite, sem desistir mesmo esgotada, corresponde a:', ARRAY['Mimulus.', 'Honeysuckle.', 'Oak.', 'Chestnut Bud.']::TEXT[], 2, 'medium'),
  ('Uma pessoa sem esperanca de melhora corresponde a:', ARRAY['Gentian.', 'Gorse.', 'Mustard.', 'Mimulus.']::TEXT[], 1, 'medium'),
  ('Uma pessoa que desanima apos dificuldades corresponde a:', ARRAY['Gentian.', 'Gorse.', 'Wild Rose.', 'Holly.']::TEXT[], 0, 'medium'),
  ('Uma pessoa que repete os mesmos erros corresponde a:', ARRAY['White Chestnut.', 'Walnut.', 'Red Chestnut.', 'Chestnut Bud.']::TEXT[], 3, 'medium'),
  ('Uma pessoa em fase de mudanca e adaptacao corresponde a:', ARRAY['Vine.', 'Pine.', 'Walnut.', 'Impatiens.']::TEXT[], 2, 'medium'),
  ('Uma pessoa possessiva e controladora corresponde a:', ARRAY['Holly.', 'Chicory.', 'Water Violet.', 'Larch.']::TEXT[], 1, 'medium'),
  ('Uma pessoa autoritaria e dominadora corresponde a:', ARRAY['Vine.', 'Vervain.', 'Beech.', 'Rock Water.']::TEXT[], 0, 'medium'),
  ('Uma pessoa rigida e autoexigente corresponde a:', ARRAY['Oak.', 'Elm.', 'Crab Apple.', 'Rock Water.']::TEXT[], 3, 'medium'),
  ('Uma pessoa em choque emocional apos trauma corresponde a:', ARRAY['Rock Rose.', 'Cherry Plum.', 'Star of Bethlehem.', 'Mustard.']::TEXT[], 2, 'medium'),
  ('Uma pessoa com medo de doenca, dor ou animais corresponde a:', ARRAY['Aspen.', 'Mimulus.', 'Rock Rose.', 'Cherry Plum.']::TEXT[], 1, 'medium')
) AS q(question, options, correct_answer, difficulty);

-- Validacao:
-- SELECT COUNT(*) FROM exam_questions WHERE disciplina_id = (SELECT id FROM disciplinas WHERE name = 'Florais de Bach' LIMIT 1);
