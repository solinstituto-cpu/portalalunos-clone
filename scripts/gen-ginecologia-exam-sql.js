/**
 * Gera supabase-exam-questions-ginecologia-ead.sql
 * Uso: node scripts/gen-ginecologia-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = 'EAD - Acupuntura aplicada a Ginecologia';
const CURSO = 'Acupuntura na Medicina Tradicional Chinesa';

const questions = [
  // Q1: enunciado ausente; inferido (gabarito B)
  ['Na visão ocidental, qual estrutura é responsável pela produção dos óvulos?', ['Útero', 'Ovário', 'Trompa de Falópio', 'Vagina'], 1, 'easy'],
  ['Na visão ocidental, qual hormônio hipofisário é responsável por estimular a atividade folicular e a produção de estrogênios?', ['FSH (Hormônio Folículo-Estimulante)', 'LH (Hormônio Lúteo-Estimulante)', 'Progesterona', 'Estradiol'], 0, 'easy'],
  ['De acordo com a Medicina Tradicional Chinesa (MTC), a vida da mulher é regida por ciclos de quantos anos?', ['5 anos', '8 anos', '7 anos', '10 anos'], 2, 'easy'],
  ['Como é chamado o primeiro fluxo menstrual na vida de uma mulher?', ['Menopausa', 'Climatério', 'Menarca', 'Menacme'], 2, 'easy'],
  ['Qual o nome da camada muscular do útero?', ['Endométrio', 'Miométrio', 'Perimétrio', 'Epitélio'], 1, 'easy'],
  // Q6: inferido (gabarito C)
  ['Segundo a MTC, onde a Essência (Jing) é armazenada?', ['Fígado', 'Coração', 'Rim', 'Baço'], 2, 'easy'],
  ['Segundo a MTC, quem é considerado o "comandante do sangue"?', ['Sangue (Xue)', 'Qi (Qi)', 'Essência (Jing)', 'Matriz (Bao Zang)'], 1, 'easy'],
  ['Qual vaso extraordinário é conhecido como o "Mar dos Meridianos Yin" e é a base do crescimento da mulher?', ['Chong Mai', 'Ren Mai', 'Du Mai', 'Dai Mai'], 1, 'easy'],
  ['No ciclo uterino ocidental, a fase que ocorre após a menstruação e dura cerca de 9 dias, onde o endométrio se regenera, é a:', ['Fase Proliferativa', 'Fase Secretora', 'Fase Luteínica', 'Fase Folicular'], 0, 'easy'],
  // Q10: inferido (gabarito C)
  ['Na fase luteínica do ciclo ovariano, qual hormônio predomina?', ['FSH', 'Estrogênio', 'Progesterona', 'Prolactina'], 2, 'easy'],
  ['Aos 49 anos, segundo a MTC, quais alterações fisiológicas marcam o fim da fertilidade feminina?', ['O Qi do Rim estaciona e os dentes do siso surgem.', 'O Yang da cabeça perece e o rosto começa a murchar.', 'O Ren Mai torna-se flácido e o Chong Mai atrofiado.', 'O Qi do Rim torna-se florescente.'], 2, 'medium'],
  // Q12: inferido (gabarito B)
  ['Na MTC, o Qi e o Sangue da mulher são produzidos e transformados principalmente pelo:', ['Fígado', 'Baço', 'Coração', 'Pulmão'], 1, 'medium'],
  ['Qual órgão Zang Fu conserva o sangue e o libera conforme a necessidade do organismo, influenciando diretamente a menstruação?', ['Baço', 'Fígado', 'Coração', 'Pulmão'], 1, 'medium'],
  // Q14: inferido (gabarito A)
  ['No Ciclo Irregular por Deficiência de Sangue, o fluxo menstrual tende a ser:', ['Pálido, escasso e fluido', 'Vermelho escuro com coágulos', 'Roxo e com dor intensa', 'Abundante e espesso'], 0, 'medium'],
  ['No quadro de Ciclo Encurtado por Calor no Sangue, o sangue menstrual costuma apresentar-se:', ['Pálido e fluido', 'Rosado e escasso', 'Vermelho escuro, espesso e com coágulos', 'Claro e abundante'], 2, 'medium'],
  ['Na MTC, a fase pós-menstrual caracteriza-se por:', ['Ascensão do Yang e movimentação do Qi do Fígado.', 'Relativo vazio de Sangue e Yin.', 'Plenitude de Sangue e Yang.', 'Acúmulo de Umidade-Calor.'], 1, 'medium'],
  ['Segundo a MTC, qual vaso extraordinário é conhecido como o "Mar do Sangue"?', ['Chong Mai', 'Ren Mai', 'Du Mai', 'Dai Mai'], 0, 'medium'],
  ['O climatério, na visão ocidental, corresponde:', ['À transição entre a fase reprodutiva e não reprodutiva da mulher.', 'Ao primeiro fluxo menstrual.', 'Ao último fluxo menstrual.', 'Ao período gestacional.'], 0, 'medium'],
  ['Qual padrão energético está frequentemente associado à TPM com irritabilidade e distensão mamária?', ['Deficiência de Rim', 'Sangue Frio', 'Estagnação do Qi do Fígado', 'Deficiência de Pulmão'], 2, 'medium'],
  ['Na visão ocidental, qual alteração caracteriza a menopausa?', ['Aumento da produção de progesterona pelos ovários.', 'Produção contínua de folículos ovarianos.', 'Aumento permanente dos níveis de estrogênio.', 'Falência dos ovários e cessação dos ciclos ovarianos e menstruais.'], 3, 'medium'],
  ['Segundo a MTC, qual órgão está diretamente conectado ao Útero pelo canal BAOMAI?', ['Fígado', 'Baço', 'Coração', 'Rim'], 2, 'hard'],
  ['Qual característica à palpação sugere Estase de Sangue em nódulos mamários (Ru Yuan)?', ['Nódulo mole e móvel', 'Nódulo duro e imóvel', 'Nódulo doloroso apenas à pressão', 'Nódulo que desaparece à palpação'], 1, 'hard'],
  ['Qual a principal função do Dai Mai (Canal da Cintura)?', ['Nutrir o feto.', 'Governar todos os meridianos Yang.', 'Conter e estabilizar os demais meridianos extraordinários.', 'Produzir Sangue.'], 2, 'hard'],
  ['Qual órgão está relacionado ao primeiro mês da formação fetal segundo a Medicina Chinesa?', ['Fígado', 'Vesícula Biliar', 'Baço', 'Rim'], 0, 'hard'],
  ['Na visão da Medicina Tradicional Chinesa, qual é a principal base energética para a ocorrência da menopausa?', ['Excesso de Yang do Fígado.', 'Declínio do Qi dos Rins, Chong Mai e Ren Mai.', 'Acúmulo de Umidade-Calor.', 'Deficiência de Pulmão.'], 1, 'hard'],
  ['Qual a relação entre o Meridiano do Estômago e o Chong Mai?', ['Encontram-se no ponto E30 (Qi Chong).', 'Encontram-se no VC4.', 'Encontram-se no BP6.', 'Não possuem relação energética.'], 0, 'hard'],
  ['Durante o terceiro mês da gestação, qual órgão nutre o feto segundo a MTC?', ['Fígado', 'Vesícula Biliar', 'Coração (Mestre do Coração)', 'Rim'], 2, 'hard'],
  ['Na MTC, qual fator externo pode prejudicar a saúde feminina quando ocorre pela ingestão de alimentos gelados e crus?', ['Calor', 'Umidade', 'Frio', 'Vento'], 2, 'hard'],
  ['Na dismenorreia, a dor que melhora com calor geralmente indica:', ['Calor no Sangue', 'Estagnação de Qi', 'Frio ou Estase de Sangue', 'Deficiência de Yin'], 2, 'hard'],
  ['Qual é a função do ponto extra Zi Gong (Útero)?', ['Tratar cefaleias.', 'Auxiliar nos distúrbios ginecológicos e infertilidade.', 'Tonificar Pulmão.', 'Eliminar Umidade do Estômago.'], 1, 'hard'],
  ['Qual a duração média do fluxo menstrual normal?', ['2 dias', '3 dias', '5 dias', '10 dias'], 2, 'hard'],
  ['O que ocorre na fase luteínica do ciclo ovariano?', ['Crescimento folicular.', 'Ovulação.', 'Formação do corpo lúteo.', 'Descamação do endométrio.'], 2, 'hard'],
  ['Na MTC, a alimentação rica em frutas, verduras e carnes cruas pode favorecer qual fator patogênico interno?', ['Vento', 'Calor', 'Umidade', 'Secura'], 2, 'hard'],
  ['Segundo a MTC, qual órgão conserva a Essência (Jing) e possui relação direta com o Ren Mai, Chong Mai e a Matriz?', ['Fígado', 'Coração', 'Baço', 'Rim'], 3, 'hard'],
  ['Qual ponto é tradicionalmente utilizado para auxiliar na correção da posição fetal no final da gestação?', ['BP6', 'E36', 'B67', 'VC12'], 2, 'hard'],
  ['Qual órgão governa o sangue e abriga o Shen (Mente)?', ['Rim', 'Coração', 'Baço', 'Pulmão'], 1, 'hard'],
  ['Para o tratamento do Ciclo Alongado causado por Frio, recomenda-se principalmente:', ['Dispersão e sangria.', 'Tonificação e moxabustão.', 'Sedação do Fígado.', 'Apenas auriculoterapia.'], 1, 'hard'],
  ['De acordo com a descrição da formação fetal na MTC, qual órgão corresponde ao 7º mês de gestação?', ['Baço', 'Estômago', 'Pulmão', 'Rim'], 2, 'hard'],
  ['A relação dos Rins com a reprodução feminina ocorre porque eles:', ['Produzem diretamente o sangue menstrual.', 'Armazenam a Essência (Jing) e sustentam Chong Mai e Ren Mai.', 'Produzem leite materno.', 'Controlam exclusivamente o útero.'], 1, 'hard'],
  ['O que caracteriza a Dismenorreia Secundária na visão ocidental?', ['Dor sem causa orgânica identificável.', 'Dor relacionada a doença pélvica orgânica.', 'Dor apenas após a menstruação.', 'Ausência de alterações ginecológicas.'], 1, 'hard'],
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
-- PROVA (banco de questões): EAD - Acupuntura aplicada a Ginecologia
-- Disciplina: ${DISCIPLINA}
-- Curso: ${CURSO}
-- Tabela: exam_questions (Gestão → Provas → Banco de Questões)
-- =============================================================================
-- Como rodar:
--   1) Execute no SQL Editor do Supabase.
--   2) correct_answer: índice 0-based (A=0, B=1, C=2, D=3).
--   3) Reexecução: remove as questões desta prova (por enunciado) e reinsere.
--   4) Depois crie a prova por turma em Gestão → Provas.
-- NOTA: Questões 1, 6, 10, 12 e 14 foram inferidas (enunciados ausentes).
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
WHERE d.name ILIKE '%Ginecologia%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-ginecologia-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
