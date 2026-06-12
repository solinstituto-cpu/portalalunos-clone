/**
 * Gera supabase-exam-questions-oncologia-ead.sql
 * Uso: node scripts/gen-oncologia-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = 'EAD - Acupuntura aplicada a Oncologia';
const CURSO = 'Acupuntura na Medicina Tradicional Chinesa';

const questions = [
  ['Na Medicina Tradicional Chinesa (MTC), o termo "Zhong Liu" refere-se especificamente a:', ['Leucemias generalizadas.', 'Concrescências endurecidas no organismo (tumores).', 'Apenas cânceres de pele.', 'Estagnação de Qi sem massa física.'], 1, 'easy'],
  ['Qual é o elemento diferencial mais significativo no diagnóstico de tumor maligno pelos "8 Princípios"?', ['Frio.', 'Calor.', 'Umidade.', 'Exterioridade.'], 1, 'easy'],
  ['Segundo a MTC, qual órgão é o mais afetado no estado canceroso e responsável pela fabricação do Sangue (Xue)?', ['Fígado.', 'Rins.', 'Pulmão.', 'Coração.'], 3, 'easy'],
  ['A terminologia "Tan Re Huo Feng" descreve a etiologia do tumor maligno. O que significa "Tan"?', ['Vento.', 'Calor Tóxico.', 'Fleuma (Acúmulo).', 'Fogo.'], 2, 'easy'],
  ['Qual órgão armazena o Jing Qi e é responsável por nutrir os ossos?', ['Rim.', 'Baço.', 'Coração.', 'Fígado.'], 0, 'easy'],
  ['A emoção da tristeza e a melancolia enfraquecem diretamente qual órgão?', ['Fígado.', 'Pulmão.', 'Estômago.', 'Bexiga.'], 1, 'easy'],
  ['Qual ponto de acupuntura é comumente indicado para acalmar a mente (Shen)?', ['E-36.', 'C-7.', 'IG-4.', 'BP-6.'], 1, 'easy'],
  ['Qual erva é citada como anti-cancerígena, especialmente para cânceres gástricos e de esôfago?', ['Baihuasheshecao.', 'Menta.', 'Gergelim Preto.', 'Casca de Canela.'], 0, 'easy'],
  ['De acordo com a Psiconeuroimunologia (PNI) na MTC, a raiva prejudica quais órgãos?', ['Rins e Bexiga.', 'Pulmão e Intestino Grosso.', 'Baço e Estômago.', 'Fígado e Coração.'], 3, 'easy'],
  ['O termo "Zheng Qi" refere-se a:', ['Qi Perverso.', 'Qi Correto ou Verdadeiro, responsável pela resistência e manutenção do equilíbrio do organismo.', 'Qi dos Alimentos.', 'Qi Ancestral apenas.'], 1, 'easy'],
  ['Na tríade etiológica, o Vento (Feng) corresponde a qual processo na terminologia ocidental?', ['Metástase (Deslocamento).', 'Neoformação.', 'Hiperplasia.', 'Inflamação.'], 0, 'easy'],
  ['A "Hiperatividade" na MTC está ligada a qual característica patológica?', ['Natureza Yin e benignidade.', 'Natureza Yang e condições malignas (Ai Zheng).', 'Deficiência de Sangue.', 'Frio Interior.'], 1, 'easy'],
  ['Segundo a MTC, quais órgãos estão mais diretamente envolvidos nos processos leucêmicos?', ['Rins e Pulmão.', 'Coração e Fígado.', 'Estômago e Intestino.', 'Vesícula Biliar e Triplo Aquecedor.'], 1, 'easy'],
  ['O câncer de garganta é atribuído à depressão dos órgãos Zang, sendo os principais responsáveis:', ['Coração e Rins.', 'Fígado e Vesícula Biliar.', 'Estômago e Intestino Delgado.', 'Baço e Pulmão.'], 1, 'easy'],
  ['Qual destes grupos de pontos é indicado especificamente para tratar o agente patógeno "Vento"?', ['IG-4, E-36 e VC-12.', 'B-12, VB-20 e VB-31.', 'C-7, CS-6 e VC-17.', 'BP-10, B-17 e F-13.'], 1, 'medium'],
  ['A erva Ezhu (Zedoária) possui função antitumoral e é indicada especificamente para:', ['Câncer de pele e olhos.', 'Apenas problemas digestivos leves.', 'Câncer do colo do útero, ovário e leucemia.', 'Queda de cabelo.'], 2, 'medium'],
  ['O Zhi (Força de Vontade) é uma função psíquica regulada por qual órgão?', ['Coração.', 'Fígado.', 'Rim.', 'Baço.'], 2, 'medium'],
  ['O enfisema pulmonar é classificado como:', ['Uma doença de excesso de calor.', 'Um desequilíbrio exclusivo do Rim.', 'Uma patologia de natureza puramente externa.', 'Uma pré-doença cancerígena.'], 3, 'medium'],
  ['Na fitoterapia, qual sabor tem a ação farmacológica de amolecer massas e atua no Rim?', ['Doce.', 'Amargo.', 'Salgado.', 'Azedo.'], 2, 'medium'],
  ['O fator etiológico Xie Zhong refere-se a:', ['Alimentação desregrada.', 'Alteração do meio ambiente.', 'Ambiente propício ou predisposição genética.', 'Perturbações emocionais.'], 2, 'medium'],
  ['Para tonificar o Sangue (Xue) em pacientes oncológicos, quais pontos são sugeridos?', ['IG-11 e VG-16.', 'F-3 e F-2.', 'E-40 e BP-3.', 'BP-10, B-17 e F-13.'], 3, 'medium'],
  ['A erva Dan Shen (Raiz de Sálvia) atua prioritariamente:', ['Aquecendo o Jiao Inferior.', 'Revigorando a circulação sanguínea e esfriando o Sangue.', 'Tonificando o Qi do Pulmão.', 'Eliminando Vento Externo.'], 1, 'medium'],
  ['Qual a função da erva Yiyiren no contexto oncológico?', ['Aumentar a febre para expelir toxinas.', 'Eliminar Umidade, tonificar o Baço e reduzir o crescimento de câncer.', 'Atuar apenas como analgésico.', 'Tonificar o Yang dos Rins.'], 1, 'medium'],
  ['O estresse é classificado como um:', ['Yang Maléfico.', 'Yin Maléfico.', 'Qi Neutro.', 'Fator puramente congênito.'], 0, 'medium'],
  ['A Alma Corpórea corresponde a qual classe psíquica?', ['Shen.', 'Yi.', 'Hun.', 'Po.'], 3, 'medium'],
  ['Dentro dos 8 Princípios, o tumor maligno é categorizado como uma condição de:', ['Yang, Exterior, Frio e Plenitude.', 'Yin, Interior, Calor e Vazio.', 'Yin, Exterior, Frio e Vazio.', 'Yang, Interior, Calor e Plenitude.'], 1, 'medium'],
  ['Segundo a Psiconeuroimunologia aplicada à MTC, a tristeza persistente pode favorecer processos degenerativos e leucemias porque:', ['Afeta o Fígado e gera Vento Interno.', 'Enfraquece os Pulmões, desarmoniza o Intestino Grosso, reduz a eficiência imunológica e compromete a circulação do Sangue.', 'Provoca excesso de Umidade e Fleuma apenas.', 'Tonifica excessivamente os Rins.'], 1, 'medium'],
  ['Qual erva deve ser usada com cautela por ser de natureza seca e fria?', ['Ginseng.', 'Ku Shen.', 'Tâmara Chinesa.', 'Menta.'], 1, 'medium'],
  ['O transbordamento de Água dos Rins e o Excesso de Fogo do Coração podem resultar em:', ['Melhora da imunidade.', 'Edemas e, em processos longos, leucemia.', 'Apenas cansaço físico.', 'Hipertensão súbita sem gravidade.'], 1, 'hard'],
  ['Na fitoterapia, o que simbolizam as sementes (ex.: Gergelim Preto)?', ['Energia defensiva e Pulmão.', 'Ascensão do Qi do Fígado.', 'Energia ancestral e tonificação dos Rins.', 'Limpeza de Calor do Coração.'], 2, 'hard'],
  ['Qual característica do Fígado (Gan) o torna especialmente importante na oncologia?', ['É um dos maiores disseminadores de câncer e o mais rápido a evoluir metástases.', 'É o órgão mais lento para evoluir doenças.', 'Não possui relação com o Sangue.', 'Atua apenas em doenças dos pés.'], 0, 'hard'],
  ['A erva Zhu Ling é descrita como sendo mais potente que a Fu Ling para:', ['Acalmar a mente.', 'Tratar Umidade e Calor no Jiao Inferior, promovendo diurese.', 'Tonificar o Qi Original.', 'Aquecer o Estômago.'], 1, 'hard'],
  ['O conceito de Ikeru significa:', ['O desânimo existencial.', 'A aceitação passiva da doença.', 'O isolamento social.', 'Viver plenamente com otimismo e significado.'], 3, 'hard'],
  ['Qual erva extingue Vento Interno, desbloqueia os Jing Luo e desfaz nódulos?', ['Qing Dai.', 'Quan Xie.', 'Shen Gu.', 'Niu Bang Zi.'], 1, 'hard'],
  ['A depressão endógena é considerada um Yin Maléfico porque:', ['Fortalece o sistema imunológico.', 'Atua exclusivamente sobre o sistema digestório.', 'Desorganiza a relação mente-corpo-imunidade, favorecendo a instalação de processos neoplásicos.', 'Produz melhora espontânea do estado energético.'], 2, 'hard'],
  ['Quais pontos de acupuntura são tradicionalmente indicados para o tratamento de Calor Tóxico?', ['B-12 e VB-20.', 'IG-4, IG-11, VG-16, BP-6, VG-4 e R-3.', 'C-7 e CS-6.', 'E-36 e VC-12.'], 1, 'hard'],
  ['O câncer de ovário e trompas está relacionado ao Qi de qual órgão?', ['Fígado.', 'Rins.', 'Baço.', 'Coração.'], 0, 'hard'],
  ['Por que a retenção de emoções é considerada pior do que sua manifestação externa?', ['Porque não afeta os órgãos.', 'Porque as emoções implodem no organismo, agravando a patologia.', 'Porque a MTC prefere o silêncio emocional.', 'Porque as emoções retidas transformam-se em energia vital.'], 1, 'hard'],
  ['O sabor Azedo na fitoterapia possui qual função principal?', ['Dispersar e ativar o Qi.', 'Limpar o Calor.', 'Estabilizar e adstringir.', 'Amolecer massas.'], 2, 'hard'],
  ['Qual erva clareia o Fogo do Pulmão, umedece a secura e inibe o crescimento de tumores?', ['Ezhu.', 'Niu Bang Zi.', 'Qing Dai.', 'Tianhuafen (Snake Gourd).'], 3, 'hard'],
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
-- PROVA (banco de questões): EAD - Acupuntura aplicada a Oncologia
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
WHERE d.name ILIKE '%Oncologia%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-oncologia-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
