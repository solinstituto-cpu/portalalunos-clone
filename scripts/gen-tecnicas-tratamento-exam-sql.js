/**
 * Gera supabase-exam-questions-tecnicas-tratamento-ead.sql
 * Uso: node scripts/gen-tecnicas-tratamento-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = '07. Técnicas de Tratamento';
const CURSO = 'Acupuntura - EAD';

const questions = [
  [
    'Qual é o nome clássico da agulha utilizada para punção superficial com método de sangramento e tratamento de doenças febris?',
    ['Hao (Filiforme)', 'Yuan (Ovoide)', 'Da (Grande)', 'Chai (Ponta de Flecha)'],
    3,
    'easy',
  ],
  [
    'O termo "De Qi", fundamental para o sucesso do tratamento, pode ser traduzido como:',
    ['Dispersão do Qi', 'Estagnação do Sangue', 'Perda da consciência', 'Chegada ou obtenção do Qi'],
    3,
    'easy',
  ],
  [
    'Qual é o ponto de abertura do Vaso Diretor (Ren Mai)?',
    ['P-7', 'ID-3', 'BP-4', 'VB-41'],
    0,
    'easy',
  ],
  [
    'Qual órgão da Medicina Tradicional Chinesa abriga o Shen (Mente)?',
    ['Fígado', 'Rim', 'Coração', 'Baço'],
    2,
    'easy',
  ],
  [
    'A Síndrome Bi caracteriza-se principalmente por:',
    ['Deficiência de Sangue', 'Obstrução da circulação de Qi e Xue', 'Excesso de Yang', 'Ascensão do Fogo do Fígado'],
    1,
    'easy',
  ],
  [
    'Qual emoção está diretamente relacionada ao Pulmão?',
    ['Tristeza', 'Raiva', 'Medo', 'Preocupação'],
    0,
    'easy',
  ],
  [
    'Qual é o ponto de abertura do Vaso Governador (Du Mai)?',
    ['CS-6', 'ID-3', 'R-6', 'B-62'],
    1,
    'easy',
  ],
  [
    'Na Síndrome Bi, qual tipo apresenta dor migratória e aversão ao vento?',
    ['Bi Doloroso', 'Bi Fixo', 'Bi Febril', 'Bi Migratório'],
    3,
    'medium',
  ],
  [
    'Qual é o ângulo recomendado para uma inserção superficial da agulha?',
    ['90°', '30° a 50°', '5° a 15°', '180°'],
    2,
    'medium',
  ],
  [
    'Qual energia circula predominantemente pelos Vasos Maravilhosos?',
    ['Yuan Qi', 'Zong Qi', 'Wei Qi', 'Ying Qi'],
    0,
    'medium',
  ],
  [
    'A hiperlordose, segundo a MTC, está associada principalmente à deficiência de:',
    ['Pulmão', 'Estômago', 'Coração', 'Rim'],
    3,
    'medium',
  ],
  [
    'Qual Vaso Maravilhoso é conhecido como o "Mar do Sangue"?',
    ['Dai Mai', 'Yang Wei Mai', 'Chong Mai', 'Yin Qiao Mai'],
    2,
    'medium',
  ],
  [
    'Para o acupunturista, a sensação de De Qi é percebida como:',
    [
      'Sensação de aperto ou tensão ao redor da agulha',
      'Choque elétrico intenso',
      'Calor excessivo',
      'Dormência da mão',
    ],
    0,
    'medium',
  ],
  [
    'Qual combinação de pontos VG e VC é indicada para ansiedade grave por deficiência de Yin do Rim?',
    ['VG19 + VC15', 'VG24 + VC4', 'VG20 + VC15', 'VG13 + VC2'],
    1,
    'hard',
  ],
  [
    'O Dai Mai influencia principalmente:',
    ['Tórax e coração', 'Face e olhos', 'Braços e mãos', 'Genitais, cintura e quadris'],
    3,
    'hard',
  ],
  [
    'Qual órgão conserva o sangue e o libera conforme a necessidade do organismo?',
    ['Fígado', 'Baço', 'Coração', 'Rim'],
    0,
    'hard',
  ],
  [
    'A alma Hun está associada a qual órgão?',
    ['Pulmão', 'Baço', 'Fígado', 'Rim'],
    2,
    'hard',
  ],
  [
    'Qual é a principal característica da Síndrome Bi Fixa?',
    ['Dor migratória', 'Sensação de peso e edema local', 'Febre alta', 'Dor aliviada pelo calor'],
    1,
    'hard',
  ],
  [
    'Qual erva é indicada para o padrão respiratório de Vento-Frio?',
    ['Sang Ye', 'Ju Hua', 'Bo He', 'Ma Huang'],
    3,
    'hard',
  ],
  [
    'Segundo a MTC, o ciclo biológico feminino ocorre em períodos de:',
    ['7 anos', '5 anos', '8 anos', '10 anos'],
    0,
    'hard',
  ],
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
-- PROVA (banco de questões): Técnicas de Tratamento
-- Disciplina: ${DISCIPLINA}
-- Curso: ${CURSO}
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
WHERE d.name ILIKE '%Técnicas de Tratamento%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-tecnicas-tratamento-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
