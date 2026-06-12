/**
 * Gera supabase-exam-questions-reumatologia-ead.sql
 * Uso: node scripts/gen-reumatologia-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = 'EAD - Acupuntura aplicada a Reumatologia';
const CURSO = 'Acupuntura na Medicina Tradicional Chinesa';

const questions = [
  ['Qual é a definição correta de Reumatologia?', ['Ciência que estuda apenas as inflamações musculares agudas.', 'Especialidade voltada apenas para fraturas ósseas traumáticas.', 'Estudo exclusivo das doenças que afetam idosos.', 'Área da medicina dedicada ao estudo das doenças degenerativas e dolorosas das articulações e ossos.'], 3, 'easy'],
  ['Quais são os quatro sinais clássicos de um processo inflamatório?', ['Dor, rubor (vermelhidão), calor e tumor (inchaço).', 'Febre, tontura, dor e rubor.', 'Dormência, calor, fraqueza e rigidez.', 'Dor, palidez, frio e edema.'], 0, 'easy'],
  ['Qual componente articular é definido como "bainha muscular"?', ['Bursa.', 'Fáscia.', 'Tendão.', 'Ligamento.'], 1, 'easy'],
  ['Em condições normais, uma reação inflamatória de proteção do organismo costuma se resolver em quanto tempo?', ['Exatamente um mês.', '24 horas.', 'Cerca de sete dias.', '48 horas.'], 2, 'easy'],
  ['O Lúpus Eritematoso Sistêmico (LES) e a Artrite Reumatoide (AR) são classificados em qual categoria de doenças reumáticas?', ['Artropatias microcristalinas.', 'Vasculites sistêmicas.', 'Doenças articulares degenerativas.', 'Doenças difusas do tecido conjuntivo.'], 3, 'easy'],
  ['A Arterite de Takayasu e a Doença de Behçet pertencem a qual grupo?', ['Reumatismos extra-articulares.', 'Vasculites sistêmicas.', 'Doenças osteometabólicas.', 'Espondiloartropatias.'], 1, 'easy'],
  ['A Espondilite Anquilosante é um exemplo de:', ['Espondiloartropatia.', 'Reumatismo extra-articular.', 'Doença articular degenerativa.', 'Artropatia secundária.'], 0, 'easy'],
  ['Qual das seguintes doenças é classificada como osteometabólica?', ['Fibromialgia.', 'Osteoartrose.', 'Gota.', 'Osteoporose.'], 3, 'easy'],
  ['A Fibromialgia, a Tendinite e a Epicondilite são classificadas como:', ['Artrites intermitentes.', 'Reumatismos extra-articulares.', 'Doenças difusas do tecido conjuntivo.', 'Artropatias microcristalinas.'], 1, 'easy'],
  ['Doenças como Diabetes Mellitus e Hipotireoidismo podem gerar queixas osteoarticulares classificadas como:', ['Doenças degenerativas primárias.', 'Reumatismos extra-articulares.', 'Artropatias secundárias a doenças não reumáticas.', 'Vasculites sistêmicas.'], 2, 'easy'],
  ['Sobre a Artrite Reumatoide (AR), é correto afirmar que:', ['É uma doença de causa viral conhecida.', 'Causa dor apenas na coluna lombar.', 'Afeta apenas homens acima de 70 anos.', 'É mais prevalente em mulheres e geralmente se inicia entre os 30 e 40 anos.'], 3, 'easy'],
  ['Qual o tempo mínimo de duração dos sintomas exigido entre os critérios diagnósticos da Artrite Reumatoide?', ['6 semanas.', '1 semana.', '2 semanas.', '6 meses.'], 0, 'easy'],
  ['Qual das articulações abaixo é raramente comprometida na Artrite Reumatoide?', ['Punhos.', 'Mãos.', 'Coluna Cervical.', 'Coluna Lombar.'], 3, 'easy'],
  ['No Lúpus Eritematoso Sistêmico (LES), o tipo que se manifesta apenas com manchas na pele é o:', ['Lúpus visceral.', 'Lúpus cutâneo.', 'Lúpus sistêmico.', 'Lúpus articular.'], 1, 'medium'],
  ['Qual exame de sangue, embora não exclusivo, permite o diagnóstico de Lúpus com muita certeza quando apresenta títulos elevados em pacientes sintomáticos?', ['Ácido úrico.', 'Glicemia.', 'FAN (Fator Antinuclear).', 'Fator Reumatoide.'], 2, 'medium'],
  ['A Síndrome de Sjögren é caracterizada principalmente por:', ['Secura ocular e bucal.', 'Aumento do ácido úrico.', 'Deformidades ósseas graves.', 'Fraturas espontâneas.'], 0, 'medium'],
  ['A Espondilite Anquilosante inflama principalmente qual região do corpo?', ['Pequenas articulações das mãos.', 'Apenas os joelhos.', 'O dedão do pé.', 'Coluna vertebral e articulações sacroilíacas.'], 3, 'medium'],
  ['Qual a proporção de prevalência da Espondilite Anquilosante entre homens e mulheres?', ['Exclusiva do sexo feminino.', '4 a 5 vezes mais comum em homens.', 'Igual para ambos.', '2 vezes mais comum em mulheres.'], 1, 'medium'],
  ['A Gota é causada pelo excesso de qual substância no sangue?', ['Ácido úrico.', 'Colesterol.', 'Glicose.', 'Cálcio.'], 0, 'medium'],
  ['Qual o perfil epidemiológico mais comum dos portadores de Gota?', ['Mulheres atletas.', 'Crianças com deficiência vitamínica.', 'Homens adultos entre 40 e 50 anos, muitas vezes com sobrepeso.', 'Mulheres jovens entre 15 e 25 anos.'], 2, 'medium'],
  ['Qual fator pode desencadear uma crise de Gota em pessoas hiperuricêmicas?', ['Beber muita água.', 'Dieta pobre em purinas.', 'Prática excessiva de alongamentos.', 'Uso de diuréticos e ingestão de álcool.'], 3, 'medium'],
  ['Uma característica importante da Fibromialgia que a diferencia de outras artrites é que ela:', ['Afeta apenas as articulações dos dedos.', 'Não causa deformidades.', 'É identificada por exames de imagem como o RX.', 'Causa erosão óssea rápida.'], 1, 'medium'],
  ['O diagnóstico clínico da Fibromialgia envolve a palpação de pontos dolorosos. Quantos pontos, no mínimo, devem ser positivos?', ['11 de 18 pontos.', '15 de 20 pontos.', '7 de 12 pontos.', '5 de 10 pontos.'], 0, 'medium'],
  ['A Osteoartrite (Osteoartrose) caracteriza-se principalmente por:', ['Produção excessiva de cristais de urato.', 'Deficiência severa de vitamina D.', 'Inflamação autoimune sistêmica.', 'Desgaste progressivo da cartilagem articular, levando à dor, limitação do movimento e perda da função articular.'], 3, 'medium'],
  ['Qual é uma das principais características da Osteoporose?', ['Presença de nódulos subcutâneos.', 'Dor intensa ao menor movimento desde o início.', 'Perda acentuada de massa óssea, sendo muitas vezes silenciosa.', 'Inflamação das glândulas lacrimais.'], 2, 'medium'],
  ['Na Medicina Tradicional Chinesa (MTC), a Fibromialgia é relacionada principalmente a qual síndrome?', ['Deficiência de Wei Qi.', 'Síndrome Bi.', 'Síndrome Shen.', 'Estagnação de Xue do Coração.'], 1, 'hard'],
  ['O termo "Bi" na MTC significa:', ['Obstrução da circulação de Qi e Xue.', 'Produção de fluidos orgânicos.', 'Fortalecimento da energia de defesa.', 'Equilíbrio entre Yin e Yang.'], 0, 'hard'],
  ['A Síndrome Bi do Tipo Vento é caracterizada por:', ['Articulações quentes e vermelhas.', 'Dor fixa e sensação de peso.', 'Dor que se move de uma articulação para outra.', 'Dor severa unilateral e fixa.'], 2, 'hard'],
  ['A Síndrome Bi do Tipo Óssea ocorre em casos crônicos e leva a:', ['Apenas dor migratória leve.', 'Cura espontânea por calor interno.', 'Melhora com o clima úmido.', 'Atrofia muscular e deformidade de ossos e articulações.'], 3, 'hard'],
  ['Na MTC, o Lúpus Eritematoso Sistêmico (LES) é geralmente visto como uma deficiência energética de qual órgão principal?', ['Pulmão.', 'Rim.', 'Fígado.', 'Coração.'], 1, 'hard'],
  ['No Lúpus, as lesões de pele estão relacionadas a qual órgão e tipo de Qi?', ['Pulmões e Wei Qi (Qi Defensivo).', 'Rins e Jing Qi.', 'Fígado e Sangue.', 'Baço-Pâncreas e Qi nutritivo.'], 0, 'hard'],
  ['Na visão da MTC, a Gota é explicada pela formação de:', ['Calor no Sangue.', 'Deficiência de Yang do Coração.', 'Mucosidade (turvacidade de energia).', 'Vento interno súbito.'], 2, 'hard'],
  ['Segundo a MTC, qual órgão perde a capacidade de converter alimentos quando há estagnação de energia por preocupação, favorecendo a Gota?', ['Vesícula Biliar.', 'Pulmão.', 'Bexiga.', 'Baço-Pâncreas.'], 3, 'hard'],
  ['Qual das ervas abaixo possui ação analgésica, anti-inflamatória e auxilia na redução do ácido úrico (Unha-do-diabo)?', ['Harpagophytum procumbens.', 'Uncaria tomentosa.', 'Smilax japecanga.', 'Echinodorus macrophyllus.'], 0, 'hard'],
  ['A erva Uncaria tomentosa (Unha-de-gato) é indicada na fitoterapia para:', ['Dissolver cálculos renais apenas.', 'Combater artrite reumatoide e melhorar as defesas imunológicas.', 'Tratar apenas insônia.', 'Aumentar o ácido úrico.'], 1, 'hard'],
  ['Na fitoterapia chinesa, qual erva dispersa o Vento-Umidade e é eficaz para membros superiores e nuca?', ['Yi Yi Ren.', 'Ma Huang.', 'Fu Ling.', 'Qiang Huo.'], 3, 'hard'],
  ['A erva chinesa Huang Qi tem como função principal:', ['Umedecer os intestinos e tratar prisão de ventre.', 'Resfriar o sangue e estancar hemorragias.', 'Suplementar o Qi, tonificar o Baço e o Wei Qi, fortalecendo o sistema imunológico.', 'Eliminar calor verdadeiro do estômago.'], 2, 'hard'],
  ['Qual erva chinesa promove a diurese, fortalece o Baço e trata síndromes Bi com umidade?', ['Yi Yi Ren.', 'Gui Zhi.', 'Xing Ren.', 'Ge Gen.'], 0, 'hard'],
  ['A erva Sheng Di Huang é utilizada para:', ['Aquecer o Jiao Médio.', 'Eliminar calor, resfriar o sangue e nutrir o Yin.', 'Dispersar o frio dos pulmões.', 'Tonificar o Yang do Rim.'], 1, 'hard'],
  ['Qual técnica de acupuntura pode ser utilizada para tratar manifestações cutâneas do Lúpus devido à sua ação em regiões externas do corpo?', ['Ventosa de bambu.', 'Agulhamento profundo em pontos A-Shi.', 'Moxabustão direta.', 'Técnica do Punho-Tornozelo.'], 3, 'hard'],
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
-- PROVA (banco de questões): EAD - Acupuntura aplicada a Reumatologia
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
WHERE d.name ILIKE '%Reumatologia%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-reumatologia-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
