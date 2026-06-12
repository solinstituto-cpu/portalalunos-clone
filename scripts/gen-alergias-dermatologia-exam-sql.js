/**
 * Gera supabase-exam-questions-alergias-dermatologia-ead.sql
 * Uso: node scripts/gen-alergias-dermatologia-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = 'EAD - Acupuntura aplicada a Alergias e Dermatologia';
const CURSO = 'Acupuntura na Medicina Tradicional Chinesa';

const questions = [
  ['O principal papel fisiológico do sistema imunológico é:', ['Produzir hormônios', 'Regular o sono', 'Defender contra microrganismos infecciosos', 'Controlar a digestão'], 2, 'easy'],
  ['A reação de hipersensibilidade imediata ocorre em:', ['2 a 24 horas', '5 a 30 minutos', '48 horas', '7 dias'], 1, 'easy'],
  ['Qual anticorpo está diretamente envolvido nas alergias?', ['IgA', 'IgM', 'IgE', 'IgG'], 2, 'easy'],
  ['O choque anafilático pode levar a:', ['Hiperglicemia', 'Queda da pressão arterial', 'Aumento da temperatura corporal', 'Hipertrofia muscular'], 1, 'easy'],
  ['Entre os alimentos mais comuns que causam anafilaxia estão:', ['Arroz e feijão', 'Amendoim e frutos do mar', 'Batata e cenoura', 'Carne bovina'], 1, 'easy'],
  ['A rinite alérgica é frequentemente associada a:', ['Hepatite', 'Gastrite', 'Conjuntivite alérgica', 'Artrite'], 2, 'easy'],
  ['A psoríase é caracterizada por:', ['Lesões vesiculares', 'Placas bem demarcadas na pele', 'Máculas hipocrômicas', 'Pústulas purulentas'], 1, 'easy'],
  ['A pele é considerada na MTC como:', ['Apenas barreira física', 'Órgão isolado', 'Órgão de imunovigilância avançada', 'Sem relação com emoções'], 2, 'easy'],
  ['A acne pode gerar:', ['Hipertensão', 'Hepatite', 'Isolamento e depressão', 'Gastrite nervosa'], 2, 'easy'],
  ['A comunicação entre SNC e sistema imunológico é:', ['Unidirecional', 'Bidirecional', 'Inexistente', 'Apenas hormonal'], 1, 'easy'],
  ['O Pulmão (Fei) na MTC é responsável por:', ['Ossos', 'Olhos', 'Pele e cabelo', 'Estômago'], 2, 'easy'],
  ['A deficiência de Qi do Pulmão causa:', ['Pele oleosa', 'Lesões purulentas', 'Pele áspera e seca', 'Eritema multiforme'], 2, 'easy'],
  ['O Baço/Pâncreas (Pi), segundo a MTC, tem importante função de:', ['Produzir hormônios sexuais', 'Sustentar a pele e contribuir para a formação do sangue que a nutre', 'Regular o sono', 'Controlar o fluxo das emoções'], 1, 'easy'],
  ['O Coração (Xin) governa:', ['Ossos', 'Pulmões', 'O sangue nos vasos sanguíneos', 'O estômago'], 2, 'easy'],
  ['O estado energético do Coração reflete-se:', ['Nos ossos', 'Nos músculos', 'Na face corada e lustrosa', 'No estômago'], 2, 'medium'],
  ['O Fígado (Gan) controla:', ['O sono', 'A digestão', 'O fluxo das emoções', 'A respiração'], 2, 'medium'],
  ['O desequilíbrio do Qi do Fígado pode causar:', ['Gastrite', 'Bronquite', 'Vitiligo, melasma e psoríase', 'Hepatite viral'], 2, 'medium'],
  ['O Espírito (Shen) depende principalmente de:', ['Pulmão', 'Fígado', 'Coração', 'Baço'], 2, 'medium'],
  ['A Alma Corpórea relaciona-se com:', ['Coração', 'Fígado', 'Pulmão e pele', 'Estômago'], 2, 'medium'],
  ['O sono depende principalmente do estado de:', ['Pulmão', 'Fígado', 'Coração e Mente', 'Baço'], 2, 'medium'],
  ['Na alopecia por calor no sangue e vento, a língua apresenta:', ['Pálida com saburra branca', 'Vermelha ou vermelho-escura com revestimento amarelo', 'Azulada com saburra espessa', 'Sem alterações'], 1, 'medium'],
  ['A obstrução e estase de Qi e sangue podem ser causadas por:', ['Excesso de alimentos frios', 'Trauma físico na cabeça ou doença crônica', 'Deficiência de Rim', 'Excesso de sono'], 1, 'medium'],
  ['A deficiência de Qi, sangue e essência (Jing) pode estar ligada a:', ['Excesso de exercícios leves', 'Partos frequentes e atividade sexual excessiva', 'Consumo de frutas cítricas', 'Falta de exposição solar'], 1, 'medium'],
  ['Na alopecia por deficiência de sangue gerando vento, o pulso é:', ['Cheio e forte', 'Fino e fraco', 'Rápido e em corda', 'Lento e irregular'], 1, 'medium'],
  ['O tratamento da alopecia por obstrução e estase de sangue inclui:', ['VB-20, BP-6, C-7', 'VB-20, pontos locais, F-3, BP-10, B-17, VG-14', 'VG-20, B-15, BP-20', 'R-3, BP-10, BP-6'], 1, 'medium'],
  ['A alopecia por deficiência de Qi e sangue apresenta:', ['Queda súbita em grandes áreas', 'Queda gradual e desigual, com fadiga e palidez', 'Queda acompanhada de dor intensa no couro cabeludo', 'Queda apenas em idosos'], 1, 'medium'],
  ['Na alopecia por deficiência de Rim e Fígado, os cabelos são:', ['Oleosos e grossos', 'Frágeis e finos, com envelhecimento precoce', 'Espessos e resistentes', 'Sem alterações'], 1, 'medium'],
  ['O ponto VB-20 é utilizado em:', ['Tratamento de eczema crônico', 'Alopecia por calor no sangue e vento', 'Psoríase severa', 'Rinite alérgica'], 1, 'medium'],
  ['A língua pálida com revestimento branco e fino indica:', ['Calor no sangue', 'Deficiência de sangue gerando vento', 'Estase de Qi', 'Excesso de Yang'], 1, 'hard'],
  ['O Pulmão (Fei), segundo a MTC, é considerado:', ['A raiz do Yin', 'O órgão responsável pela pele e cabelo', 'O controlador das emoções', 'O armazenador da Essência'], 1, 'hard'],
  ['O Baço/Pâncreas (Pi) é responsável por manter:', ['O fluxo das emoções', 'O sangue dentro dos vasos sanguíneos', 'A respiração regular', 'O calor corporal'], 1, 'hard'],
  ['O Fígado (Gan) está associado ao aparecimento de:', ['Gastrite e úlcera', 'Vitiligo, melasma e psoríase', 'Bronquite crônica', 'Alopecia androgenética'], 1, 'hard'],
  ['A relação entre pele e emoções na MTC mostra que:', ['A pele não se relaciona com o SNC', 'Existe comunicação bidirecional entre SNC e sistema imunológico', 'Apenas fatores externos afetam a pele', 'Emoções não influenciam doenças dermatológicas'], 1, 'hard'],
  ['A acne pode gerar:', ['Hipertensão arterial', 'Isolamento, tristeza e depressão', 'Hepatite viral', 'Gastrite nervosa'], 1, 'hard'],
  ['A Alma Corpórea, segundo a MTC, relaciona-se com:', ['O coração e o sangue', 'O Pulmão e as sensações da pele', 'O Rim e a memória recente', 'O Baço e a concentração'], 1, 'hard'],
  ['A memória recente é associada a qual órgão na MTC?', ['Coração', 'Pulmão', 'Rim', 'Fígado'], 2, 'hard'],
  ['A memória do passado é associada a:', ['Pulmão', 'Rim', 'Coraçã', 'Baço'], 1, 'hard'],
  ['O Espírito (Shen) depende diretamente de:', ['Pulmão', 'Fígado', 'Coração', 'Baço'], 2, 'hard'],
  ['O ponto VG-20 é indicado para:', ['Psoríase severa', 'Alopecia por deficiência de sangue gerando vento', 'Rinite alérgica', 'Dermatite seborreica'], 1, 'hard'],
  ['A deficiência de Rim e Fígado na alopecia pode causar:', ['Hipertrofia muscular', 'Hipotensão arterial', 'Insônia, tontura e sonhos excessivos', 'Gastrite crônica'], 2, 'hard'],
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
-- PROVA (banco de questões): EAD - Acupuntura aplicada a Alergias e Dermatologia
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
WHERE d.name ILIKE '%Alergias%Dermatologia%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-alergias-dermatologia-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
