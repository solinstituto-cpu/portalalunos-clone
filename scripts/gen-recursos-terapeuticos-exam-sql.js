/**
 * Gera supabase-exam-questions-recursos-terapeuticos-ead.sql
 * Uso: node scripts/gen-recursos-terapeuticos-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = '05. Recursos Terapêuticos';
const CURSO = 'Acupuntura - EAD';

const questions = [
  [
    'Qual é a planta principal utilizada na confecção da moxa?',
    ['Panax ginseng', 'Artemisia vulgaris', 'Zingiber officinale', 'Allium sativum'],
    1,
    'easy',
  ],
  [
    'Qual é a principal finalidade da técnica de Moxabustão?',
    [
      'Resfriar o sangue e dispersar o calor',
      'Promover a paralisia muscular',
      'Aquecer o Qi e o Xue dos Meridianos',
      'Retirar a umidade sem aquecer',
    ],
    2,
    'easy',
  ],
  [
    'Qual substância é usada como anteparo na moxa indireta para tratar sintomas de debilidade do Estômago e Baço-Pâncreas?',
    ['Sal', 'Alho', 'Gengibre', 'Argila'],
    2,
    'easy',
  ],
  [
    'A aplicação de moxa indireta com Sal é realizada especificamente em qual local?',
    ['E36', 'VC8 (umbigo)', 'VG20', 'B23'],
    1,
    'easy',
  ],
  [
    'Na técnica de Agulha Térmica (Wen Zhen), o objetivo principal é:',
    [
      'Esfriar o ponto de acupuntura',
      'Facilitar a circulação de Qi e Xue',
      'Produzir sangria',
      'Sedar o Yang do Fígado',
    ],
    1,
    'easy',
  ],
  [
    'É uma contraindicação importante para o uso da moxa direta:',
    ['Região lombar', 'Doenças por frio', 'Fadiga crônica', 'Face e regiões muito vascularizadas'],
    3,
    'easy',
  ],
  [
    'O principal mecanismo terapêutico da ventosa é produzido por:',
    ['Calor', 'Compressão', 'Vácuo (sucção)', 'Vibração'],
    2,
    'easy',
  ],
  [
    'As primeiras ventosas utilizadas eram confeccionadas com:',
    ['Vidro', 'Bambu', 'Chifres de animais', 'Cerâmica'],
    2,
    'easy',
  ],
  [
    'Após a aplicação da ventosa, uma coloração roxa escura geralmente indica:',
    [
      'Boa circulação',
      'Estagnação de sangue e presença de toxinas',
      'Deficiência de Yin',
      'Reação alérgica',
    ],
    1,
    'medium',
  ],
  [
    'Qual técnica de ventosa é indicada para parestesias e fraqueza muscular associadas à deficiência?',
    ['Ventosa fixa', 'Ventosa com sangria', 'Ventosa de bambu', 'Colocação e retirada alternadas'],
    3,
    'medium',
  ],
  [
    'A ventosa com sangria é especialmente indicada para:',
    ['Deficiência de Qi', 'Entorses agudos com estase sanguínea', 'Anemia', 'Insônia'],
    1,
    'medium',
  ],
  [
    'É uma contraindicação para a ventosaterapia:',
    [
      'Lombalgia',
      'Cefaleia',
      'Regiões ósseas sem massa muscular adequada',
      'Estagnação de Qi',
    ],
    2,
    'medium',
  ],
  [
    'A principal finalidade da sangria é:',
    [
      'Tonificar o Yang',
      'Nutrir o Yin',
      'Fortalecer os músculos',
      'Promover a circulação de Qi e Xue e eliminar fatores patogênicos',
    ],
    3,
    'medium',
  ],
  [
    'Qual técnica consiste em agulhar rapidamente ao redor de uma área dolorosa ou inchada?',
    ['Dian Ci', 'Wei Ci', 'San Ci', 'Cong Ci'],
    1,
    'medium',
  ],
  [
    'A sangria é utilizada para diminuir:',
    ['Deficiência de Sangue', 'Frio Interno', 'Calor excessivo e excesso de Yang', 'Deficiência de Yin'],
    2,
    'hard',
  ],
  [
    'Em casos de desmaio e perda súbita de consciência, a sangria pode ser realizada nos pontos:',
    ['Mu', 'Shu', 'Ting', 'Luo'],
    2,
    'hard',
  ],
  [
    'Qual condição representa contraindicação para a sangria?',
    ['Estagnação de Sangue', 'Hipertensão', 'Hemofilia e doenças hemorrágicas', 'Cefaleia'],
    2,
    'hard',
  ],
  [
    'O termo Gua Shá significa:',
    [
      'Massagear profundamente',
      'Aquecer os meridianos',
      'Eliminar a umidade',
      'Raspar para eliminar a energia perversa',
    ],
    3,
    'hard',
  ],
  [
    'O mecanismo de ação do Gua Shá inclui:',
    [
      'Vasoconstrição local',
      'Imobilização muscular',
      'Vasodilatação e mobilização do Xue estagnado',
      'Resfriamento dos tecidos',
    ],
    2,
    'hard',
  ],
  [
    'Qual das alternativas representa uma indicação clássica do Gua Shá?',
    [
      'Fratura recente',
      'Crise convulsiva',
      'Reumatismo, enxaqueca e dores lombares',
      'Tumores',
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
-- PROVA (banco de questões): Recursos Terapêuticos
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
WHERE d.name ILIKE '%Recursos Terap%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-recursos-terapeuticos-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
