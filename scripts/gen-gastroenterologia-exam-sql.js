/**
 * Gera supabase-exam-questions-gastroenterologia-ead.sql
 * Uso: node scripts/gen-gastroenterologia-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = 'EAD - Acupuntura aplicada a Gastroenterologia';
const CURSO = 'Acupuntura na Medicina Tradicional Chinesa';

const questions = [
  ['Quais são os sintomas fundamentais para o diagnóstico de Deficiência do Qi do Baço?', ['Dor em punhalada e vômito com sangue.', 'Pouco apetite, cansaço e fezes amolecidas.', 'Constipação e agitação mental.', 'Sede intensa e fome excessiva.'], 1, 'easy'],
  ['Na Medicina Tradicional Chinesa, a Diabetes Mellitus é conhecida pelos termos:', ['Wei Qi e Ying Qi.', 'Zang Fu e Jing Luo.', 'Jin Ye e Xue.', 'Xiao-Ke e Tang-Niao-Bing.'], 3, 'easy'],
  ['Qual é o sintoma principal que diferencia a Deficiência do Yang do Baço da Deficiência do Qi do Baço?', ['Distensão abdominal após comer.', 'Compleição pálida.', 'Sensação de frio e membros frios.', 'Tendência à obesidade.'], 2, 'easy'],
  ['Na Medicina Tradicional Chinesa, quais são os três principais sintomas clássicos da Diabetes Mellitus (Xiao-Ke)?', ['Sede excessiva, fome excessiva e urina em excesso.', 'Tosse, febre e sudorese.', 'Dor abdominal, diarreia e náusea.', 'Edema, insônia e palpitações.'], 0, 'easy'],
  ['A eructação (arroto) pode ser causada principalmente por qual desequilíbrio?', ['Calor no Coração.', 'Qi do Fígado invadindo o Estômago.', 'Estase de Sangue no Pulmão.', 'Deficiência do Yin do Rim.'], 1, 'easy'],
  ['Qual o pilar do tratamento médico convencional da Diabetes Mellitus?', ['Apenas uso de ervas.', 'Somente repouso absoluto.', 'Hidratação e exposição solar.', 'Insulina, Alimentação e Atividade Física.'], 3, 'easy'],
  ['Qual padrão do Estômago apresenta como sintomas fundamentais sensação de queimação no epigástrio, sede por líquidos frios e língua vermelha com revestimento amarelo espesso?', ['Deficiência do Yin do Estômago.', 'Estômago Deficiente e Frio.', 'Fogo do Estômago.', 'Rebelião do Qi do Estômago.'], 2, 'easy'],
  ['Qual o princípio de tratamento para a Umidade-Calor Invadindo o Baço?', ['Resolver a Umidade e clarear o Calor.', 'Aquecer o Yang e tonificar o Qi.', 'Nutrir o Yin e os fluidos.', 'Mover o Qi e eliminar a estagnação.'], 0, 'easy'],
  // Q9: enunciado ausente na importação; inferido (gabarito B)
  ['Qual o princípio de tratamento para o padrão Estômago Deficiente e Frio?', ['Resolver a Umidade e clarear o Calor.', 'Aquecer o Estômago, tonificar o Yang e harmonizar o Qi.', 'Nutrir o Yin e os fluidos corporais.', 'Mover o Qi e eliminar a estagnação de sangue.'], 1, 'easy'],
  ['Qual é um dos sintomas fundamentais da Retenção de Alimentos no Estômago?', ['Membros frios e edema.', 'Dor lombar e micção frequente.', 'Sudorese noturna e boca seca.', 'Plenitude epigástrica, regurgitação ácida e revestimento espesso da língua.'], 3, 'easy'],
  ['No padrão de Afundamento do Qi do Baço, além dos sintomas de deficiência, observa-se frequentemente:', ['Língua vermelha com saburra amarela.', 'Prolapsos (estômago, útero ou ânus) e tenesmo.', 'Sangue vivo nas fezes.', 'Sede intensa por líquidos frios.'], 1, 'easy'],
  ['Qual a combinação de língua e pulso esperada na Deficiência do Yin do Estômago?', ['Língua púrpura e pulso em corda.', 'Língua vermelha com saburra amarela e pulso rápido.', 'Língua sem revestimento no centro e pulso flutuante-vazio.', 'Língua pálida e pulso profundo-lento.'], 2, 'easy'],
  ['O padrão Baço não Controlando o Sangue tem como sintomas fundamentais:', ['Membros frios e edema.', 'Fome excessiva e agitação.', 'Dor epigástrica intensa que piora à noite.', 'Pulso fino, língua pálida e sangramentos.'], 3, 'easy'],
  ['Qual suplemento mineral, se deficiente, está ligado a quadros de retinopatia diabética mais grave?', ['Magnésio.', 'Cálcio.', 'Zinco.', 'Cromo.'], 0, 'easy'],
  ['A fórmula fitoterápica Li Zhong Tang é indicada para qual condição?', ['Calor no Estômago.', 'Deficiência do Yang do Baço.', 'Estagnação do Qi do Fígado.', 'Deficiência do Yin do Rim.'], 1, 'medium'],
  ['Na Diabetes (Xiao-Ke), a sede excessiva está relacionada funcionalmente a qual órgão?', ['Pulmão.', 'Baço.', 'Rim.', 'Fígado.'], 0, 'medium'],
  ['Qual é a característica da dor na Estase de Sangue no Estômago?', ['Dor que melhora após o vômito.', 'Dor em queimação com desejo de líquidos frios.', 'Dor intensa, em punhalada, que piora à noite.', 'Dor surda que melhora com pressão.'], 2, 'medium'],
  ['Qual padrão energético da Diabetes Mellitus na MTC apresenta micção abundante, urina turva, perda de peso e tontura?', ['Calor retido no Estômago e Baço.', 'Calor e Secura consumindo fluido pulmonar.', 'Estagnação do Qi do Fígado.', 'Yin Deficiente.'], 3, 'medium'],
  ['O ponto VG20 (Baihui) é adicionado ao protocolo de qual padrão do Baço?', ['Deficiência do Sangue.', 'Umidade-Frio.', 'Afundamento do Qi.', 'Baço não Controlando o Sangue.'], 2, 'medium'],
  // Q20: enunciado ausente na importação; inferido (gabarito B)
  ['Qual fórmula clássica é indicada para tonificar o Qi do Baço e levantar o Yang?', ['Li Zhong Tang.', 'Bu Zhong Yi Qi Tang.', 'Liu Jun Zi Tang.', 'Si Ni Tang.'], 1, 'medium'],
  ['Qual característica da língua é típica da Umidade-Calor Invadindo o Baço?', ['Língua pálida e úmida.', 'Língua púrpura.', 'Sem revestimento no centro.', 'Língua vermelha com revestimento amarelo e pegajoso.'], 3, 'medium'],
  ['O desejo constante de beliscar doces é uma manifestação comum de:', ['Deficiência do Qi do Baço.', 'Excesso de Fogo no Fígado.', 'Deficiência do Yin do Estômago.', 'Frio no Intestino Grosso.'], 0, 'medium'],
  ['Qual o princípio de tratamento para Frio Invadindo o Estômago?', ['Clarear o calor e nutrir fluidos.', 'Expelir o Frio, aquecer o Estômago e estimular a descida do Qi.', 'Tonificar o Yin do Baço.', 'Drenar o Fogo e mover o Sangue.'], 1, 'medium'],
  ['O ponto BP10 (Xuehai) é utilizado em protocolos para tratar:', ['Apenas a falta de apetite.', 'Frio nos membros.', 'Sangramentos ou estase de sangue.', 'Deficiência de Yin.'], 2, 'medium'],
  ['Qual é o princípio de tratamento da Retenção de Alimentos no Estômago?', ['Nutrir o Yin do Estômago.', 'Aquecer o Yang do Baço.', 'Revigorar o Sangue.', 'Resolver a retenção de alimentos e estimular a descida do Qi do Estômago.'], 3, 'medium'],
  ['Sobre a erva Ren Shen (Ginseng), qual sua ação específica descrita na apostila?', ['Apenas resolve umidade e fleuma.', 'Tonifica o Baço e o Pulmão, restabelece o Qi primário e diminui o açúcar no sangue.', 'Inibe a secreção de ácidos gástricos e previne câncer.', 'É contraindicada para qualquer tipo de diabetes.'], 1, 'medium'],
  ['No diagnóstico diferencial, o pulso Deslizante-Lento é característico de:', ['Umidade-Frio Invadindo o Baço.', 'Umidade-Calor no Baço.', 'Estase de Sangue no Estômago.', 'Deficiência do Qi do Estômago.'], 0, 'medium'],
  ['Qual a função terapêutica do ponto extra Weiguanxiashu no contexto da Diabetes?', ['Tratar apenas dores lombares.', 'Reduzir a transpiração noturna.', 'Limpar o calor e gerar fluidos corporais.', 'Aumentar a energia vital geral.'], 2, 'medium'],
  ['Qual sintoma é característico da Rebelião do Qi do Estômago para Cima?', ['Edema generalizado.', 'Sangramento uterino excessivo.', 'Dor lombar e joelhos fracos.', 'Náusea, eructação, vômito e soluço.'], 3, 'medium'],
  ['Qual órgão está relacionado à sede excessiva na Diabetes Mellitus segundo a MTC?', ['Fígado.', 'Pulmão.', 'Rim.', 'Baço.'], 1, 'hard'],
  ['Na Deficiência do Sangue do Baço, quais são os sintomas fundamentais que fecham o diagnóstico?', ['Cansaço, ligeira distensão abdominal, menstruações escassas e língua pálida.', 'Sede, fome e urina abundante.', 'Prolapsos, tenesmo e pulso fraco.', 'Dor em queimação e fezes secas.'], 0, 'hard'],
  ['Qual é um sintoma clássico do padrão Calor Retido no Estômago e Baço na Diabetes Mellitus?', ['Aversão ao frio e impotência.', 'Falta total de apetite.', 'Fome constante, apetite excessivo e constipação.', 'Micção noturna abundante.'], 2, 'hard'],
  ['O padrão Yin e Yang do Rim Deficiente apresenta como sinais:', ['Fome constante e emagrecimento rápido.', 'Micção frequente, aversão ao frio e língua com marcas de dente.', 'Sede intensa e tosse seca.', 'Sangramento gengival e hálito fétido.'], 1, 'hard'],
  ['Qual ponto é indicado no tratamento da Diabetes por lesão do Yin por Secura no Estômago para limpar o calor do Estômago?', ['R-3.', 'VC-4.', 'B-23.', 'E-44 (Neiting).'], 3, 'hard'],
  ['A fórmula Bu Zhong Yi Qi Tang contém Huang Qi, que possui a função de:', ['Aumentar o Qi do Baço e Estômago, fortalecer a imunidade e remover edema.', 'Esfriar o sangue e parar hemorragias.', 'Nutrir o Yin do Fígado e melhorar a visão.', 'Promover a descida do Qi do Pulmão.'], 0, 'hard'],
  ['Um paciente apresenta dor epigástrica que melhora após comer e com pressão, membros frios e cansaço. Qual o diagnóstico e o pulso provável?', ['Estagnação do Qi do Estômago; Pulso em Corda.', 'Retenção de Alimentos; Pulso Cheio-Deslizante.', 'Estômago Deficiente e Frio; Pulso Profundo-Fraco-Lento.', 'Fogo do Estômago; Pulso Rápido e Transbordante.'], 2, 'hard'],
  ['Qual destes padrões digestórios NÃO apresenta alterações importantes na língua, exceto em casos mais graves?', ['Deficiência do Yin do Estômago.', 'Estagnação do Qi do Estômago.', 'Umidade-Calor no Estômago.', 'Estase de Sangue no Estômago.'], 1, 'hard'],
  ['Qual é a principal característica do padrão Yin e Yang do Rim Deficiente na Diabetes Mellitus?', ['Tosse seca e sede intensa.', 'Fome excessiva e sangramento gengival.', 'Dor epigástrica em queimação e hálito fétido.', 'Micção frequente, aversão ao frio, dor lombar e fraqueza dos joelhos.'], 3, 'hard'],
  ['Qual é a função do ponto B43 no tratamento da Diabetes (padrão de deficiência de Yin e Qi do Pulmão)?', ['Nutrir o sangue e o Yin, tonificar deficiências e esfriar calor.', 'Eliminar o frio do Triplo Aquecedor.', 'Estimular apenas a descida do Qi do Estômago.', 'Tratar a constipação crônica.'], 0, 'hard'],
  ['A ânsia de vômitos (sem vômito efetivo) é frequentemente associada a qual padrão energético?', ['Deficiência de Qi do Pulmão.', 'Umidade-Frio no Intestino.', 'Fogo do Fígado Invadindo o Estômago.', 'Estagnação de Alimentos no Baço.'], 2, 'hard'],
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
-- PROVA (banco de questões): EAD - Acupuntura aplicada a Gastroenterologia
-- Disciplina: ${DISCIPLINA}
-- Curso: ${CURSO}
-- Tabela: exam_questions (Gestão → Provas → Banco de Questões)
-- =============================================================================
-- Como rodar:
--   1) Execute no SQL Editor do Supabase.
--   2) correct_answer: índice 0-based (A=0, B=1, C=2, D=3).
--   3) Reexecução: remove as questões desta prova (por enunciado) e reinsere.
--   4) Depois crie a prova por turma em Gestão → Provas.
-- NOTA: Questões 9 e 20 foram inferidas (enunciados ausentes na importação).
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
WHERE d.name ILIKE '%Gastroenterologia%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-gastroenterologia-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
