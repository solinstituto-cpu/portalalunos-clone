/**
 * Gera supabase-exam-questions-acupuntura-coreana-ead.sql
 * Uso: node scripts/gen-acupuntura-coreana-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = 'EAD - Acupuntura coreana';
const CURSO = 'Acupuntura na Medicina Tradicional Chinesa';

const questions = [
  ['Qual é o foco principal de estudo da Acupuntura Constitucional Coreana?', ['Apenas os sintomas agudos do paciente.', 'Somente a dieta alimentar.', 'A constituição do indivíduo e genes herdados dos ancestrais.', 'A influência exclusiva dos fatores climáticos externos.'], 2, 'easy'],
  ['Quantos biótipos básicos de constituição foram originalmente descritos no Cânone Chinês?', ['5 biótipos.', '2 biótipos.', '8 biótipos.', '12 biótipos.'], 0, 'easy'],
  ['Qual mestre coreano propôs a acupuntura específica para cada biótipo constitucional?', ['Hipócrates.', 'Dr. Je Ma Lee.', 'Galeno.', 'Dr. Eu Won Lee.'], 1, 'easy'],
  ['Na classificação constitucional, qual etapa envolve a análise de tendências mentais e comportamentais?', ['Características físicas.', 'Pulsologia constitucional.', 'Teste terapêutico.', 'Características psicológicas.'], 3, 'easy'],
  ['Qual é uma das vantagens da Acupuntura Constitucional Coreana?', ['Tratar com eficiência e rapidez utilizando poucos pontos.', 'Necessidade de utilizar muitos pontos por sessão.', 'Focar exclusivamente na doença.', 'Desconsiderar os Cinco Elementos.'], 0, 'easy'],
  ['O biótipo Tipo I corresponde a qual constituição?', ['Shao Yang.', 'Tai Yin.', 'Shao Yin.', 'Tai Yang.'], 3, 'easy'],
  ['O biótipo Tipo II corresponde a qual constituição?', ['Shao Yin.', 'Tai Yang.', 'Shao Yang.', 'Tai Yin.'], 2, 'easy'],
  ['O biótipo Tipo III corresponde a qual constituição?', ['Tai Yang.', 'Shao Yin.', 'Shao Yang.', 'Tai Yin.'], 3, 'easy'],
  ['O biótipo Tipo IV corresponde a qual constituição?', ['Tai Yang.', 'Shao Yin.', 'Tai Yin.', 'Shao Yang.'], 1, 'easy'],
  ['Qual temperamento é associado ao Tipo I (Tai Yang)?', ['Neo-sanguíneo.', 'Neo-colérico.', 'Neo-melancólico.', 'Neo-fleumático.'], 0, 'easy'],
  ['Qual temperamento caracteriza o Tipo II (Shao Yang)?', ['Neo-sanguíneo.', 'Neo-melancólico.', 'Neo-fleumático.', 'Neo-colérico.'], 3, 'easy'],
  ['Qual temperamento caracteriza o Tipo III (Tai Yin)?', ['Neo-fleumático.', 'Neo-sanguíneo.', 'Neo-melancólico.', 'Neo-colérico.'], 2, 'easy'],
  ['Qual temperamento caracteriza o Tipo IV (Shao Yin)?', ['Neo-colérico.', 'Neo-melancólico.', 'Neo-fleumático.', 'Neo-sanguíneo.'], 2, 'easy'],
  ['Uma característica física marcante do Tipo I (Tai Yang) é:', ['Tronco curto e pernas longas.', 'Mãos e pés pequenos e delicados.', 'Parte superior do corpo mais desenvolvida, ombros largos e cintura fina.', 'Abdome proeminente e quadris largos.'], 2, 'easy'],
  ['Qual característica física é frequentemente observada no Tipo II (Shao Yang)?', ['Mãos grandes e úmidas.', 'Tronco curto e quadris largos.', 'Olhar meigo e pele muito fina.', 'Tórax desenvolvido em forma de barril e voz clara e aguda.'], 3, 'easy'],
  ['Qual característica física é típica do Tipo III (Tai Yin)?', ['Pele fina e macia.', 'Esqueleto robusto, tronco comprido e abdome proeminente.', 'Estatura pequena e harmoniosa.', 'Parte superior do corpo mais desenvolvida.'], 1, 'easy'],
  ['O Tipo IV (Shao Yin) caracteriza-se fisicamente por:', ['Pele fina, mãos e pés pequenos e olhar meigo.', 'Ombros largos e cintura fina.', 'Grande desenvolvimento muscular.', 'Tórax em forma de barril.'], 0, 'easy'],
  ['Segundo a apostila, qual tipo constitucional apresenta a maior frequência populacional?', ['Tipo I (Tai Yang).', 'Tipo IV (Shao Yin).', 'Tipo III (Tai Yin).', 'Tipo II (Shao Yang).'], 2, 'easy'],
  ['Qual é a frequência aproximada dos tipos mistos na população?', ['15%.', '5%.', '10%.', '30%.'], 0, 'easy'],
  ['Na pulsologia constitucional, o dedo indicador do terapeuta corresponde à:', ['Segunda posição.', 'Terceira posição.', 'Primeira posição.', 'Quarta posição.'], 2, 'easy'],
  ['Para o Tipo I (Tai Yang), qual grupo de alimentos é considerado mais adequado?', ['Proteínas animais e frituras.', 'Frutos do mar, peixes, frutas ácidas, verduras e legumes cozidos.', 'Açúcares e alimentos refinados.', 'Alimentos picantes e condimentados.'], 1, 'medium'],
  ['No Tipo II (Shao Yang), qual desequilíbrio energético é encontrado nos Rins?', ['Excesso de Fogo do Coração.', 'Deficiência de Terra.', 'Hipofunção da Água.', 'Hiperfunção da Água.'], 2, 'medium'],
  ['Qual característica clínica é frequentemente observada no Tipo III (Tai Yin)?', ['Tendência à obesidade e distúrbios hepatobiliares.', 'Hipotensão arterial crônica.', 'Grande sensibilidade ao frio por deficiência de Yang.', 'Tendência a cabelos finos e quebradiços.'], 0, 'medium'],
  ['Qual característica psicológica é típica do Tipo IV (Shao Yin)?', ['Extroversão intensa e impulsividade.', 'Liderança natural e centralização.', 'Introversão, sensibilidade e organização.', 'Excessiva autoconfiança.'], 2, 'medium'],
  ['No teste terapêutico do Tipo I, qual ponto deve ser tonificado por aproximadamente 5 minutos?', ['R7.', 'F8.', 'F2.', 'R1.'], 1, 'medium'],
  ['No teste terapêutico do Tipo III, qual procedimento é utilizado para confirmação do biótipo?', ['Tonificar F8.', 'Tonificar R7.', 'Sedar R1.', 'Sedar F2.'], 3, 'medium'],
  ['Se o paciente apresenta melhora após a sedação de R1, qual biótipo tende a ser confirmado?', ['Tipo II.', 'Tipo I.', 'Tipo IV.', 'Tipo III.'], 2, 'medium'],
  ['No Tipo I (Tai Yang), qual desequilíbrio energético principal é descrito?', ['Hiperfunção de Água e hipofunção de Fogo.', 'Hiperfunção de Metal e hipofunção de Madeira.', 'Hiperfunção de Terra e deficiência de Água.', 'Hiperfunção de Madeira e deficiência de Metal.'], 1, 'medium'],
  ['No Tipo I (Tai Yang), qual é o princípio terapêutico básico utilizado no tratamento constitucional?', ['Tonificar Água e sedar Fogo.', 'Tonificar Terra e sedar Metal.', 'Tonificar Madeira e sedar Metal.', 'Tonificar Madeira e sedar Água.'], 2, 'medium'],
  ['No protocolo do Tipo II (Shao Yang), quais pontos são utilizados para tonificar o Rim (Água)?', ['R3 e BP3.', 'C7 e BP3.', 'F2 e C8.', 'R7 e P8.'], 3, 'medium'],
  ['Qual é o eixo principal de desequilíbrio energético do Tipo III (Tai Yin)?', ['Água e Fogo.', 'Terra e Água.', 'Terra e Metal.', 'Metal e Madeira.'], 3, 'medium'],
  ['No tratamento complementar para membros superiores (MMSS), qual é o objetivo da associação entre sedação de P7 e tonificação de CS6?', ['Produzir hiperatividade do Yang.', 'Aumentar o Fogo do Coração.', 'Equilibrar o organismo.', 'Intensificar a energia do Pulmão.'], 2, 'medium'],
  ['Segundo o O\'Ring Test, quais alimentos tendem a aumentar a energia do Tipo III?', ['Pepino e acelga.', 'Cenoura e pepino.', 'Nabo e acelga.', 'Cebola e nabo.'], 1, 'medium'],
  ['Qual método é utilizado como um dos recursos para auxiliar a identificação do tipo constitucional?', ['Termografia corporal.', 'Eletroacupuntura segmentar.', 'Pulsologia constitucional.', 'Moxabustão diagnóstica.'], 2, 'medium'],
  ['Qual tipo apresenta hiperfunção da Água associada à deficiência relativa do Fogo?', ['Tipo IV.', 'Tipo I.', 'Tipo II.', 'Tipo III.'], 0, 'hard'],
  ['No tratamento complementar para MMSS do Tipo III, qual procedimento é recomendado?', ['Tonificar P7.', 'Sedar CS6.', 'Tonificar CS6.', 'Sedar P7.'], 1, 'hard'],
  ['Entre os critérios utilizados para a classificação constitucional, pode-se considerar:', ['Somente os hábitos alimentares atuais.', 'Perfil psicológico, antecedentes patológicos e resposta terapêutica.', 'Apenas a constituição física do paciente.', 'Exclusivamente idade e sexo.'], 1, 'hard'],
  ['No Tipo IV (Shao Yin), a neurastenia está relacionada principalmente a:', ['Excesso de Yang.', 'Excesso de Umidade.', 'Falta de Yang.', 'Excesso de Fogo do Estômago.'], 2, 'hard'],
  ['Na terapia complementar do Tipo II, qual ponto é utilizado para ajudar a limpar o Fogo Superior e clarear a visão?', ['R1.', 'F8.', 'CS6.', 'P7.'], 2, 'hard'],
  ['A classificação constitucional coreana é realizada a partir da análise de:', ['Apenas características físicas.', 'Características físicas, psicológicas, pulsologia e teste terapêutico.', 'Apenas características psicológicas.', 'Somente pulsologia constitucional.'], 1, 'hard'],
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
-- PROVA (banco de questões): EAD - Acupuntura coreana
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
WHERE d.name ILIKE '%Acupuntura%coreana%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-acupuntura-coreana-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
