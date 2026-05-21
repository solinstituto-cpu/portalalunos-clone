/**
 * Gera supabase-exam-questions-reflexologia-podal-chinesa.sql
 * Uso: node scripts/gen-reflexologia-podal-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DISCIPLINE = 'Reflexologia Podal Chinesa';

/** [numero, pergunta, [a,b,c,d], gabarito letra] */
const rows = `1|Qual é considerada uma componente essencial da Medicina Tradicional Chinesa, utilizada para auxiliar na prevenção e tratamento de patologias?|Aromaterapia|Reflexologia Podal Chinesa|Fitoterapia Ayurvédica|Cromoterapia|B
2|De acordo com a tradição chinesa, quais são os dois pilares da vitalidade promovidos pela reflexologia?|Ar e fogo|Energia (Qi) e Sangue (Xué)|Pensamento e ação|Descanso e dieta|B
3|Em que ano o Dr. Wang Wei possuía uma figura humana fundida em bronze com marcações dos pontos de acupuntura?|2330 a.C.|1582 d.C.|1017 d.C.|1900 d.C.|C
4|Qual civilização possui o registro arqueológico mais antigo relacionado à prática de massagem nos pés?|Chinesa|Indiana|Egípcia|Grega|C
5|Quem sistematizou a reflexologia dividindo o corpo em 10 zonas longitudinais?|Dra. Eunice Ingham|Dr. William Fitzgerald|Dr. P. Nogier|Dr. Adamus|B
6|O livro "A história que os pés podem contar" foi escrito por:|Dr. Wang Wei|Dr. A'tatis|Dra. Eunice Ingham|Dr. Fitzgerald|C
7|Qual o objetivo central da Reflexologia Podal Chinesa?|Curar doenças infecciosas|Promover o retorno ao estado de equilíbrio do organismo|Substituir a medicina convencional|Realizar diagnósticos médicos|B
8|Na visão de Wang Wei, por que a pressão é aplicada especificamente nos pés?|Por serem a parte menos sensível do corpo|Porque pelos pés passam os principais meridianos de energia|Apenas por conforto do paciente|Porque os pés não possuem terminações nervosas|B
9|O princípio "é melhor prevenir do que remediar" orienta:|Apenas a acupuntura|Toda a prática reflexológica|Apenas o escalda-pés|Apenas a medicina ocidental|B
10|O termo "Qi" significa:|Sangue|Energia vital|Músculo|Osso|B
11|Em 1582, quais médicos publicaram o primeiro livro sobre "Terapia por Zonas"?|Fitzgerald e Ingham|Adamus e A'tatis|Nogier e Wei|Wang e Xué|B
12|A reflexologia é considerada uma técnica:|Invasiva e medicamentosa|Natural e auxiliar na prevenção de patologias|Exclusivamente estética|Apenas esportiva|B
13|Qual nível da reflexologia atua na redução da ansiedade e do estresse?|Fisiológico|Psicológico|Estrutural|Muscular|B
14|A técnica de Wang Wei combinava pressão nos pés com:|Cirurgias|Agulhas de acupuntura|Dietas rigorosas|Exercícios físicos|B
15|Segundo o material, os reflexos dos pés durante a caminhada:|São inibidos|São estimulados naturalmente pela pressão corporal|Perdem sensibilidade|Tornam-se prejudiciais|B
16|Quantos ossos compõem o pé humano?|20|26|32|14|B
17|O tarso é composto por quantos ossos?|5|7|10|14|B
18|Qual é o nome técnico do dedão do pé?|Calcâneo|Tálus|Hálux|Falange|C
19|Quais são os dois principais ossos do tarso?|Cuboide e Navicular|Calcâneo e Tálus|Metatarso e Falange|Sesamoide e Navicular|B
20|Na reflexologia, o calcâneo corresponde principalmente às áreas:|Cranianas|Pélvicas e lombares|Torácicas|Cervicais|B
21|Onde se localiza a linha do diafragma no pé?|No calcanhar|Na base dos metatarsos|Nas pontas dos dedos|Na borda lateral|B
22|Quantas falanges existem em cada pé?|5|7|14|10|C
23|Qual osso conecta o pé à perna pela articulação do tornozelo?|Calcâneo|Tálus|Cuboide|Navicular|B
24|A borda medial do pé está associada a qual estrutura reflexológica?|Ombros|Coluna vertebral|Sistema digestivo|Quadril|B
25|A borda lateral relaciona-se principalmente a:|Ombros, braços e quadril|Cérebro e olhos|Pulmões e coração|Estômago e fígado|A
26|Qual região do pé representa cérebro e hipófise?|Calcanhar|Metatarso|Dedos, especialmente o hálux|Arco plantar|C
27|O que é a fáscia plantar?|Um osso do pé|Uma banda fibrosa que sustenta o arco plantar|Um nervo sensitivo|Uma glândula|B
28|Qual é o principal nervo relacionado à rica inervação dos pés?|Nervo radial|Nervo tibial|Nervo femoral|Nervo óptico|B
29|Segundo o material, como diferenciar sensibilidade reflexa de tensão muscular?|Não existe diferença|Sensibilidade reflexa é pontual; tensão muscular é difusa|Ambas são iguais|Toda dor no pé é reflexa|B
30|O tendão de Aquiles conecta o calcâneo à musculatura:|Abdominal|Cervical|Da panturrilha|Do braço|C
31|Os arcos plantares têm como função principal:|Produzir calor|Distribuir peso e absorver impacto|Melhorar a transpiração|Proteger unhas|B
32|Acima da linha do diafragma encontram-se áreas relacionadas a:|Pelve e rins|Cabeça e tórax|Intestinos|Sistema urinário|B
33|As calosidades podem indicar:|Apenas ressecamento|Excesso de pressão em determinadas áreas|Infecção obrigatória|Problemas cardíacos|B
34|Qual é o maior e mais forte tendão do corpo humano?|Patelar|Aquiles|Bíceps|Flexor do hálux|B
35|Os dedos dos pés representam principalmente:|Região pélvica|Cabeça, olhos, ouvidos e seios da face|Intestinos|Ombros|B
36|O hálux possui destaque especial por sua relação com:|Pulmões|Hipófise e estruturas cerebrais centrais|Intestinos|Região lombar|B
37|O sistema digestivo está localizado principalmente em qual região do pé?|Dedos|Arco plantar|Calcanhar|Dorso do pé|B
38|Na Medicina Tradicional Chinesa, os rins relacionam-se principalmente à emoção:|Alegria|Raiva|Medo|Tristeza|C
39|Os pulmões estão representados reflexamente em:|Apenas no pé esquerdo|Ambos os pés, na região metatársica|Apenas no hálux|Apenas no calcanhar|B
40|O pâncreas auxilia principalmente na:|Respiração|Regulação glicêmica|Audição|Visão|B
41|A bexiga possui representação reflexa principalmente na região:|Hálux|Pelve e calcanhar|Metatarso|Segundo dedo|B
42|As suprarrenais relacionam-se principalmente à produção de:|Insulina|Cortisol|Melatonina|Serotonina|B
43|Segundo o material, qual é o principal objetivo da linha do diafragma?|Separar músculos e ossos|Dividir o pé em zonas funcionais|Identificar nervos|Localizar vasos sanguíneos|B
44|Qual é a principal função reflexa da tireoide?|Controlar metabolismo e energia|Produzir bile|Regular visão|Filtrar sangue|A
45|O nervo ciático possui representação reflexa na região do:|Hálux|Calcanhar|Segundo dedo|Metatarso|B
46|Estimular a área dos intestinos pode auxiliar em casos de:|Miopia|Constipação intestinal|Dor no braço|Labirintite|B
47|Segundo a Medicina Tradicional Chinesa, pés aquecidos indicam:|Excesso energético|Saúde plena e boa circulação da energia vital|Falta de circulação|Necessidade de repouso|B
48|Abaixo da linha do diafragma localizam-se principalmente regiões:|Cranianas|Abdominais e pélvicas|Torácicas|Cervicais|B
49|Qual elemento relaciona-se ao fígado e à primavera?|Água|Metal|Madeira|Terra|C
50|O elemento Terra relaciona-se principalmente a quais órgãos?|Pulmão e intestino grosso|Rim e bexiga|Baço e estômago|Fígado e vesícula biliar|C
51|O elemento Fogo está associado à cor:|Azul|Vermelha|Verde|Branca|B
52|O elemento Metal relaciona-se principalmente ao sentido:|Audição|Olfato|Visão|Paladar|B
53|O elemento Água está associado à emoção:|Raiva|Medo|Alegria|Preocupação|B
54|Qual tecido corporal relaciona-se ao elemento Madeira?|Ossos|Tendões|Vasos sanguíneos|Pele|B
55|O sabor salgado pertence ao elemento:|Metal|Fogo|Água|Terra|C
56|O clima secura afeta principalmente qual elemento?|Madeira|Metal|Água|Fogo|B
57|Qual elemento possui relação com os ouvidos?|Água|Terra|Fogo|Madeira|A
58|A emoção alegria em excesso afeta principalmente qual órgão?|Rim|Fígado|Coração|Estômago|C
59|Qual é a primeira etapa obrigatória antes do atendimento reflexológico?|Alongamento|Anamnese e ficha de avaliação|Escalda-pés|Aplicação de óleos|B
60|Qual das opções representa contraindicação absoluta?|Estresse|Insônia|Trombose venosa profunda|Cansaço muscular|C
61|É indicado realizar reflexologia em pés com feridas abertas?|Sim|Apenas com pressão leve|Não|Apenas com autorização médica|C
62|Em gestantes de risco, a conduta correta é:|Pressão intensa no calcanhar|Pressão suave e cautela|Trabalhar apenas os dedos|Não há restrições|B
63|Qual a duração média recomendada para a primeira sessão?|15 minutos|30 minutos|1 hora|3 horas|C
64|Pacientes diabéticos exigem atenção especial devido:|À fragilidade da pele e perda de sensibilidade|Ao excesso de suor|À dificuldade respiratória|À dor muscular intensa|A
65|A temperatura ideal para o escalda-pés deve ser:|Gelada|Morna a quente|Fervente|Fria|B
66|Segundo o protocolo, o escalda-pés deve durar entre:|5 e 10 minutos|15 e 25 minutos|30 e 40 minutos|1 e 2 horas|B
67|Segundo o protocolo do escalda-pés desintoxicante, por que não se deve ultrapassar 25 minutos?|Porque a água esfria|Para evitar que as toxinas retornem ao corpo|Para evitar transpiração|Porque não há benefício|B
68|O sal grosso marinho auxilia principalmente em:|Aquecer a água|Drenagem de líquidos e reposição mineral|Tingimento da pele|Crescimento das unhas|B
69|Qual óleo essencial possui ação fungicida e auxilia em frieiras?|Arnica|Tea Tree|Laranja|Alecrim|B
70|O óleo de alecrim é conhecido por promover:|Sonolência intensa|Estímulo mental e físico|Redução da circulação|Sedação profunda|B
71|Caso o cliente relate dor intensa durante a sessão, o terapeuta deve:|Aumentar a pressão|Ajustar imediatamente a pressão|Ignorar a dor|Encerrar o atendimento imediatamente|B
72|Após o relaxamento inicial, o terapeuta deve:|Aplicar pressão intensa imediatamente|Seguir uma sequência organizada e confortável|Trabalhar apenas pontos dolorosos|Evitar avaliar os pés|B
73|O reflexologista pode realizar diagnóstico médico?|Sim|Apenas com experiência|Não|Apenas em clínicas|C
74|A postura ergonômica correta do terapeuta inclui:|Curvar excessivamente a coluna|Manter coluna alinhada|Aplicar força apenas com os dedos|Trabalhar somente em pé|B
75|Qual óleo essencial auxilia em problemas respiratórios e cansaço?|Lavanda|Eucalipto|Sálvia|Calêndula|B
76|O Spa dos Pés é indicado principalmente para:|Tratar fraturas|Promover acolhimento e relaxamento|Substituir consulta médica|Tratar apenas idosos|B
77|Qual óleo atua como tônico e antidepressivo natural?|Hortelã|Alecrim|Sálvia|Arnica|C
78|A higiene das mãos do terapeuta deve ocorrer:|Apenas no final do dia|Antes e após cada atendimento|Apenas quando necessário|Uma vez por semana|B`;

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
    const n = Number(p[0]);
    const letter = p[p.length - 1].trim();
    const opts = [p[p.length - 5], p[p.length - 4], p[p.length - 3], p[p.length - 2]];
    const question = p.slice(1, p.length - 5).join('|');
    return { n, question, opts, idx: letterToIdx[letter] };
  });

