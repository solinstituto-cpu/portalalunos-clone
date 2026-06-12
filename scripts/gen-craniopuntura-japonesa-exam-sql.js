/**
 * Gera supabase-exam-questions-craniopuntura-japonesa-ead.sql
 * Uso: node scripts/gen-craniopuntura-japonesa-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = '09. Craniopuntura Japonesa';
const CURSO = 'Acupuntura - EAD';

const questions = [
  [
    'Quem desenvolveu a Craniopuntura Japonesa conhecida como YNSA?',
    ['Paul Nogier', 'Chiao Shun Fa', 'Sun Simiao', 'Toshikatsu Yamamoto'],
    3,
    'easy',
  ],
  [
    'A YNSA é classificada como um:',
    [
      'Sistema de meridianos tradicionais',
      'Método de auriculoterapia',
      'Microssistema terapêutico',
      'Sistema de ventos e colaterais',
    ],
    2,
    'easy',
  ],
  [
    'Os pontos da YNSA são divididos em quatro grupos principais. Quais são eles?',
    [
      'Luo, Yuan, Xi e Mu',
      'Pontos Básicos, Cerebrais, Sensoriais e Y',
      'Yin, Yang, Jing e Luo',
      'Frontais, Temporais, Occipitais e Parietais',
    ],
    1,
    'easy',
  ],
  [
    'Os Pontos Básicos atuam principalmente sobre:',
    ['Aparelho locomotor', 'Sistema nervoso central', 'Órgãos internos', 'Sistema endócrino'],
    0,
    'easy',
  ],
  [
    'Qual ponto básico está relacionado à coluna cervical?',
    ['Ponto B', 'Ponto D', 'Ponto A', 'Ponto E'],
    2,
    'easy',
  ],
  [
    'Qual ponto básico está relacionado à cintura escapular e espádua?',
    ['Ponto C', 'Ponto B', 'Ponto D', 'Ponto E'],
    1,
    'easy',
  ],
  [
    'O Ponto Básico C representa principalmente:',
    ['Coluna lombar', 'Tórax', 'Joelho', 'Extremidades superiores'],
    3,
    'medium',
  ],
  [
    'O Ponto Básico D está relacionado principalmente a:',
    ['Ombro', 'Joelho', 'Coluna lombar e extremidades inferiores', 'Tórax'],
    2,
    'medium',
  ],
  [
    'Qual ponto básico representa o tórax e os órgãos internos torácicos?',
    ['Ponto E', 'Ponto B', 'Ponto C', 'Ponto D'],
    0,
    'medium',
  ],
  [
    'O Ponto Básico G está associado principalmente a qual articulação?',
    ['Ombro', 'Cotovelo', 'Tornozelo', 'Joelho'],
    3,
    'medium',
  ],
  [
    'Quantos segmentos possui o Ponto Básico C?',
    ['7', '9', '11', '12'],
    2,
    'medium',
  ],
  [
    'Os Pontos Sensoriais são utilizados principalmente para tratar:',
    [
      'Doenças digestivas',
      'Afecções dos órgãos dos sentidos',
      'Distúrbios cardíacos',
      'Distúrbios hormonais',
    ],
    1,
    'hard',
  ],
  [
    'Qual ponto sensorial é indicado para zumbidos e outras alterações auditivas?',
    ['Olho', 'Nariz', 'Boca', 'Ouvido'],
    3,
    'hard',
  ],
  [
    'Em relação ao ponto do Olho, o ponto do Nariz localiza-se:',
    ['1 cm abaixo', '1 cm acima', '2 cm lateralmente', 'No mesmo nível'],
    0,
    'hard',
  ],
  [
    'Quantos Pontos Y existem na YNSA?',
    ['8', '10', '12', '14'],
    2,
    'hard',
  ],
  [
    'Os Pontos Y representam principalmente:',
    ['Órgãos internos', 'Articulações', 'Nervos periféricos', 'Segmentos vertebrais'],
    0,
    'hard',
  ],
  [
    'O diagnóstico abdominal da YNSA utiliza:',
    ['5 zonas diagnósticas', '12 zonas diagnósticas', '8 zonas diagnósticas', '10 zonas diagnósticas'],
    1,
    'hard',
  ],
  [
    'Após um agulhamento correto, espera-se que ocorra:',
    [
      'Neutralização da hipersensibilidade à pressão',
      'Formação de hematoma',
      'Aumento da sensibilidade local',
      'Edema local',
    ],
    0,
    'hard',
  ],
  [
    'Qual Ponto Y é indicado para diabetes e pancreatite?',
    ['Estômago', 'Fígado', 'Rim', 'Baço-Pâncreas'],
    3,
    'hard',
  ],
  [
    'Segundo a apostila, qual foi o pesquisador francês cuja cartografia auricular influenciou o desenvolvimento dos microssistemas?',
    ['Noguchi', 'Paul Nogier', 'Wang', 'Kim Bong Han'],
    1,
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
-- PROVA (banco de questões): Craniopuntura Japonesa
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
WHERE d.name ILIKE '%Craniopuntura Japonesa%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-craniopuntura-japonesa-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
