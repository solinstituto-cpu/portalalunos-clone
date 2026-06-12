-- =============================================================================
-- PROVA (banco de questões): EAD - Acupuntura aplicada a Oncologia
-- Disciplina: EAD - Acupuntura aplicada a Oncologia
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
  WHERE lower(trim(name)) = lower(trim('EAD - Acupuntura aplicada a Oncologia'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('EAD - Acupuntura aplicada a Oncologia'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "EAD - Acupuntura aplicada a Oncologia" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Na Medicina Tradicional Chinesa (MTC), o termo "Zhong Liu" refere-se especificamente a:',
    'Qual é o elemento diferencial mais significativo no diagnóstico de tumor maligno pelos "8 Princípios"?',
    'Segundo a MTC, qual órgão é o mais afetado no estado canceroso e responsável pela fabricação do Sangue (Xue)?',
    'A terminologia "Tan Re Huo Feng" descreve a etiologia do tumor maligno. O que significa "Tan"?',
    'Qual órgão armazena o Jing Qi e é responsável por nutrir os ossos?',
    'A emoção da tristeza e a melancolia enfraquecem diretamente qual órgão?',
    'Qual ponto de acupuntura é comumente indicado para acalmar a mente (Shen)?',
    'Qual erva é citada como anti-cancerígena, especialmente para cânceres gástricos e de esôfago?',
    'De acordo com a Psiconeuroimunologia (PNI) na MTC, a raiva prejudica quais órgãos?',
    'O termo "Zheng Qi" refere-se a:',
    'Na tríade etiológica, o Vento (Feng) corresponde a qual processo na terminologia ocidental?',
    'A "Hiperatividade" na MTC está ligada a qual característica patológica?',
    'Segundo a MTC, quais órgãos estão mais diretamente envolvidos nos processos leucêmicos?',
    'O câncer de garganta é atribuído à depressão dos órgãos Zang, sendo os principais responsáveis:',
    'Qual destes grupos de pontos é indicado especificamente para tratar o agente patógeno "Vento"?',
    'A erva Ezhu (Zedoária) possui função antitumoral e é indicada especificamente para:',
    'O Zhi (Força de Vontade) é uma função psíquica regulada por qual órgão?',
    'O enfisema pulmonar é classificado como:',
    'Na fitoterapia, qual sabor tem a ação farmacológica de amolecer massas e atua no Rim?',
    'O fator etiológico Xie Zhong refere-se a:',
    'Para tonificar o Sangue (Xue) em pacientes oncológicos, quais pontos são sugeridos?',
    'A erva Dan Shen (Raiz de Sálvia) atua prioritariamente:',
    'Qual a função da erva Yiyiren no contexto oncológico?',
    'O estresse é classificado como um:',
    'A Alma Corpórea corresponde a qual classe psíquica?',
    'Dentro dos 8 Princípios, o tumor maligno é categorizado como uma condição de:',
    'Segundo a Psiconeuroimunologia aplicada à MTC, a tristeza persistente pode favorecer processos degenerativos e leucemias porque:',
    'Qual erva deve ser usada com cautela por ser de natureza seca e fria?',
    'O transbordamento de Água dos Rins e o Excesso de Fogo do Coração podem resultar em:',
    'Na fitoterapia, o que simbolizam as sementes (ex.: Gergelim Preto)?',
    'Qual característica do Fígado (Gan) o torna especialmente importante na oncologia?',
    'A erva Zhu Ling é descrita como sendo mais potente que a Fu Ling para:',
    'O conceito de Ikeru significa:',
    'Qual erva extingue Vento Interno, desbloqueia os Jing Luo e desfaz nódulos?',
    'A depressão endógena é considerada um Yin Maléfico porque:',
    'Quais pontos de acupuntura são tradicionalmente indicados para o tratamento de Calor Tóxico?',
    'O câncer de ovário e trompas está relacionado ao Qi de qual órgão?',
    'Por que a retenção de emoções é considerada pior do que sua manifestação externa?',
    'O sabor Azedo na fitoterapia possui qual função principal?',
    'Qual erva clareia o Fogo do Pulmão, umedece a secura e inibe o crescimento de tumores?'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Na Medicina Tradicional Chinesa (MTC), o termo "Zhong Liu" refere-se especificamente a:', ARRAY['Leucemias generalizadas.', 'Concrescências endurecidas no organismo (tumores).', 'Apenas cânceres de pele.', 'Estagnação de Qi sem massa física.']::TEXT[], 1, 'easy'),
  ('Qual é o elemento diferencial mais significativo no diagnóstico de tumor maligno pelos "8 Princípios"?', ARRAY['Frio.', 'Calor.', 'Umidade.', 'Exterioridade.']::TEXT[], 1, 'easy'),
  ('Segundo a MTC, qual órgão é o mais afetado no estado canceroso e responsável pela fabricação do Sangue (Xue)?', ARRAY['Fígado.', 'Rins.', 'Pulmão.', 'Coração.']::TEXT[], 3, 'easy'),
  ('A terminologia "Tan Re Huo Feng" descreve a etiologia do tumor maligno. O que significa "Tan"?', ARRAY['Vento.', 'Calor Tóxico.', 'Fleuma (Acúmulo).', 'Fogo.']::TEXT[], 2, 'easy'),
  ('Qual órgão armazena o Jing Qi e é responsável por nutrir os ossos?', ARRAY['Rim.', 'Baço.', 'Coração.', 'Fígado.']::TEXT[], 0, 'easy'),
  ('A emoção da tristeza e a melancolia enfraquecem diretamente qual órgão?', ARRAY['Fígado.', 'Pulmão.', 'Estômago.', 'Bexiga.']::TEXT[], 1, 'easy'),
  ('Qual ponto de acupuntura é comumente indicado para acalmar a mente (Shen)?', ARRAY['E-36.', 'C-7.', 'IG-4.', 'BP-6.']::TEXT[], 1, 'easy'),
  ('Qual erva é citada como anti-cancerígena, especialmente para cânceres gástricos e de esôfago?', ARRAY['Baihuasheshecao.', 'Menta.', 'Gergelim Preto.', 'Casca de Canela.']::TEXT[], 0, 'easy'),
  ('De acordo com a Psiconeuroimunologia (PNI) na MTC, a raiva prejudica quais órgãos?', ARRAY['Rins e Bexiga.', 'Pulmão e Intestino Grosso.', 'Baço e Estômago.', 'Fígado e Coração.']::TEXT[], 3, 'easy'),
  ('O termo "Zheng Qi" refere-se a:', ARRAY['Qi Perverso.', 'Qi Correto ou Verdadeiro, responsável pela resistência e manutenção do equilíbrio do organismo.', 'Qi dos Alimentos.', 'Qi Ancestral apenas.']::TEXT[], 1, 'easy'),
  ('Na tríade etiológica, o Vento (Feng) corresponde a qual processo na terminologia ocidental?', ARRAY['Metástase (Deslocamento).', 'Neoformação.', 'Hiperplasia.', 'Inflamação.']::TEXT[], 0, 'easy'),
  ('A "Hiperatividade" na MTC está ligada a qual característica patológica?', ARRAY['Natureza Yin e benignidade.', 'Natureza Yang e condições malignas (Ai Zheng).', 'Deficiência de Sangue.', 'Frio Interior.']::TEXT[], 1, 'easy'),
  ('Segundo a MTC, quais órgãos estão mais diretamente envolvidos nos processos leucêmicos?', ARRAY['Rins e Pulmão.', 'Coração e Fígado.', 'Estômago e Intestino.', 'Vesícula Biliar e Triplo Aquecedor.']::TEXT[], 1, 'easy'),
  ('O câncer de garganta é atribuído à depressão dos órgãos Zang, sendo os principais responsáveis:', ARRAY['Coração e Rins.', 'Fígado e Vesícula Biliar.', 'Estômago e Intestino Delgado.', 'Baço e Pulmão.']::TEXT[], 1, 'easy'),
  ('Qual destes grupos de pontos é indicado especificamente para tratar o agente patógeno "Vento"?', ARRAY['IG-4, E-36 e VC-12.', 'B-12, VB-20 e VB-31.', 'C-7, CS-6 e VC-17.', 'BP-10, B-17 e F-13.']::TEXT[], 1, 'medium'),
  ('A erva Ezhu (Zedoária) possui função antitumoral e é indicada especificamente para:', ARRAY['Câncer de pele e olhos.', 'Apenas problemas digestivos leves.', 'Câncer do colo do útero, ovário e leucemia.', 'Queda de cabelo.']::TEXT[], 2, 'medium'),
  ('O Zhi (Força de Vontade) é uma função psíquica regulada por qual órgão?', ARRAY['Coração.', 'Fígado.', 'Rim.', 'Baço.']::TEXT[], 2, 'medium'),
  ('O enfisema pulmonar é classificado como:', ARRAY['Uma doença de excesso de calor.', 'Um desequilíbrio exclusivo do Rim.', 'Uma patologia de natureza puramente externa.', 'Uma pré-doença cancerígena.']::TEXT[], 3, 'medium'),
  ('Na fitoterapia, qual sabor tem a ação farmacológica de amolecer massas e atua no Rim?', ARRAY['Doce.', 'Amargo.', 'Salgado.', 'Azedo.']::TEXT[], 2, 'medium'),
  ('O fator etiológico Xie Zhong refere-se a:', ARRAY['Alimentação desregrada.', 'Alteração do meio ambiente.', 'Ambiente propício ou predisposição genética.', 'Perturbações emocionais.']::TEXT[], 2, 'medium'),
  ('Para tonificar o Sangue (Xue) em pacientes oncológicos, quais pontos são sugeridos?', ARRAY['IG-11 e VG-16.', 'F-3 e F-2.', 'E-40 e BP-3.', 'BP-10, B-17 e F-13.']::TEXT[], 3, 'medium'),
  ('A erva Dan Shen (Raiz de Sálvia) atua prioritariamente:', ARRAY['Aquecendo o Jiao Inferior.', 'Revigorando a circulação sanguínea e esfriando o Sangue.', 'Tonificando o Qi do Pulmão.', 'Eliminando Vento Externo.']::TEXT[], 1, 'medium'),
  ('Qual a função da erva Yiyiren no contexto oncológico?', ARRAY['Aumentar a febre para expelir toxinas.', 'Eliminar Umidade, tonificar o Baço e reduzir o crescimento de câncer.', 'Atuar apenas como analgésico.', 'Tonificar o Yang dos Rins.']::TEXT[], 1, 'medium'),
  ('O estresse é classificado como um:', ARRAY['Yang Maléfico.', 'Yin Maléfico.', 'Qi Neutro.', 'Fator puramente congênito.']::TEXT[], 0, 'medium'),
  ('A Alma Corpórea corresponde a qual classe psíquica?', ARRAY['Shen.', 'Yi.', 'Hun.', 'Po.']::TEXT[], 3, 'medium'),
  ('Dentro dos 8 Princípios, o tumor maligno é categorizado como uma condição de:', ARRAY['Yang, Exterior, Frio e Plenitude.', 'Yin, Interior, Calor e Vazio.', 'Yin, Exterior, Frio e Vazio.', 'Yang, Interior, Calor e Plenitude.']::TEXT[], 1, 'medium'),
  ('Segundo a Psiconeuroimunologia aplicada à MTC, a tristeza persistente pode favorecer processos degenerativos e leucemias porque:', ARRAY['Afeta o Fígado e gera Vento Interno.', 'Enfraquece os Pulmões, desarmoniza o Intestino Grosso, reduz a eficiência imunológica e compromete a circulação do Sangue.', 'Provoca excesso de Umidade e Fleuma apenas.', 'Tonifica excessivamente os Rins.']::TEXT[], 1, 'medium'),
  ('Qual erva deve ser usada com cautela por ser de natureza seca e fria?', ARRAY['Ginseng.', 'Ku Shen.', 'Tâmara Chinesa.', 'Menta.']::TEXT[], 1, 'medium'),
  ('O transbordamento de Água dos Rins e o Excesso de Fogo do Coração podem resultar em:', ARRAY['Melhora da imunidade.', 'Edemas e, em processos longos, leucemia.', 'Apenas cansaço físico.', 'Hipertensão súbita sem gravidade.']::TEXT[], 1, 'hard'),
  ('Na fitoterapia, o que simbolizam as sementes (ex.: Gergelim Preto)?', ARRAY['Energia defensiva e Pulmão.', 'Ascensão do Qi do Fígado.', 'Energia ancestral e tonificação dos Rins.', 'Limpeza de Calor do Coração.']::TEXT[], 2, 'hard'),
  ('Qual característica do Fígado (Gan) o torna especialmente importante na oncologia?', ARRAY['É um dos maiores disseminadores de câncer e o mais rápido a evoluir metástases.', 'É o órgão mais lento para evoluir doenças.', 'Não possui relação com o Sangue.', 'Atua apenas em doenças dos pés.']::TEXT[], 0, 'hard'),
  ('A erva Zhu Ling é descrita como sendo mais potente que a Fu Ling para:', ARRAY['Acalmar a mente.', 'Tratar Umidade e Calor no Jiao Inferior, promovendo diurese.', 'Tonificar o Qi Original.', 'Aquecer o Estômago.']::TEXT[], 1, 'hard'),
  ('O conceito de Ikeru significa:', ARRAY['O desânimo existencial.', 'A aceitação passiva da doença.', 'O isolamento social.', 'Viver plenamente com otimismo e significado.']::TEXT[], 3, 'hard'),
  ('Qual erva extingue Vento Interno, desbloqueia os Jing Luo e desfaz nódulos?', ARRAY['Qing Dai.', 'Quan Xie.', 'Shen Gu.', 'Niu Bang Zi.']::TEXT[], 1, 'hard'),
  ('A depressão endógena é considerada um Yin Maléfico porque:', ARRAY['Fortalece o sistema imunológico.', 'Atua exclusivamente sobre o sistema digestório.', 'Desorganiza a relação mente-corpo-imunidade, favorecendo a instalação de processos neoplásicos.', 'Produz melhora espontânea do estado energético.']::TEXT[], 2, 'hard'),
  ('Quais pontos de acupuntura são tradicionalmente indicados para o tratamento de Calor Tóxico?', ARRAY['B-12 e VB-20.', 'IG-4, IG-11, VG-16, BP-6, VG-4 e R-3.', 'C-7 e CS-6.', 'E-36 e VC-12.']::TEXT[], 1, 'hard'),
  ('O câncer de ovário e trompas está relacionado ao Qi de qual órgão?', ARRAY['Fígado.', 'Rins.', 'Baço.', 'Coração.']::TEXT[], 0, 'hard'),
  ('Por que a retenção de emoções é considerada pior do que sua manifestação externa?', ARRAY['Porque não afeta os órgãos.', 'Porque as emoções implodem no organismo, agravando a patologia.', 'Porque a MTC prefere o silêncio emocional.', 'Porque as emoções retidas transformam-se em energia vital.']::TEXT[], 1, 'hard'),
  ('O sabor Azedo na fitoterapia possui qual função principal?', ARRAY['Dispersar e ativar o Qi.', 'Limpar o Calor.', 'Estabilizar e adstringir.', 'Amolecer massas.']::TEXT[], 2, 'hard'),
  ('Qual erva clareia o Fogo do Pulmão, umedece a secura e inibe o crescimento de tumores?', ARRAY['Ezhu.', 'Niu Bang Zi.', 'Qing Dai.', 'Tianhuafen (Snake Gourd).']::TEXT[], 3, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (EAD - Acupuntura aplicada a Oncologia).', 40;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Oncologia%';
