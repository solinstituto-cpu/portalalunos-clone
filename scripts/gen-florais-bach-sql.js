import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const qa = [
  [1,'Segundo o material, a Terapia Vibracional compreende o ser humano como:', ['Apenas um corpo fisico.','Um conjunto harmonico, formado por corpo fisico, mental e emocional.','Um organismo separado das emocoes.','Um sistema dependente apenas da medicina moderna.'],1],
  [2,'Para Edward Bach, a doenca esta relacionada principalmente:', ['Ao excesso de medicamentos.','A falta de alimentacao adequada.','Ao conflito entre o Eu Superior e a personalidade.','Apenas a heranca genetica.'],2],
  [3,'Edward Bach nasceu em:', ['24 de setembro de 1886.','27 de novembro de 1936.','14 de janeiro de 1913.','1935.'],0],
  [4,'Bach formou-se em medicina em:', ['1906.','1931.','1902.','1912.'],3],
  [5,'Antes de desenvolver os florais, Bach trabalhou como:', ['Fisioterapeuta.','Bacteriologista e homeopata.','Botanico exclusivamente.','Farmaceutico industrial.'],1],
  [6,'Bach recebeu forte influencia das ideias de:', ['Jung.','Freud.','Hahnemann.','Hipocrates.'],2],
  [7,'O tratado escrito por Edward Bach em 1931 foi:', ['Cura-te a ti mesmo.','Os Sete Curadores.','Liberte-se.','Os 38 Florais.'],0],
  [8,'Em 1932, Edward Bach escreveu:', ['Manual de Diagnostico Floral.','A Terapia Vibracional.','Os Sete Curadores.','Liberte-se.'],3],
  [9,'A vivenda onde Bach viveu em Oxfordshire, hoje chamada Edward Bach Centre, e:', ['Usk.','Mount Vernon.','Moseley.','Crickhowell.'],1],
  [10,'Os Doze Curadores correspondem:', ['Aos ultimos florais descobertos por Bach.','Aos florais usados somente em emergencias.','As primeiras 12 essencias florais ligadas aos tipos de personalidade.','Aos florais preparados apenas por fervura.'],2],
  [11,'Entre os Doze Curadores estao:', ['Impatiens, Mimulus e Clematis.','Aspen, Larch e Beech.','Crab Apple, Mustard e Olive.','Walnut, Elm e Pine.'],0],
  [12,'Os 4 Auxiliares inicialmente identificados por Bach foram:', ['Cherry Plum, Rock Rose e Clematis.','Vine, Olive e Wild Oat.','Impatiens, Mimulus, Clematis e Agrimony.','Gorse, Heather, Oak e Rock Water.'],3],
  [13,'Depois, Bach acrescentou aos Auxiliares:', ['Aspen, Beech e Pine.','Vine, Olive e Wild Oat.','Cherry Plum, Rock Rose e Clematis.','Gentian, Cerato e Scleranthus.'],1],
  [14,'O Rescue Remedy tambem e chamado de:', ['Floral Stock.','Emergency Water.','Five Flowers.','Twelve Flowers.'],2],
  [15,'O Rescue Remedy e composto por:', ['5 essencias.','7 essencias.','3 essencias.','12 essencias.'],0],
  [16,'Fazem parte do Rescue Remedy:', ['Crab Apple, Beech, Vine, Vervain e Chicory.','Mimulus, Aspen, Red Chestnut, Walnut e Holly.','Elm, Oak, Olive, Pine e Willow.','Impatiens, Clematis, Rock Rose, Star of Bethlehem e Cherry Plum.'],3],
  [17,'Impatiens e indicado principalmente para:', ['Culpa excessiva.','Impaciencia e irritabilidade.','Medo conhecido.','Nostalgia.'],1],
  [18,'A virtude trabalhada por Impatiens e:', ['Desapego do passado.','Esperanca.','Aceitacao do ritmo dos outros.','Seguranca e coragem.'],2],
  [19,'Mimulus e indicado para:', ['Medos conhecidos do dia a dia.','Medo indefinido.','Falta de interesse pelo presente.','Orgulho e rigidez.'],0],
  [20,'Aspen e indicado para:', ['Excesso de trabalho.','Culpa e autocensura.','Medo de origem conhecida.','Medo indefinido, pressentimentos e ansiedade sem explicacao.'],3],
  [21,'Rock Rose e indicado para:', ['Saudade do passado.','Pavor, terror e situacoes de emergencia.','Duvida entre duas opcoes.','Impaciencia com outras pessoas.'],1],
  [22,'Cherry Plum e indicado para:', ['Medo de perder o controle.','Preguica mental.','Desanimo passageiro.','Sentimento de injustica.'],0],
  [23,'Red Chestnut e indicado para:', ['Orgulho e isolamento.','Indecisao entre duas escolhas.','Preocupacao excessiva com o bem-estar dos outros.','Falta de confianca.'],2],
  [24,'Clematis e indicado para:', ['Pessoas rigidas e perfeccionistas.','Pessoas possessivas.','Pessoas que sentem odio e inveja.','Pessoas sonhadoras, distraidas e voltadas ao futuro.'],3],
  [25,'Honeysuckle e indicado para:', ['Pessoas autoritarias.','Pessoas presas ao passado e a nostalgia.','Pessoas com medo indefinido.','Pessoas que nao sabem dizer nao.'],1],
  [26,'Wild Rose e indicado para:', ['Apatia, resignacao e falta de reacao diante da vida.','Excesso de preocupacao com os outros.','Trauma emocional.','Medo de enlouquecer.'],0],
  [27,'Olive e indicado para:', ['Excesso de entusiasmo.','Falta de aprendizado com os erros.','Esgotamento fisico e mental profundo.','Nostalgia.'],2],
  [28,'White Chestnut e indicado para:', ['Medo conhecido.','Raiva e ciumes.','Falta de esperanca.','Pensamentos repetitivos e indesejados.'],3],
  [29,'Mustard e indicado para:', ['Medo de perder o controle.','Depressao profunda sem causa aparente.','Choque emocional.','Cansaco mental antes de comecar uma tarefa.'],1],
  [30,'Chestnut Bud e indicado para:', ['Quem nao aprende com os erros e repete padroes.','Quem vive preso ao passado.','Quem sente culpa constante.','Quem se isola por orgulho.'],0],
  [31,'Cerato e indicado para:', ['Medo de coisas conhecidas.','Preocupacao com familiares.','Excesso de responsabilidade.','Falta de confianca na propria intuicao.'],3],
  [32,'Scleranthus e indicado para:', ['Panico e terror.','Intolerancia aos outros.','Indecisao entre duas opcoes.','Desanimo apos contratempos.'],2],
  [33,'Gentian e indicado para:', ['Desanimo diante de dificuldades ou contratempos.','Orgulho.','Impaciencia.','Excesso de controle.'],0],
  [34,'Gorse e indicado para:', ['Repeticao de erros.','Falta de esperanca e desistencia interior.','Preocupacao excessiva com os outros.','Medo de perder o controle.'],1],
  [35,'Hornbeam e indicado para:', ['Culpa profunda.','Traumas antigos.','Esgotamento total apos grande esforco.','Cansaco mental antes de iniciar tarefas.'],3],
  [36,'Wild Oat e indicado para:', ['Medo do escuro.','Nostalgia.','Incerteza quanto ao caminho ou vocacao.','Impaciencia.'],2],
  [37,'Water Violet e indicado para:', ['Pessoas reservadas, orgulhosas e isoladas.','Pessoas possessivas.','Pessoas que nao conseguem dizer nao.','Pessoas com pensamentos repetitivos.'],0],
  [38,'Heather e indicado para:', ['Pessoas apaticas.','Pessoas que buscam atencao excessiva e falam muito de si.','Pessoas com culpa.','Pessoas com medo definido.'],1],
  [39,'Agrimony e indicado para:', ['Pessoas autoritarias.','Pessoas indecisas entre duas opcoes.','Pessoas presas ao passado.','Pessoas que escondem angustias atras de alegria aparente.'],3],
  [40,'Centaury e indicado para:', ['Pessoas rigidas e perfeccionistas.','Pessoas nostalgicas.','Pessoas que nao sabem dizer nao e se deixam explorar.','Pessoas com pavor.'],2],
  [41,'Walnut e indicado para:', ['Protecao contra influencias externas e fases de mudanca.','Medo de perder o controle.','Culpa e autocensura.','Raiva fisica.'],0],
  [42,'Holly e indicado para:', ['Falta de energia fisica.','Raiva, inveja, ciumes e emocoes negativas intensas.','Nostalgia.','Desanimo passageiro.'],1],
  [43,'Larch e indicado para:', ['Preocupacao excessiva com os outros.','Autoritarismo.','Fuga para o futuro.','Falta de confianca e sentimento de inferioridade'],3],
  [44,'Pine e indicado para:', ['Indiferenca.','Medo conhecido.','Culpa excessiva e autocensura.','Impaciencia.'],2],
  [45,'Elm e indicado para:', ['Sobrecarga momentanea por excesso de responsabilidade.','Falta de esperanca total.','Orgulho e isolamento.','Possessividade.'],0],
  [46,'Sweet Chestnut e indicado para:', ['Preguica mental.','Angustia mental extrema e limite da desolacao.','Raiva e inveja.','Medo definido.'],1],
  [47,'Star of Bethlehem e indicado para:', ['Excesso de entusiasmo.','Indecisao.','Dificuldade de dizer nao.','Choques e traumas fisicos, mentais ou emocionais.'],3],
  [48,'Willow e indicado para:', ['Medo indefinido.','Sonolencia.','Ressentimento, amargura e sentimento de injustica.','Falta de vocacao.'],2],
  [49,'Oak e indicado para:', ['Pessoas que lutam ate o limite e nao param mesmo esgotadas.','Pessoas que vivem no passado.','Pessoas que tem medo conhecido.','Pessoas que nao aprendem com os erros.'],0],
  [50,'Crab Apple e conhecido como:', ['Remedio da coragem.','Remedio da limpeza.','Remedio da esperanca.','Remedio da paciencia.'],1],
  [51,'Crab Apple e indicado para:', ['Falta de vocacao profissional.','Medo de lugares fechados.','Excesso de entusiasmo.','Sensacao de impureza, necessidade de limpeza e nojo de si mesmo.'],3],
  [52,'Chicory e indicado para:', ['Falta de esperanca.','Medo indefinido.','Amor possessivo, controle e necessidade de reconhecimento.','Desanimo apos contratempos.'],2],
  [53,'Vervain e indicado para:', ['Excesso de entusiasmo, tensao e defesa intensa de ideias.','Timidez extrema.','Esgotamento fisico.','Nostalgia.'],0],
  [54,'Vine e indicado para:', ['Medo do futuro.','Autoritarismo, dominacao e imposicao da propria vontade.','Falta de confianca.','Sonhos excessivos.'],1],
  [55,'Beech e indicado para:', ['Medo conhecido.','Preocupacao excessiva.','Impaciencia.','Intolerancia, critica e julgamento dos outros.'],3],
  [56,'Rock Water e indicado para:', ['Desanimo passageiro.','Culpa excessiva.','Rigidez, autoexigencia e perfeccionismo consigo mesmo.','Medo de perder o controle.'],2],
  [57,'O grupo Medo inclui:', ['Rock Rose, Mimulus, Cherry Plum, Aspen e Red Chestnut.','Cerato, Scleranthus e Wild Oat.','Water Violet, Heather e Impatiens.','Chicory, Vine e Beech.'],0],
  [58,'O grupo Indecisao inclui:', ['Chicory, Vervain e Vine.','Cerato, Scleranthus, Gentian, Gorse, Hornbeam e Wild Oat.','Mimulus, Aspen e Rock Rose.','Agrimony, Walnut e Holly.'],1],
  [59,'O grupo Desinteresse inclui:', ['Water Violet, Heather e Impatiens.','Rock Rose, Mimulus e Aspen.','Elm, Pine e Oak.','Clematis, Honeysuckle, Wild Rose, Olive, White Chestnut, Mustard e Chestnut Bud.'],3],
  [60,'O grupo Solidao inclui:', ['Mimulus, Aspen e Red Chestnut.','Walnut, Holly e Agrimony.','Water Violet, Impatiens e Heather.','Pine, Elm e Oak.'],2],
  [61,'O grupo dos influenciaveis inclui:', ['Agrimony, Centaury, Walnut e Holly.','Beech, Vine e Rock Water.','Mustard, Olive e Clematis.','Mimulus, Aspen e Cherry Plum.'],0],
  [62,'O grupo Desespero inclui:', ['Cerato, Scleranthus e Gentian.','Impatiens, Heather e Water Violet.','Mimulus, Aspen e Rock Rose.','Larch, Pine, Elm, Sweet Chestnut, Star of Bethlehem, Willow, Oak e Crab Apple.'],3],
  [63,'O grupo Preocupacao excessiva com os outros inclui:', ['Agrimony, Walnut e Holly.','Chicory, Vervain, Vine, Beech e Rock Water.','Clematis, Honeysuckle e Wild Rose.','Elm, Oak e Pine.'],1],
  [64,'Segundo o material, os Florais de Bach:', ['Possuem contraindicacoes severas.','Sao indicados apenas para adultos.','Podem ser usados ate mesmo por criancas e bebes.','Devem ser usados somente em hospitais.'],2],
  [65,'Os florais considerados no material como reativos podem provocar reacoes porque:', ['Entram em contato com aspectos inconscientes e podem liberar emocoes reprimidas.','Sao toxicos.','Tem acao quimica forte.','Substituem medicamentos.'],0],
  [66,'A reacao de Cherry Plum pode ser intensa porque:', ['Ele bloqueia emocoes.','Ele causa sono profundo.','Ele gera esquecimento.','Ele abre as comportas em pessoas muito controladas.'],3],
  [67,'Water Violet, como floral reativo, pode:', ['Gerar excesso de fome.','Liberar magoa e provocar choro intenso.','Provocar euforia constante.','Causar esquecimento.'],1],
  [68,'A reacao de Agrimony pode ser:', ['Dormir profundamente.','Ficar em silencio absoluto.','Falar muito, liberando angustia reprimida.','Sentir medo de altura.'],2],
  [69,'Holly, como floral reativo, pode evidenciar:', ['Raiva.','Saudade.','Preguica.','Timidez.'],0],
  [70,'Centaury, como floral reativo, pode levar a pessoa a:', ['Falar sobre o passado.','Aumentar a submissao.','Sentir medo indefinido.','Dizer nao e negar exigencias abusivas.'],3],
  [71,'Willow pode liberar a raiva:', ['Apenas por sonhos.','Fisicamente, com dores no corpo, nas juntas ou sintomas como resfriado.','Apenas por choro.','Sem nenhuma manifestacao.'],1],
  [72,'Em reacao ao Mustard, o material orienta:', ['Dobrar a quantidade de gotas.','Suspender imediatamente qualquer floral.','Continuar ministrando a cada 15 minutos ate a depressao diminuir.','Trocar obrigatoriamente por Rock Rose.'],2],
  [73,'Segundo o material, nao se deve ter pressa na cura porque:', ['O sofrimento pode ter sido estruturado ao longo de muito tempo.','Os florais so funcionam depois de anos.','A cura depende apenas do terapeuta.','A doenca nao tem relacao com a mente.'],0],
  [74,'Para preparar um frasco de tratamento de 30 ml, utiliza-se:', ['Apenas agua da torneira.','Frasco transparente e alcool puro.','Vinagre e agua quente.','Frasco ambar, agua mineral, brandy e gotas das essencias.'],3],
  [75,'Quando o floral escolhido for Rescue, no frasco de 30 ml, usam-se:', ['2 gotas.','4 gotas.','10 gotas.','15 gotas.'],1],
  [76,'Para limpeza energetica de ambientes, geralmente usa-se:', ['Walnut.','Chicory.','Crab Apple.','Elm.'],2],
  [77,'Para ambientes, o material indica:', ['15 gotas de Crab Apple em borrifador de 300 ml e alcool.','2 gotas de Mimulus em 1 litro de agua.','20 gotas de Pine em agua fervente.','6 gotas de Rescue em brandy puro.'],0],
  [78,'Apos o uso, o frasco deve ser mantido:', ['Aberto para ventilacao.','Exposto ao sol.','Proximo de aparelhos eletronicos.','Bem fechado, em local fresco.'],3],
  [79,'Deve-se evitar encostar o conta-gotas na boca porque:', ['Aumenta a potencia do floral.','Pode causar contaminacao.','Evapora o floral.','Altera a cor do frasco.'],1],
  [80,'O liquido do frasco pode ficar amarelado devido:', ['A contaminacao obrigatoria.','Ao excesso de agua.','Ao conhaque.','A luz solar.'],2],
  [81,'O material orienta proteger os florais:', ['Da luz solar, raios X, micro-ondas e dispositivos eletromagneticos.','Apenas da agua mineral.','Apenas de temperaturas frias.','Apenas do contato com plantas.'],0],
  [82,'Os florais podem ser usados em animais porque:', ['Animais nao possuem emocoes.','So funcionam em caes.','Devem ser usados apenas em filhotes.','Tambem apresentam sentimentos e reacoes emocionais.'],3],
  [83,'Segundo o material, os animais tendem a reagir aos florais:', ['Mais lentamente que os humanos.','Mais rapidamente que os humanos.','Apenas apos muitos meses.','Somente quando idosos.'],1],
  [84,'Ao indicar floral para um animal, o material orienta:', ['Nunca tratar o cuidador.','Nao considerar comportamento.','Observar tambem o dono ou cuidador, que pode precisar de florais.','Usar apenas Rescue em todos os casos.'],2],
  [85,'Os Florais de Bach podem ser aplicados em plantas:', ['Na agua da rega ou em borrifador nas folhas e flores.','Apenas nas raizes.','Apenas em sementes.','Apenas misturados ao adubo.'],0],
  [86,'Rock Water diferencia-se dos demais porque:', ['E uma mistura de flores.','E feito de folhas secas.','E preparado com raiz fervida.','E preparado a partir da agua de uma fonte natural.'],3],
  [87,'Uma pessoa que se sente sobrecarregada, duvida da propria capacidade e acha que nao dara conta das responsabilidades pode se beneficiar de:', ['Chicory.','Elm.','Beech.','Mimulus.'],1],
  [88,'Uma pessoa que sente culpa excessiva corresponde a:', ['Walnut.','Heather.','Pine.','Rock Rose.'],2],
  [89,'Uma pessoa que teme constantemente pelo bem-estar de familiares corresponde a:', ['Red Chestnut.','Aspen.','Wild Oat.','Hornbeam.'],0],
  [90,'Uma pessoa critica e intolerante corresponde a:', ['Centaury.','Olive.','Gentian.','Beech.'],3],
  [91,'Uma pessoa que luta ate o limite, sem desistir mesmo esgotada, corresponde a:', ['Mimulus.','Honeysuckle.','Oak.','Chestnut Bud.'],2],
  [92,'Uma pessoa sem esperanca de melhora corresponde a:', ['Gentian.','Gorse.','Mustard.','Mimulus.'],1],
  [93,'Uma pessoa que desanima apos dificuldades corresponde a:', ['Gentian.','Gorse.','Wild Rose.','Holly.'],0],
  [94,'Uma pessoa que repete os mesmos erros corresponde a:', ['White Chestnut.','Walnut.','Red Chestnut.','Chestnut Bud.'],3],
  [95,'Uma pessoa em fase de mudanca e adaptacao corresponde a:', ['Vine.','Pine.','Walnut.','Impatiens.'],2],
  [96,'Uma pessoa possessiva e controladora corresponde a:', ['Holly.','Chicory.','Water Violet.','Larch.'],1],
  [97,'Uma pessoa autoritaria e dominadora corresponde a:', ['Vine.','Vervain.','Beech.','Rock Water.'],0],
  [98,'Uma pessoa rigida e autoexigente corresponde a:', ['Oak.','Elm.','Crab Apple.','Rock Water.'],3],
  [99,'Uma pessoa em choque emocional apos trauma corresponde a:', ['Rock Rose.','Cherry Plum.','Star of Bethlehem.','Mustard.'],2],
  [100,'Uma pessoa com medo de doenca, dor ou animais corresponde a:', ['Aspen.','Mimulus.','Rock Rose.','Cherry Plum.'],1],
];

function esc(s) {
  return String(s).replace(/'/g, "''");
}

const lines = qa.map(([, q, opts, ans]) => {
  const arr = opts.map((o) => `'${esc(o)}'`).join(', ');
  return `  ('${esc(q)}', ARRAY[${arr}]::TEXT[], ${ans}, 'medium')`;
});
const values = lines.join(',\n');
const header = `-- =============================================================================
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
`;

const footer = `
) AS q(question, options, correct_answer, difficulty);

-- Validacao:
-- SELECT COUNT(*) FROM exam_questions WHERE disciplina_id = (SELECT id FROM disciplinas WHERE name = 'Florais de Bach' LIMIT 1);
`;

const outPath = path.join(__dirname, '..', 'supabase-exam-questions-florais-de-bach.sql');
fs.writeFileSync(outPath, header + values + footer, 'utf8');
console.log('Wrote', outPath);
