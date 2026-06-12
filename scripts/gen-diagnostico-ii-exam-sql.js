/**
 * Gera supabase-exam-questions-diagnostico-ii-ead.sql
 * Uso: node scripts/gen-diagnostico-ii-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = '03. Diagnóstico II';
const CURSO = 'Acupuntura - EAD';

const questions = [
  [
    'O método dos Oito Princípios (Ba Gang) permite identificar principalmente:',
    [
      'A localização e a natureza da desarmonia, bem como o princípio de tratamento.',
      'Apenas a cor da face e o odor do paciente.',
      'Somente o horário de pico energético dos meridianos.',
      'Exclusivamente a dieta recomendada para o paciente.',
    ],
    0,
    'easy',
  ],
  [
    'Um paciente que apresenta sede com desejo de beber água em pequenos goles geralmente indica:',
    ['Frio por Deficiência.', 'Excesso de Yang.', 'Calor por Excesso.', 'Deficiência de Yin (Calor Vazio).'],
    3,
    'easy',
  ],
  [
    'Na topografia da língua, a região correspondente ao Coração localiza-se na:',
    ['Raiz da língua.', 'Ponta da língua.', 'Centro da língua.', 'Laterais da língua.'],
    1,
    'easy',
  ],
  [
    'Na pulsologia da mão esquerda, as posições profundas correspondem respectivamente a:',
    [
      'Pulmão, Baço e Rim.',
      'Intestino Delgado, Vesícula Biliar e Bexiga.',
      'Pericárdio, Estômago e Triplo Aquecedor.',
      'Coração, Fígado e Rim.',
    ],
    3,
    'easy',
  ],
  [
    'Face branca brilhante e dor aguda que piora à pressão são características de:',
    ['Calor por Deficiência.', 'Frio por Deficiência.', 'Frio por Excesso.', 'Deficiência de Qi.'],
    2,
    'easy',
  ],
  [
    'Cansaço, compleição amarelada, fezes soltas e distensão abdominal após as refeições indicam:',
    [
      'Deficiência do Qi do Baço.',
      'Fogo no Estômago.',
      'Excesso de Yang do Rim.',
      'Estagnação de Sangue do Fígado.',
    ],
    0,
    'easy',
  ],
  [
    'O pulso Escorregadio (Hua) é indicativo de:',
    ['Deficiência severa de Qi.', 'Fleuma, Umidade ou Gravidez.', 'Deficiência de Sangue.', 'Frio Interno.'],
    1,
    'medium',
  ],
  [
    'Tosse seca, rubor malar e calor nos cinco palmos sugerem:',
    [
      'Deficiência de Yin do Pulmão.',
      'Deficiência de Qi do Pulmão.',
      'Invasão de Vento-Calor.',
      'Mucosidade-Frio no Pulmão.',
    ],
    0,
    'medium',
  ],
  [
    'No diagnóstico pelos Quatro Níveis, o nível Wei caracteriza-se por:',
    [
      'Língua vermelho-escarlate e delírio.',
      'Sangramento nasal e sangue nas fezes.',
      'Febre, medo leve de frio, cefaleia e tosse.',
      'Sede intensa e calor no estômago.',
    ],
    2,
    'medium',
  ],
  [
    'O pulso em Nó indica:',
    [
      'Estagnação de Qi do Fígado.',
      'Frio e Deficiência do Qi ou Yang do Coração.',
      'Calor extremo no Estômago.',
      'Plenitude de Sangue nos Pulmões.',
    ],
    1,
    'medium',
  ],
  [
    'Segundo os Oito Princípios, uma condição Exterior afeta principalmente:',
    [
      'Os órgãos internos.',
      'A medula e o cérebro.',
      'O Sangue e o Qi Nutritivo.',
      'A pele, músculos e canais.',
    ],
    3,
    'medium',
  ],
  [
    'Uma língua púrpura ou arroxeada geralmente indica:',
    [
      'Calor no Estômago.',
      'Deficiência de Yang.',
      'Deficiência de Qi do Pulmão.',
      'Estagnação de Sangue e bloqueio da circulação energética.',
    ],
    3,
    'hard',
  ],
  [
    'Uma condição de Excesso (Shi) caracteriza-se por:',
    [
      'Luta entre fator patogênico e Qi relativamente preservado.',
      'Ausência total de fator patogênico.',
      'Debilidade do Qi do corpo.',
      'Perda persistente de Sangue.',
    ],
    0,
    'hard',
  ],
  [
    'Aversão ao frio, membros frios, fezes amolecidas e pulso profundo e lento indicam:',
    [
      'Excesso de Yang.',
      'Estagnação de Qi do Fígado.',
      'Deficiência de Yang (Frio Vazio).',
      'Calor por Deficiência.',
    ],
    2,
    'hard',
  ],
  [
    'As laterais da língua correspondem aos sistemas:',
    ['Pulmão e Coração.', 'Fígado e Vesícula Biliar.', 'Rim e Bexiga.', 'Baço e Estômago.'],
    1,
    'hard',
  ],
  [
    'O pulso Tenso (Xuan), semelhante a uma corda de violão esticada, é característico de:',
    ['Baço.', 'Pulmão.', 'Rim.', 'Fígado.'],
    3,
    'hard',
  ],
  [
    'Uma saburra amarela, pegajosa e gordurosa é característica de:',
    ['Deficiência de Sangue.', 'Deficiência de Yin do Rim.', 'Calor e Fleuma.', 'Frio-Umidade no Baço.'],
    2,
    'hard',
  ],
  [
    'Entre as funções do Rim (Shen), destaca-se:',
    [
      'Governar a transformação e transporte dos alimentos.',
      'Armazenar o Jing, produzir medula e controlar os ossos.',
      'Harmonizar as emoções.',
      'Controlar o Wei Qi.',
    ],
    1,
    'hard',
  ],
  [
    'Uma língua pálida, úmida e com marcas dentárias sugere:',
    [
      'Acúmulo de Umidade por deficiência de Yang do Baço.',
      'Deficiência de Sangue do Coração.',
      'Calor por Excesso no Fígado.',
      'Fogo no Estômago lesando fluidos.',
    ],
    0,
    'hard',
  ],
  [
    'O Aquecedor Médio tem como principal função:',
    [
      'Controlar a respiração e os vasos sanguíneos.',
      'A excreção e drenagem dos fluidos turvos.',
      'A digestão e transporte dos nutrientes.',
      'Atuar como uma névoa distribuindo o Qi.',
    ],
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
-- PROVA (banco de questões): Diagnóstico II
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
WHERE d.name ILIKE '%Diagnóstico II%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-diagnostico-ii-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
