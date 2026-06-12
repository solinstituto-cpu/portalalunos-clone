/**
 * Gera supabase-exam-questions-craniopuntura-chinesa-ead.sql
 * Uso: node scripts/gen-craniopuntura-chinesa-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = '08. Craniopuntura Chinesa';
const CURSO = 'Acupuntura - EAD';

const questions = [
  [
    'Quem é o neurocirurgião chinês creditado pela criação da Craniopuntura Chinesa?',
    ['Sun Simiao', 'Chiao Shun Fa/ Jiao Shun Fa', 'Huang Di', 'Li Shi Zhen'],
    1,
    'easy',
  ],
  [
    'Qual a principal base teórica da Craniopuntura Chinesa?',
    [
      'Apenas nos Cinco Elementos',
      'Exclusivamente nos meridianos dos pés',
      'Na Anatomia e Fisiologia Cerebral',
      'Na teoria do I Ching',
    ],
    2,
    'easy',
  ],
  [
    'Qual o ângulo de inserção recomendado para as agulhas na técnica de Craniopuntura?',
    ['30º (oblíqua)', '90º (perpendicular)', '15º (intradérmica)', '45º'],
    0,
    'easy',
  ],
  [
    'Qual o tempo médio recomendado para deixar as agulhas após a estimulação?',
    ['2 a 5 minutos', '60 minutos', 'Não deve haver retenção', '10 a 20 minutos'],
    3,
    'easy',
  ],
  [
    'A Craniopuntura é especialmente indicada para o tratamento de sequelas de qual condição?',
    ['Gastrite aguda', 'Acidente Vascular Encefálico (AVE)', 'Fraturas ósseas', 'Gripe comum'],
    1,
    'easy',
  ],
  [
    'Na Medicina Tradicional Chinesa (MTC), o AVC é conhecido como:',
    ['Bi Zheng', 'Wei Zheng', 'Zhong Feng (Lesão pelo Vento)', 'Xiao Ke'],
    2,
    'easy',
  ],
  [
    'Como é definida a Linha Média Ântero-Posterior?',
    [
      'Liga o ponto médio entre as sobrancelhas à protuberância occipital externa',
      'Circunda a base do crânio',
      'Liga o ápice da orelha ao queixo',
      'Liga os dois ápices das orelhas',
    ],
    0,
    'medium',
  ],
  [
    'Na Área Motora, qual região corresponde aos membros inferiores e tronco?',
    [
      'Duas quintas partes médias',
      'Duas quintas partes inferiores',
      'Metade inferior da linha',
      'Quinta parte superior',
    ],
    3,
    'medium',
  ],
  [
    'Para tratar paralisia facial central e afasia motora, qual parte da Área Motora deve ser estimulada?',
    [
      'Quinta parte superior',
      'Duas quintas partes médias',
      'Duas quintas partes inferiores',
      'Área visual',
    ],
    2,
    'medium',
  ],
  [
    'Onde se localiza a Área de Controle de Tremores por Coreia?',
    [
      'Sobre a área motora',
      'Paralela e a 1,5 cm à frente da área motora',
      'Atrás da área sensitiva',
      'Na região occipital',
    ],
    1,
    'medium',
  ],
  [
    'A Segunda Área da Fala é especificamente indicada para:',
    ['Afasia nominal', 'Perda total da voz', 'Gagueira infantil', 'Dor de garganta'],
    0,
    'medium',
  ],
  [
    'A Terceira Área da Fala é indicada para:',
    ['Afasia motora', 'Disfagia', 'Disartria', 'Afasia sensorial'],
    3,
    'hard',
  ],
  [
    'A Área Sensitivo-Motora do Pé é indicada para:',
    [
      'Distúrbios auditivos',
      'Distúrbios da fala',
      'Dor, intumescimento e paralisia dos membros inferiores do lado oposto',
      'Distúrbios visuais',
    ],
    2,
    'hard',
  ],
  [
    'A Área Visual é indicada para:',
    ['Surdez', 'Distúrbios visuais corticais', 'Tremores nas mãos', 'Dor lombar'],
    1,
    'hard',
  ],
  [
    'A Área de Equilíbrio localiza-se próxima a qual estrutura anatômica?',
    [
      'Protuberância occipital externa',
      'Tubérculo parietal',
      'Ápice da orelha',
      'Sobrancelha',
    ],
    0,
    'hard',
  ],
  [
    'A Área Vasomotora é indicada para:',
    ['Apenas paralisia', 'Perda de memória', 'Distúrbios gástricos', 'Edemas de origem cortical e hipertensão'],
    3,
    'hard',
  ],
  [
    'O ponto MS1 (Linha do Meio da Testa) é indicado para:',
    [
      'Paralisia das pernas',
      'Gastrite e úlcera',
      'Distúrbios psicoemocionais e doenças nasais',
      'Problemas ginecológicos',
    ],
    2,
    'hard',
  ],
  [
    'Qual é o neurotransmissor que apresenta deficiência na Doença de Parkinson?',
    ['Serotonina', 'Dopamina', 'Adrenalina', 'Acetilcolina'],
    1,
    'hard',
  ],
  [
    'A bradicinesia, característica da Doença de Parkinson, corresponde a:',
    [
      'Lentidão na execução do movimento voluntário',
      'Tremor rápido nas extremidades',
      'Ausência total de movimentos',
      'Aceleração involuntária do passo',
    ],
    0,
    'hard',
  ],
  [
    'Na visão da MTC, o Alzheimer por deficiência está relacionado principalmente a quais órgãos?',
    ['Coração e Pulmão', 'Estômago e Intestino Delgado', 'Bexiga e Triplo Aquecedor', 'Fígado, Baço e Rim'],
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
-- PROVA (banco de questões): Craniopuntura Chinesa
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
WHERE d.name ILIKE '%Craniopuntura Chinesa%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-craniopuntura-chinesa-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
