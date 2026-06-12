/**
 * Gera supabase-exam-questions-chakras-bioenergetica-ead.sql
 * Uso: node scripts/gen-chakras-bioenergetica-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = 'EAD - Chakras e a Bioenergética';
const CURSO = 'Naturopatia e Terapias Holísticas';

const questions = [
  [
    'Qual é a função psicológica fundamental do primeiro chakra (Muladhara - Básico)?',
    ['Comunicação', 'Sobrevivência', 'Imaginação', 'Amor'],
    1,
    'easy',
  ],
  [
    'Qual é o mantra associado ao Chakra Muladhara (Básico)?',
    ['Lam', 'Vam', 'Ram', 'Yam'],
    0,
    'easy',
  ],
  [
    'No Chakra Swadhisthana (Umbilical) encontram-se principalmente quais aspectos da experiência humana?',
    [
      'Comunicação, expressão e verdade',
      'Intuição, percepção e consciência',
      'Sobrevivência, segurança e proteção',
      'Prazer, emoções, sexualidade e movimento',
    ],
    3,
    'easy',
  ],
  [
    'Qual cor é utilizada para tonificar o terceiro chakra, o Manipura (Plexo solar)?',
    ['Verde', 'Azul', 'Amarelo', 'Violeta'],
    2,
    'easy',
  ],
  [
    'O Chakra Anahata (Cardíaco) está fisicamente relacionado a qual glândula?',
    ['Pineal', 'Timo', 'Supra-renais', 'Tireoide'],
    1,
    'easy',
  ],
  [
    'Qual é o mantra do quinto chakra, o Vishuddha (Laríngeo)?',
    ['Om', 'Sham', 'Ram', 'Ham'],
    3,
    'easy',
  ],
  [
    'O sexto chakra, Ajna (Frontal), é popularmente conhecido como:',
    ['Chakra da Coroa', 'Chakra da Base', 'Terceiro Olho', 'Chakra do Plexo Solar'],
    2,
    'easy',
  ],
  [
    'Qual é a cor característica para sedar o Chakra Sahashara (Coronário)?',
    ['Magenta e arco-íris', 'Vermelho', 'Azul Royal', 'Laranja'],
    0,
    'medium',
  ],
  [
    'Quantas pétalas simbolizam o Chakra Sahashara (Coronário) na tradição indiana?',
    ['Duas', 'Dezesseis', 'Doze', 'Mil'],
    3,
    'medium',
  ],
  [
    'O Chakra Manipura (Plexo solar) localiza-se em qual região do corpo?',
    ['Topo da cabeça', 'No abdome, acima do umbigo', 'Garganta', 'Entre as sobrancelhas'],
    1,
    'medium',
  ],
  [
    'Qual elemento está relacionado ao Chakra Muladhara (Básico)?',
    ['Terra', 'Água', 'Fogo', 'Ar'],
    0,
    'medium',
  ],
  [
    'Sentimentos de culpa e dificuldade em sentir prazer são bloqueios típicos de qual chakra?',
    ['Vishuddha (Laríngeo)', 'Manipura (Plexo solar)', 'Swadhisthana (Umbilical)', 'Ajna (Frontal)'],
    2,
    'medium',
  ],
  [
    'No nível psicológico, o Chakra Manipura (Plexo solar) refere-se a:',
    [
      'Amor incondicional e gratidão',
      'Verdade e mentira',
      'Sobrevivência e medo',
      'Identidade pessoal, poder de escolha e autoconfiança',
    ],
    3,
    'medium',
  ],
  [
    'A dificuldade de confiar nas pessoas e o medo da rejeição são disfunções do:',
    ['Chakra Frontal', 'Chakra Cardíaco', 'Chakra Básico', 'Chakra Laríngeo'],
    1,
    'hard',
  ],
  [
    'O Chakra Vishuddha (Laríngeo) rege a capacidade de:',
    [
      'Expressar pensamentos, sentimentos e intuições',
      'Sentir prazer sexual',
      'Digestão e eliminação de alimentos',
      'Conexão com o divino e transcendência',
    ],
    0,
    'hard',
  ],
  [
    'Disfunções físicas como problemas de visão, cefaleia e cansaço mental estão ligadas ao:',
    ['Swadhisthana (Umbilical)', 'Manipura (Plexo solar)', 'Ajna (Frontal)', 'Anahata (Cardíaco)'],
    2,
    'hard',
  ],
  [
    'Quando equilibrado, o Chakra Sahashara (Coronário) favorece principalmente:',
    [
      'A expressão dos sentimentos e da comunicação',
      'O fortalecimento da autoestima e do poder pessoal',
      'A vivência do prazer e da criatividade',
      'A conexão espiritual, a sabedoria e a transcendência',
    ],
    3,
    'hard',
  ],
  [
    'Qual cristal é recomendado para o equilíbrio do Chakra Anahata (Cardíaco)?',
    ['Citrino', 'Quartzo rosa', 'Jaspe-vermelho', 'Lápis-lazúli'],
    1,
    'hard',
  ],
  [
    'O excesso de racionalidade, rigidez e presunção são características de desequilíbrio no:',
    ['Manipura (Plexo solar)', 'Muladhara (Básico)', 'Swadhisthana (Umbilical)', 'Anahata (Cardíaco)'],
    0,
    'hard',
  ],
  [
    'Fisicamente, o Chakra Vishuddha (Laríngeo) está relacionado a quais estruturas?',
    ['Coração e pulmões', 'Rins e bexiga', 'Garganta, tireoide e cordas vocais', 'Olhos e nariz'],
    2,
    'hard',
  ],
  [
    'O Chakra Ajna (Frontal), quando bem desenvolvido, indica:',
    [
      'Acúmulo de bens materiais',
      'Grande força física',
      'Dominação sobre os outros',
      'Capacidade intuitiva e percepção sutil',
    ],
    3,
    'hard',
  ],
  [
    'O sentimento de "Vergonha" é o polo negativo de qual chakra?',
    ['Cardíaco (Anahata)', 'Plexo Solar (Manipura)', 'Laríngeo (Vishuddha)', 'Básico (Muladhara)'],
    1,
    'hard',
  ],
  [
    'Qual elemento é regido pelo Chakra Anahata (Cardíaco)?',
    ['Água', 'Terra', 'Ar', 'Fogo'],
    2,
    'hard',
  ],
  [
    'A falta de fé, o cinismo e o materialismo excessivo são sintomas de bloqueio no:',
    ['Chakra Coronário', 'Chakra Frontal', 'Chakra Sexual', 'Chakra Umbilical'],
    0,
    'hard',
  ],
  [
    'O movimento e a mudança são características essenciais de qual centro energético?',
    ['Vishuddha (Frontal)', 'Muladhara (Básico)', 'Ajna (Frontal)', 'Swadhisthana (Umbilical)'],
    3,
    'hard',
  ],
  [
    'O corpo físico, composto de músculos, ossos e sangue, é chamado no Yoga de:',
    ['Mano Maya Kosha', 'Anna Maya Kosha', 'Prana Maya Kosha', 'Ananda Maya Kosha'],
    1,
    'hard',
  ],
  [
    'O Prana Maya Kosha é responsável por:',
    [
      'Guardar a centelha divina',
      'Realizar o discernimento moral',
      'Sustentar o corpo físico através da energia vital',
      'Processar pensamentos e memórias',
    ],
    2,
    'hard',
  ],
  [
    'Qual corpo é considerado o "assento das emoções e sentimentos" e realiza a função do pensamento?',
    ['Mano Maya Kosha', 'Vignanamaya Kosha', 'Corpo Átmico', 'Anna Maya Kosha'],
    0,
    'hard',
  ],
  [
    'O Vignanamaya Kosha também é conhecido como:',
    [
      'Corpo de Felicidade',
      'Corpo Causal',
      'Corpo de Alimento',
      'Corpo Psíquico ou Intuitivo',
    ],
    3,
    'hard',
  ],
  [
    'Em qual estado de consciência a percepção do corpo físico desvanece e se estabelece o mundo dos conteúdos mentais (sonhos)?',
    ['Jagrat', 'Swapna', 'Sushupti', 'Samadhi'],
    1,
    'hard',
  ],
  [
    'O Ananda Maya Kosha é o corpo causal, onde se experimenta a dimensão:',
    [
      'Da fala e comunicação',
      'Da dor física',
      'Onde não há tempo, espaço nem individualidade',
      'Dos desejos sexuais',
    ],
    2,
    'hard',
  ],
  [
    'O "Corpo Buddhi" é composto por três "Almas". Quais são elas?',
    [
      'Moral, Intuitiva e Consciencial',
      'Vital, Astral e Mental',
      'Física, Etérica e Espiritual',
      'Divina, Humana e Animal',
    ],
    0,
    'hard',
  ],
  [
    'Qual a função da "Alma Consciencial" dentro do Corpo Buddhi?',
    [
      'Discernimento do bem e do mal',
      'Produzir energia para os músculos',
      'Captar informações do cosmo',
      'Centro da individualidade espiritual e coordenadora da vida',
    ],
    3,
    'hard',
  ],
  [
    'O "Corpo Átmico" é definido como:',
    [
      'O veículo das emoções negativas',
      'A Centelha Divina, o "Nada e o Tudo"',
      'A camada mais densa do ser humano',
      'O responsável pela memória de curto prazo',
    ],
    1,
    'hard',
  ],
  [
    'Nesse contexto, os "cinco elementos" que constituem a matéria são chamados de:',
    ['Chakras', 'Nadis', 'Tattwas', 'Vayus'],
    2,
    'hard',
  ],
  [
    'No Prana Maya Kosha, as modificações do Prana no corpo físico são conhecidas como Vayus. Quantos são os principais?',
    ['Cinco', 'Sete', 'Três', 'Doze'],
    0,
    'hard',
  ],
  [
    'O processo de combinação dos cinco elementos para criar a matéria chama-se:',
    ['Karma', 'Dharma', 'Maya', 'Panchikara'],
    3,
    'hard',
  ],
  [
    'Onde se localiza o "Eu Cósmico" ou a "Mônada"?',
    ['No Chakra Básico', 'No Corpo Átmico', 'No Prana Maya Kosha', 'No Baço'],
    1,
    'hard',
  ],
  [
    'Qual corpo sutil trabalha com os dados adquiridos pelos órgãos do sentido e a memória?',
    ['Corpo Buddhi', 'Anna Maya Kosha', 'Mano Maya Kosha', 'Ananda Maya Kosha'],
    2,
    'hard',
  ],
  [
    'A "Alma Moral" tem como principal atributo:',
    [
      'O discernimento do bem e do mal sob o ponto de vista individual',
      'A manifestação de talentos musicais',
      'A regência do sistema circulatório',
      'O controle da respiração involuntária',
    ],
    0,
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
-- PROVA (banco de questões): Chakras e a Bioenergética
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
WHERE d.name ILIKE '%Chakras%Bioenerg%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-chakras-bioenergetica-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
