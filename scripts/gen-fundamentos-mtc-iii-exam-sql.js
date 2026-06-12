/**
 * Gera supabase-exam-questions-fundamentos-mtc-iii-ead.sql
 * Uso: node scripts/gen-fundamentos-mtc-iii-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = '01. Fundamentos da MTC - III';
const CURSO = 'Acupuntura - EAD';

const questions = [
  [
    'De acordo com a nova terminologia da Organização Mundial da Saúde (OMS), a Acupuntura é classificada como:',
    [
      'Medicina alternativa exclusiva.',
      'Método de tratamento complementar.',
      'Técnica mística de cura.',
      'Procedimento médico invasivo de urgência.',
    ],
    1,
    'easy',
  ],
  [
    'O livro fundamental da Medicina Tradicional Chinesa, atribuído ao Imperador Amarelo, é dividido em Su Wen e Ling Shu e chama-se:',
    ['Shanghan Lun.', 'Ben Cao Gang Um.', 'Nei Jing.', 'Zhen Jiu Da Cheng.'],
    2,
    'easy',
  ],
  [
    'Na Teoria do Yin-Yang, qual das alternativas representa uma característica Yang?',
    ['Escuridão.', 'Descanso.', 'Substância.', 'Atividade.'],
    3,
    'easy',
  ],
  [
    'Quais substâncias formam os chamados Três Tesouros (San Bao)?',
    ['Xue, Jin Ye e Qi.', 'Jing, Shen e Qi.', 'Yin, Yang e Tao.', 'Madeira, Fogo e Terra.'],
    1,
    'easy',
  ],
  [
    'Qual o órgão responsável por armazenar a Essência (Jing)?',
    ['Fígado.', 'Coração.', 'Rim.', 'Pulmão.'],
    2,
    'easy',
  ],
  [
    'A emoção relacionada ao Fígado é:',
    ['Alegria.', 'Raiva.', 'Tristeza.', 'Medo.'],
    1,
    'easy',
  ],
  [
    'Qual é a principal função do Wei Qi (Qi Defensivo)?',
    [
      'Proteger o organismo contra fatores patogênicos externos.',
      'Produzir sangue.',
      'Armazenar a Essência.',
      'Controlar a memória.',
    ],
    0,
    'easy',
  ],
  [
    'A Essência Pré-Celestial (Jing) caracteriza-se por ser:',
    [
      'Produzida pelo Estômago após o nascimento.',
      'Reabastecida pela respiração.',
      'Herdada dos pais na concepção.',
      'Produzida exclusivamente pelo Baço.',
    ],
    2,
    'medium',
  ],
  [
    'O Sangue (Xue) deriva principalmente:',
    ['Do suor.', 'Do Qi dos alimentos produzido pelo Baço.', 'Da urina.', 'Da bile.'],
    1,
    'medium',
  ],
  [
    'Qual é uma das principais funções dos Zang Fu?',
    [
      'Produzir apenas emoções.',
      'Armazenar somente o Wei Qi.',
      'Receber, transformar e separar o puro do impuro.',
      'Controlar apenas os músculos.',
    ],
    2,
    'medium',
  ],
  [
    'No Ciclo de Geração (Shen), a mãe da Terra é:',
    ['Fogo.', 'Metal.', 'Madeira.', 'Água.'],
    0,
    'medium',
  ],
  [
    'No Ciclo de Controle (Ko), a Água domina:',
    ['Metal.', 'Fogo.', 'Madeira.', 'Terra.'],
    1,
    'medium',
  ],
  [
    'Qual víscera é conhecida como o “Mar dos Alimentos”?',
    ['Intestino Delgado.', 'Vesícula Biliar.', 'Bexiga.', 'Estômago.'],
    3,
    'medium',
  ],
  [
    'O Hun (Alma Etérea) está abrigado no:',
    ['Fígado.', 'Coração.', 'Baço.', 'Rim.'],
    0,
    'hard',
  ],
  [
    'Quando o Sangue é abundante e o Coração está forte, a compleição será:',
    ['Pálida e opaca.', 'Púrpura e estagnada.', 'Rosada e lustrosa.', 'Amarela e murcha.'],
    2,
    'hard',
  ],
  [
    'Qual fator patogênico é considerado o principal Qi da Primavera?',
    ['Frio.', 'Vento.', 'Umidade.', 'Secura.'],
    1,
    'hard',
  ],
  [
    'O Frio (Han) caracteriza-se por:',
    [
      'Produzir febre alta.',
      'Provocar sudorese intensa.',
      'Causar urticária generalizada.',
      'Bloquear a circulação de Qi e Sangue.',
    ],
    3,
    'hard',
  ],
  [
    'A Umidade (Shi) é o Qi predominante da:',
    ['Primavera.', 'Verão.', 'Canícula (5ª estação).', 'Inverno.'],
    2,
    'hard',
  ],
  [
    'A Secura (Zao) afeta principalmente qual órgão?',
    ['Pulmão.', 'Fígado.', 'Rim.', 'Baço.'],
    0,
    'hard',
  ],
  [
    'Qual é a função mais importante do Pulmão segundo a MTC?',
    ['Armazenar a Essência.', 'Governar o Sangue.', 'Abrigar o pensamento.', 'Governar o Qi da respiração.'],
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
-- PROVA (banco de questões): Fundamentos da MTC - III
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
WHERE d.name ILIKE '%Fundamentos da MTC - III%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-fundamentos-mtc-iii-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
