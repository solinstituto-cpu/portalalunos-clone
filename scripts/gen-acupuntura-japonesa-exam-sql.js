/**
 * Gera supabase-exam-questions-acupuntura-japonesa-ead.sql
 * Uso: node scripts/gen-acupuntura-japonesa-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = '12. Acupuntura Japonesa';
const CURSO = 'Acupuntura - EAD';

const questions = [
  [
    'Uma das principais características da Acupuntura Japonesa é:',
    [
      'Utilizar apenas moxabustão como tratamento principal',
      'Empregar estímulos mais suaves e agulhas mais finas',
      'Trabalhar exclusivamente com eletroacupuntura',
      'Utilizar somente pontos Ashi',
    ],
    1,
    'easy',
  ],
  [
    'Além da pulsologia, qual método de avaliação recebe grande destaque na Acupuntura Japonesa?',
    [
      'Avaliação radiológica',
      'Termografia clínica',
      'Palpação, especialmente abdominal (Hara)',
      'Testes laboratoriais',
    ],
    2,
    'easy',
  ],
  [
    'Na Acupuntura Japonesa, o uso do Shinkan tem como objetivo principal:',
    [
      'Aquecer a agulha durante a inserção',
      'Facilitar e tornar mais suave a inserção da agulha',
      'Medir a profundidade da puntura',
      'Realizar estimulação elétrica dos pontos',
    ],
    1,
    'easy',
  ],
  [
    'Segundo Yoshio Manaka, qual deve ser a primeira etapa do tratamento?',
    [
      'Controlar os sintomas principais',
      'Regular o sistema na parte anterior (Yin) do corpo',
      'Tratar exclusivamente os meridianos afetados',
      'Corrigir alterações musculoesqueléticas',
    ],
    1,
    'easy',
  ],
  [
    'Qual foi a principal contribuição de Yoshio Manaka para a Acupuntura Japonesa?',
    [
      'Desenvolvimento da técnica Dashin',
      'Criação das agulhas intradérmicas',
      'Desenvolvimento da terapia dos meridianos',
      'Criação do sistema de Bombeamento Iônico com Fio Diodo',
    ],
    3,
    'easy',
  ],
  [
    'Segundo a apostila, a palpação abdominal (Hara) é utilizada:',
    [
      'Como método diagnóstico e terapêutico',
      'Apenas para doenças digestivas',
      'Somente para avaliação muscular',
      'Exclusivamente em crianças',
    ],
    0,
    'medium',
  ],
  [
    'O método de Shudo Denmei caracteriza-se por:',
    [
      'Sangrias frequentes',
      'Retenção prolongada das agulhas',
      'Estímulo rápido e preciso de diversos pontos',
      'Uso exclusivo de moxa direta',
    ],
    2,
    'medium',
  ],
  [
    'Para qual finalidade Yoshio Manaka desenvolveu inicialmente os fios de bombeamento iônico?',
    ['Tratamento de lombalgia', 'Tratamento de queimaduras', 'Paralisia facial', 'Insônia'],
    1,
    'medium',
  ],
  [
    'O Fio de Diodo de Manaka permite:',
    [
      'Fluxo elétrico nos dois sentidos',
      'Bloqueio completo da corrente',
      'Fluxo de elétrons em um único sentido',
      'Conversão de corrente alternada',
    ],
    2,
    'medium',
  ],
  [
    'Segundo Manaka, o terminal preto do Fio de Diodo possui função:',
    ['Dispersora (anodo)', 'Tonificante', 'Neutra', 'Exclusivamente diagnóstica'],
    0,
    'medium',
  ],
  [
    'No sistema dos Canais Principais, o Qi flui do Triplo Aquecedor para:',
    ['Pulmão', 'Estômago', 'Vesícula Biliar', 'Rim'],
    2,
    'hard',
  ],
  [
    'Ao tratar parestesia com o Fio de Diodo, deve-se posicionar:',
    [
      'O terminal preto na área afetada',
      'O terminal vermelho na área da parestesia',
      'Ambos os terminais na área afetada',
      'Ambos os terminais na área saudável',
    ],
    1,
    'hard',
  ],
  [
    'Segundo Akabane, um meridiano Yin ou deficiente apresenta:',
    [
      'Menor tolerância térmica',
      'Maior tolerância ao calor',
      'Dor intensa ao toque',
      'Maior sensibilidade elétrica',
    ],
    1,
    'hard',
  ],
  [
    'No método original de Akabane, qual instrumento era utilizado para testar os pontos Ting?',
    ['Agulha aquecida', 'Laser', 'Incenso', 'Eletroestimulador'],
    2,
    'hard',
  ],
  [
    'As agulhas intradérmicas (Hinaishin) são inseridas:',
    [
      'Horizontalmente, cerca de 1 a 2 mm na derme',
      'Verticalmente até o músculo',
      'Apenas em pontos Ashi',
      'Exclusivamente na orelha',
    ],
    0,
    'hard',
  ],
  [
    'Os Canais Distintos também são conhecidos como:',
    ['Vasos Maravilhosos', 'Canais Divergentes', 'Canais Luo', 'Canais Tendinomusculares'],
    1,
    'hard',
  ],
  [
    'Quantas confluências formam o sistema dos Canais Distintos?',
    ['Quatro', 'Cinco', 'Seis', 'Oito'],
    2,
    'hard',
  ],
  [
    'A Primeira Confluência dos Canais Distintos corresponde ao par:',
    [
      'Fígado e Vesícula Biliar',
      'Bexiga e Rim',
      'Coração e Intestino Delgado',
      'Pulmão e Intestino Grosso',
    ],
    1,
    'hard',
  ],
  [
    'Qual é o ponto de abertura do Vaso Maravilhoso Dai Mai?',
    ['TA-5', 'ID-3', 'VB-41', 'P-7'],
    2,
    'hard',
  ],
  [
    'Para cervicalgia, ombralgia e insônia, a combinação de Vasos Maravilhosos indicada na apostila é:',
    [
      'Chong Mai + Yin Wei Mai',
      'Dai Mai + Yang Wei Mai',
      'Ren Mai + Yin Qiao Mai',
      'Yang Qiao Mai (B-62) + Du Mai (ID-3)',
    ],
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
-- PROVA (banco de questões): Acupuntura Japonesa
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
WHERE d.name ILIKE '%Acupuntura Japonesa%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-acupuntura-japonesa-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
