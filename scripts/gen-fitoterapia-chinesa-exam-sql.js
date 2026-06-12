/**
 * Gera supabase-exam-questions-fitoterapia-chinesa-ead.sql
 * Uso: node scripts/gen-fitoterapia-chinesa-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = 'EAD - Fitoterapia chinesa';
const CURSO = 'Acupuntura na Medicina Tradicional Chinesa';

const questions = [
  ['De acordo com os textos clássicos da Medicina Chinesa, os distúrbios de natureza fria devem ser tratados de que forma?', ['Devem ser resfriados.', 'Devem ser neutralizados com substâncias amargas.', 'Devem ser aquecidos.', 'Devem ser tratados exclusivamente com acupuntura.'], 2, 'easy'],
  ['Qual dos sabores possui a propriedade de dispersar e promover a circulação do Qi e do Xue?', ['Picante (Xin).', 'Azedo (Suan).', 'Salgado (Xian).', 'Doce (Gan).'], 0, 'easy'],
  ['Na Medicina Tradicional Chinesa, o sabor Salgado está associado principalmente a qual órgão?', ['Fígado.', 'Coração.', 'Baço.', 'Rim.'], 3, 'easy'],
  ['As ervas classificadas como Quentes (Rè) são indicadas principalmente para:', ['Febre alta e sede intensa.', 'Doenças e síndromes de frio intenso.', 'Inflamações agudas.', 'Quadros de calor excessivo.'], 1, 'easy'],
  ['Qual parte da planta simboliza energeticamente o Rim e a Essência (Jing), sendo frequentemente utilizada para tonificação?', ['Raiz.', 'Flor.', 'Folha.', 'Casca.'], 0, 'easy'],
  ['Segundo a Portaria GM nº 2.982/2009, quantos fitoterápicos foram aprovados para financiamento na atenção básica do SUS?', ['5 fitoterápicos.', '12 fitoterápicos.', '8 fitoterápicos.', '47 fitoterápicos.'], 2, 'easy'],
  ['Qual erva é conhecida como o mais importante tônico de Qi e popularmente chamada de Ginseng?', ['Huang Qi.', 'Dang Shen.', 'Ren Shen.', 'Bai Zhu.'], 2, 'easy'],
  ['O sabor Doce (Gan) possui como principal função terapêutica:', ['Eliminar calor intenso.', 'Promover sudorese.', 'Amolecer massas endurecidas.', 'Nutrir, tonificar e harmonizar fórmulas.'], 3, 'easy'],
  ['Qual é o nome em pinyin da hortelã utilizada na Fitoterapia Chinesa?', ['Gui Zhi.', 'Bo He.', 'Ju Hua.', 'Ma Huang.'], 1, 'easy'],
  ['As ervas de natureza Fria (Hán) são contraindicadas principalmente em:', ['Febre alta.', 'Olhos vermelhos e irritados.', 'Padrões de frio e deficiência de Yang.', 'Calor excessivo.'], 2, 'easy'],
  ['Na composição das fórmulas chinesas, qual grupo de ervas potencializa a ação da erva Imperador?', ['Assistentes.', 'Ministeriais (Ministros).', 'Auxiliares.', 'Emissárias.'], 1, 'easy'],
  ['A principal diferença entre infusão e decocção é que:', ['A infusão é utilizada apenas para raízes.', 'A decocção é feita apenas com álcool.', 'A decocção utiliza fervura prolongada para partes mais duras da planta.', 'A infusão deve ser fervida por mais tempo que a decocção.'], 2, 'easy'],
  ['Sobre a erva Ma Huang (Herba Ephedrae), é correto afirmar que:', ['Nutre o Yin dos Rins.', 'Tonifica o sangue do Fígado.', 'Libera o exterior, dispersa vento-frio, promove sudorese e auxilia na abertura dos poros.', 'Trata principalmente deficiência de Yang do Rim.'], 2, 'easy'],
  ['A casca do caule de uma planta está simbolicamente relacionada a qual órgão?', ['Rim.', 'Pulmão.', 'Fígado.', 'Estômago.'], 2, 'easy'],
  ['As sementes são consideradas importantes na Fitoterapia Chinesa porque:', ['Eliminam calor do Coração.', 'Tonificam os Rins e a Essência (Jing).', 'Dispersam vento exterior.', 'Drenam umidade do Baço.'], 1, 'easy'],
  ['Uma das vantagens do Extrato Seco (Pian) é:', ['Necessitar de doses maiores.', 'Possuir menor concentração de princípios ativos.', 'Exigir preparo prolongado pelo paciente.', 'Apresentar melhor preservação dos princípios ativos e ausência de fibras insolúveis.'], 3, 'easy'],
  ['O direcionamento energético Ascendente das ervas é utilizado principalmente para tratar alterações localizadas:', ['Nas partes superiores do corpo.', 'Nos membros inferiores.', 'Nos intestinos.', 'Exclusivamente nos Rins.'], 0, 'easy'],
  ['Qual erva é conhecida como Ramo da Canela e harmoniza Ying Qi e Wei Qi?', ['Chai Hu.', 'Gui Zhi.', 'Bo He.', 'Ma Huang.'], 1, 'easy'],
  ['O sabor Amargo (Ku) possui, entre suas principais ações:', ['Nutrir o Qi do Baço.', 'Hidratar os intestinos.', 'Limpar calor e direcionar o Qi rebelde para baixo.', 'Promover sudorese.'], 2, 'easy'],
  ['O chamado "sabor sutil" de uma substância refere-se:', ['Ao sabor predominante da fórmula.', 'Ao sabor associado à toxicidade.', 'Ao primeiro sabor percebido na boca.', 'À característica que complementa a ação principal da substância.'], 3, 'easy'],
  ['Qual erva deve ser utilizada com cautela em pacientes com ascensão do Yang do Fígado e pode consumir o Qi quando usada em excesso?', ['Ren Shen', 'Bo He', 'Gan Cao', 'Shu Di Huang'], 1, 'medium'],
  ['A erva Ju Hua (Flor do Crisântemo) é especialmente conhecida por beneficiar:', ['A audição e os Rins', 'O olfato e os Pulmões', 'A visão e o Fígado', 'O Baço e a digestão'], 2, 'medium'],
  ['Na Fitoterapia Chinesa, substâncias minerais como Ci Shi são utilizadas principalmente para:', ['Ancorar a ascensão do Yang, acalmar a mente e auxiliar em alterações emocionais', 'Tonificar o Qi do Baço', 'Eliminar vento-calor da superfície', 'Promover sudorese'], 0, 'medium'],
  ['O programa Farmácia Viva, instituído pelo SUS, compreende:', ['Apenas a comercialização de fitoterápicos industrializados', 'O uso exclusivo de plantas medicinais importadas', 'Somente a distribuição de ervas secas', 'O cultivo, coleta, processamento e dispensação de preparações fitoterápicas'], 3, 'medium'],
  ['Qual erva tonifica o Qi do Baço e auxilia na drenagem da Umidade?', ['Ren Shen', 'Bai Zhu', 'Shu Di Huang', 'Dan Shen'], 1, 'medium'],
  ['Qual substância presente na Ma Huang é responsável por efeitos como taquicardia e insônia quando utilizada inadequadamente?', ['Mentol', 'Ácido ascórbico', 'Efedrina', 'Taninos'], 2, 'medium'],
  ['A erva Gui Zhi é contraindicada principalmente em casos de:', ['Invasão de vento-frio', 'Dor cervical por frio', 'Estagnação de Qi do Fígado', 'Calor por deficiência de Yin ou calor no sangue'], 3, 'medium'],
  ['Qual é a principal diferença funcional entre a parte aérea da Ma Huang e sua raiz?', ['A parte aérea promove sudorese, enquanto a raiz ajuda a interromper a sudorese excessiva', 'A raiz tonifica o sangue e a parte aérea tonifica o Yin', 'Ambas possuem exatamente as mesmas funções', 'A raiz é exclusivamente diurética'], 0, 'medium'],
  ['Qual a proporção de concentração normalmente utilizada na produção do Extrato Seco (Pian)?', ['1:1', '5:1', '10:1', '20:1'], 1, 'medium'],
  ['Uma das principais ações da erva Huang Qi (Astragali Radix) é:', ['Nutrir o Yin do Rim e eliminar calor vazio', 'Promover circulação de sangue e remover estase', 'Suplementar o Qi, elevar o Yang, fortalecer o Wei Qi e auxiliar na eliminação de edema', 'Dispersar vento-calor da superfície'], 2, 'medium'],
  ['Qual erva é conhecida como a "lenha da fogueira", por fortalecer profundamente a energia dos Rins?', ['Gou Qi Zi', 'Sang Shen', 'Mu Dan Pi', 'Tu Si Zi'], 3, 'medium'],
  ['O Ren Shen Vermelho diferencia-se do Ren Shen Branco porque:', ['Passa por processamento com vapor, tornando-se mais potente para tonificar Qi e Yang', 'É uma raiz crua de ação mais suave', 'Possui natureza fria', 'Não apresenta diferença terapêutica'], 0, 'medium'],
  ['Qual é o tropismo principal da erva Dan Shen?', ['Pulmão, Baço e Estômago', 'Coração, Pericárdio e Fígado', 'Rim e Vesícula Biliar', 'Intestino Grosso e Intestino Delgado'], 1, 'medium'],
  ['Uma das principais ações terapêuticas da Mu Dan Pi é:', ['Tonificar Yang do Rim', 'Tratar tosse por frio', 'Revigorar a circulação do sangue e tratar estase de Xue', 'Nutrir Yin do Pulmão'], 2, 'medium'],
  ['O Bie Jia (casco de tartaruga) é tradicionalmente utilizado para:', ['Tratar invasões de vento-frio', 'Tonificar a Essência (Jing) e fortalecer os Rins', 'Promover purgação intestinal', 'Aquecer o Yang do Baço'], 1, 'hard'],
  ['A erva Ze Xie (Alismatis Rhizoma) é indicada principalmente para:', ['Tonificar Qi do Pulmão', 'Nutrir sangue do Fígado', 'Tratar constipação intestinal', 'Promover diurese e drenar Umidade-Calor'], 3, 'hard'],
  ['Qual erva exige cautela especial durante a gestação por sua ação de mover o sangue e tratar estase de Xue?', ['Gan Cao', 'Ren Shen', 'Mu Dan Pi', 'Bai Zhu'], 2, 'hard'],
  ['A erva Dang Shen é frequentemente utilizada como substituta de qual outra erva?', ['Ren Shen', 'Huang Qi', 'Gan Cao', 'Bai Zhu'], 0, 'hard'],
  ['O direcionamento descendente das ervas é utilizado principalmente para:', ['Promover a ascensão do Yang', 'Favorecer a descida do Qi e auxiliar em quadros como tosse, asma, refluxo e vômitos', 'Dispersar vento-frio da superfície', 'Tonificar exclusivamente o Baço'], 1, 'hard'],
  ['Qual erva é considerada excelente tônico do sangue do Fígado, auxilia os Rins e beneficia a visão?', ['Ze Xie', 'Ma Huang', 'Bo He', 'Gou Qi Zi'], 3, 'hard'],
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
-- PROVA (banco de questões): EAD - Fitoterapia chinesa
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
WHERE d.name ILIKE '%Fitoterapia%chinesa%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-fitoterapia-chinesa-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
