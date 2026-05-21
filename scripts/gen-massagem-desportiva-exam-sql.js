/**
 * Gera supabase-exam-questions-massagem-desportiva.sql
 * Uso: node scripts/gen-massagem-desportiva-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DISCIPLINE = 'Massagem Desportiva';

/** numero|pergunta|optA|optB|optC|optD|gabarito (numeracao original do material) */
const rows = `1|Qual é a principal finalidade da massagem desportiva em indivíduos fisicamente ativos?|Tratar doenças infecciosas|Atuar na preparação, manutenção e recuperação do sistema musculoesquelético|Substituir o treinamento físico|Proporcionar apenas relaxamento profundo|B
2|Quem foi o precursor da massagem sueca, que influenciou as técnicas modernas de massagem?|Hipócrates|Aristóteles|Pehr Henrik Ling|Jack Meagher|C
3|A massagem desportiva promove no sistema circulatório:|Redução da oxigenação celular|Estagnação metabólica|Redução da circulação sanguínea|Aumento do fluxo sanguíneo local e auxílio no retorno venoso|D
4|Durante o exercício físico ocorre produção de metabólitos como:|Lactato|Melatonina|Colágeno|Insulina|A
5|A massagem aplicada antes da atividade física possui objetivo de:|Imobilizar articulações|Induzir sono profundo|Preparar músculos e circulação para o exercício|Reduzir totalmente o tônus muscular|C
6|É considerada contraindicação absoluta para massagem desportiva:|Rigidez pós-treino|Pequenas tensões musculares|Cansaço muscular leve|Neoplasias malignas|D
7|Por que o cálculo renal contraindica massagem intensa na região lombar?|Porque pode deslocar cálculos e agravar o quadro|Porque altera a temperatura corporal|Porque reduz a circulação|Porque diminui a elasticidade muscular|A
8|Ao identificar condição fora do seu escopo profissional, o terapeuta deve:|Ignorar a condição|Encaminhar ao médico ou fisioterapeuta|Realizar atendimento sem avaliação complementar|Intensificar as manobras|B
10|O deslizamento superficial é utilizado principalmente para:|Produzir dor terapêutica|Quebrar aderências profundas|Aquecer tecidos e distribuir óleo ou creme|Substituir alongamentos|C
11|Na fricção, o profissional:|Mobiliza o tecido subcutâneo sem escorregar sobre a pele|Trabalha apenas estruturas ósseas|Utiliza apenas antebraços|Desliza superficialmente sobre a pele|A
12|A fricção cruzada é indicada principalmente para:|Hipertensão|Relaxamento mental|Insônia|Tendinopatias e aderências|D
13|A manobra que realiza compressão, elevação e torção do músculo é chamada de:|Vibração|Mobilização|Amassamento|Tapotagem|C
14|O amassamento auxilia:|Na remoção de resíduos metabólicos|Na diminuição da elasticidade|Na redução do fluxo sanguíneo|Na formação de aderências|A
17|As manobras de alargamento têm como objetivo:|Gerar inflamação local|Produzir microlesões|Reduzir circulação|Aumentar comprimento funcional muscular|D
18|Pontos gatilho são:|Nódulos hiperirritáveis em bandas musculares tensas|Regiões de ausência de sensibilidade|Áreas ósseas dolorosas|Cicatrizes superficiais|A
20|Na mobilização passiva, o movimento é realizado:|Apenas pelo cliente|Pelo terapeuta e cliente simultaneamente|Apenas pelo terapeuta|Pelo cliente com aparelhos|C
21|O alongamento passivo no pós-evento auxilia:|Na perda de mobilidade|Na substituição da hidratação|Na rigidez muscular|Na recuperação do comprimento muscular|D
22|O músculo responsável pelo movimento principal é chamado de:|Agonista|Antagonista|Estabilizador|Sinergista secundário|A
23|Na flexão do cotovelo, o antagonista do bíceps braquial é:|Braquiorradial|Deltoide|Peitoral maior|Tríceps braquial|D
24|As fibras superiores do trapézio realizam:|Flexão do quadril|Depressão escapular|Elevação e rotação da escápula|Extensão do punho|C
25|A estabilidade glenoumeral depende principalmente do:|Manguito rotador|Abdome|Gastrocnêmio|Quadríceps|A
27|O latíssimo do dorso participa de:|Dorsiflexão do pé|Flexão cervical|Abdução do quadril|Extensão, adução e rotação interna do braço|D
28|O quadrado lombar atua principalmente na:|Flexão lateral do tronco|Extensão do cotovelo|Rotação do ombro|Flexão plantar|A
29|O músculo responsável pela estabilização profunda abdominal é:|Deltoide|Peitoral maior|Transverso abdominal|Bíceps femoral|C
30|O glúteo médio atua principalmente na:|Flexão cervical|Extensão do cotovelo|Flexão do joelho|Estabilização pélvica|D
31|O único músculo biarticular do quadríceps é:|Vasto lateral|Reto femoral|Vasto intermédio|Vasto medial|B
32|Os isquiotibiais realizam:|Rotação cervical|Extensão do joelho|Flexão do joelho e extensão do quadril|Abdução do ombro|C
33|O tríceps sural é formado por:|Gastrocnêmio e sóleo|Quadríceps e sartório|Tibial anterior e fibulares|Bíceps e tríceps|A
34|O músculo responsável pela dorsiflexão do pé é:|Adutor magno|Glúteo máximo|Sóleo|Tibial anterior|D
35|A fáscia é:|Uma manobra de percussão|Um tecido conjuntivo que envolve músculos e órgãos|Uma articulação|Um tecido ósseo|B
36|Variações de temperatura tecidual podem indicar:|Relaxamento mental|Apenas biotipo corporal|Inflamação ativa ou hipoperfusão|Sono|C
37|A anamnese deve ser realizada antes da massagem para:|Identificar riscos e contraindicações|Relaxar o cliente|Organizar toalhas|Aquecer os cremes|A
38|Na anamnese, o histórico de lesões auxilia na identificação de:|Tipo sanguíneo|Temperatura corporal|Preferências alimentares|Sobrecargas e limitações funcionais|D
39|A avaliação visual permite identificar:|Taxa hormonal|Assimetrias e compensações posturais|Pressão intracraniana|Glicemia|B
40|Na palpação, o terapeuta pode identificar:|Capacidade pulmonar|Tipo sanguíneo|Temperatura tecidual e aderências|Doenças infecciosas específicas|C
41|O ambiente terapêutico ideal deve ser:|Organizado, confortável e tranquilo|Sem privacidade|Excessivamente iluminado|Frio e barulhento|A
43|Durante a sessão, o cliente deve ser orientado a:|Falar constantemente|Respirar rapidamente|Prender a respiração|Manter respiração lenta e consciente|D
44|No abdome, os movimentos em espiral devem seguir:|Movimento vertical|Movimento diagonal|Sentido horário|Sentido anti-horário|C
45|Em decúbito ventral, a sequência inicia-se:|Pela lombar|Pelos pés|Pela cabeça|Pelo abdome|B
46|Na região lombar deve-se evitar:|Pressão direta sobre processos espinhosos|Uso de creme|Deslizamentos suaves|Movimentos lentos|A
47|A manobra de finalização indicada para integração e relaxamento é:|Compressão intensa cervical|Tapotagem vigorosa|Fricção profunda estimulante|Deslizamento suave em todo corpo|D
48|Após a sessão, recomenda-se:|Restrição hídrica|Exercício máximo imediato|Hidratação adequada e repouso relativo|Treino intenso imediato|C
49|Os alongamentos complementares devem ser realizados de forma:|Dolorosa|Lenta, estável e progressiva|Brusca e rápida|Aleatória|B
50|Óleos com arnica ou aloe vera são utilizados por:|Auxiliarem na recuperação tecidual|Baixo custo|Colorirem a pele|Apenas aroma agradável|A
51|Jack Meagher ficou conhecido por:|Inventar a drenagem linfática|Criar a acupuntura|Desenvolver a hidroterapia|Estruturar a massagem esportiva contemporânea|D
52|Além do relaxamento muscular, a massagem desportiva pode contribuir para:|Bloqueio completo da atividade muscular|Redução da circulação sanguínea|Melhora da recuperação e sensação de bem-estar|Substituição do treinamento físico|C
53|Após atividades físicas intensas, a massagem desportiva auxilia principalmente na:|Recuperação muscular e redução da fadiga|Diminuição da circulação local|Rigidez óssea permanente|Perda da mobilidade articular|A
54|Na aplicação da massagem desportiva antes da atividade física, o principal objetivo é:|Reduzir totalmente o tônus muscular|Preparar músculos e circulação para o exercício|Imobilizar articulações|Promover sono profundo|B
55|A hemofilia exige cuidados especiais devido:|À redução da elasticidade|À fadiga respiratória|Ao risco de hipotermia|Ao risco aumentado de hematomas|D
56|Os exteroceptores são responsáveis por perceber:|Frequência cardíaca|Glicemia sanguínea|Toque e pressão na pele|Movimento articular|C
57|Os proprioceptores informam ao sistema nervoso:|Posição e movimento corporal|Frequência respiratória|Pressão arterial|Temperatura externa|A
58|Os interoceptores estão relacionados:|À visão|Às respostas viscerais e autonômicas|À audição|À percepção cutânea superficial|B
59|A massagem desportiva possui caráter:|Apenas estético|Exclusivamente relaxante|Somente preventivo|Funcional e terapêutico|D
60|O aumento da circulação promovido pela massagem favorece:|Oxigenação celular|Rigidez muscular|Diminuição do metabolismo|Acúmulo de resíduos metabólicos|A
61|A vibração consiste em:|Alongamentos passivos|Compressões estáticas profundas|Movimentos rápidos e oscilatórios|Movimentos bruscos e aleatórios|C
62|As sacudidas auxiliam:|No bloqueio articular|Na redução da tensão residual|Na rigidez muscular|Na diminuição da circulação|B
63|As manobras de tapotagem possuem efeito predominantemente:|Hipnótico|Sedativo profundo|Anestésico|Estimulante|D
64|A compressão muscular auxilia:|Na circulação local|Na perda de flexibilidade|Na redução da oxigenação|Na rigidez fascial|A
65|A avaliação palpatória permite identificar:|Frequência cardíaca máxima|Doenças infecciosas|Contraturas e pontos gatilho|Taxa hormonal|C
66|Na prática desportiva, pequenas alterações musculares podem:|Não gerar consequências|Evoluir para lesões importantes|Melhorar a performance espontaneamente|Diminuir a circulação cerebral|B
67|A observação postural faz parte:|Apenas da avaliação médica|Exclusivamente da fisioterapia|Apenas do treinamento esportivo|Da avaliação visual em massagem|D
68|A intensidade das manobras deve considerar:|Sensibilidade e necessidade do cliente|Tipo de música ambiente|Cor da pele|Apenas idade do terapeuta|A
69|Movimentos lentos tendem a produzir:|Estímulo excessivo|Espasmos|Relaxamento muscular|Aumento de dor|C
70|Movimentos rápidos tendem a:|Induzir sono|Estimular o sistema neuromuscular|Reduzir circulação|Bloquear articulações|B
71|O deslizamento profundo atua principalmente:|Nas articulações exclusivamente|Nos ossos|Na pele superficial apenas|Na musculatura e circulação|D
72|A fricção circular é realizada:|Com movimentos rotatórios dos dedos ou polegares|Com socos leves|Com vibração contínua|Apenas com cotovelos|A
73|O objetivo da fricção cruzada é:|Sedação nervosa|Redução da temperatura corporal|Reorganização das fibras teciduais|Relaxamento superficial|C
74|A massagem desportiva auxilia na prevenção de lesões porque:|Aumenta inflamações locais|Reduz tensões e melhora recuperação muscular|Impede totalmente fadiga|Substitui exercícios físicos|B
75|A região cervical frequentemente apresenta:|Redução de mobilidade óssea|Ausência de tensão muscular|Baixa sensibilidade|Contraturas e pontos gatilho|D
76|O manguito rotador é composto por músculos responsáveis por:|Estabilidade do ombro|Flexão plantar|Extensão do joelho|Estabilidade do quadril|A
77|O deltoide participa principalmente da:|Flexão do joelho|Dorsiflexão do pé|Abdução do braço|Rotação cervical|C
78|O glúteo máximo atua principalmente na:|Flexão do quadril|Extensão do quadril|Flexão do cotovelo|Rotação cervical|B
79|O sóleo possui função importante relacionada à:|Sustentação postural|Flexão do punho|Extensão cervical|Adução do ombro|A
80|A panturrilha participa diretamente de:|Mastigação|Respiração pulmonar|Movimentos oculares|Propulsão na corrida e caminhada|D
81|Na sequência prática em decúbito ventral, o terapeuta inicia:|Pela lombar|Pela cabeça|Pelos pés|Pelo tórax|C
82|Ao massagear a lombar, deve-se evitar:|Uso de óleo|Pressão excessiva sobre a coluna|Movimentos lentos|Alongamentos suaves|B
83|O effleurage suave no final da sessão promove:|Integração e relaxamento|Estímulo intenso|Rigidez muscular|Hipersensibilidade|A
84|Após a massagem, recomenda-se:|Exercício intenso imediato|Restrição alimentar severa|Privação de sono|Hidratação adequada|D
85|Reconhecer os limites profissionais faz parte da:|Nutrição esportiva|Avaliação física competitiva|Ética profissional|Estética corporal|C
86|O deslizamento compressivo auxilia na remoção de:|Água intracelular|Metabólitos acumulados|Colágeno muscular|Vitaminas|B
87|Dor referida significa:|Dor percebida distante do ponto de origem|Dor psicológica|Dor óssea exclusiva|Dor imaginária|A
88|Os óleos com arnica e aloe vera são valorizados por:|Apenas perfume agradável|Baixo custo|Alta viscosidade|Propriedades regeneradoras|D
89|A vibração suave ao final da sessão favorece:|Rigidez articular|Inflamação muscular|Relaxamento neuromuscular|Diminuição da circulação|C
90|A tapotagem "Hacking" utiliza:|Pontas dos dedos|Borda ulnar das mãos|Punhos cerrados|Palmas em concha|B
91|O quadrado lombar auxilia na:|Flexão lateral do tronco|Flexão plantar|Rotação do ombro|Flexão do cotovelo|A
92|Na sequência cervical, a tração suave é realizada apoiando as mãos:|Nos ombros apenas|No tórax|Na testa|Na base do occipital|D
93|O alongamento do peitoral em decúbito dorsal auxilia:|Na rigidez do joelho|Na mobilidade do ombro|Na flexão plantar|Na rotação do quadril|B
94|A "Postura do 4" é utilizada para alongar principalmente:|Punho|Abdome|Glúteo e quadril|Cervical|C
95|Um dos objetivos dos alongamentos complementares é:|Melhorar mobilidade e prevenir lesões|Reduzir permanentemente o tônus muscular|Substituir a massagem|Diminuir circulação sanguínea|A
96|Os proprioceptores estão relacionados:|À digestão|À audição|À visão|À posição corporal|D
97|A pressão profunda com bracelete consiste em:|Pressionar apenas o tendão|Envolver o membro com as mãos em formato de anel|Vibrar rapidamente a musculatura|Utilizar equipamento metálico|B
98|Durante os alongamentos complementares, o terapeuta deve:|Produzir dor intensa|Realizar movimentos bruscos|Respeitar os limites do cliente|Forçar a articulação|C
99|Dor "latejante" ou "em queimação" refere-se:|À característica da dor|À intensidade da dor|À localização da dor|À duração da dor|A
100|A prática segura da massagem desportiva depende diretamente:|Exclusivamente do uso de cremes|Apenas da força física do terapeuta|Apenas da experiência esportiva do cliente|Do conhecimento anatômico e avaliação adequada|D`;

