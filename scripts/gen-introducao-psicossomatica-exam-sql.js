/**
 * Gera supabase-exam-questions-introducao-psicossomatica-ead.sql
 * Uso: node scripts/gen-introducao-psicossomatica-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = 'EAD - Introdução à Psicossomática';
const CURSO = 'Naturopatia e Terapias Holísticas';

const questions = [
  [
    'O que define a Terapia Holística?',
    [
      'Um tratamento focado exclusivamente nos sintomas físicos.',
      'Uma abordagem que trata apenas a causa espiritual das doenças.',
      'Um método que utiliza apenas medicamentos alopáticos.',
      'Uma abordagem que acredita que os elementos emocional, mental, espiritual e físico formam um sistema único.',
    ],
    3,
    'easy',
  ],
  [
    'A palavra "Psicossomática" deriva de quais termos?',
    ['Pathos (doença) e Logia (estudo).', 'Naturo (natureza) e Patia (doença).', 'Psyche (alma) e Soma (corpo).', 'Pneuma (ar) e Somma (corpo).'],
    2,
    'easy',
  ],
  [
    'Segundo a OMS, como a saúde é definida?',
    [
      'Um estado de felicidade constante sem problemas sociais.',
      'Situação de perfeito bem-estar físico, mental e social, não apenas a ausência de doença.',
      'Apenas como a ausência de doenças físicas.',
      'A capacidade de trabalhar sem sentir dores musculares.',
    ],
    1,
    'easy',
  ],
  [
    'O que é uma doença psicossomática propriamente dita?',
    [
      'Uma reação alérgica causada exclusivamente por poluição externa.',
      'Aquela em que a causa é psicológica, mas a pessoa apresenta alterações clínicas detectáveis por exames.',
      'Uma doença que existe apenas na imaginação do paciente.',
      'Um sintoma físico que não possui nenhuma base biológica.',
    ],
    1,
    'easy',
  ],
  [
    'Qual sistema é responsável por mediar a resposta corporal às emoções diárias?',
    ['Sistema Digestório.', 'Sistema Excretor.', 'Sistema Nervoso Autônomo (SNA).', 'Sistema Reprodutor.'],
    2,
    'easy',
  ],
  [
    'Quando o indivíduo adoece porque não consegue exprimir sentimentos com palavras, diz-se que ele está usando:',
    ['A linguagem dos sinais.', 'A linguagem dos órgãos.', 'A linguagem da alma.', 'A linguagem do silêncio.'],
    1,
    'easy',
  ],
  [
    'A repressão de emoções é considerada como:',
    [
      'Irrelevante para a saúde física.',
      'Tremendamente maléfica para o organismo.',
      'Necessária para o autoconhecimento.',
      'Benéfica para o convívio social.',
    ],
    1,
    'easy',
  ],
  [
    'O paciente hipocondríaco é descrito como alguém que:',
    [
      'Não tem medo de ficar doente.',
      'Busca doenças para evitar o trabalho.',
      'Possui uma resistência física acima da média.',
      'Tem um medo absurdo de doenças e acaba "vendo" doenças onde não há nada.',
    ],
    3,
    'easy',
  ],
  [
    'O que significa "somatizar"?',
    [
      'Apresentar sintomas físicos sem que haja uma doença orgânica, sendo a causa emocional.',
      'Curar uma doença através da meditação.',
      'Tomar vários medicamentos ao mesmo tempo.',
      'Praticar exercícios físicos para melhorar a mente.',
    ],
    0,
    'medium',
  ],
  [
    'Qual é a principal função da anamnese na avaliação em Naturopatia?',
    [
      'Criticar os hábitos de vida do paciente.',
      'Substituir os exames laboratoriais médicos.',
      'Realizar questionamentos necessários para escolher as técnicas terapêuticas adequadas.',
      'Prescrever medicamentos químicos imediatamente.',
    ],
    2,
    'medium',
  ],
  [
    'Na simbologia da lateralidade corporal, o lado ESQUERDO está associado ao aspecto:',
    ['Masculino (Yang).', 'Individualista.', 'Feminino (Yin).', 'Social.'],
    0,
    'medium',
  ],
  [
    'O lado DIREITO do corpo, na visão psicossomática, representa:',
    [
      'Apenas a coordenação motora principal.',
      'A simbologia feminina (Yin), ligada à mãe, esposa e sentimentos.',
      'A simbologia masculina (Yang), ligada ao pai e à força.',
      'O individualismo e a hierarquia.',
    ],
    1,
    'medium',
  ],
  [
    'Problemas na coluna vertebral podem refletir:',
    [
      'Desejo de isolamento social.',
      'Excesso de atividade física.',
      'Dificuldade em sustentar crenças profundas e insegurança diante da vida.',
      'Dificuldade de respirar profundamente.',
    ],
    2,
    'medium',
  ],
  [
    'A nuca é descrita como o lugar onde:',
    [
      'Os sentimentos são processados.',
      'A digestão começa simbolicamente.',
      'A alegria de viver é armazenada.',
      'Os desejos ou vontades ainda não emergiram para o real.',
    ],
    3,
    'medium',
  ],
  [
    'O torcicolo, que impede o movimento da cabeça, simboliza:',
    [
      'Um excesso de flexibilidade mental.',
      'O desejo de olhar para o futuro.',
      'A aceitação total das opiniões alheias.',
      'A dificuldade de dizer "não" ou a discórdia em relação a algo ocorrido.',
    ],
    3,
    'hard',
  ],
  [
    'A região lombar está relacionada a cinco planos básicos da vida. Qual destes NÃO pertence à lista citada?',
    ['O casal e a família.', 'O trabalho e a casa.', 'O país (região).', 'A religião e os antepassados.'],
    3,
    'hard',
  ],
  [
    'O nervo ciático (ciatalgia) expressa energeticamente:',
    [
      'A fluidez das emoções positivas.',
      'A dificuldade de abandonar antigos esquemas ou o medo de mudanças.',
      'Problemas exclusivamente ligados ao excesso de peso.',
      'A vontade de correr em direção ao novo.',
    ],
    1,
    'hard',
  ],
  [
    'As alterações do estômago estão relacionadas principalmente:',
    [
      'À dificuldade de expressar sentimentos.',
      'À dificuldade de digerir aspectos materiais da vida, como questões financeiras e profissionais.',
      'Ao medo do abandono.',
      'À dificuldade de aceitar a própria imagem.',
    ],
    1,
    'hard',
  ],
  [
    'A azia e a gastrite são manifestações de:',
    [
      'Excesso de alegria e euforia.',
      'Dificuldade para "digerir" o que vivemos ou situações que não satisfazem.',
      'Aceitação passiva da realidade.',
      'Fome excessiva por falta de nutrientes.',
    ],
    1,
    'hard',
  ],
  [
    'Psicossomaticamente, o fígado é o órgão que pode sinalizar:',
    [
      'Excesso de doçura na vida.',
      'Medo de perder a visão.',
      'Dificuldade para "digerir" situações, muitas vezes expressas através da raiva.',
      'Dificuldade de respirar o ar puro.',
    ],
    2,
    'hard',
  ],
  [
    'A Vesícula Biliar está relacionada a quais interrogações?',
    [
      '"Qual é o meu lugar?" e "Sou reconhecido pelos outros?"',
      '"Como posso ganhar mais dinheiro?"',
      '"Para onde devo viajar?"',
      '"Por que sinto fome à noite?"',
    ],
    0,
    'hard',
  ],
  [
    'Problemas no Intestino Grosso, como a constipação (prisão de ventre), simbolizam:',
    [
      'A facilidade em esquecer o passado.',
      'O desejo de mudança rápida.',
      'A generosidade excessiva.',
      'A retenção de coisas, o medo da falta ou a recusa em abandonar o que não serve mais.',
    ],
    3,
    'hard',
  ],
  [
    'O sistema respiratório nos fala sobre a nossa relação com:',
    [
      'O equilíbrio financeiro.',
      'O mundo exterior e a proteção perante agressões externas.',
      'A alimentação sólida.',
      'A nossa capacidade de locomoção.',
    ],
    1,
    'hard',
  ],
  [
    'Fragilidades nos pulmões (como resfriados frequentes), na visão da psicossomática, podem expressar:',
    [
      'Falta de cuidado com a higiene das mãos.',
      'Desejo de se comunicar mais com os outros.',
      'Dificuldade para gerenciar situações com o mundo exterior.',
      'Um excesso de autoridade do indivíduo.',
    ],
    2,
    'hard',
  ],
  [
    'Problemas de pele são sinais de dificuldades em relação a:',
    [
      'Vivência e contato com o mundo exterior.',
      'Ingestão de líquidos.',
      'Pensamentos puramente intelectuais.',
      'Processamento de açúcares no sangue.',
    ],
    0,
    'hard',
  ],
  [
    'Os rins possuem um papel importante em relação a quais emoções?',
    ['Gratidão e aceitação.', 'Orgulho e ego.', 'Estresse e medos profundos.', 'Alegria e euforia.'],
    2,
    'hard',
  ],
  [
    'A bexiga e seus males (como a cistite) podem simbolizar:',
    [
      'Dificuldade em eliminar "águas usadas" (velhas memórias) ou revolta diante de uma atitude.',
      'Desejo de viajar para o mar.',
      'Dificuldade de falar em público.',
      'Retenção de dinheiro.',
    ],
    0,
    'hard',
  ],
  [
    'O coração, sede das emoções, quando apresenta males, sinaliza dificuldades para:',
    [
      'Acumular bens materiais.',
      'Viver o amor e gerenciar estados emocionais.',
      'Pensar de forma lógica.',
      'Praticar esportes de impacto.',
    ],
    1,
    'hard',
  ],
  [
    'A hipertensão arterial está relacionada:',
    [
      'À ausência de desafios na vida.',
      'À dificuldade de comunicação.',
      'Ao excesso de atividade intelectual.',
      'À tensão gerada pela busca de soluções, enquanto o medo impede a livre expressão das emoções.',
    ],
    3,
    'hard',
  ],
  [
    'Enxaquecas e dores de cabeça frontais costumam estar relacionadas ao mundo:',
    ['Familiar e íntimo.', 'Dos sonhos e fantasias.', 'Profissional ou social.', 'Da infância remota.'],
    2,
    'hard',
  ],
  [
    'No sistema reprodutor, a frigidez ou impotência podem expressar dificuldades em:',
    [
      'Trabalhar sob pressão.',
      'Estudar novos conteúdos.',
      'Manter a postura ereta.',
      'Viver os prazeres da vida.',
    ],
    3,
    'hard',
  ],
  [
    'Os Membros Superiores (braços e mãos) são considerados vetores de:',
    [
      'Ação e escolha (partir do "ser" para o "fazer").',
      'Locomoção física.',
      'Digestão emocional.',
      'Eliminação de toxinas.',
    ],
    0,
    'hard',
  ],
  [
    'A dor no cotovelo envolve especificamente a dificuldade de:',
    [
      'Decidir o rumo da carreira profissional.',
      'Aceitar uma experiência ou situação vivida.',
      'Carregar pesos físicos.',
      'Abraçar as pessoas.',
    ],
    1,
    'hard',
  ],
  [
    'O joelho, na visão psicossomática, está relacionado ao:',
    [
      'Medo do futuro profissional.',
      'Desejo de correr para longe da família.',
      'Equilíbrio financeiro do indivíduo.',
      'Orgulho, ego e dificuldade de ceder ou aceitar experiências.',
    ],
    3,
    'hard',
  ],
  [
    'Problemas nos olhos, como a miopia, representam psicossomaticamente:',
    [
      'Medo inconsciente do amanhã (futuro) que parece perturbador.',
      'Falta de foco em detalhes minuciosos.',
      'Dificuldade em ouvir o que os outros dizem.',
      'Medo de ver o presente.',
    ],
    0,
    'hard',
  ],
  [
    'As doenças da garganta costumam estar relacionadas à:',
    [
      'Falta de contato com a realidade.',
      'Dificuldade em ouvir opiniões diferentes.',
      'Dificuldade em aceitar mudanças profissionais.',
      'Repressão de sentimentos, dificuldade de expressão e medo de dizer o que pensa.',
    ],
    3,
    'hard',
  ],
  [
    'O excesso de peso (obesidade) pode ter como causa psicossomática:',
    [
      'Apenas o consumo excessivo de gorduras.',
      'Insegurança material e afetiva, ou tentativa de proteção.',
      'Falta de sono reparador.',
      'Excesso de atividade física sem repouso.',
    ],
    1,
    'hard',
  ],
  [
    'Segundo a abordagem psicossomática apresentada, o câncer pode estar associado a:',
    [
      'Apenas fatores hereditários.',
      'Falta de atividade física.',
      'Mágoas profundas, ressentimentos e sofrimento emocional prolongado.',
      'Alterações alimentares isoladas.',
    ],
    2,
    'hard',
  ],
  [
    'A Diabetes (hiperglicemia) é associada psicossomaticamente a:',
    [
      'Medo de perder o emprego.',
      'Dificuldade de assimilar as doçuras da vida ou desejo inconfessado de realização amorosa.',
      'Excesso de raiva acumulada.',
      'Incapacidade de tomar decisões rápidas.',
    ],
    1,
    'hard',
  ],
  [
    'Na avaliação dos chakras, quais instrumentos podem ser utilizados pelo naturopata?',
    [
      'Apenas a intuição visual.',
      'Exames de sangue e urina.',
      'O-ring test ou Pêndulo.',
      'Termômetro e estetoscópio.',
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
-- PROVA (banco de questões): Introdução à Psicossomática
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
WHERE d.name ILIKE '%Introdução à Psicossomática%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-introducao-psicossomatica-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
