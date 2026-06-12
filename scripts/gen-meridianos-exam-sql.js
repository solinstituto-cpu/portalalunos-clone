/**
 * Gera supabase-exam-questions-meridianos-pontos.sql
 * Uso: node scripts/gen-meridianos-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = 'Meridianos, localização e função dos pontos';
const CURSO = 'Acupuntura na Medicina Tradicional Chinesa';

const questions = [
  ['O Meridiano do Pulmão pertence ao grupo dos meridianos:', ['Yang da mão', 'Yin da mão', 'Yang do pé', 'Yin do pé'], 1],
  ['O ponto P-7 (Lieque) é muito utilizado para:', ['Libertar o Exterior e tratar invasões de Vento', 'Tonificar exclusivamente o Rim', 'Sedar o Coração', 'Regular apenas o Intestino Grosso'], 0],
  ['O ponto P-9 (Taiyuan) possui como principal função:', ['Sedar o Estômago', 'Nutrir apenas o Sangue', 'Tonificar o Qi e o Yin do Pulmão', 'Dispersar Vento-Calor exclusivamente'], 2],
  ['O Meridiano do Coração pertence ao elemento:', ['Terra', 'Água', 'Metal', 'Fogo'], 3],
  ['O ponto C-7 (Shenmen) é amplamente utilizado para:', ['Ansiedade, insônia e palpitações', 'Lombalgia crônica', 'Gastralgia', 'Edema de membros inferiores'], 0],
  ['O ponto C-3 (Shaohai) é classificado como:', ['Ponto Fonte', 'Ponto Mar (He)', 'Ponto Luo', 'Ponto Xi'], 1],
  ['O ponto PC-6 (Neiguan) é conhecido principalmente por:', ['Regular o Estômago e aliviar náuseas', 'Sedar o Pulmão', 'Nutrir exclusivamente o Rim', 'Fortalecer ossos e tendões'], 0],
  ['O PC-8 (Laogong) apresenta forte ação de:', ['Tonificação do Yang', 'Nutrição do Sangue', 'Drenagem do Fogo do Coração', 'Sedação do Estômago'], 2],
  ['O Meridiano do Rim pertence ao elemento:', ['Fogo', 'Água', 'Terra', 'Metal'], 1],
  ['O ponto R-3 (Taixi) é considerado:', ['Ponto Fonte e Terra', 'Ponto Luo', 'Ponto Xi', 'Ponto Mar'], 0],
  ['O R-6 (Zhaohai) é ponto de abertura do:', ['Du Mai', 'Chong Mai', 'Yin Qiao Mai', 'Dai Mai'], 2],
  ['O ponto R-7 (Fuliu) é muito utilizado para:', ['Regular a sudorese', 'Sedar o Coração', 'Nutrir apenas o Sangue', 'Dispersar Vento-Calor'], 0],
  ['O ponto ID-3 (Houxi) é ponto de abertura do:', ['Ren Mai', 'Du Mai', 'Chong Mai', 'Dai Mai'], 1],
  ['O ID-3 é amplamente utilizado para tratar:', ['Rigidez cervical e cefaleia occipital', 'Apenas gastralgia', 'Exclusivamente asma', 'Somente infertilidade'], 0],
  ['O ponto IG-4 (Hegu) é contraindicado principalmente durante:', ['Infância', 'Estados febris', 'Gravidez', 'Menopausa'], 2],
  ['A combinação entre IG-4 e F-3 recebe o nome de:', ['Portão do Yang', 'Quatro Portões', 'União Celeste', 'Caminho do Qi'], 1],
  ['O ponto IG-11 (Quchi) possui forte ação de:', ['Clarear Calor e resolver Umidade', 'Nutrir Yin do Rim', 'Sedar o Pulmão', 'Tonificar exclusivamente o Baço'], 0],
  ['O ponto TA-6 (Zhigou) é utilizado principalmente para:', ['Regular o Qi e beneficiar a região costal', 'Sedar o Estômago', 'Nutrir exclusivamente o Sangue', 'Tratar apenas lombalgia'], 0],
  ['O Meridiano do Baço pertence ao elemento:', ['Água', 'Metal', 'Terra', 'Madeira'], 2],
  ['O ponto BP-6 (Sanyinjiao) é conhecido como:', ['Ponto Luo do Baço', 'Cruzamento dos três canais Yin do pé', 'Ponto Xi do Baço', 'Ponto Fonte do Baço'], 1],
  ['O BP-6 é amplamente utilizado em distúrbios:', ['Respiratórios exclusivamente', 'Osteomusculares apenas', 'Reprodutores, digestivos e urinários', 'Somente cardiovasculares'], 2],
  ['O ponto BP-9 (Yinlingquan) beneficia principalmente:', ['A micção', 'O Pulmão', 'O Coração', 'A Vesícula Biliar'], 0],
  ['O Meridiano da Bexiga possui:', ['52 pontos', '67 pontos', '44 pontos', '24 pontos'], 1],
  ['O ponto B67 (Zhiyin) pode auxiliar em:', ['Reversão da posição fetal', 'Apenas ansiedade', 'Exclusivamente cefaleia', 'Somente gastralgia'], 0],
  ['O B62 (Shenmai) é ponto de abertura do:', ['Ren Mai', 'Chong Mai', 'Yang Qiao Mai', 'Yin Wei Mai'], 2],
  ['O ponto B23 (Shenshu) corresponde ao Shu dorsal do:', ['Rim', 'Pulmão', 'Fígado', 'Coração'], 0],
  ['O ponto B12 (Fengmen) é muito utilizado para:', ['Expulsar Vento e Frio', 'Nutrir Sangue', 'Sedar o Estômago', 'Tonificar exclusivamente o Yang'], 0],
  ['O VG-4 (Mingmen) é considerado importante para:', ['Clarear o Calor do Pulmão', 'Sedar o Coração', 'Nutrir apenas Yin', 'Fortalecer o Yang do Rim'], 3],
  ['O ponto VG-20 (Baihui) pode ser utilizado em casos de:', ['AVC e depressão', 'Apenas sinusite', 'Exclusivamente lombalgia', 'Somente gastrite'], 0],
  ['O ponto VG-15 (Yamen) possui ação importante sobre:', ['Digestão', 'Fala e linguagem', 'Micção', 'Sudorese'], 1],
  ['O Meridiano da Vesícula Biliar possui:', ['67 pontos', '52 pontos', '44 pontos', '14 pontos'], 2],
  ['O VB41 (Zulinqi) é ponto de abertura do:', ['Dai Mai', 'Ren Mai', 'Du Mai', 'Yin Wei Mai'], 0],
  ['O ponto VB34 (Yanglingquan) é conhecido como:', ['Mestre dos músculos e tendões', 'Ponto Luo da VB', 'Ponto Fonte da VB', 'Ponto Mar do Rim'], 0],
  ['O VB38 (Yangfu) é muito utilizado para:', ['Nutrir Yin do Rim', 'Clarear o Fogo do Fígado', 'Sedar o Pulmão', 'Tonificar o Baço'], 1],
  ['O Meridiano do Fígado possui:', ['24 pontos', '44 pontos', '14 pontos', '67 pontos'], 2],
  ['O ponto F-2 (Xingjian) possui como principal ação:', ['Tonificar o Rim', 'Sedar o Estômago', 'Nutrir Sangue', 'Drenar o Fogo do Fígado'], 3],
  ['O ponto F-3 (Taichong) é considerado:', ['Ponto Fonte e Terra', 'Ponto Xi', 'Ponto Luo', 'Ponto Mar'], 0],
  ['O F-8 (Ququan) é utilizado principalmente para:', ['Sedar o Coração', 'Nutrir o Sangue do Fígado', 'Dispersar Vento externo', 'Tonificar exclusivamente o Pulmão'], 1],
  ['O Meridiano do Estômago possui:', ['24 pontos', '45 pontos', '52 pontos', '67 pontos'], 1],
  ['O ponto E44 (Neiting) pertence ao movimento:', ['Água', 'Madeira', 'Fogo', 'Terra'], 2],
  ['O E42 (Chongyang) é considerado:', ['Ponto Luo', 'Ponto Mar', 'Ponto Yuan do Estômago', 'Ponto Xi'], 2],
  ['O ponto E40 (Fenglong) é conhecido principalmente por:', ['Resolver Fleuma e Mucosidade', 'Sedar o Coração', 'Nutrir Sangue', 'Tonificar exclusivamente o Rim'], 0],
  ['O E36 (Zusanli) é considerado:', ['Ponto Luo do Estômago', 'Um dos quatro pontos gerais de tonificação', 'Ponto Xi do Estômago', 'Ponto de sedação do Estômago'], 1],
  ['O Vaso Concepção (Ren Mai) possui:', ['45 pontos', '67 pontos', '14 pontos', '24 pontos'], 3],
  ['O VC-3 (Zhongji) é ponto Mu da:', ['Bexiga', 'Estômago', 'Vesícula Biliar', 'Intestino Grosso'], 0],
  ['O VC-4 (Guanyuan) é conhecido por:', ['Sedar o Intestino Delgado', 'Fortalecer o Qi Original e o Rim', 'Dispersar apenas Umidade-Calor', 'Regular exclusivamente o Pulmão'], 1],
  ['O VC-6 (Qihai) apresenta forte ação de:', ['Sedação do Estômago', 'Nutrição exclusiva do Sangue', 'Tonificação do Qi e Yang', 'Drenagem do Fígado'], 2],
  ['O VC-8 (Shenque) é utilizado principalmente com:', ['Moxabustão indireta', 'Sangria', 'Agulhamento profundo', 'Ventosa'], 0],
  ['O ponto extra Yintang é muito utilizado para:', ['Apenas dores lombares', 'Cefaleia e acalmar a mente', 'Exclusivamente infertilidade', 'Somente gastrite'], 1],
  ['O ponto extra Che Siuann pode ser utilizado em casos de:', ['Gastralgia', 'Ansiedade leve', 'Síncope e convulsões', 'Lombalgia'], 2],
  ['O ponto extra Se Fong apresenta ação importante sobre:', ['Baço-Pâncreas', 'Pulmão', 'Rim', 'Vesícula Biliar'], 0],
  ['O ponto extra Tchong Tsu é indicado para:', ['Lombalgia', 'Gastrite e náuseas', 'Hipertensão', 'Insônia'], 1],
  ['O ponto extra Dai Go Kong é utilizado especialmente em:', ['Distúrbios urinários', 'Transtornos digestivos', 'Enfermidades oculares', 'Dor lombar'], 2],
  ['O ponto extra Pa Sié possui ação importante sobre:', ['Mãos e meridianos', 'Pulmão', 'Estômago', 'Rim'], 0],
  ['O ponto extra Quatro Cavaleiros pode auxiliar em:', ['Cefaleia, vertigem e insônia', 'Apenas gastrite', 'Exclusivamente lombalgia', 'Somente constipação'], 0],
  ['O ponto extra Inn Bai Lo possui ação sobre:', ['Distúrbios do fluxo linfático', 'Apenas ansiedade', 'Exclusivamente gastralgia', 'Somente lombalgia'], 0],
  ['O ponto extra Nhi Tiem utiliza principalmente:', ['Ventosa', 'Sangria', 'Moxabustão direta', 'Sedação profunda'], 0],
  ['Os Pontos Fonte (Yuan) possuem como principal função:', ['Tonificar sistemas internos deficientes', 'Sedar exclusivamente meridianos Yang', 'Produzir apenas Wei Qi', 'Regular somente emoções'], 0],
  ['O método Lo-Fonte é utilizado para:', ['Interromper a circulação energética', 'Sedar apenas canais Yin', 'Regular meridianos acoplados', 'Nutrir exclusivamente Sangue'], 2],
  ['Os Pontos Xi (Fenda) são especialmente utilizados em:', ['Apenas doenças crônicas', 'Distúrbios energéticos agudos', 'Exclusivamente síndromes emocionais', 'Tonificação do Yin'], 1],
];

const esc = (s) => s.replace(/'/g, "''");
const rows = questions
  .map(([q, opts, ans]) => {
    const optsSql = `ARRAY[${opts.map((o) => `'${esc(o)}'`).join(', ')}]::TEXT[]`;
    return `  ('${esc(q)}', ${optsSql}, ${ans}, 'medium')`;
  })
  .join(',\n');

const deleteInList = questions.map(([q]) => `    '${esc(q)}'`).join(',\n');

const sql = `-- =============================================================================
-- PROVA (banco de questões): Meridianos, localização e função dos pontos
-- Disciplina: ${DISCIPLINA}
-- Curso: ${CURSO}
-- Tabela: exam_questions (Gestão → Provas → Banco de Questões)
-- =============================================================================
-- Como rodar:
--   1) Execute no SQL Editor do Supabase.
--   2) correct_answer: índice 0-based (A=0, B=1, C=2, D=3).
--   3) Reexecução: remove as 60 questões desta prova (por enunciado) e reinsere.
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
WHERE d.name ILIKE '%Meridianos%localização%função%pontos%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-meridianos-pontos.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
