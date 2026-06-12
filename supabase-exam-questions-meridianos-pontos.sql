-- =============================================================================
-- PROVA (banco de questões): Meridianos, localização e função dos pontos
-- Disciplina: Meridianos, localização e função dos pontos
-- Curso: Acupuntura na Medicina Tradicional Chinesa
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
  WHERE lower(trim(name)) = lower(trim('Acupuntura na Medicina Tradicional Chinesa'))
  LIMIT 1;

  IF v_course_id IS NULL THEN
    RAISE EXCEPTION 'Curso "Acupuntura na Medicina Tradicional Chinesa" não encontrado.';
  END IF;

  SELECT id INTO v_disciplina_id
  FROM public.disciplinas
  WHERE lower(trim(name)) = lower(trim('Meridianos, localização e função dos pontos'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('Meridianos, localização e função dos pontos'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "Meridianos, localização e função dos pontos" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'O Meridiano do Pulmão pertence ao grupo dos meridianos:',
    'O ponto P-7 (Lieque) é muito utilizado para:',
    'O ponto P-9 (Taiyuan) possui como principal função:',
    'O Meridiano do Coração pertence ao elemento:',
    'O ponto C-7 (Shenmen) é amplamente utilizado para:',
    'O ponto C-3 (Shaohai) é classificado como:',
    'O ponto PC-6 (Neiguan) é conhecido principalmente por:',
    'O PC-8 (Laogong) apresenta forte ação de:',
    'O Meridiano do Rim pertence ao elemento:',
    'O ponto R-3 (Taixi) é considerado:',
    'O R-6 (Zhaohai) é ponto de abertura do:',
    'O ponto R-7 (Fuliu) é muito utilizado para:',
    'O ponto ID-3 (Houxi) é ponto de abertura do:',
    'O ID-3 é amplamente utilizado para tratar:',
    'O ponto IG-4 (Hegu) é contraindicado principalmente durante:',
    'A combinação entre IG-4 e F-3 recebe o nome de:',
    'O ponto IG-11 (Quchi) possui forte ação de:',
    'O ponto TA-6 (Zhigou) é utilizado principalmente para:',
    'O Meridiano do Baço pertence ao elemento:',
    'O ponto BP-6 (Sanyinjiao) é conhecido como:',
    'O BP-6 é amplamente utilizado em distúrbios:',
    'O ponto BP-9 (Yinlingquan) beneficia principalmente:',
    'O Meridiano da Bexiga possui:',
    'O ponto B67 (Zhiyin) pode auxiliar em:',
    'O B62 (Shenmai) é ponto de abertura do:',
    'O ponto B23 (Shenshu) corresponde ao Shu dorsal do:',
    'O ponto B12 (Fengmen) é muito utilizado para:',
    'O VG-4 (Mingmen) é considerado importante para:',
    'O ponto VG-20 (Baihui) pode ser utilizado em casos de:',
    'O ponto VG-15 (Yamen) possui ação importante sobre:',
    'O Meridiano da Vesícula Biliar possui:',
    'O VB41 (Zulinqi) é ponto de abertura do:',
    'O ponto VB34 (Yanglingquan) é conhecido como:',
    'O VB38 (Yangfu) é muito utilizado para:',
    'O Meridiano do Fígado possui:',
    'O ponto F-2 (Xingjian) possui como principal ação:',
    'O ponto F-3 (Taichong) é considerado:',
    'O F-8 (Ququan) é utilizado principalmente para:',
    'O Meridiano do Estômago possui:',
    'O ponto E44 (Neiting) pertence ao movimento:',
    'O E42 (Chongyang) é considerado:',
    'O ponto E40 (Fenglong) é conhecido principalmente por:',
    'O E36 (Zusanli) é considerado:',
    'O Vaso Concepção (Ren Mai) possui:',
    'O VC-3 (Zhongji) é ponto Mu da:',
    'O VC-4 (Guanyuan) é conhecido por:',
    'O VC-6 (Qihai) apresenta forte ação de:',
    'O VC-8 (Shenque) é utilizado principalmente com:',
    'O ponto extra Yintang é muito utilizado para:',
    'O ponto extra Che Siuann pode ser utilizado em casos de:',
    'O ponto extra Se Fong apresenta ação importante sobre:',
    'O ponto extra Tchong Tsu é indicado para:',
    'O ponto extra Dai Go Kong é utilizado especialmente em:',
    'O ponto extra Pa Sié possui ação importante sobre:',
    'O ponto extra Quatro Cavaleiros pode auxiliar em:',
    'O ponto extra Inn Bai Lo possui ação sobre:',
    'O ponto extra Nhi Tiem utiliza principalmente:',
    'Os Pontos Fonte (Yuan) possuem como principal função:',
    'O método Lo-Fonte é utilizado para:',
    'Os Pontos Xi (Fenda) são especialmente utilizados em:'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('O Meridiano do Pulmão pertence ao grupo dos meridianos:', ARRAY['Yang da mão', 'Yin da mão', 'Yang do pé', 'Yin do pé']::TEXT[], 1, 'medium'),
  ('O ponto P-7 (Lieque) é muito utilizado para:', ARRAY['Libertar o Exterior e tratar invasões de Vento', 'Tonificar exclusivamente o Rim', 'Sedar o Coração', 'Regular apenas o Intestino Grosso']::TEXT[], 0, 'medium'),
  ('O ponto P-9 (Taiyuan) possui como principal função:', ARRAY['Sedar o Estômago', 'Nutrir apenas o Sangue', 'Tonificar o Qi e o Yin do Pulmão', 'Dispersar Vento-Calor exclusivamente']::TEXT[], 2, 'medium'),
  ('O Meridiano do Coração pertence ao elemento:', ARRAY['Terra', 'Água', 'Metal', 'Fogo']::TEXT[], 3, 'medium'),
  ('O ponto C-7 (Shenmen) é amplamente utilizado para:', ARRAY['Ansiedade, insônia e palpitações', 'Lombalgia crônica', 'Gastralgia', 'Edema de membros inferiores']::TEXT[], 0, 'medium'),
  ('O ponto C-3 (Shaohai) é classificado como:', ARRAY['Ponto Fonte', 'Ponto Mar (He)', 'Ponto Luo', 'Ponto Xi']::TEXT[], 1, 'medium'),
  ('O ponto PC-6 (Neiguan) é conhecido principalmente por:', ARRAY['Regular o Estômago e aliviar náuseas', 'Sedar o Pulmão', 'Nutrir exclusivamente o Rim', 'Fortalecer ossos e tendões']::TEXT[], 0, 'medium'),
  ('O PC-8 (Laogong) apresenta forte ação de:', ARRAY['Tonificação do Yang', 'Nutrição do Sangue', 'Drenagem do Fogo do Coração', 'Sedação do Estômago']::TEXT[], 2, 'medium'),
  ('O Meridiano do Rim pertence ao elemento:', ARRAY['Fogo', 'Água', 'Terra', 'Metal']::TEXT[], 1, 'medium'),
  ('O ponto R-3 (Taixi) é considerado:', ARRAY['Ponto Fonte e Terra', 'Ponto Luo', 'Ponto Xi', 'Ponto Mar']::TEXT[], 0, 'medium'),
  ('O R-6 (Zhaohai) é ponto de abertura do:', ARRAY['Du Mai', 'Chong Mai', 'Yin Qiao Mai', 'Dai Mai']::TEXT[], 2, 'medium'),
  ('O ponto R-7 (Fuliu) é muito utilizado para:', ARRAY['Regular a sudorese', 'Sedar o Coração', 'Nutrir apenas o Sangue', 'Dispersar Vento-Calor']::TEXT[], 0, 'medium'),
  ('O ponto ID-3 (Houxi) é ponto de abertura do:', ARRAY['Ren Mai', 'Du Mai', 'Chong Mai', 'Dai Mai']::TEXT[], 1, 'medium'),
  ('O ID-3 é amplamente utilizado para tratar:', ARRAY['Rigidez cervical e cefaleia occipital', 'Apenas gastralgia', 'Exclusivamente asma', 'Somente infertilidade']::TEXT[], 0, 'medium'),
  ('O ponto IG-4 (Hegu) é contraindicado principalmente durante:', ARRAY['Infância', 'Estados febris', 'Gravidez', 'Menopausa']::TEXT[], 2, 'medium'),
  ('A combinação entre IG-4 e F-3 recebe o nome de:', ARRAY['Portão do Yang', 'Quatro Portões', 'União Celeste', 'Caminho do Qi']::TEXT[], 1, 'medium'),
  ('O ponto IG-11 (Quchi) possui forte ação de:', ARRAY['Clarear Calor e resolver Umidade', 'Nutrir Yin do Rim', 'Sedar o Pulmão', 'Tonificar exclusivamente o Baço']::TEXT[], 0, 'medium'),
  ('O ponto TA-6 (Zhigou) é utilizado principalmente para:', ARRAY['Regular o Qi e beneficiar a região costal', 'Sedar o Estômago', 'Nutrir exclusivamente o Sangue', 'Tratar apenas lombalgia']::TEXT[], 0, 'medium'),
  ('O Meridiano do Baço pertence ao elemento:', ARRAY['Água', 'Metal', 'Terra', 'Madeira']::TEXT[], 2, 'medium'),
  ('O ponto BP-6 (Sanyinjiao) é conhecido como:', ARRAY['Ponto Luo do Baço', 'Cruzamento dos três canais Yin do pé', 'Ponto Xi do Baço', 'Ponto Fonte do Baço']::TEXT[], 1, 'medium'),
  ('O BP-6 é amplamente utilizado em distúrbios:', ARRAY['Respiratórios exclusivamente', 'Osteomusculares apenas', 'Reprodutores, digestivos e urinários', 'Somente cardiovasculares']::TEXT[], 2, 'medium'),
  ('O ponto BP-9 (Yinlingquan) beneficia principalmente:', ARRAY['A micção', 'O Pulmão', 'O Coração', 'A Vesícula Biliar']::TEXT[], 0, 'medium'),
  ('O Meridiano da Bexiga possui:', ARRAY['52 pontos', '67 pontos', '44 pontos', '24 pontos']::TEXT[], 1, 'medium'),
  ('O ponto B67 (Zhiyin) pode auxiliar em:', ARRAY['Reversão da posição fetal', 'Apenas ansiedade', 'Exclusivamente cefaleia', 'Somente gastralgia']::TEXT[], 0, 'medium'),
  ('O B62 (Shenmai) é ponto de abertura do:', ARRAY['Ren Mai', 'Chong Mai', 'Yang Qiao Mai', 'Yin Wei Mai']::TEXT[], 2, 'medium'),
  ('O ponto B23 (Shenshu) corresponde ao Shu dorsal do:', ARRAY['Rim', 'Pulmão', 'Fígado', 'Coração']::TEXT[], 0, 'medium'),
  ('O ponto B12 (Fengmen) é muito utilizado para:', ARRAY['Expulsar Vento e Frio', 'Nutrir Sangue', 'Sedar o Estômago', 'Tonificar exclusivamente o Yang']::TEXT[], 0, 'medium'),
  ('O VG-4 (Mingmen) é considerado importante para:', ARRAY['Clarear o Calor do Pulmão', 'Sedar o Coração', 'Nutrir apenas Yin', 'Fortalecer o Yang do Rim']::TEXT[], 3, 'medium'),
  ('O ponto VG-20 (Baihui) pode ser utilizado em casos de:', ARRAY['AVC e depressão', 'Apenas sinusite', 'Exclusivamente lombalgia', 'Somente gastrite']::TEXT[], 0, 'medium'),
  ('O ponto VG-15 (Yamen) possui ação importante sobre:', ARRAY['Digestão', 'Fala e linguagem', 'Micção', 'Sudorese']::TEXT[], 1, 'medium'),
  ('O Meridiano da Vesícula Biliar possui:', ARRAY['67 pontos', '52 pontos', '44 pontos', '14 pontos']::TEXT[], 2, 'medium'),
  ('O VB41 (Zulinqi) é ponto de abertura do:', ARRAY['Dai Mai', 'Ren Mai', 'Du Mai', 'Yin Wei Mai']::TEXT[], 0, 'medium'),
  ('O ponto VB34 (Yanglingquan) é conhecido como:', ARRAY['Mestre dos músculos e tendões', 'Ponto Luo da VB', 'Ponto Fonte da VB', 'Ponto Mar do Rim']::TEXT[], 0, 'medium'),
  ('O VB38 (Yangfu) é muito utilizado para:', ARRAY['Nutrir Yin do Rim', 'Clarear o Fogo do Fígado', 'Sedar o Pulmão', 'Tonificar o Baço']::TEXT[], 1, 'medium'),
  ('O Meridiano do Fígado possui:', ARRAY['24 pontos', '44 pontos', '14 pontos', '67 pontos']::TEXT[], 2, 'medium'),
  ('O ponto F-2 (Xingjian) possui como principal ação:', ARRAY['Tonificar o Rim', 'Sedar o Estômago', 'Nutrir Sangue', 'Drenar o Fogo do Fígado']::TEXT[], 3, 'medium'),
  ('O ponto F-3 (Taichong) é considerado:', ARRAY['Ponto Fonte e Terra', 'Ponto Xi', 'Ponto Luo', 'Ponto Mar']::TEXT[], 0, 'medium'),
  ('O F-8 (Ququan) é utilizado principalmente para:', ARRAY['Sedar o Coração', 'Nutrir o Sangue do Fígado', 'Dispersar Vento externo', 'Tonificar exclusivamente o Pulmão']::TEXT[], 1, 'medium'),
  ('O Meridiano do Estômago possui:', ARRAY['24 pontos', '45 pontos', '52 pontos', '67 pontos']::TEXT[], 1, 'medium'),
  ('O ponto E44 (Neiting) pertence ao movimento:', ARRAY['Água', 'Madeira', 'Fogo', 'Terra']::TEXT[], 2, 'medium'),
  ('O E42 (Chongyang) é considerado:', ARRAY['Ponto Luo', 'Ponto Mar', 'Ponto Yuan do Estômago', 'Ponto Xi']::TEXT[], 2, 'medium'),
  ('O ponto E40 (Fenglong) é conhecido principalmente por:', ARRAY['Resolver Fleuma e Mucosidade', 'Sedar o Coração', 'Nutrir Sangue', 'Tonificar exclusivamente o Rim']::TEXT[], 0, 'medium'),
  ('O E36 (Zusanli) é considerado:', ARRAY['Ponto Luo do Estômago', 'Um dos quatro pontos gerais de tonificação', 'Ponto Xi do Estômago', 'Ponto de sedação do Estômago']::TEXT[], 1, 'medium'),
  ('O Vaso Concepção (Ren Mai) possui:', ARRAY['45 pontos', '67 pontos', '14 pontos', '24 pontos']::TEXT[], 3, 'medium'),
  ('O VC-3 (Zhongji) é ponto Mu da:', ARRAY['Bexiga', 'Estômago', 'Vesícula Biliar', 'Intestino Grosso']::TEXT[], 0, 'medium'),
  ('O VC-4 (Guanyuan) é conhecido por:', ARRAY['Sedar o Intestino Delgado', 'Fortalecer o Qi Original e o Rim', 'Dispersar apenas Umidade-Calor', 'Regular exclusivamente o Pulmão']::TEXT[], 1, 'medium'),
  ('O VC-6 (Qihai) apresenta forte ação de:', ARRAY['Sedação do Estômago', 'Nutrição exclusiva do Sangue', 'Tonificação do Qi e Yang', 'Drenagem do Fígado']::TEXT[], 2, 'medium'),
  ('O VC-8 (Shenque) é utilizado principalmente com:', ARRAY['Moxabustão indireta', 'Sangria', 'Agulhamento profundo', 'Ventosa']::TEXT[], 0, 'medium'),
  ('O ponto extra Yintang é muito utilizado para:', ARRAY['Apenas dores lombares', 'Cefaleia e acalmar a mente', 'Exclusivamente infertilidade', 'Somente gastrite']::TEXT[], 1, 'medium'),
  ('O ponto extra Che Siuann pode ser utilizado em casos de:', ARRAY['Gastralgia', 'Ansiedade leve', 'Síncope e convulsões', 'Lombalgia']::TEXT[], 2, 'medium'),
  ('O ponto extra Se Fong apresenta ação importante sobre:', ARRAY['Baço-Pâncreas', 'Pulmão', 'Rim', 'Vesícula Biliar']::TEXT[], 0, 'medium'),
  ('O ponto extra Tchong Tsu é indicado para:', ARRAY['Lombalgia', 'Gastrite e náuseas', 'Hipertensão', 'Insônia']::TEXT[], 1, 'medium'),
  ('O ponto extra Dai Go Kong é utilizado especialmente em:', ARRAY['Distúrbios urinários', 'Transtornos digestivos', 'Enfermidades oculares', 'Dor lombar']::TEXT[], 2, 'medium'),
  ('O ponto extra Pa Sié possui ação importante sobre:', ARRAY['Mãos e meridianos', 'Pulmão', 'Estômago', 'Rim']::TEXT[], 0, 'medium'),
  ('O ponto extra Quatro Cavaleiros pode auxiliar em:', ARRAY['Cefaleia, vertigem e insônia', 'Apenas gastrite', 'Exclusivamente lombalgia', 'Somente constipação']::TEXT[], 0, 'medium'),
  ('O ponto extra Inn Bai Lo possui ação sobre:', ARRAY['Distúrbios do fluxo linfático', 'Apenas ansiedade', 'Exclusivamente gastralgia', 'Somente lombalgia']::TEXT[], 0, 'medium'),
  ('O ponto extra Nhi Tiem utiliza principalmente:', ARRAY['Ventosa', 'Sangria', 'Moxabustão direta', 'Sedação profunda']::TEXT[], 0, 'medium'),
  ('Os Pontos Fonte (Yuan) possuem como principal função:', ARRAY['Tonificar sistemas internos deficientes', 'Sedar exclusivamente meridianos Yang', 'Produzir apenas Wei Qi', 'Regular somente emoções']::TEXT[], 0, 'medium'),
  ('O método Lo-Fonte é utilizado para:', ARRAY['Interromper a circulação energética', 'Sedar apenas canais Yin', 'Regular meridianos acoplados', 'Nutrir exclusivamente Sangue']::TEXT[], 2, 'medium'),
  ('Os Pontos Xi (Fenda) são especialmente utilizados em:', ARRAY['Apenas doenças crônicas', 'Distúrbios energéticos agudos', 'Exclusivamente síndromes emocionais', 'Tonificação do Yin']::TEXT[], 1, 'medium')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (Meridianos, localização e função dos pontos).', 60;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Meridianos%localização%função%pontos%';
