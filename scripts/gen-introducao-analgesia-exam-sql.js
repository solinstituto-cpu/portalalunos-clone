/**
 * Gera supabase-exam-questions-introducao-analgesia-ead.sql
 * Uso: node scripts/gen-introducao-analgesia-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = '16. Introdução à Analgesia';
const CURSO = 'Acupuntura - EAD';

const questions = [
  [
    'Em que ano a acupuntura foi utilizada pela primeira vez para analgesia em trocas de curativos e pós-operatórios de tonsilectomia?',
    ['1950', '1975', '1965', '1958'],
    3,
    'easy',
  ],
  [
    'Qual ponto de acupuntura é considerado o mais eficaz entre os pontos Yang para aumentar o limiar de dor na cabeça e no dorso?',
    ['E36', 'B40', 'IG4', 'VG20'],
    2,
    'easy',
  ],
  [
    'De acordo com os dados neurofisiológicos, a analgesia por acupuntura atua essencialmente como um método de:',
    [
      'Seleção, filtração e inibição dos impulsos dolorosos no SNC',
      'Interrupção da circulação sanguínea local',
      'Bloqueio total dos nervos periféricos',
      'Estimulação exclusiva de fibras nociceptivas',
    ],
    0,
    'easy',
  ],
  [
    'Quais são os principais opioides endógenos relacionados à modulação da dor?',
    [
      'Serotonina e Dopamina',
      'Endorfinas, Dinorfinas e Encefalinas',
      'Adrenalina e Noradrenalina',
      'Substância P e CCK-8',
    ],
    1,
    'easy',
  ],
  [
    'Qual é a frequência recomendada para estimulação de pontos distantes durante a anestesia por acupuntura?',
    ['50 a 100 Hz', '15 a 30 Hz', '2 a 5 Hz', 'Acima de 1000 Hz'],
    2,
    'easy',
  ],
  [
    'Segundo Omura, qual frequência elétrica é recomendada por estar sincronizada com o ritmo cardíaco?',
    ['10 Hz', '1 a 2 Hz', '50 Hz', '6 Hz'],
    1,
    'medium',
  ],
  [
    'Segundo os estudos de Han, a eletroacupuntura a 100 Hz favorece principalmente a liberação de:',
    ['Endorfinas', 'Encefalinas', 'Substância P', 'Dinorfinas'],
    3,
    'medium',
  ],
  [
    'O fenômeno de resistência à acupuntura após sessões repetidas está relacionado principalmente à ação de:',
    ['CCK-8', 'Serotonina', 'Encefalina', 'Dopamina'],
    0,
    'medium',
  ],
  [
    'Qual receptor opioide apresenta maior afinidade pelas encefalinas e endorfinas, promovendo analgesia mais duradoura?',
    ['Kappa', 'Mu e Delta', 'Serotoninérgico', 'Dopaminérgico'],
    1,
    'medium',
  ],
  [
    'Qual o efeito da eletroacupuntura sobre os níveis centrais de serotonina?',
    [
      'Aumenta seus níveis no cérebro e na medula',
      'Não altera significativamente',
      'Bloqueia sua produção',
      'Diminui seus níveis',
    ],
    0,
    'medium',
  ],
  [
    'Qual é a principal função dos pontos Ting (Shu Antigos)?',
    [
      'Fortalecer a energia ancestral',
      'Tratar doenças crônicas',
      'Atuar principalmente em urgências',
      'Regular os órgãos internos',
    ],
    2,
    'hard',
  ],
  [
    'Os pontos IUUN (Fonte) são tradicionalmente utilizados para:',
    [
      'Tratar apenas dores musculares',
      'Sangrias terapêuticas',
      'Sedação exclusiva dos meridianos Yang',
      'Avaliar e regular estados de excesso ou deficiência energética',
    ],
    3,
    'hard',
  ],
  [
    'Qual canal unitário é formado pelos meridianos Intestino Delgado e Bexiga?',
    ['Yang Ming', 'Jue Yin', 'Tai Yang', 'Tai Yin'],
    2,
    'hard',
  ],
  [
    'Onde se localizam geralmente os Pontos de Acúmulo (Xi)?',
    ['Apenas no tronco', 'Entre dedos e cotovelos/joelhos', 'Exclusivamente na cabeça', 'Somente nos pés'],
    1,
    'hard',
  ],
  [
    'Na dinâmica do fluxo do Qi, onde se encontra o potencial energético máximo?',
    ['Cabeça', 'Tórax', 'Abdômen', 'Pés'],
    0,
    'hard',
  ],
  [
    'Em quadros de dor aguda, qual é a recomendação para a sequência de inserção das agulhas?',
    ['Primeiro o ponto local', 'Apenas pontos auriculares', 'Apenas pontos fonte', 'Primeiro os pontos distais'],
    3,
    'hard',
  ],
  [
    'Na epicondilite lateral (cotovelo de tenista), qual meridiano é geralmente acometido?',
    ['Pulmão', 'Rim', 'Intestino Grosso', 'Coração'],
    2,
    'hard',
  ],
  [
    'Qual característica corresponde a uma dor causada por deficiência de Yang?',
    [
      'Dor ardente e em queimação',
      'Dor que melhora com o movimento',
      'Dor agravada por pressão',
      'Dor que melhora com o repouso',
    ],
    1,
    'hard',
  ],
  [
    'Qual é uma contraindicação absoluta para a analgesia por acupuntura descrita na apostila?',
    ['Idosos', 'Cardiopatias leves', 'Grandes queimados', 'Hipertensão acima de 20x10'],
    3,
    'hard',
  ],
  [
    'Qual estrutura energética é considerada a primeira barreira do organismo contra Energias Perversas?',
    [
      'Meridianos Tendino-Musculares',
      'Vasos Maravilhosos',
      'Canais Unitários',
      'Meridianos Distintos',
    ],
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
-- PROVA (banco de questões): Introdução à Analgesia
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
WHERE d.name ILIKE '%Introdução à Analgesia%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-introducao-analgesia-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
