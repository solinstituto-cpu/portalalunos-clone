/**
 * Gera supabase-exam-questions-recursos-eletroterapeuticos-ead.sql
 * Uso: node scripts/gen-recursos-eletroterapeuticos-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = '06. Recursos Eletroterapêuticos';
const CURSO = 'Acupuntura - EAD';

const questions = [
  [
    'O que define a corrente elétrica?',
    [
      'O acúmulo de prótons em um núcleo estável.',
      'O movimento de cargas elétricas através de um condutor.',
      'A resistência que um material oferece ao calor.',
      'A ausência de diferença de potencial entre dois polos.',
    ],
    1,
    'easy',
  ],
  [
    'Qual é a unidade de medida da diferença de potencial elétrico (ddp)?',
    ['Ampere (A).', 'Volts (V).', 'Ohm (Ω).', 'Hertz (Hz).'],
    1,
    'easy',
  ],
  [
    'Na eletroacupuntura, qual tipo de corrente é preferencialmente utilizada?',
    ['Corrente contínua.', 'Corrente galvânica.', 'Corrente alternada.', 'Corrente unidirecional.'],
    2,
    'easy',
  ],
  [
    'Em relação à pele normal, os pontos de acupuntura apresentam:',
    [
      'Alta impedância elétrica.',
      'Resistência infinita.',
      'Impedância variável sem padrão.',
      'Baixa impedância elétrica.',
    ],
    3,
    'easy',
  ],
  [
    'Os meridianos com excesso de energia apresentam:',
    [
      'Resistência elétrica ainda mais baixa.',
      'Resistência elétrica elevada.',
      'Resistência igual à da pele normal.',
      'Ausência de resistência elétrica.',
    ],
    0,
    'easy',
  ],
  [
    'Para obter efeito de tonificação utiliza-se geralmente:',
    [
      'Frequências altas e intensidades máximas.',
      'Frequências baixas e intensidades menores.',
      'Frequências acima de 100 Hz.',
      'Apenas corrente contínua.',
    ],
    1,
    'medium',
  ],
  [
    'O fenômeno de acomodação neurofisiológica ocorre quando:',
    [
      'O paciente sente dor intensa.',
      'A agulha se desloca.',
      'O paciente deixa de perceber o estímulo após algum tempo.',
      'O aparelho descarrega.',
    ],
    2,
    'medium',
  ],
  [
    'Na analgesia cirúrgica, quais frequências são utilizadas nos pontos da área incisional?',
    ['2 a 5 Hz.', '5 a 10 Hz.', '1000 Hz.', '50 a 100 Hz.'],
    3,
    'medium',
  ],
  [
    'O polo negativo (cátodo) caracteriza-se por ser:',
    ['Estimulante e vasodilatador.', 'Sedativo e vasoconstritor.', 'Ácido e desidratante.', 'Germicida intenso.'],
    0,
    'medium',
  ],
  [
    'Qual onda é amplamente utilizada para tonificação muscular e flacidez?',
    ['Galvânica.', 'Farádica.', 'Senoidal.', 'Retilínea.'],
    1,
    'medium',
  ],
  [
    'Como pode ser identificado o polo negativo quando houver dúvida na polaridade?',
    [
      'Pela cor vermelha da garra.',
      'Pela cor preta da garra.',
      'Pela garra que produz sensação mais intensa em pontos simétricos.',
      'Pela menor intensidade percebida.',
    ],
    2,
    'medium',
  ],
  [
    'Qual é o período de indução recomendado para analgesia por eletroacupuntura?',
    ['5 minutos.', '10 minutos.', '60 minutos.', '20 minutos.'],
    3,
    'medium',
  ],
  [
    'O que caracteriza a técnica Densa-Dispersa?',
    [
      'Utilização combinada de frequências altas e baixas.',
      'Uso exclusivo de baixas frequências.',
      'Uso de apenas um ponto.',
      'Uso apenas de pontos auriculares.',
    ],
    0,
    'hard',
  ],
  [
    'Qual é o ponto mais importante para analgesia do sistema Yin?',
    ['IG4.', 'BP4.', 'E36.', 'VC12.'],
    1,
    'hard',
  ],
  [
    'Qual região apresenta contraindicação absoluta para aplicação da eletroestimulação?',
    [
      'Ombro.',
      'Joelho.',
      'Região precordial em portadores de marca-passo.',
      'Tornozelo.',
    ],
    2,
    'hard',
  ],
  [
    'Em gestantes, deve-se evitar estímulos principalmente nas regiões:',
    ['Cervical e ombros.', 'Punhos e tornozelos.', 'Face e couro cabeludo.', 'Abdominal e dorsal.'],
    3,
    'hard',
  ],
  [
    'Qual teoria explica a analgesia pela liberação de substâncias como endorfinas e encefalinas?',
    [
      'Teoria das Endorfinas.',
      'Teoria do Portão.',
      'Teoria dos Cinco Elementos.',
      'Teoria dos Meridianos Curiosos.',
    ],
    0,
    'hard',
  ],
  [
    'Qual é o ponto mais importante para analgesia do sistema Yang?',
    ['BP4 (Gongsun).', 'IG4 (Hegu).', 'E36 (Zusanli).', 'VC6 (Qihai).'],
    1,
    'hard',
  ],
  [
    'Qual é a principal vantagem da eletroacupuntura em relação à acupuntura manual?',
    [
      'Dispensa o uso de agulhas.',
      'Não apresenta contraindicações.',
      'Produz estímulo mais forte e constante, potencializando os efeitos terapêuticos.',
      'Elimina completamente a dor durante a aplicação.',
    ],
    2,
    'hard',
  ],
  [
    'Ao desligar o aparelho, qual a sequência correta de segurança?',
    [
      'Desligar o aparelho → retirar os terminais.',
      'Retirar os terminais com o aparelho ligado.',
      'Aumentar a frequência e desligar.',
      'Zerar intensidade → zerar frequência → desconectar terminais → desligar o aparelho.',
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
-- PROVA (banco de questões): Recursos Eletroterapêuticos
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
WHERE d.name ILIKE '%Recursos Eletroterap%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-recursos-eletroterapeuticos-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
