/**
 * Gera supabase-exam-questions-neurologia-ead.sql
 * Uso: node scripts/gen-neurologia-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = 'EAD - Acupuntura aplicada a Neurologia';
const CURSO = 'Acupuntura na Medicina Tradicional Chinesa';

const questions = [
  ['Qual é a função principal dos dendritos no neurônio?', ['Transmissão de informações', 'Recepção de informações', 'Isolamento elétrico', 'Fagocitose de resíduos'], 1, 'easy'],
  ['Qual lobo cerebral é responsável pelo processamento da informação visual?', ['Lobo Temporal', 'Lobo Frontal', 'Lobo Parietal', 'Lobo Occipital'], 3, 'easy'],
  ['O cerebelo atua principalmente como:', ['Coordenador dos movimentos corporais', 'Centro de produção hormonal', 'Centro respiratório principal', 'Regulador da digestão'], 0, 'easy'],
  ['Na Medicina Tradicional Chinesa, o cérebro é considerado:', ['Um órgão Zang', 'Uma víscera Fu', 'Uma Víscera Extraordinária', 'Um meridiano curioso'], 2, 'easy'],
  ['O AVC isquêmico ocorre principalmente por:', ['Oclusão de um vaso sanguíneo cerebral', 'Ruptura de um vaso sanguíneo cerebral', 'Infecção do sistema nervoso central', 'Degeneração neuronal espontânea'], 0, 'easy'],
  ['Na MTC, o AVC é conhecido como:', ['Ataque de Frio', 'Síndrome de Fleuma', 'Ascensão do Yang do Pulmão', 'Golpe de Vento (Zhong Feng)'], 3, 'easy'],
  ['Qual alteração da língua pode ser um sinal prodrômico importante do Golpe de Vento?', ['Língua fina e seca', 'Língua rígida', 'Língua muito pálida', 'Língua com fissura central'], 1, 'easy'],
  ['Qual é um dos sinais motores clássicos da Doença de Parkinson?', ['Convulsões frequentes', 'Perda auditiva', 'Tremor de repouso', 'Atrofia muscular aguda'], 2, 'easy'],
  ['A Doença de Alzheimer caracteriza-se principalmente por:', ['Perda progressiva das funções cognitivas e da memória', 'Paralisia flácida dos membros inferiores', 'Alterações visuais exclusivas', 'Perda da sensibilidade tátil'], 0, 'easy'],
  // Q10 inferida (gabarito D)
  ['Na MTC, convulsões e epilepsia estão frequentemente associadas a:', ['Deficiência exclusiva de Yang do Rim', 'Excesso de Calor no Estômago', 'Deficiência de Qi do Pulmão', 'Vento interno e Fleuma obscurecendo a Mente'], 3, 'easy'],
  // Q11 inferida (gabarito B)
  ['Segundo a MTC, o Shen (Mente) habita principalmente no:', ['Pulmão', 'Coração', 'Rim', 'Fígado'], 1, 'easy'],
  ['Na visão da MTC, qual hemisfério cerebral está relacionado ao Yin?', ['Direito', 'Esquerdo', 'Ambos igualmente', 'Nenhum dos dois'], 0, 'easy'],
  ['Segundo a MTC, os Rins possuem importante relação com o cérebro porque:', ['Produzem neurotransmissores', 'Controlam diretamente os hemisférios cerebrais', 'Originam o Mar da Medula', 'Produzem o líquido cefalorraquidiano'], 2, 'easy'],
  ['A fase flácida do AVC caracteriza-se por:', ['Hipertonia e hiperreflexia', 'Hipotonia e reflexos diminuídos', 'Rigidez muscular intensa', 'Tremores constantes'], 1, 'easy'],
  ['Qual fator alimentar favorece a formação de Fleuma e Mucosidade?', ['Consumo excessivo de frutas', 'Dieta rica em proteínas magras', 'Ingestão abundante de água', 'Excesso de doces, gorduras e laticínios'], 3, 'easy'],
  ['No padrão "Chama do Fogo do Fígado em Ascendência", o princípio terapêutico é:', ['Nutrir o Sangue', 'Tonificar o Rim', 'Sedar o Fígado e eliminar o Fogo', 'Aquecer o Yang'], 2, 'medium'],
  ['Segundo os Oito Princípios, o AVC é predominantemente uma condição:', ['Interna e de Calor', 'Externa e Fria', 'Externa e de Umidade', 'Interna e de Frio'], 0, 'medium'],
  // Q18 inferida (gabarito D)
  ['Segundo a MTC, o Mar da Medula está diretamente relacionado aos:', ['Pulmão', 'Fígado', 'Baço', 'Rins'], 3, 'medium'],
  ['O termo Agnosia refere-se à:', ['Incapacidade de falar', 'Perda da capacidade de reconhecer objetos', 'Incapacidade de escrever', 'Perda do equilíbrio'], 1, 'medium'],
  ['O sabor amargo possui como principal função:', ['Produzir líquidos orgânicos', 'Tonificar o Yang', 'Reduzir calor e drenar fluidos', 'Estimular a Fleuma'], 2, 'medium'],
  ['O ponto VB39 é considerado importante na neurologia por:', ['Ser o ponto Fonte da Vesícula Biliar', 'Tonificar diretamente o Qi do Pulmão', 'Ser o ponto Luo da Vesícula Biliar', 'Favorecer a renovação e regulação do LCR (Mar da Medula)'], 3, 'medium'],
  ['No AVC, o ataque aos Zang Fu diferencia-se do ataque aos Jing Luo porque:', ['Os Zang Fu são mais graves e podem comprometer a consciência', 'Os Jing Luo causam mais alterações de consciência', 'Os Jing Luo provocam coma profundo', 'Os Zang Fu afetam apenas a musculatura facial'], 0, 'medium'],
  ['Uma língua vermelho-púrpura em pacientes com Golpe de Vento indica principalmente:', ['Deficiência de Sangue', 'Frio Interno', 'Estase de Sangue associada a Calor/Fogo', 'Deficiência de Yang'], 2, 'medium'],
  // Q24 inferida (gabarito B)
  ['No Golpe de Vento por ascensão do Yang do Fígado, o pulso tende a ser:', ['Fino e fraco', 'Em corda ou longo-teso', 'Lento e profundo', 'Deslizante e lento'], 1, 'medium'],
  ['A principal ação da erva Fu Ling (Poria cocos) é:', ['Promover a diurese e fortalecer o Baço', 'Aquecer o Yang do Rim', 'Revigorar o Sangue', 'Eliminar Vento-Calor'], 0, 'medium'],
  // Q26 inferida (gabarito D)
  ['Na MTC, a memória e as funções cognitivas dependem fundamentalmente dos:', ['Pulmão e Baço', 'Fígado e Coração', 'Estômago e Intestinos', 'Rins e do Mar da Medula'], 3, 'medium'],
  ['Na relação Água-Fogo dos Cinco Elementos, a deficiência do Yin do Rim pode levar a:', ['Deficiência do Yang do Pulmão', 'Aumento do Calor Vazio do Coração', 'Excesso de Frio no Coração', 'Deficiência de Qi do Estômago'], 1, 'medium'],
  // Q28 inferida (gabarito C)
  ['Na fase espástica do AVC, o princípio terapêutico principal é:', ['Apenas tonificar o Yang do Rim', 'Nutrir exclusivamente o Sangue', 'Sedar o Vento, eliminar a Fleuma e regular o Qi e Sangue', 'Aquecer o Estômago e o Baço'], 2, 'medium'],
  ['Qual ponto do meridiano do Fígado corresponde ao elemento Filho (Fogo) e pode ser utilizado para sedar excesso?', ['F2 (Xingjian)', 'F3 (Taichong)', 'F8 (Ququan)', 'F13 (Zhangmen)'], 0, 'hard'],
  ['A principal diferença entre Ascensão do Yang do Fígado e Chama do Fogo do Fígado é que:', ['Ambos representam exatamente o mesmo padrão', 'A Ascensão do Yang do Fígado é sempre causada por Frio', 'O Fogo do Fígado é um padrão de deficiência', 'A Chama do Fogo do Fígado é um padrão de excesso pleno que consome fluidos'], 3, 'hard'],
  ['No tratamento da Fleuma que obscurece a Mente, um dos principais pontos utilizados é:', ['R3 (Taixi)', 'PC5 (Jianshi)', 'E25 (Tianshu)', 'B13 (Feishu)'], 1, 'hard'],
  ['Quando o Baço retém Umidade por deficiência, pode ocorrer:', ['Deficiência do Jing Ancestral', 'Excesso de Sangue no Fígado', 'Transformação da Umidade em Fleuma', 'Deficiência de Wei Qi'], 2, 'hard'],
  ['O ponto IG18 é conhecido como:', ['Janela do Vento', 'Mar da Energia', 'Ponto Hui do Sangue', 'Ponto de Alarme do Pulmão'], 0, 'hard'],
  ['A combinação clássica conhecida como "Quatro Portais" é formada por:', ['E36 e BP6', 'VG20 e Yintang', 'PC6 e C7', 'IG4 e F3'], 3, 'hard'],
  ['Segundo a MTC, a Doença de Alzheimer está frequentemente relacionada a:', ['Excesso de Sangue do Fígado', 'Déficit do Yang da cabeça e excesso de Fleuma', 'Deficiência exclusiva do Pulmão', 'Invasão de Vento-Frio'], 1, 'hard'],
  ['A erva Ju Hua (Flor do Crisântemo) é utilizada para:', ['Aquecer o Yang do Rim', 'Tonificar o Qi do Baço', 'Extinguir o Vento e acalmar o Yang do Fígado', 'Eliminar Umidade-Frio'], 2, 'hard'],
  ['Um cuidado importante com a erva Ban Xia é que ela:', ['Deve ser utilizada processada devido à toxicidade da forma crua', 'Não possui toxicidade conhecida', 'Deve ser utilizada apenas in natura', 'É exclusiva para uso externo'], 0, 'hard'],
  ['A principal ação da erva Dan Shen é:', ['Aquecer o Yang do Rim', 'Tonificar o Qi do Pulmão', 'Eliminar Fleuma-Frio', 'Revigorar a circulação do Sangue, resfriar o Sangue e acalmar o Shen'], 3, 'hard'],
  ['A erva Chai Hu é contraindicada quando há grande deficiência de Yin porque:', ['É excessivamente tonificante', 'É excessivamente dispersante', 'Produz Fleuma', 'Bloqueia a circulação de Qi'], 1, 'hard'],
  ['A erva Zhi Zi é indicada para:', ['Aquecer o Aquecedor Médio', 'Nutrir o Jing do Rim', 'Eliminar o Calor e o Fogo do Coração', 'Tonificar o Yang do Baço'], 2, 'hard'],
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
-- PROVA (banco de questões): EAD - Acupuntura aplicada a Neurologia
-- Disciplina: ${DISCIPLINA}
-- Curso: ${CURSO}
-- Tabela: exam_questions (Gestão → Provas → Banco de Questões)
-- =============================================================================
-- Como rodar:
--   1) Execute no SQL Editor do Supabase.
--   2) correct_answer: índice 0-based (A=0, B=1, C=2, D=3).
--   3) Reexecução: remove as questões desta prova (por enunciado) e reinsere.
--   4) Depois crie a prova por turma em Gestão → Provas.
-- NOTA: Questões 10, 11, 18, 24, 26 e 28 foram inferidas (enunciados ausentes).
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
WHERE d.name ILIKE '%Neurologia%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-neurologia-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
