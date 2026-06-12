/**
 * Gera supabase-exam-questions-ortopedia-ead.sql
 * Uso: node scripts/gen-ortopedia-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = 'EAD - Acupuntura aplicada a Ortopedia';
const CURSO = 'Acupuntura na Medicina Tradicional Chinesa';

const questions = [
  ['Quantas vértebras compõem a região cervical da coluna vertebral?', ['7 vértebras', '5 vértebras', '12 vértebras', '4 vértebras'], 0, 'easy'],
  ['Qual é a principal função do corpo vertebral?', ['Movimentação', 'Sustentação', 'Proteção da medula', 'Articulação'], 1, 'easy'],
  // Q3 inferida (gabarito C)
  ['O processo transverso da vértebra tem como função principal:', ['Produzir movimento articular', 'Armazenar a medula espinhal', 'Servir de ponto de fixação para músculos e ligamentos', 'Formar o canal vertebral'], 2, 'easy'],
  ['A coluna vertebral articula-se superiormente com qual osso?', ['Escápula', 'Esterno', 'Osso ilíaco', 'Osso occipital'], 3, 'easy'],
  ['A "fóvea costal", faceta articular para as costelas, é uma característica de qual região da coluna?', ['Torácica', 'Cervical', 'Lombar', 'Sacral'], 0, 'easy'],
  ['Como é chamada popularmente a osteofitose?', ['Hérnia de disco', 'Bico de papagaio', 'Escoliose', 'Torcicolo'], 1, 'easy'],
  ['Qual o termo técnico para a dor localizada na região do pescoço?', ['Dorsalgia', 'Lombalgia', 'Cervicalgia', 'Lombociatalgia'], 2, 'easy'],
  ['O que caracteriza a Hérnia de Disco?', ['Deslizamento de uma vértebra sobre a outra', 'Crescimento de pontas ósseas na vértebra', 'Fusão de vértebras sacrais', 'Projeção do núcleo pulposo para além de seus limites normais'], 3, 'easy'],
  ['Quantas vértebras compõem a região torácica?', ['12', '5', '7', '8'], 0, 'easy'],
  ['Qual estrutura anatômica passa pelo forame vertebral e é protegida por ele?', ['Disco intervertebral', 'Medula espinhal', 'Ligamentos vertebrais', 'Músculos paravertebrais'], 1, 'easy'],
  ['Qual é a definição de Espondilólise?', ['Deslizamento anterior da quinta vértebra lombar sobre o sacro', 'Inflamação das raízes nervosas cervicais', 'Perda de continuidade óssea entre os processos articulares superior e inferior', 'Desidratação severa do disco intervertebral'], 2, 'easy'],
  ['A Espondilolistese ocorre mais habitualmente em qual região?', ['C1 sobre C2', 'T12 sobre L1', 'S1 sobre o cóccix', 'L5 sobre S1'], 3, 'easy'],
  // Q13 inferida (gabarito A)
  ['O sacro resulta da fusão de quantos segmentos vertebrais sacrais?', ['5', '7', '3', '12'], 0, 'easy'],
  ['Quais são os principais sintomas de uma hérnia de disco lombar?', ['Rigidez na nuca e dor exclusiva nos ombros', 'Dor lombar, no quadril e nas coxas, irradiando-se para a panturrilha e o tornozelo', 'Dificuldade de movimentação apenas dos braços', 'Perda de memória e zumbidos'], 1, 'medium'],
  ['Qual exame é tipicamente utilizado para o diagnóstico de Espondilólise?', ['Ultrassonografia', 'Apenas exame visual', 'Raio-X', 'Anamnese psíquica'], 2, 'medium'],
  ['Segundo a MTC, a Hipercifose está relacionada a qual condição?', ['Estagnação de Qi do Fígado', 'Umidade-Calor na Bexiga', 'Excesso de Yang', 'Declínio da Essência do Rim'], 3, 'medium'],
  ['Na visão da MTC, a Hiperlordose é decorrente principalmente de:', ['Deficiência do Rim', 'Invasão de Vento-Frio', 'Estase de Sangue', 'Excesso de energia Yang'], 0, 'medium'],
  ['Qual é a maior causa de Trauma Raquimedular (TRM)?', ['Quedas de altura', 'Acidentes automobilísticos', 'Ferimentos por arma de fogo', 'Mergulho em águas rasas'], 1, 'medium'],
  ['Sobre o TRM, qual sexo e faixa etária são mais comumente afetados?', ['Feminino entre 20 e 50 anos', 'Crianças até 10 anos', 'Masculino entre 15 e 40 anos', 'Idosos acima de 70 anos'], 2, 'medium'],
  ['Qual alteração postural é descrita como um desvio lateral em formato de "C" ou "S"?', ['Hipercifose', 'Hiperlordose', 'Retificação', 'Escoliose'], 3, 'medium'],
  ['Quais são os vasos maravilhosos que possuem acupontos próprios?', ['Du Mai e Ren Mai', 'Chong Mai e Dai Mai', 'Yang Qiao Mai e Yin Wei Mai', 'Todos os oito vasos maravilhosos'], 0, 'medium'],
  ['No tratamento do Du Mai, qual é o acuponto de abertura?', ['B-62', 'ID-3', 'P-7', 'VB-41'], 1, 'medium'],
  ['Qual sintoma é essencial no acometimento do Dai Mai?', ['Convulsões e epilepsia', 'Alterações menstruais intensas', 'Dor lombar em faixa ou cinta', 'Insônia e frio nos pés'], 2, 'medium'],
  ['Qual é o acuponto de abertura utilizado no tratamento do Yang Qiao Mai?', ['TA-5', 'BP-4', 'R-6', 'B-62'], 3, 'medium'],
  ['De acordo com a MTC, a atrofia muscular está ligada à deficiência de:', ['Qi do Baço', 'Qi do Rim', 'Sangue do Coração', 'Essência do Fígado'], 0, 'medium'],
  ['Qual dos seguintes sinais ou sintomas pode estar presente na lombalgia causada pelo acometimento do Vaso Maravilhoso Yin Qiao Mai?', ['Sensação de frio incontrolável e alternância de febre e calafrios.', 'Dor irradiada para a genitália externa e dores de localização imprecisa que mudam de lugar no corpo.', 'Dor lombar em faixa associada à sensação de estar sentado na água.', 'Rigidez da coluna associada a epilepsia e convulsões.'], 1, 'hard'],
  ['Qual combinação de pontos é a mais indicada na Técnica de 3 Agulhas para Lombalgia Aguda?', ['B-23, B-25 e B-40', 'B-23, Yao Yan e Shiqizui', 'B-60, ID-3 e VG-26', 'VB-30, B-53 e B-54'], 2, 'hard'],
  ['Qual dos seguintes sintomas é característico do acometimento do Vaso Maravilhoso Chong Mai?', ['Sensação de frio incontrolável.', 'Rigidez da coluna e torcicolo.', 'Dor irradiada para a genitália externa.', 'Dor lombar em barra associada a alterações menstruais.'], 3, 'hard'],
  ['Para eliminar Umidade-Calor da Bexiga, qual destes pontos foi utilizado?', ['B-28', 'DU-16', 'P-7', 'BP-4'], 0, 'hard'],
  ['Qual dos seguintes sintomas é característico do acometimento do Vaso Maravilhoso Yang Wei Mai?', ['Alterações menstruais associadas à lombalgia intensa.', 'Dor na face lateral da coxa e da perna acompanhada de alternância de febre e calafrios.', 'Dor lombar irradiando para a genitália externa.', 'Sensação de estar sentado ou flutuando na água.'], 1, 'hard'],
  ['Qual vaso conecta todos os canais Yang?', ['Dai Mai', 'Ren Mai', 'Yang Wei Mai', 'Yin Wei Mai'], 2, 'hard'],
  ['A dor lombar em barra associada a alterações menstruais é típica de qual vaso?', ['Du Mai', 'Yang Wei Mai', 'Yin Qiao Mai', 'Chong Mai'], 3, 'hard'],
  ['Qual é o ponto de abertura do Ren Mai?', ['P-7', 'R-6', 'BP-4', 'CS-6'], 0, 'hard'],
  ['Na técnica de Três Agulhas para Ombro, qual é o ponto principal, além de IG-15 e Jian Qian?', ['TA-14', 'Jian Hou', 'IG-16', 'IG-11'], 1, 'hard'],
  ['Qual é o ponto de abertura do Dai Mai?', ['TA-5', 'F-13', 'VB-41', 'VB-26'], 2, 'hard'],
  ['Qual combinação é utilizada para Lombalgia Aguda?', ['B-23, B-25 e B-40', 'VB-30, B-53 e B-54', 'R-3, B-60 e E-41', 'B-60, ID-3 e VG-26'], 3, 'hard'],
  ['O ponto R-9 é o ponto de acúmulo de qual vaso?', ['Yin Wei Mai', 'Yin Qiao Mai', 'Chong Mai', 'Ren Mai'], 0, 'hard'],
  ['Segundo a MTC, qual padrão energético pode estar relacionado ao desenvolvimento da escoliose?', ['Deficiência de Qi do Pulmão', 'Estagnação de Qi do Fígado', 'Deficiência de Yang do Coração', 'Excesso de Qi do Estômago'], 1, 'hard'],
  ['Na técnica de três agulhas para Joelho, quais pontos são utilizados?', ['BP-6, E-36 e F-3', 'R-3, B-60 e E-41', 'Xiyan, E-34 e BP-10', 'B-11, E-32 e VB-31'], 2, 'hard'],
  ['Qual é o ponto acoplado do Yin Wei Mai?', ['CS-6', 'P-7', 'R-6', 'BP-4'], 3, 'hard'],
];

const esc = (s) => s.replace(/'/g, "''");
const rows = questions
  .map(([q, opts, ans, diff]) => {
    const optsSql = `ARRAY[${opts.map((o) => `'${esc(o)}'`).join(', ')}]::TEXT[]`;
    return `  ('${esc(q)}', ${optsSql}, ${ans}, '${diff}')`;
  })
  .join(',\n');

const deleteInList = questions.map(([q]) => `    '${esc(q)}'`).join(',\n');

const sql = `-- =============================================================================
-- PROVA (banco de questões): EAD - Acupuntura aplicada a Ortopedia
-- Disciplina: ${DISCIPLINA}
-- Curso: ${CURSO}
-- Tabela: exam_questions (Gestão → Provas → Banco de Questões)
-- =============================================================================
-- Como rodar:
--   1) Execute no SQL Editor do Supabase.
--   2) correct_answer: índice 0-based (A=0, B=1, C=2, D=3).
--   3) Reexecução: remove as questões desta prova (por enunciado) e reinsere.
--   4) Depois crie a prova por turma em Gestão → Provas.
-- NOTA: Questões 3 e 13 foram inferidas (enunciados ausentes na importação).
-- =============================================================================

DO $$
DECLARE
  v_course_id UUID;
  v_disciplina_id UUID;
BEGIN
  SELECT id INTO v_course_id
  FROM public.courses
  WHERE lower(trim(name)) = lower(trim('${CURSO}'))
  LIMIT 1;

  IF v_course_id IS NULL THEN
    RAISE EXCEPTION 'Curso "${CURSO}" não encontrado.';
  END IF;

  SELECT id INTO v_disciplina_id
  FROM public.disciplinas
  WHERE lower(trim(name)) = lower(trim('${DISCIPLINA}'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('${DISCIPLINA}'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "${DISCIPLINA}" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
${deleteInList}
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
${rows}
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (${DISCIPLINA}).', ${questions.length};
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Ortopedia%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-ortopedia-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
