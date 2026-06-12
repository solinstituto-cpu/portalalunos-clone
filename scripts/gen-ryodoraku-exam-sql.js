/**
 * Gera supabase-exam-questions-ryodoraku-ead.sql
 * Uso: node scripts/gen-ryodoraku-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = '11. Ryodoraku';
const CURSO = 'Acupuntura - EAD';

const questions = [
  [
    'Quem desenvolveu a técnica Ryodoraku em 1950?',
    ['Yoshio Nakatani', 'Tamba Yoshiyori', 'Meiji', 'Ishinpo'],
    0,
    'easy',
  ],
  [
    'O termo "Ryodoraku" pode ser traduzido como:',
    ['Energia dos Meridianos', 'Linha de Diagnóstico', 'Boa Condutividade Elétrica', 'Sistema Nervoso Autônomo'],
    2,
    'easy',
  ],
  [
    'O que representam os Pontos Reativos Eletro Permeáveis (PREP)?',
    [
      'Reflexos do sistema nervoso simpático entre vísceras e pele',
      'Pontos de acúmulo de sangue',
      'Pontos exclusivamente dolorosos',
      'Cicatrizes energéticas',
    ],
    0,
    'easy',
  ],
  [
    'Durante a calibração do aparelho, a corrente deve ser ajustada para:',
    ['100 microampères', '150 microampères', '50 microampères', '200 microampères'],
    3,
    'easy',
  ],
  [
    'Quantos pontos são medidos no protocolo clássico do Ryodoraku?',
    ['12 pontos', '18 pontos', '24 pontos', '36 pontos'],
    2,
    'easy',
  ],
  [
    'Qual é a sequência correta para iniciar a medição?',
    [
      'Lado esquerdo, iniciando pelos pés',
      'Lado direito, iniciando pelas mãos',
      'Pés direitos e depois mãos esquerdas',
      'Mãos esquerdas e depois pés direitos',
    ],
    1,
    'easy',
  ],
  [
    'Qual é o tempo máximo recomendado para manter o eletrodo sobre cada ponto?',
    ['3 segundos', '10 segundos', '30 segundos', '1 minuto'],
    0,
    'medium',
  ],
  [
    'Antes da avaliação, o paciente deve permanecer em repouso por:',
    ['5 minutos', '20 minutos', 'Mais de 10 minutos', 'Não há necessidade de repouso'],
    2,
    'medium',
  ],
  [
    'Como é obtida a linha média do gráfico Ryodoraku?',
    [
      'Somando os pontos das mãos apenas',
      'Somando todos os 24 pontos e dividindo por 24',
      'Utilizando um valor padrão fixo',
      'Calculando apenas os meridianos alterados',
    ],
    1,
    'medium',
  ],
  [
    'A faixa de normalidade é traçada:',
    [
      '3 mm acima e abaixo da linha média',
      '5 mm acima e abaixo da linha média',
      '10 mm acima e abaixo da linha média',
      '7 mm acima e abaixo da linha média',
    ],
    3,
    'medium',
  ],
  [
    'Leituras acima da faixa de normalidade indicam predominância:',
    ['Parassimpática (YIN)', 'Simpática (YANG)', 'Deficiência energética', 'Bloqueio estrutural'],
    1,
    'medium',
  ],
  [
    'Leituras abaixo da faixa de normalidade indicam predominância:',
    ['Excesso energético', 'Hiperatividade simpática', 'Parassimpática (YIN)', 'Inflamação aguda'],
    2,
    'hard',
  ],
  [
    'Quando um meridiano apresenta leitura elevada, a conduta indicada é:',
    ['Tonificação', 'Massagem local', 'Observação sem tratamento', 'Sedação'],
    3,
    'hard',
  ],
  [
    'Qual frequência é utilizada para tonificação?',
    ['10 Hz', '50 Hz', '100 Hz', 'Frequência variável'],
    0,
    'hard',
  ],
  [
    'Qual fator pode aumentar artificialmente a eletropermeabilidade?',
    [
      'Cicatriz antiga',
      'Ferimentos e suor excessivo',
      'Repouso adequado',
      'Temperatura ambiente estável',
    ],
    1,
    'hard',
  ],
  [
    'Como as cicatrizes influenciam a medição?',
    [
      'Não interferem',
      'Aumentam a eletropermeabilidade',
      'Diminuem a eletropermeabilidade',
      'Alteram a localização dos pontos',
    ],
    2,
    'hard',
  ],
  [
    'O ponto H1 corresponde a qual meridiano?',
    ['Pulmão (P-9)', 'Coração (C-7)', 'Intestino Delgado (ID-5)', 'Triplo Aquecedor (TA-4)'],
    0,
    'hard',
  ],
  [
    'O ponto F3 corresponde ao meridiano:',
    ['Fígado', 'Bexiga', 'Estômago', 'Rim'],
    3,
    'hard',
  ],
  [
    'Qual é o ponto de tonificação do meridiano H4 (Intestino Delgado)?',
    ['ID-8', 'ID-3', 'ID-5', 'ID-2'],
    1,
    'hard',
  ],
  [
    'Quanto tempo deve durar a passagem da microcorrente pela agulha durante a estimulação?',
    ['1 a 2 segundos', '3 a 5 segundos', '7 a 10 segundos', '30 segundos'],
    2,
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
-- PROVA (banco de questões): Ryodoraku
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
WHERE d.name ILIKE '%Ryodoraku%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-ryodoraku-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