if (parsed.length !== 78) {
  console.error('Esperado 78 questões, obteve', parsed.length);
  process.exit(1);
}

const values = parsed.map((r) => toValueLine(r.question, r.opts, r.idx)).join(',\n');

const sql = `-- =============================================================================
-- Prova: Reflexologia Podal Chinesa (78 questoes, multipla escolha A-D)
-- Disciplina alvo: "${DISCIPLINE}"
-- Execute no SQL Editor do Supabase (apos existir tabela exam_questions).
--
-- correct_answer: indice 0-based (A=0, B=1, C=2, D=3).
-- Idempotencia: remove todas as questoes desta disciplina antes de inserir (reexecucao segura).
-- =============================================================================

INSERT INTO disciplinas (name, description, status)
SELECT
  '${DISCIPLINE}',
  'Reflexologia podal na visao da Medicina Tradicional Chinesa (material teorico).',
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
${values}
) AS q(question, options, correct_answer, difficulty);

-- Validacao:
-- SELECT COUNT(*) FROM exam_questions WHERE disciplina_id = (SELECT id FROM disciplinas WHERE name = '${DISCIPLINE}' LIMIT 1);
`;

const out = join(__dirname, '..', 'supabase-exam-questions-reflexologia-podal-chinesa.sql');
writeFileSync(out, sql, 'utf8');
console.log('Gerado:', out, '-', parsed.length, 'questoes');
