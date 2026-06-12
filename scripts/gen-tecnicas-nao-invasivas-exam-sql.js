/**
 * Gera supabase-exam-questions-tecnicas-nao-invasivas-ead.sql
 * Uso: node scripts/gen-tecnicas-nao-invasivas-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = '10. Técnicas Não Invasivas';
const CURSO = 'Acupuntura - EAD';

const questions = [
  [
    'Onde foi descoberta a pedra composta de ferro e oxigênio que deu origem ao termo magnetismo?',
    ['Baviera, na Alemanha', 'Tibete', 'Magnésia, na antiga Ásia Menor', 'Índia'],
    2,
    'easy',
  ],
  [
    'Segundo a lei fundamental do magnetismo, o que ocorre entre dois polos iguais?',
    ['Repulsão', 'Atração', 'Neutralização', 'Geração de eletricidade'],
    0,
    'easy',
  ],
  [
    'Qual das alternativas apresenta corretamente uma propriedade terapêutica do Polo Norte?',
    [
      'Vasodilatação e regeneração',
      'Estimulação e aquecimento',
      'Tonificação energética',
      'Vasoconstrição e ação sedativa',
    ],
    3,
    'easy',
  ],
  [
    'Qual das situações abaixo contraindica o uso do Polo Sul?',
    ['Fraqueza muscular', 'Infecção e câncer', 'Cicatrização de tecidos', 'Recuperação pós-trauma'],
    1,
    'easy',
  ],
  [
    'Qual cuidado deve ser observado ao utilizar ímãs próximos a equipamentos eletrônicos?',
    [
      'Aumentam a vida útil dos aparelhos',
      'Melhoram a memória digital',
      'Podem causar perda de dados',
      'Não produzem interferência',
    ],
    2,
    'easy',
  ],
  [
    'Qual material é recomendado para neutralizar efeitos indesejados causados pelo excesso de magnetismo?',
    ['Zinco', 'Cobre', 'Alumínio', 'Prata'],
    0,
    'easy',
  ],
  [
    'Após uma sessão com ímãs potentes, qual orientação é dada ao paciente?',
    [
      'Fazer atividade física intensa',
      'Tomar banho quente imediatamente',
      'Tomar café forte',
      'Não tomar banho nem ingerir gelados por 1 a 2 horas',
    ],
    3,
    'medium',
  ],
  [
    'Para ativar o fluxo energético de um meridiano, qual posicionamento dos ímãs deve ser utilizado?',
    ['Dois polos norte', 'Norte atrás e Sul à frente', 'Dois polos sul', 'Sul atrás e Norte à frente'],
    1,
    'medium',
  ],
  [
    'Qual o principal efeito dos polos alternados?',
    [
      'Sedação profunda',
      'Neutralização energética',
      'Ativação da circulação de energia e sangue',
      'Exclusivamente aquecimento local',
    ],
    2,
    'medium',
  ],
  [
    'Na magnetoquiroprática, qual polo é utilizado para auxiliar na correção de desvios vertebrais?',
    ['Norte', 'Sul', 'Bipolar', 'Indeterminado'],
    0,
    'medium',
  ],
  [
    'Qual é a dosagem indicada de água magnetizada para tratamento?',
    ['500 ml por dia', '1 litro por dia', '5 litros por dia', '2 a 4 litros por dia'],
    3,
    'medium',
  ],
  [
    'Para tratamento de insônia, qual aplicação é sugerida na apostila?',
    [
      'Polo Sul na nuca',
      'Polo Norte no centro da testa por 10 minutos',
      'Polo Norte nos pés',
      'Ímã bipolar no abdômen',
    ],
    1,
    'hard',
  ],
  [
    'O que confere a propriedade magnética aos materiais?',
    [
      'Quantidade de nêutrons',
      'Temperatura do material',
      'Distribuição dos elétrons e alinhamento molecular',
      'Peso molecular',
    ],
    2,
    'hard',
  ],
  [
    'Qual é a unidade de medida da densidade de fluxo magnético no Sistema Internacional?',
    ['Tesla', 'Gauss', 'Ampère', 'Hertz'],
    0,
    'hard',
  ],
  [
    'Um Tesla equivale a:',
    ['100 Gauss', '1.000 Gauss', '100.000 Gauss', '10.000 Gauss'],
    3,
    'hard',
  ],
  [
    'De que é composta a pastilha de Stiper?',
    ['Ferro e cobre', 'Silício cristalizado e celulose vegetal', 'Magnetita e zinco', 'Quartzo e alumínio'],
    1,
    'hard',
  ],
  [
    'Qual é a principal ação do Stiper sobre o organismo?',
    [
      'Liberar calor constante',
      'Produzir campo magnético permanente',
      'Absorver e devolver energia de forma regulada',
      'Liberar minerais para a circulação',
    ],
    2,
    'hard',
  ],
  [
    'Por quanto tempo, em média, o Stiper permanece atuando após a aplicação?',
    ['5 dias', '24 horas', '48 horas', '15 dias'],
    0,
    'hard',
  ],
  [
    'O que é Colorpuntura?',
    [
      'Aplicação de agulhas coloridas',
      'Técnica de pintura corporal terapêutica',
      'Uso de cristais coloridos',
      'Utilização de frequências de luz nos pontos e meridianos de acupuntura',
    ],
    3,
    'hard',
  ],
  [
    'Segundo a Medicina Chinesa apresentada na apostila, qual cor está associada ao elemento Terra e ao fortalecimento do sistema digestório?',
    ['Azul', 'Amarelo', 'Verde', 'Vermelho'],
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
-- PROVA (banco de questões): Técnicas Não Invasivas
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
WHERE d.name ILIKE '%Técnicas Não Invasivas%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-tecnicas-nao-invasivas-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
