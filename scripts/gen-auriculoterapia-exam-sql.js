/**
 * Gera supabase-exam-questions-auriculoterapia-chinesa.sql
 * Uso: node scripts/gen-auriculoterapia-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = 'Auriculoterapia chinesa';
const CURSO = 'Acupuntura na Medicina Tradicional Chinesa';

// [enunciado, opções, índice correto 0-based, dificuldade]
const questions = [
  ['Qual conceito da MTC representa a "Estrutura", o "Interior" e o "Descanso"?', ['Yang', 'Yin', 'Qi', 'Shen'], 1, 'easy'],
  ['Quem foi o criador do "Triângulo Cibernético" na auriculoterapia brasileira?', ['Huang Li Chun', 'Akabane', 'Ernesto Garcia', 'Prof. Marcelo Pereira de Souza'], 3, 'easy'],
  ['Qual a estação do ano relacionada ao Elemento Água?', ['Primavera', 'Inverno', 'Verão', 'Outono'], 1, 'easy'],
  ['O pavilhão auricular é constituído primordialmente por qual tipo de tecido?', ['Tecido muscular estriado', 'Tecido fibrocartilaginoso', 'Tecido epitelial apenas', 'Tecido puramente ósseo'], 1, 'easy'],
  ['Na classificação das substâncias vitais, como é chamado o "Sangue" na MTC?', ['Jing', 'Jin Ye', 'Xue', 'Qi'], 2, 'easy'],
  ['Qual o órgão dos sentidos relacionado ao Elemento Madeira?', ['Olhos', 'Língua', 'Boca', 'Nariz'], 0, 'easy'],
  ['Qual destes itens NÃO faz parte do kit básico de auriculoterapia?', ['Apalpador', 'Sementes de vacaria', 'Agulhas de crochê', 'Pinça'], 2, 'easy'],
  ['A cor vermelha está associada a qual dos Cinco Movimentos?', ['Terra', 'Fogo', 'Madeira', 'Metal'], 1, 'easy'],
  ['Qual a principal função da Bexiga segundo a MTC?', ['Estocar a bile', 'Separar o puro do impuro dos alimentos', 'Receber, armazenar e transformar os Líquidos Corporais', 'Aquecer o corpo'], 2, 'easy'],
  ['A "Essência" (Jing) fica albergada em qual órgão?', ['Coração', 'Pulmão', 'Rim', 'Fígado'], 2, 'easy'],
  ['Qual o sabor associado ao Elemento Terra?', ['Azedo', 'Amargo', 'Salgado', 'Doce'], 3, 'easy'],
  ['O ponto "Shenmen" localiza-se em qual região anatômica da orelha?', ['Lóbulo', 'Trago', 'Fossa Triangular', 'Concha Cimba'], 2, 'easy'],
  ['Quantas sessões de tratamento geralmente constituem um ciclo na auriculoterapia?', ['10 sessões', '5 sessões', '3 sessões', '12 sessões'], 1, 'easy'],
  ['Qual a emoção predominante no Elemento Metal?', ['Medo', 'Alegria', 'Tristeza', 'Fúria'], 2, 'easy'],
  ['Qual das alternativas apresenta uma característica típica de um padrão Yin?', ['Face vermelha e sede intensa', 'Urina escura e escassa', 'Insônia e agitação', 'Face pálida, fala pouco e urina abundante e clara'], 3, 'easy'],
  ['Qual víscera (Fu) controla a coragem e as decisões?', ['Triplo Aquecedor', 'Vesícula Biliar', 'Estômago', 'Intestino Delgado'], 1, 'easy'],
  ['O ponto do Coração localiza-se em qual área?', ['Ápice da orelha', 'Raiz do hélix', 'Incisura intertrágica', 'Centro da concha cava'], 3, 'easy'],
  ['Qual o tempo médio de permanência recomendado para agulhas sistêmicas no pavilhão auricular?', ['60 minutos', '10 minutos', '20 minutos', '5 minutos'], 2, 'easy'],
  ['O ponto "Ápice da Orelha" é frequentemente utilizado para qual técnica?', ['Cromoterapia apenas', 'Sangria', 'Moxabustão', 'Massagem circular'], 1, 'easy'],
  ['Qual o clima relacionado ao Elemento Madeira?', ['Vento', 'Calor', 'Umidade', 'Secura'], 0, 'easy'],
  ['Em relação à classificação individual, um paciente com "face pálida, fala pouco e baixo e urina abundante e clara" é classificado como:', ['Yang', 'Yin', 'Neutro', 'Agudo'], 1, 'medium'],
  ['Manchas brancas verificadas na inspeção auricular sugerem:', ['Disfunções agudas e dor', 'Disfunções crônicas ou deficiências', 'Tumores de mau prognóstico', 'Estagnação de sangue'], 1, 'medium'],
  ['O Elemento Metal é a "mãe" de qual elemento no ciclo de geração?', ['Madeira', 'Terra', 'Fogo', 'Água'], 3, 'medium'],
  ['Qual a função do ponto localizado na "Incisura Intertrágica"?', ['Atuar na audição', 'Regular o sistema Endócrino', 'Tratar dores na coluna', 'Tratar o sistema respiratório'], 1, 'medium'],
  ['O que indica a presença de "Vasos Azulados" na orelha?', ['Processos inflamatórios infecciosos', 'Disfunções crônicas antigas ou estagnações', 'Dor aguda recente', 'Excesso de energia Yang'], 1, 'medium'],
  ['Quais pontos compõem o Triângulo Cibernético, na ordem correta de aplicação?', ['Shenmen, Fígado e Coração', 'Shenmen, Rim e Simpático', 'Simpático, Adrenal e Fome', 'Rim, Pulmão e Subcórtex'], 1, 'medium'],
  ['Qual região auricular corresponde à coluna vertebral (vértebras)?', ['Hélix', 'Anti-hélix', 'Fossa escafoide', 'Concha cimba'], 1, 'medium'],
  ['O ponto do Fígado e da Vesícula Biliar localizam-se especificamente:', ['No lóbulo, linha média', 'No trago, região interna', 'Na orelha direita, na concha cimba, parede do anti-hélix', 'Na concha cava'], 2, 'medium'],
  ['Na escala de valores por graus de dor na palpação, o "Grau II" é definido quando o paciente:', ['Não apresenta nenhuma reação', 'Refere dor, pisca ou franze as sobrancelhas', 'Apenas refere dor no ponto', 'Geme ou esquiva o pavilhão'], 1, 'medium'],
  ['Qual a função do Triplo Aquecedor (Sanjiao)?', ['Produzir a bile', 'Controlar os tendões', 'Distribuição e metabolismo dos Jin Ye e aquecimento do corpo', 'Comandar a pele e os pelos'], 2, 'medium'],
  ['Onde se localiza o ponto do Estômago?', ['Acima da raiz inferior do anti-hélix', 'No final da raiz do hélix', 'Na fossa triangular', 'No centro da concha cava'], 1, 'medium'],
  ['Para tratar "Zumbido", quais pontos são indicados além do Rim?', ['Útero e Pelve', 'Ouvido interno, Ouvido externo e Sulco do tinido', 'Maxilar e Dente', 'Fome e Sede'], 1, 'medium'],
  ['A técnica de Moxabustão na orelha é indicada para:', ['Casos de hipertensão severa', 'Tratar manchas avermelhadas agudas', 'Tirar o frio e aquecer os canais em síndromes de deficiência', 'Tirar calor e sedar o Yang'], 2, 'medium'],
  ['Qual o diagnóstico provável ao encontrar "Escamações" em um ponto específico?', ['Doença curada com sequela', 'Sobrecarga circulatória', 'Tumor eminente', 'Ponto patológico'], 3, 'medium'],
  ['O ponto da "Fome" localiza-se no trago, entre:', ['Coração e Pulmão', 'Nariz externo e Suprarrenal (Adrenal)', 'Faringe e Esôfago', 'Ápice do trago e Sede'], 1, 'medium'],
  ['O ponto do Baço localiza-se em qual região do pavilhão auricular?', ['No lóbulo auricular', 'No trago', 'Na orelha esquerda, na concha cava, na parede do anti-hélix', 'Na concha cimba da orelha direita'], 2, 'medium'],
  ['Qual estrutura anatômica divide a orelha em Concha Cimba e Concha Cava?', ['Trago', 'Raiz do Hélix', 'Anti-hélix', 'Hélix'], 2, 'medium'],
  ['O que o auriculoterapeuta deve evitar fazer durante a anamnese?', ['Anotar a queixa principal', 'Questionar sobre o sono', 'Perguntar sobre hábitos alimentares', 'Interrupções desnecessárias e reações que inibam o paciente'], 3, 'medium'],
  ['O ponto "Hipotensor" localiza-se na:', ['Fossa triangular, próximo à cruz superior do anti-hélix', 'Raiz do hélix', 'Parede interna do antitrago', 'Parte inferior do lóbulo'], 0, 'medium'],
  ['No diagnóstico por inspeção, manchas amarronzadas indicam:', ['Falta de higiene apenas', 'Excesso de energia vital', 'Disfunções crônicas, curadas com sequelas ou estagnações', 'Doenças agudas'], 2, 'medium'],
  ['Qual das alternativas corresponde a uma das funções do Rim segundo a Medicina Tradicional Chinesa?', ['Controlar exclusivamente a digestão dos alimentos', 'Armazenar o Sangue e controlar os tendões', 'Armazenar a Essência (Jing) e governar a Água', 'Controlar a pele e os pelos'], 2, 'hard'],
  ['Para o tratamento de "Dismenorreia" (cólica menstrual), qual a combinação recomendada?', ['Boca, Fome, Sede e Endócrino', 'Útero, Ovários, Endócrino, Hipófise, Shenmen, Fígado, Pelve, Simpático e Sanjiao', 'Estômago, Baço e Pulmão', 'Coração, Rim e Cérebro'], 1, 'hard'],
  ['A "Essência" (Jing) formada na concepção é chamada de:', ['Qi nutritivo', 'Shen do Fígado', 'Jin Ye puro', 'Aspecto ancestral/genético'], 3, 'hard'],
  ['No tratamento da "Asma", além do Pulmão, quais pontos são essenciais?', ['Brônquios, Traqueia, Simpático, Adrenal, Endócrino, Alergia e ponto da Asma', 'Estômago, Baço e Coração', 'Fígado, Rim e Olho', 'Maxilar, Dente e Língua'], 0, 'hard'],
  ['Qual grupo de pontos tem função "Hemostática" (parar sangramentos)?', ['Rim, Bexiga e Uretra', 'Adrenal, Hipófise, Diafragma, Baço e zona correspondente', 'Simpático, Coração e Fígado', 'Occipital, Temporal e Vértex'], 1, 'hard'],
  ['O ponto "Subcórtex" tem como uma de suas funções principais:', ['Tratar apenas problemas de pele', 'Substituir o ponto do Rim', 'Ativar a circulação e atuar como regulador/sedante', 'Aumentar a fome'], 2, 'hard'],
  ['Na inspeção auricular, a presença de telangiectasias sugere:', ['Dor, sobrecarga ou disfunções circulatórias', 'Doença já curada', 'Deficiência energética crônica', 'Ausência de alterações relevantes'], 0, 'hard'],
  ['Quais pontos são indicados para "Regular o Qi e eliminar a distensão abdominal"?', ['Ouvido interno e externo', 'Olho, Visão 1 e Visão 2', 'Área de distensão, Abdômen, Fígado, Baço, Estômago, TA, Pulmão, IG e Subcórtex', 'Coração, Rim e Tálamo'], 2, 'hard'],
  ['O ponto "Occipital" possui as seguintes funções:', ['Apenas tratar problemas nos olhos', 'Tratar cefaleia, vertigem, asma, prurido e ser sedante', 'Aumentar a pressão arterial', 'Estimular a lactação'], 1, 'hard'],
  ['Para um diagnóstico de "Diabetes", a apostila sugere quais pontos?', ['Útero, Pelve e Ovários', 'Pâncreas, Endócrino, Hipófise, Sanjiao, Subcórtex e Sede', 'Fígado, Rim e Fúria', 'Coração, Pulmão e Tristeza'], 1, 'hard'],
  ['Qual a recomendação correta sobre o descanso entre ciclos de tratamento?', ['Não há necessidade de descanso', 'Descanso de apenas 2 horas', 'Descanso de 1 mês obrigatório', 'Descanso de 1-2 dias ou 1-2 semanas, conforme a gravidade'], 3, 'hard'],
  ['A "Neurastenia" é caracterizada clinicamente por:', ['Sono leve, pesadelos e sonhos excessivos', 'Constipação e sede', 'Fome excessiva', 'Dor lombar aguda'], 0, 'hard'],
  ['O grupo de pontos para "Drenar o Nariz" inclui:', ['Fígado e Vesícula Biliar', 'Nariz interno, Pulmão e Ouvido externo', 'Baço e Coração', 'Olho e Visão 2'], 1, 'hard'],
  ['Qual a localização exata do ponto "Pâncreas"?', ['Trago, região superior', 'Lóbulo, linha inferior', 'Orelha esquerda, concha cimba, na parede do anti-hélix (mesmo local da VB na direita)', 'Orelha direita, concha cava'], 2, 'hard'],
  ['Qual é a principal função da Moxabustão aplicada na Auriculoterapia?', ['Sedar o Yang do Fígado', 'Resfriar os canais energéticos', 'Substituir a técnica de sangria', 'Aquecer os canais, retirar o frio e tratar síndromes de deficiência'], 3, 'hard'],
  ['O ponto "Adrenal" (Suprarrenal) localiza-se no:', ['Trago', 'Lóbulo', 'Ápice da orelha', 'Anti-hélix'], 2, 'hard'],
  ['Para tratar "Compulsão Alimentar", qual combinação é sugerida?', ['Ombro, Cotovelo e Punho', 'Boca, Fome, Sede, Baço, Estômago, TA e Endócrino', 'Coração, Fígado e Rim', 'Hélix 1 a 6'], 1, 'hard'],
  ['O ponto do "Diafragma" situa-se na:', ['Cruz superior do anti-hélix', 'Fossa escafoide', 'Raiz do hélix', 'Incisura intertrágica'], 0, 'hard'],
  ['O ponto "Simpático" localiza-se:', ['No topo do trago', 'No centro do lóbulo', 'Na fossa triangular, porção superior', 'Na cruz inferior do anti-hélix, escondido pelo hélix'], 3, 'hard'],
  ['Qual o cuidado principal em casos de "Pericondrite"?', ['É uma complicação grave (inflamação da cartilagem) que requer cuidado e prevenção', 'Deve-se aplicar mais agulhas no local', 'Trata-se com moxa diretamente na ferida', 'É uma reação normal e esperada do tratamento'], 0, 'hard'],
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
-- PROVA (banco de questões): Auriculoterapia chinesa
-- Disciplina: ${DISCIPLINA}
-- Curso: ${CURSO}
-- Tabela: exam_questions (Gestão → Provas → Banco de Questões)
-- =============================================================================
-- Como rodar:
--   1) Execute no SQL Editor do Supabase.
--   2) correct_answer: índice 0-based (A=0, B=1, C=2, D=3).
--   3) Reexecução: remove as 60 questões desta prova (por enunciado) e reinsere.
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
WHERE d.name ILIKE '%Auriculoterapia%chinesa%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-auriculoterapia-chinesa.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
