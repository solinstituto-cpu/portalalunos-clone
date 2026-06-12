-- =============================================================================
-- PROVA (banco de questões): EAD - Acupuntura aplicada a Reumatologia
-- Disciplina: EAD - Acupuntura aplicada a Reumatologia
-- Curso: Acupuntura na Medicina Tradicional Chinesa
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
  WHERE lower(trim(name)) = lower(trim('Acupuntura na Medicina Tradicional Chinesa'))
  LIMIT 1;

  IF v_course_id IS NULL THEN
    RAISE EXCEPTION 'Curso "Acupuntura na Medicina Tradicional Chinesa" não encontrado.';
  END IF;

  SELECT id INTO v_disciplina_id
  FROM public.disciplinas
  WHERE lower(trim(name)) = lower(trim('EAD - Acupuntura aplicada a Reumatologia'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('EAD - Acupuntura aplicada a Reumatologia'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "EAD - Acupuntura aplicada a Reumatologia" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Qual é a definição correta de Reumatologia?',
    'Quais são os quatro sinais clássicos de um processo inflamatório?',
    'Qual componente articular é definido como "bainha muscular"?',
    'Em condições normais, uma reação inflamatória de proteção do organismo costuma se resolver em quanto tempo?',
    'O Lúpus Eritematoso Sistêmico (LES) e a Artrite Reumatoide (AR) são classificados em qual categoria de doenças reumáticas?',
    'A Arterite de Takayasu e a Doença de Behçet pertencem a qual grupo?',
    'A Espondilite Anquilosante é um exemplo de:',
    'Qual das seguintes doenças é classificada como osteometabólica?',
    'A Fibromialgia, a Tendinite e a Epicondilite são classificadas como:',
    'Doenças como Diabetes Mellitus e Hipotireoidismo podem gerar queixas osteoarticulares classificadas como:',
    'Sobre a Artrite Reumatoide (AR), é correto afirmar que:',
    'Qual o tempo mínimo de duração dos sintomas exigido entre os critérios diagnósticos da Artrite Reumatoide?',
    'Qual das articulações abaixo é raramente comprometida na Artrite Reumatoide?',
    'No Lúpus Eritematoso Sistêmico (LES), o tipo que se manifesta apenas com manchas na pele é o:',
    'Qual exame de sangue, embora não exclusivo, permite o diagnóstico de Lúpus com muita certeza quando apresenta títulos elevados em pacientes sintomáticos?',
    'A Síndrome de Sjögren é caracterizada principalmente por:',
    'A Espondilite Anquilosante inflama principalmente qual região do corpo?',
    'Qual a proporção de prevalência da Espondilite Anquilosante entre homens e mulheres?',
    'A Gota é causada pelo excesso de qual substância no sangue?',
    'Qual o perfil epidemiológico mais comum dos portadores de Gota?',
    'Qual fator pode desencadear uma crise de Gota em pessoas hiperuricêmicas?',
    'Uma característica importante da Fibromialgia que a diferencia de outras artrites é que ela:',
    'O diagnóstico clínico da Fibromialgia envolve a palpação de pontos dolorosos. Quantos pontos, no mínimo, devem ser positivos?',
    'A Osteoartrite (Osteoartrose) caracteriza-se principalmente por:',
    'Qual é uma das principais características da Osteoporose?',
    'Na Medicina Tradicional Chinesa (MTC), a Fibromialgia é relacionada principalmente a qual síndrome?',
    'O termo "Bi" na MTC significa:',
    'A Síndrome Bi do Tipo Vento é caracterizada por:',
    'A Síndrome Bi do Tipo Óssea ocorre em casos crônicos e leva a:',
    'Na MTC, o Lúpus Eritematoso Sistêmico (LES) é geralmente visto como uma deficiência energética de qual órgão principal?',
    'No Lúpus, as lesões de pele estão relacionadas a qual órgão e tipo de Qi?',
    'Na visão da MTC, a Gota é explicada pela formação de:',
    'Segundo a MTC, qual órgão perde a capacidade de converter alimentos quando há estagnação de energia por preocupação, favorecendo a Gota?',
    'Qual das ervas abaixo possui ação analgésica, anti-inflamatória e auxilia na redução do ácido úrico (Unha-do-diabo)?',
    'A erva Uncaria tomentosa (Unha-de-gato) é indicada na fitoterapia para:',
    'Na fitoterapia chinesa, qual erva dispersa o Vento-Umidade e é eficaz para membros superiores e nuca?',
    'A erva chinesa Huang Qi tem como função principal:',
    'Qual erva chinesa promove a diurese, fortalece o Baço e trata síndromes Bi com umidade?',
    'A erva Sheng Di Huang é utilizada para:',
    'Qual técnica de acupuntura pode ser utilizada para tratar manifestações cutâneas do Lúpus devido à sua ação em regiões externas do corpo?'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Qual é a definição correta de Reumatologia?', ARRAY['Ciência que estuda apenas as inflamações musculares agudas.', 'Especialidade voltada apenas para fraturas ósseas traumáticas.', 'Estudo exclusivo das doenças que afetam idosos.', 'Área da medicina dedicada ao estudo das doenças degenerativas e dolorosas das articulações e ossos.']::TEXT[], 3, 'easy'),
  ('Quais são os quatro sinais clássicos de um processo inflamatório?', ARRAY['Dor, rubor (vermelhidão), calor e tumor (inchaço).', 'Febre, tontura, dor e rubor.', 'Dormência, calor, fraqueza e rigidez.', 'Dor, palidez, frio e edema.']::TEXT[], 0, 'easy'),
  ('Qual componente articular é definido como "bainha muscular"?', ARRAY['Bursa.', 'Fáscia.', 'Tendão.', 'Ligamento.']::TEXT[], 1, 'easy'),
  ('Em condições normais, uma reação inflamatória de proteção do organismo costuma se resolver em quanto tempo?', ARRAY['Exatamente um mês.', '24 horas.', 'Cerca de sete dias.', '48 horas.']::TEXT[], 2, 'easy'),
  ('O Lúpus Eritematoso Sistêmico (LES) e a Artrite Reumatoide (AR) são classificados em qual categoria de doenças reumáticas?', ARRAY['Artropatias microcristalinas.', 'Vasculites sistêmicas.', 'Doenças articulares degenerativas.', 'Doenças difusas do tecido conjuntivo.']::TEXT[], 3, 'easy'),
  ('A Arterite de Takayasu e a Doença de Behçet pertencem a qual grupo?', ARRAY['Reumatismos extra-articulares.', 'Vasculites sistêmicas.', 'Doenças osteometabólicas.', 'Espondiloartropatias.']::TEXT[], 1, 'easy'),
  ('A Espondilite Anquilosante é um exemplo de:', ARRAY['Espondiloartropatia.', 'Reumatismo extra-articular.', 'Doença articular degenerativa.', 'Artropatia secundária.']::TEXT[], 0, 'easy'),
  ('Qual das seguintes doenças é classificada como osteometabólica?', ARRAY['Fibromialgia.', 'Osteoartrose.', 'Gota.', 'Osteoporose.']::TEXT[], 3, 'easy'),
  ('A Fibromialgia, a Tendinite e a Epicondilite são classificadas como:', ARRAY['Artrites intermitentes.', 'Reumatismos extra-articulares.', 'Doenças difusas do tecido conjuntivo.', 'Artropatias microcristalinas.']::TEXT[], 1, 'easy'),
  ('Doenças como Diabetes Mellitus e Hipotireoidismo podem gerar queixas osteoarticulares classificadas como:', ARRAY['Doenças degenerativas primárias.', 'Reumatismos extra-articulares.', 'Artropatias secundárias a doenças não reumáticas.', 'Vasculites sistêmicas.']::TEXT[], 2, 'easy'),
  ('Sobre a Artrite Reumatoide (AR), é correto afirmar que:', ARRAY['É uma doença de causa viral conhecida.', 'Causa dor apenas na coluna lombar.', 'Afeta apenas homens acima de 70 anos.', 'É mais prevalente em mulheres e geralmente se inicia entre os 30 e 40 anos.']::TEXT[], 3, 'easy'),
  ('Qual o tempo mínimo de duração dos sintomas exigido entre os critérios diagnósticos da Artrite Reumatoide?', ARRAY['6 semanas.', '1 semana.', '2 semanas.', '6 meses.']::TEXT[], 0, 'easy'),
  ('Qual das articulações abaixo é raramente comprometida na Artrite Reumatoide?', ARRAY['Punhos.', 'Mãos.', 'Coluna Cervical.', 'Coluna Lombar.']::TEXT[], 3, 'easy'),
  ('No Lúpus Eritematoso Sistêmico (LES), o tipo que se manifesta apenas com manchas na pele é o:', ARRAY['Lúpus visceral.', 'Lúpus cutâneo.', 'Lúpus sistêmico.', 'Lúpus articular.']::TEXT[], 1, 'medium'),
  ('Qual exame de sangue, embora não exclusivo, permite o diagnóstico de Lúpus com muita certeza quando apresenta títulos elevados em pacientes sintomáticos?', ARRAY['Ácido úrico.', 'Glicemia.', 'FAN (Fator Antinuclear).', 'Fator Reumatoide.']::TEXT[], 2, 'medium'),
  ('A Síndrome de Sjögren é caracterizada principalmente por:', ARRAY['Secura ocular e bucal.', 'Aumento do ácido úrico.', 'Deformidades ósseas graves.', 'Fraturas espontâneas.']::TEXT[], 0, 'medium'),
  ('A Espondilite Anquilosante inflama principalmente qual região do corpo?', ARRAY['Pequenas articulações das mãos.', 'Apenas os joelhos.', 'O dedão do pé.', 'Coluna vertebral e articulações sacroilíacas.']::TEXT[], 3, 'medium'),
  ('Qual a proporção de prevalência da Espondilite Anquilosante entre homens e mulheres?', ARRAY['Exclusiva do sexo feminino.', '4 a 5 vezes mais comum em homens.', 'Igual para ambos.', '2 vezes mais comum em mulheres.']::TEXT[], 1, 'medium'),
  ('A Gota é causada pelo excesso de qual substância no sangue?', ARRAY['Ácido úrico.', 'Colesterol.', 'Glicose.', 'Cálcio.']::TEXT[], 0, 'medium'),
  ('Qual o perfil epidemiológico mais comum dos portadores de Gota?', ARRAY['Mulheres atletas.', 'Crianças com deficiência vitamínica.', 'Homens adultos entre 40 e 50 anos, muitas vezes com sobrepeso.', 'Mulheres jovens entre 15 e 25 anos.']::TEXT[], 2, 'medium'),
  ('Qual fator pode desencadear uma crise de Gota em pessoas hiperuricêmicas?', ARRAY['Beber muita água.', 'Dieta pobre em purinas.', 'Prática excessiva de alongamentos.', 'Uso de diuréticos e ingestão de álcool.']::TEXT[], 3, 'medium'),
  ('Uma característica importante da Fibromialgia que a diferencia de outras artrites é que ela:', ARRAY['Afeta apenas as articulações dos dedos.', 'Não causa deformidades.', 'É identificada por exames de imagem como o RX.', 'Causa erosão óssea rápida.']::TEXT[], 1, 'medium'),
  ('O diagnóstico clínico da Fibromialgia envolve a palpação de pontos dolorosos. Quantos pontos, no mínimo, devem ser positivos?', ARRAY['11 de 18 pontos.', '15 de 20 pontos.', '7 de 12 pontos.', '5 de 10 pontos.']::TEXT[], 0, 'medium'),
  ('A Osteoartrite (Osteoartrose) caracteriza-se principalmente por:', ARRAY['Produção excessiva de cristais de urato.', 'Deficiência severa de vitamina D.', 'Inflamação autoimune sistêmica.', 'Desgaste progressivo da cartilagem articular, levando à dor, limitação do movimento e perda da função articular.']::TEXT[], 3, 'medium'),
  ('Qual é uma das principais características da Osteoporose?', ARRAY['Presença de nódulos subcutâneos.', 'Dor intensa ao menor movimento desde o início.', 'Perda acentuada de massa óssea, sendo muitas vezes silenciosa.', 'Inflamação das glândulas lacrimais.']::TEXT[], 2, 'medium'),
  ('Na Medicina Tradicional Chinesa (MTC), a Fibromialgia é relacionada principalmente a qual síndrome?', ARRAY['Deficiência de Wei Qi.', 'Síndrome Bi.', 'Síndrome Shen.', 'Estagnação de Xue do Coração.']::TEXT[], 1, 'hard'),
  ('O termo "Bi" na MTC significa:', ARRAY['Obstrução da circulação de Qi e Xue.', 'Produção de fluidos orgânicos.', 'Fortalecimento da energia de defesa.', 'Equilíbrio entre Yin e Yang.']::TEXT[], 0, 'hard'),
  ('A Síndrome Bi do Tipo Vento é caracterizada por:', ARRAY['Articulações quentes e vermelhas.', 'Dor fixa e sensação de peso.', 'Dor que se move de uma articulação para outra.', 'Dor severa unilateral e fixa.']::TEXT[], 2, 'hard'),
  ('A Síndrome Bi do Tipo Óssea ocorre em casos crônicos e leva a:', ARRAY['Apenas dor migratória leve.', 'Cura espontânea por calor interno.', 'Melhora com o clima úmido.', 'Atrofia muscular e deformidade de ossos e articulações.']::TEXT[], 3, 'hard'),
  ('Na MTC, o Lúpus Eritematoso Sistêmico (LES) é geralmente visto como uma deficiência energética de qual órgão principal?', ARRAY['Pulmão.', 'Rim.', 'Fígado.', 'Coração.']::TEXT[], 1, 'hard'),
  ('No Lúpus, as lesões de pele estão relacionadas a qual órgão e tipo de Qi?', ARRAY['Pulmões e Wei Qi (Qi Defensivo).', 'Rins e Jing Qi.', 'Fígado e Sangue.', 'Baço-Pâncreas e Qi nutritivo.']::TEXT[], 0, 'hard'),
  ('Na visão da MTC, a Gota é explicada pela formação de:', ARRAY['Calor no Sangue.', 'Deficiência de Yang do Coração.', 'Mucosidade (turvacidade de energia).', 'Vento interno súbito.']::TEXT[], 2, 'hard'),
  ('Segundo a MTC, qual órgão perde a capacidade de converter alimentos quando há estagnação de energia por preocupação, favorecendo a Gota?', ARRAY['Vesícula Biliar.', 'Pulmão.', 'Bexiga.', 'Baço-Pâncreas.']::TEXT[], 3, 'hard'),
  ('Qual das ervas abaixo possui ação analgésica, anti-inflamatória e auxilia na redução do ácido úrico (Unha-do-diabo)?', ARRAY['Harpagophytum procumbens.', 'Uncaria tomentosa.', 'Smilax japecanga.', 'Echinodorus macrophyllus.']::TEXT[], 0, 'hard'),
  ('A erva Uncaria tomentosa (Unha-de-gato) é indicada na fitoterapia para:', ARRAY['Dissolver cálculos renais apenas.', 'Combater artrite reumatoide e melhorar as defesas imunológicas.', 'Tratar apenas insônia.', 'Aumentar o ácido úrico.']::TEXT[], 1, 'hard'),
  ('Na fitoterapia chinesa, qual erva dispersa o Vento-Umidade e é eficaz para membros superiores e nuca?', ARRAY['Yi Yi Ren.', 'Ma Huang.', 'Fu Ling.', 'Qiang Huo.']::TEXT[], 3, 'hard'),
  ('A erva chinesa Huang Qi tem como função principal:', ARRAY['Umedecer os intestinos e tratar prisão de ventre.', 'Resfriar o sangue e estancar hemorragias.', 'Suplementar o Qi, tonificar o Baço e o Wei Qi, fortalecendo o sistema imunológico.', 'Eliminar calor verdadeiro do estômago.']::TEXT[], 2, 'hard'),
  ('Qual erva chinesa promove a diurese, fortalece o Baço e trata síndromes Bi com umidade?', ARRAY['Yi Yi Ren.', 'Gui Zhi.', 'Xing Ren.', 'Ge Gen.']::TEXT[], 0, 'hard'),
  ('A erva Sheng Di Huang é utilizada para:', ARRAY['Aquecer o Jiao Médio.', 'Eliminar calor, resfriar o sangue e nutrir o Yin.', 'Dispersar o frio dos pulmões.', 'Tonificar o Yang do Rim.']::TEXT[], 1, 'hard'),
  ('Qual técnica de acupuntura pode ser utilizada para tratar manifestações cutâneas do Lúpus devido à sua ação em regiões externas do corpo?', ARRAY['Ventosa de bambu.', 'Agulhamento profundo em pontos A-Shi.', 'Moxabustão direta.', 'Técnica do Punho-Tornozelo.']::TEXT[], 3, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (EAD - Acupuntura aplicada a Reumatologia).', 40;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Reumatologia%';
