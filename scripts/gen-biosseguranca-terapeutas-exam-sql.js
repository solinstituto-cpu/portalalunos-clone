/**
 * Gera supabase-exam-questions-biosseguranca-terapeutas-ead.sql
 * Uso: node scripts/gen-biosseguranca-terapeutas-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = 'EAD - Biossegurança dos terapeutas';
const CURSO = 'Naturopatia e Terapias Holísticas';

const questions = [
  [
    'Qual é a definição correta de Biossegurança?',
    [
      'É apenas o ato de lavar as mãos antes de tocar o paciente.',
      'Conjunto de ações voltadas para a prevenção, minimização ou eliminação de riscos inerentes às atividades voltadas à saúde.',
      'Um conjunto de regras exclusivas para médicos e enfermeiros em ambiente hospitalar.',
      'Uma norma que define apenas o valor das consultas de naturopatia.',
    ],
    1,
    'easy',
  ],
  [
    'De acordo com a RDC nº 50/02, qual o tamanho mínimo permitido para a área de atendimento e uma restrição importante?',
    [
      'Área mínima de 10 m² e permissão para plantas ornamentais.',
      'Área mínima de 5 m² e paredes de material poroso para absorver umidade.',
      'Área mínima de 7,5 m² e não é permitido o uso de plantas no ambiente.',
      'Área mínima de 7,5 m² com obrigatoriedade de carpete no piso.',
    ],
    2,
    'easy',
  ],
  [
    'Sobre a vacinação do terapeuta, qual é o protocolo correto indicado?',
    [
      'Hepatite B em 3 doses e Tétano a cada 10 anos.',
      'Tétano a cada 5 anos e Hepatite B em dose única.',
      'Gripe anualmente e Hepatite B em 2 doses.',
      'A vacinação não é necessária para terapeutas holísticos.',
    ],
    0,
    'easy',
  ],
  [
    'A higienização das mãos tem como objetivo principal:',
    [
      'Deixar as mãos com perfume agradável para o paciente.',
      'Prevenir a transmissão cruzada de microrganismos.',
      'Substituir o uso de luvas em todos os procedimentos.',
      'Hidratar a pele do terapeuta após o uso de óleos.',
    ],
    1,
    'easy',
  ],
  [
    'No processo de higienização, a "Limpeza" é responsável por qual redução da carga microbiológica?',
    ['50%', '95%', '80%', '100%'],
    2,
    'easy',
  ],
  [
    'Qual o agente químico e a redução microbiológica esperada no processo de "Desinfecção"?',
    [
      'Água e sabão; redução de 80%.',
      'Álcool 70% ou Hipoclorito de sódio; redução de 95%.',
      'Autoclave; redução de 100%.',
      'Detergente enzimático; redução de 99%.',
    ],
    1,
    'medium',
  ],
  [
    'O processo que garante 100% de redução da carga microbiológica é a:',
    [
      'Esterilização, geralmente realizada em autoclave.',
      'Limpeza com hipoclorito a 1%.',
      'Desinfecção com álcool 70%.',
      'Lavagem das mãos com sabonete antisséptico.',
    ],
    0,
    'medium',
  ],
  [
    'São exemplos de Equipamentos de Proteção Individual (EPI) citados no material:',
    [
      'Lençol de papel para maca e bandeja.',
      'Descapack e escada.',
      'Luvas, jalecos de manga comprida e sapato fechado.',
      'Anéis, pulseiras e relógios.',
    ],
    2,
    'medium',
  ],
  [
    'Segundo o material, quais itens são classificados como Equipamentos de Proteção Coletiva (EPC)?',
    [
      'Luvas e máscara.',
      'Jaleco e sapato fechado.',
      'Álcool 70% e algodão.',
      'Descapack, lençol de papel para maca e bandeja para materiais.',
    ],
    3,
    'medium',
  ],
  [
    'Sobre as regras de higiene pessoal do terapeuta, assinale a alternativa correta:',
    [
      'É permitido o uso de anéis, desde que sejam pequenos.',
      'As unhas podem ser longas se estiverem pintadas.',
      'Deve-se retirar adereços, manter unhas curtas e cabelos presos.',
      'O cabelo pode ficar solto para passar uma imagem mais natural.',
    ],
    2,
    'medium',
  ],
  [
    'Segundo o material, quais são as limitações do álcool 70% como desinfetante?',
    [
      'Alto custo e odor desagradável.',
      'Necessita de aquecimento para utilização.',
      'Não possui ação antimicrobiana.',
      'Não possui ação residual e pode danificar materiais de acrílico e borracha.',
    ],
    3,
    'hard',
  ],
  [
    'Para a esterilização física em autoclave, quais os parâmetros de tempo e temperatura indicados?',
    [
      '100°C por 60 minutos.',
      '150°C por 10 minutos.',
      '121°C por 15 a 20 minutos sob pressão (1,02 atm).',
      '121°C por 5 minutos sem pressão.',
    ],
    2,
    'hard',
  ],
  [
    'Qual o protocolo de desinfecção correto para as Ventosas após o uso?',
    [
      'Lavar apenas com um pano seco.',
      'Lavar com água e sabão e passar álcool 70%.',
      'Colocar diretamente na autoclave sem lavar.',
      'Lavar com água e sabão e deixar imerso em hipoclorito de sódio a 1% por 30 minutos.',
    ],
    3,
    'hard',
  ],
  [
    'Materiais de metal, como pinças e aplicadores, devem ser desinfetados com:',
    [
      'Apenas água corrente.',
      'Álcool 70% utilizando algodão ou gaze.',
      'Hipoclorito de sódio por 2 horas.',
      'Detergente comum e secagem com toalha de pano.',
    ],
    1,
    'hard',
  ],
  [
    'Após a utilização de materiais de plástico ou silicone, como cubetas e espátulas, qual é o procedimento recomendado?',
    [
      'Lavar com água e sabão e desinfetar com álcool 70%.',
      'Apenas enxaguar em água corrente.',
      'Esterilizar obrigatoriamente em autoclave.',
      'Limpar apenas com papel descartável.',
    ],
    0,
    'hard',
  ],
  [
    'Os resíduos do Grupo A (infectantes) são identificados por:',
    [
      'Sacos pretos ou cinzas sem símbolo.',
      'Símbolo de reciclagem com fundo verde.',
      'Uma caixa amarela exclusiva para metais.',
      'Símbolo de substância infectante, rótulos de fundo branco e contornos pretos.',
    ],
    3,
    'hard',
  ],
  [
    'O que caracteriza os resíduos do Grupo D?',
    [
      'Resíduos comuns, incluindo materiais recicláveis e não infectantes.',
      'Materiais perfurocortantes infectados.',
      'Órgãos e tecidos humanos resultantes de cirurgias.',
      'Agulhas e lâminas de bisturi.',
    ],
    0,
    'hard',
  ],
  [
    'Onde devem ser descartados os materiais perfurocortantes (Grupo E)?',
    [
      'No saco branco de lixo infectante.',
      'No lixo reciclável de cor amarela.',
      'No coletor rígido específico (ex.: Descapack).',
      'Diretamente no lixo comum orgânico.',
    ],
    2,
    'hard',
  ],
  [
    'Na lavagem das mãos, qual o procedimento correto após ensaboar as palmas?',
    [
      'Enxaguar imediatamente.',
      'Friccionar o dorso das mãos e os espaços entre os dedos.',
      'Secar com a própria roupa.',
      'Passar álcool em gel sem retirar o sabão.',
    ],
    1,
    'hard',
  ],
  [
    'Qual é a conduta preventiva recomendada pelo material em relação a pacientes com histórico de convulsões?',
    [
      'Evitar qualquer tipo de atendimento terapêutico.',
      'Administrar medicamentos preventivos antes da sessão.',
      'Solicitar jejum de pelo menos 12 horas antes do tratamento.',
      'Questionar previamente sobre o histórico de convulsões e observar rigorosamente o paciente durante o atendimento.',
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
-- PROVA (banco de questões): Biossegurança dos terapeutas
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
WHERE d.name ILIKE '%Biossegurança%terapeutas%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-biosseguranca-terapeutas-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
