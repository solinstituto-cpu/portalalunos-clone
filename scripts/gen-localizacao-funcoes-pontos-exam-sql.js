/**
 * Gera supabase-exam-questions-localizacao-funcoes-pontos-ead.sql
 * Uso: node scripts/gen-localizacao-funcoes-pontos-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = '04. Localização e Funções de Pontos';
const CURSO = 'Acupuntura - EAD';

const questions = [
  [
    'Qual é a medida correspondente à largura da falange distal do polegar utilizada para localização de pontos?',
    ['0,5 cun', '1 cun', '1,5 cun', '2 cun'],
    1,
    'easy',
  ],
  [
    'O ponto de entrada do meridiano tem como função principal:',
    [
      'Sedar a energia do meridiano',
      'Eliminar calor perverso',
      'Tonificar a energia do meridiano e do elemento correspondente',
      'Regular o Sangue (Xue)',
    ],
    2,
    'easy',
  ],
  [
    'Qual é o horário de pico energético do Meridiano do Fígado?',
    ['23:00h às 01:00h', '01:00h às 03:00h', '03:00h às 05:00h', '11:00h às 13:00h'],
    1,
    'easy',
  ],
  [
    'Qual é o ponto Fonte (Yuan) do Pulmão?',
    ['P7', 'P6', 'P11', 'P9'],
    3,
    'easy',
  ],
  [
    'Os Pontos Xi (Fenda) são especialmente indicados para:',
    [
      'Tonificação do Qi Original',
      'Tratamento de doenças agudas e diagnóstico por palpação',
      'Nutrição do Sangue',
      'Tratamento exclusivo de doenças crônicas',
    ],
    1,
    'easy',
  ],
  [
    'Em casos de bronquite aguda, o ponto Xi do Pulmão (P6) pode ser combinado com qual ponto de influência respiratória?',
    ['VC12', 'B13', 'VC17', 'VG14'],
    2,
    'medium',
  ],
  [
    'Qual é o ângulo característico de uma inserção perpendicular da agulha?',
    ['15°', '45°', '60°', '90°'],
    3,
    'medium',
  ],
  [
    'O ponto IG4 (Hegu) apresenta contraindicação clássica em:',
    ['Cefaleia frontal', 'Odontalgia', 'Paralisia facial', 'Gravidez'],
    3,
    'medium',
  ],
  [
    'Qual é o ponto de assentimento (Bei-Shu) dos Rins?',
    ['B18', 'B20', 'B23', 'B28'],
    2,
    'medium',
  ],
  [
    'No Método Lo-Fonte, quando o Pulmão está deficiente, pode-se combinar P9 com:',
    ['P7', 'IG6', 'E40', 'BP4'],
    1,
    'medium',
  ],
  [
    'Qual ponto é conhecido por acalmar o Shen (Mente/Espírito)?',
    ['C7', 'E36', 'VB34', 'R1'],
    0,
    'medium',
  ],
  [
    'Qual é o ponto de influência (Hui) dos tendões?',
    ['B11', 'VC17', 'VB34', 'F13'],
    2,
    'hard',
  ],
  [
    'O ponto R1 (Yongquan) é tradicionalmente utilizado para:',
    [
      'Tratar gastrite',
      'Recuperar a consciência e restaurar o colapso do Yang',
      'Tonificar a visão',
      'Tratar dor no ombro',
    ],
    1,
    'hard',
  ],
  [
    'Qual é o ponto Mu (Alarme) do Estômago?',
    ['VC4', 'VC12', 'VC14', 'VC17'],
    1,
    'hard',
  ],
  [
    'O ponto E36 (Zusanli) localiza-se aproximadamente:',
    [
      'Na face interna da coxa',
      'No dorso do pé',
      '3 cun abaixo do joelho, lateral à tíbia',
      'Ao lado do umbigo',
    ],
    2,
    'hard',
  ],
  [
    'Segundo o Nan Jing, o Qi Original (Yuan Qi) tem sua raiz:',
    ['No Pulmão', 'No Coração', 'No Baço', 'Entre os dois Rins'],
    3,
    'hard',
  ],
  [
    'Qual ponto é conhecido por auxiliar na correção da posição fetal e facilitar o parto?',
    ['B67', 'B40', 'E42', 'TA5'],
    0,
    'hard',
  ],
  [
    'Qual é a principal função energética do ponto F3 (Taichong)?',
    [
      'Tonificar o Qi do Pulmão',
      'Resolver a Umidade do Baço',
      'Dominar o Yang do Fígado e dispersar o Vento Interno',
      'Nutrir o Sangue do Coração',
    ],
    2,
    'hard',
  ],
  [
    'Qual é o ponto Luo do Estômago, considerado um dos principais para tratar fleuma?',
    ['E36', 'E40', 'E42', 'E44'],
    1,
    'hard',
  ],
  [
    'No diagnóstico pelos pontos Fonte, depressão, palidez ou flacidez indicam:',
    ['Calor', 'Excesso', 'Estagnação', 'Deficiência'],
    3,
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
-- PROVA (banco de questões): Localização e Funções de Pontos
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
WHERE d.name ILIKE '%Localização e Funções de Pontos%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-localizacao-funcoes-pontos-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
