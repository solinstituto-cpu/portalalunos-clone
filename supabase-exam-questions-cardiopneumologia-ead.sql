-- =============================================================================
-- PROVA (banco de questões): EAD - Acupuntura aplicada a Cardiopneumologia
-- Disciplina: EAD - Acupuntura aplicada a Cardiopneumologia
-- Curso: Acupuntura na Medicina Tradicional Chinesa
-- Tabela: exam_questions (Gestão → Provas → Banco de Questões)
-- =============================================================================
-- Como rodar:
--   1) Execute no SQL Editor do Supabase.
--   2) correct_answer: índice 0-based (A=0, B=1, C=2, D=3).
--   3) Reexecução: remove as questões desta prova (por enunciado) e reinsere.
--   4) Depois crie a prova por turma em Gestão → Provas.
-- NOTA: Questões 34–36 foram inferidas (enunciados ausentes na importação).
--       Ajuste scripts/gen-cardiopneumologia-exam-sql.js se tiver o texto original.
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
  WHERE lower(trim(name)) = lower(trim('EAD - Acupuntura aplicada a Cardiopneumologia'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('EAD - Acupuntura aplicada a Cardiopneumologia'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "EAD - Acupuntura aplicada a Cardiopneumologia" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Segundo a Medicina Ocidental, a asma é uma doença:',
    'Na MTC, o termo Xiao Chuan refere-se a:',
    'Qual é o principal fator patogênico envolvido na asma segundo a MTC?',
    'A asma extrínseca caracteriza-se por:',
    'Qual célula predomina no infiltrado inflamatório da asma?',
    'Um sinal de crise asmática grave é:',
    'O diagnóstico da asma pode ser confirmado por:',
    'No ABC da asma, a letra A significa:',
    'No ABC da asma, a letra B significa:',
    'Qual órgão domina o Qi e controla a respiração?',
    'A deficiência do Wei Qi favorece a asma porque:',
    'No padrão Vento-Frio no Pulmão, a expectoração é:',
    'No padrão Vento-Calor no Pulmão é comum encontrar:',
    'Qual ponto é utilizado para drenar calor e atuar como anti-histamínico?',
    'Qual ponto é considerado específico para acalmar a asma?',
    'Crises asmáticas desencadeadas por estresse emocional estão relacionadas à:',
    'Para circular o Qi do Fígado utiliza-se:',
    'A deficiência do Baço contribui para a asma porque:',
    'Na deficiência do Fei entre crises utiliza-se:',
    'Na deficiência do Shen entre crises utiliza-se:',
    'Qual ponto é utilizado para tonificar o Wei Qi com moxa?',
    'Qual ponto nutre o Yin do Shen e auxilia na secura?',
    'Na MTC, "Ke" significa:',
    '"Sou" significa:',
    'A tosse do Rim pode provocar:',
    'A tosse do Fígado pode evoluir para:',
    'A tosse que piora pela manhã geralmente indica:',
    'No padrão Vento-Secura é comum encontrar:',
    'Qual ponto é considerado fundamental para drenar fleuma?',
    'A hipertensão arterial é conhecida como:',
    'A pressão arterial é calculada por:',
    'A pressão sistólica corresponde à fase de:',
    'Qual sistema controla a pressão arterial a longo prazo?',
    'O controle imediato da pressão arterial envolve principalmente:',
    'Os barorreceptores regulam a pressão arterial:',
    'O sistema nervoso simpático na hipertensão pode:',
    'Papiledema no fundo de olho sugere:',
    'No padrão Calor Excessivo do Fígado observa-se:',
    'No padrão Deficiência de Yin do Fígado e Rins observa-se:',
    'No padrão Umidade-Calor da hipertensão observa-se:'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Segundo a Medicina Ocidental, a asma é uma doença:', ARRAY['Infecciosa aguda das vias aéreas superiores.', 'Degenerativa dos alvéolos.', 'Inflamatória crônica das vias aéreas.', 'Autoimune dos brônquios.']::TEXT[], 2, 'easy'),
  ('Na MTC, o termo Xiao Chuan refere-se a:', ARRAY['Hipertensão arterial.', 'Tosse seca.', 'Fleuma-calor.', 'Respiração difícil e sibilante.']::TEXT[], 3, 'easy'),
  ('Qual é o principal fator patogênico envolvido na asma segundo a MTC?', ARRAY['Vento', 'Umidade', 'Calor', 'Secura']::TEXT[], 0, 'easy'),
  ('A asma extrínseca caracteriza-se por:', ARRAY['Início na idade adulta.', 'Associação genética e início na infância.', 'IgE negativo.', 'Testes cutâneos negativos.']::TEXT[], 1, 'easy'),
  ('Qual célula predomina no infiltrado inflamatório da asma?', ARRAY['Neutrófilos', 'Monócitos', 'Eosinófilos', 'Hemácias']::TEXT[], 2, 'easy'),
  ('Um sinal de crise asmática grave é:', ARRAY['Espirros frequentes.', 'Coriza.', 'Sede intensa.', 'Murmúrio vesicular ausente.']::TEXT[], 3, 'easy'),
  ('O diagnóstico da asma pode ser confirmado por:', ARRAY['Hemograma.', 'Radiografia simples.', 'Espirometria e pico de fluxo expiratório.', 'ECG.']::TEXT[], 2, 'easy'),
  ('No ABC da asma, a letra A significa:', ARRAY['Afastar alérgenos.', 'Aplicar acupuntura.', 'Avaliar o Rim.', 'Aumentar medicamentos.']::TEXT[], 0, 'easy'),
  ('No ABC da asma, a letra B significa:', ARRAY['Banho de vapor.', 'Uso de broncodilatadores e corticoides.', 'Broncoscopia.', 'Buscar atendimento médico.']::TEXT[], 1, 'easy'),
  ('Qual órgão domina o Qi e controla a respiração?', ARRAY['Rim', 'Fígado', 'Pulmão', 'Baço']::TEXT[], 2, 'easy'),
  ('A deficiência do Wei Qi favorece a asma porque:', ARRAY['Produz excesso de Yang.', 'Gera calor interno.', 'Fragiliza a defesa contra agentes externos.', 'Produz excesso de sangue.']::TEXT[], 2, 'easy'),
  ('No padrão Vento-Frio no Pulmão, a expectoração é:', ARRAY['Branca, clara e fina.', 'Amarela e pegajosa.', 'Escassa com sangue.', 'Ausente.']::TEXT[], 0, 'easy'),
  ('No padrão Vento-Calor no Pulmão é comum encontrar:', ARRAY['Ausência de sede.', 'Febre e sede moderada.', 'Face pálida.', 'Calafrios sem febre.']::TEXT[], 1, 'easy'),
  ('Qual ponto é utilizado para drenar calor e atuar como anti-histamínico?', ARRAY['IG4', 'IG11', 'P9', 'R3']::TEXT[], 1, 'easy'),
  ('Qual ponto é considerado específico para acalmar a asma?', ARRAY['P7', 'VC17', 'Ding Chuan', 'E36']::TEXT[], 2, 'easy'),
  ('Crises asmáticas desencadeadas por estresse emocional estão relacionadas à:', ARRAY['Deficiência do Rim.', 'Estagnação do Qi do Fígado.', 'Deficiência do Baço.', 'Umidade-Calor.']::TEXT[], 1, 'medium'),
  ('Para circular o Qi do Fígado utiliza-se:', ARRAY['B13-P9', 'R3-E36', 'BP6-F3-PC6', 'IG4-P7']::TEXT[], 2, 'medium'),
  ('A deficiência do Baço contribui para a asma porque:', ARRAY['Produz calor excessivo.', 'Não transforma a umidade, formando fleuma.', 'Bloqueia o sangue.', 'Impede a circulação do Wei Qi.']::TEXT[], 1, 'medium'),
  ('Na deficiência do Fei entre crises utiliza-se:', ARRAY['B13-P9', 'B23-R3', 'VC22-VC12', 'BP6-F3']::TEXT[], 0, 'medium'),
  ('Na deficiência do Shen entre crises utiliza-se:', ARRAY['P7-IG4', 'B13-P9', 'B23-R3', 'VC17-PC6']::TEXT[], 2, 'medium'),
  ('Qual ponto é utilizado para tonificar o Wei Qi com moxa?', ARRAY['VC17', 'R6', 'E36', 'P1']::TEXT[], 2, 'medium'),
  ('Qual ponto nutre o Yin do Shen e auxilia na secura?', ARRAY['IG11', 'R6', 'E40', 'BP3']::TEXT[], 1, 'medium'),
  ('Na MTC, "Ke" significa:', ARRAY['Tosse sem som e sem catarro.', 'Tosse com catarro.', 'Asma.', 'Dispneia.']::TEXT[], 0, 'medium'),
  ('"Sou" significa:', ARRAY['Tosse seca.', 'Tosse com som e catarro.', 'Tosse emocional.', 'Tosse por calor.']::TEXT[], 1, 'medium'),
  ('A tosse do Rim pode provocar:', ARRAY['Flatulência.', 'Vômitos.', 'Incontinência urinária.', 'Incontinência fecal.']::TEXT[], 2, 'medium'),
  ('A tosse do Fígado pode evoluir para:', ARRAY['Flatulência.', 'Vômitos.', 'Tosse de bile.', 'Incontinência urinária.']::TEXT[], 2, 'medium'),
  ('A tosse que piora pela manhã geralmente indica:', ARRAY['Deficiência de Yin.', 'Mucosidade (fleuma).', 'Calor no sangue.', 'Vento-Secura.']::TEXT[], 1, 'medium'),
  ('No padrão Vento-Secura é comum encontrar:', ARRAY['Escarro abundante.', 'Face avermelhada.', 'Nariz e garganta secos.', 'Edema facial.']::TEXT[], 2, 'medium'),
  ('Qual ponto é considerado fundamental para drenar fleuma?', ARRAY['P9', 'R3', 'E40', 'C7']::TEXT[], 2, 'medium'),
  ('A hipertensão arterial é conhecida como:', ARRAY['Doença dos idosos.', 'Doença cardíaca primária.', 'Doença que mata em silêncio.', 'Doença inflamatória vascular.']::TEXT[], 2, 'hard'),
  ('A pressão arterial é calculada por:', ARRAY['FC × DC', 'DC × RVP', 'FC × RVP', 'Volume × FC']::TEXT[], 1, 'hard'),
  ('A pressão sistólica corresponde à fase de:', ARRAY['Contração cardíaca.', 'Relaxamento cardíaco.', 'Repouso ventricular.', 'Enchimento atrial.']::TEXT[], 0, 'hard'),
  ('Qual sistema controla a pressão arterial a longo prazo?', ARRAY['Sistema nervoso simpático.', 'Barorreceptores.', 'Função renal e sistema renina-angiotensina.', 'Sistema parassimpático.']::TEXT[], 2, 'hard'),
  ('O controle imediato da pressão arterial envolve principalmente:', ARRAY['Sistema parassimpático isolado', 'Apenas a função renal', 'Sistema nervoso simpático', 'Exclusivamente os barorreceptores']::TEXT[], 2, 'hard'),
  ('Os barorreceptores regulam a pressão arterial:', ARRAY['No curto prazo', 'Apenas no longo prazo', 'Exclusivamente via sistema renal', 'Somente durante o sono']::TEXT[], 0, 'hard'),
  ('O sistema nervoso simpático na hipertensão pode:', ARRAY['Reduzir a resistência vascular', 'Aumentar a resistência vascular e a frequência cardíaca', 'Diminuir o débito cardíaco', 'Inibir a secreção de renina']::TEXT[], 1, 'hard'),
  ('Papiledema no fundo de olho sugere:', ARRAY['Hipertensão leve.', 'Hipertensão moderada.', 'Hipertensão maligna.', 'Hipotensão.']::TEXT[], 2, 'hard'),
  ('No padrão Calor Excessivo do Fígado observa-se:', ARRAY['Língua pálida.', 'Pulso fraco.', 'Pulso forte e em corda.', 'Pulso profundo.']::TEXT[], 2, 'hard'),
  ('No padrão Deficiência de Yin do Fígado e Rins observa-se:', ARRAY['Obesidade.', 'Opressão torácica.', 'Vertigem, tinidos e lombalgia.', 'Catarro abundante.']::TEXT[], 2, 'hard'),
  ('No padrão Umidade-Calor da hipertensão observa-se:', ARRAY['Tosse seca.', 'Dor lombar isolada.', 'Língua pálida.', 'Obesidade, opressão torácica e pulso escorregadio.']::TEXT[], 3, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (EAD - Acupuntura aplicada a Cardiopneumologia).', 40;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Cardiopneumologia%';