const letterToIdx = { A: 0, B: 1, C: 2, D: 3 };

function escSql(s) {
  return s.replace(/'/g, "''");
}

function toValueLine(q, opts, idx) {
  const o = opts.map((x) => `'${escSql(x)}'`).join(', ');
  return `  ('${escSql(q)}', ARRAY[${o}]::TEXT[], ${idx}, 'medium')`;
}

const parsed = rows
  .trim()
  .split('\n')
  .map((line) => {
    const p = line.split('|');
    const letter = p[p.length - 1].trim();
    const opts = [p[p.length - 5], p[p.length - 4], p[p.length - 3], p[p.length - 2]];
    const question = p.slice(1, p.length - 5).join('|');
    return { question, opts, idx: letterToIdx[letter] };
  });

const sql = `-- =============================================================================
-- Prova: Massagem Desportiva (${parsed.length} questoes, multipla escolha A-D)
-- Disciplina alvo: "${DISCIPLINE}"
-- Execute no SQL Editor do Supabase (apos existir tabela exam_questions).
--
-- Numeracao original do material: faltam itens 9, 15, 16, 19, 26 e 42.
-- correct_answer: indice 0-based (A=0, B=1, C=2, D=3).
-- Idempotencia: remove todas as questoes desta disciplina antes de inserir (reexecucao segura).
-- =============================================================================

INSERT INTO disciplinas (name, description, status)
SELECT
  '${DISCIPLINE}',
  'Massagem desportiva: preparacao, manutencao e recuperacao musculoesqueletica.',
  'ativa'
WHERE NOT EXISTS (
  SELECT 1 FROM disciplinas WHERE name = '${DISCIPLINE}'
);

DELETE FROM exam_questions
WHERE disciplina_id = (SELECT id FROM disciplinas WHERE name = '${DISCIPLINE}' LIMIT 1);

INSERT INTO exam_questions (disciplina_id, question, options, correct_answer, difficulty)
SELECT d.id, q.question, q.options, q.correct_answer, q.difficulty
FROM (
  SELECT id FROM disciplinas WHERE name = '${DISCIPLINE}' LIMIT 1
) d
CROSS JOIN (VALUES
${parsed.map((r) => toValueLine(r.question, r.opts, r.idx)).join(',\n')}
) AS q(question, options, correct_answer, difficulty);

-- Validacao:
-- SELECT COUNT(*) FROM exam_questions WHERE disciplina_id = (SELECT id FROM disciplinas WHERE name = '${DISCIPLINE}' LIMIT 1);
`;

const gabaritoUser = `1B,2C,3D,4A,5C,6D,7A,8B,10C,11A,12D,13C,14A,17D,18A,20C,21D,22A,23D,24C,25A,27D,28A,29C,30D,31B,32C,33A,34D,35B,36C,37A,38D,39B,40C,41A,43D,44C,45B,46A,47D,48C,49B,50A,51D,52C,53A,54B,55D,56C,57A,58B,59D,60A,61C,62B,63D,64A,65C,66B,67D,68A,69C,70B,71D,72A,73C,74B,75D,76A,77C,78B,79A,80D,81C,82B,83A,84D,85C,86B,87A,88D,89C,90B,91A,92D,93B,94C,95A,96D,97B,98C,99A,100D`;
const expected = gabaritoUser.split(',').map((x) => letterToIdx[x.replace(/^\d+/, '')]);
for (let i = 0; i < parsed.length; i++) {
  if (parsed[i].idx !== expected[i]) {
    console.error(`Gabarito diverge na questao ${i + 1}: gerado=${parsed[i].idx} esperado=${expected[i]}`);
    process.exit(1);
  }
}

const out = join(__dirname, '..', 'supabase-exam-questions-massagem-desportiva.sql');
writeFileSync(out, sql, 'utf8');
console.log('Gerado:', out, '-', parsed.length, 'questoes (gabarito OK)');
