-- =============================================================================
-- PROVA (banco de questões): EAD - Acupuntura aplicada a Gastroenterologia
-- Disciplina: EAD - Acupuntura aplicada a Gastroenterologia
-- Curso: Acupuntura na Medicina Tradicional Chinesa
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
  WHERE lower(trim(name)) = lower(trim('Acupuntura na Medicina Tradicional Chinesa'))
  LIMIT 1;

  IF v_course_id IS NULL THEN
    RAISE EXCEPTION 'Curso "Acupuntura na Medicina Tradicional Chinesa" não encontrado.';
  END IF;

  SELECT id INTO v_disciplina_id
  FROM public.disciplinas
  WHERE lower(trim(name)) = lower(trim('EAD - Acupuntura aplicada a Gastroenterologia'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('EAD - Acupuntura aplicada a Gastroenterologia'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "EAD - Acupuntura aplicada a Gastroenterologia" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Quais são os sintomas fundamentais para o diagnóstico de Deficiência do Qi do Baço?',
    'Na Medicina Tradicional Chinesa, a Diabetes Mellitus é conhecida pelos termos:',
    'Qual é o sintoma principal que diferencia a Deficiência do Yang do Baço da Deficiência do Qi do Baço?',
    'Na Medicina Tradicional Chinesa, quais são os três principais sintomas clássicos da Diabetes Mellitus (Xiao-Ke)?',
    'A eructação (arroto) pode ser causada principalmente por qual desequilíbrio?',
    'Qual o pilar do tratamento médico convencional da Diabetes Mellitus?',
    'Qual padrão do Estômago apresenta como sintomas fundamentais sensação de queimação no epigástrio, sede por líquidos frios e língua vermelha com revestimento amarelo espesso?',
    'Qual o princípio de tratamento para a Umidade-Calor Invadindo o Baço?',
    'Qual o princípio de tratamento para o padrão Estômago Deficiente e Frio?',
    'Qual é um dos sintomas fundamentais da Retenção de Alimentos no Estômago?',
    'No padrão de Afundamento do Qi do Baço, além dos sintomas de deficiência, observa-se frequentemente:',
    'Qual a combinação de língua e pulso esperada na Deficiência do Yin do Estômago?',
    'O padrão Baço não Controlando o Sangue tem como sintomas fundamentais:',
    'Qual suplemento mineral, se deficiente, está ligado a quadros de retinopatia diabética mais grave?',
    'A fórmula fitoterápica Li Zhong Tang é indicada para qual condição?',
    'Na Diabetes (Xiao-Ke), a sede excessiva está relacionada funcionalmente a qual órgão?',
    'Qual é a característica da dor na Estase de Sangue no Estômago?',
    'Qual padrão energético da Diabetes Mellitus na MTC apresenta micção abundante, urina turva, perda de peso e tontura?',
    'O ponto VG20 (Baihui) é adicionado ao protocolo de qual padrão do Baço?',
    'Qual fórmula clássica é indicada para tonificar o Qi do Baço e levantar o Yang?',
    'Qual característica da língua é típica da Umidade-Calor Invadindo o Baço?',
    'O desejo constante de beliscar doces é uma manifestação comum de:',
    'Qual o princípio de tratamento para Frio Invadindo o Estômago?',
    'O ponto BP10 (Xuehai) é utilizado em protocolos para tratar:',
    'Qual é o princípio de tratamento da Retenção de Alimentos no Estômago?',
    'Sobre a erva Ren Shen (Ginseng), qual sua ação específica descrita na apostila?',
    'No diagnóstico diferencial, o pulso Deslizante-Lento é característico de:',
    'Qual a função terapêutica do ponto extra Weiguanxiashu no contexto da Diabetes?',
    'Qual sintoma é característico da Rebelião do Qi do Estômago para Cima?',
    'Qual órgão está relacionado à sede excessiva na Diabetes Mellitus segundo a MTC?',
    'Na Deficiência do Sangue do Baço, quais são os sintomas fundamentais que fecham o diagnóstico?',
    'Qual é um sintoma clássico do padrão Calor Retido no Estômago e Baço na Diabetes Mellitus?',
    'O padrão Yin e Yang do Rim Deficiente apresenta como sinais:',
    'Qual ponto é indicado no tratamento da Diabetes por lesão do Yin por Secura no Estômago para limpar o calor do Estômago?',
    'A fórmula Bu Zhong Yi Qi Tang contém Huang Qi, que possui a função de:',
    'Um paciente apresenta dor epigástrica que melhora após comer e com pressão, membros frios e cansaço. Qual o diagnóstico e o pulso provável?',
    'Qual destes padrões digestórios NÃO apresenta alterações importantes na língua, exceto em casos mais graves?',
    'Qual é a principal característica do padrão Yin e Yang do Rim Deficiente na Diabetes Mellitus?',
    'Qual é a função do ponto B43 no tratamento da Diabetes (padrão de deficiência de Yin e Qi do Pulmão)?',
    'A ânsia de vômitos (sem vômito efetivo) é frequentemente associada a qual padrão energético?'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Quais são os sintomas fundamentais para o diagnóstico de Deficiência do Qi do Baço?', ARRAY['Dor em punhalada e vômito com sangue.', 'Pouco apetite, cansaço e fezes amolecidas.', 'Constipação e agitação mental.', 'Sede intensa e fome excessiva.']::TEXT[], 1, 'easy'),
  ('Na Medicina Tradicional Chinesa, a Diabetes Mellitus é conhecida pelos termos:', ARRAY['Wei Qi e Ying Qi.', 'Zang Fu e Jing Luo.', 'Jin Ye e Xue.', 'Xiao-Ke e Tang-Niao-Bing.']::TEXT[], 3, 'easy'),
  ('Qual é o sintoma principal que diferencia a Deficiência do Yang do Baço da Deficiência do Qi do Baço?', ARRAY['Distensão abdominal após comer.', 'Compleição pálida.', 'Sensação de frio e membros frios.', 'Tendência à obesidade.']::TEXT[], 2, 'easy'),
  ('Na Medicina Tradicional Chinesa, quais são os três principais sintomas clássicos da Diabetes Mellitus (Xiao-Ke)?', ARRAY['Sede excessiva, fome excessiva e urina em excesso.', 'Tosse, febre e sudorese.', 'Dor abdominal, diarreia e náusea.', 'Edema, insônia e palpitações.']::TEXT[], 0, 'easy'),
  ('A eructação (arroto) pode ser causada principalmente por qual desequilíbrio?', ARRAY['Calor no Coração.', 'Qi do Fígado invadindo o Estômago.', 'Estase de Sangue no Pulmão.', 'Deficiência do Yin do Rim.']::TEXT[], 1, 'easy'),
  ('Qual o pilar do tratamento médico convencional da Diabetes Mellitus?', ARRAY['Apenas uso de ervas.', 'Somente repouso absoluto.', 'Hidratação e exposição solar.', 'Insulina, Alimentação e Atividade Física.']::TEXT[], 3, 'easy'),
  ('Qual padrão do Estômago apresenta como sintomas fundamentais sensação de queimação no epigástrio, sede por líquidos frios e língua vermelha com revestimento amarelo espesso?', ARRAY['Deficiência do Yin do Estômago.', 'Estômago Deficiente e Frio.', 'Fogo do Estômago.', 'Rebelião do Qi do Estômago.']::TEXT[], 2, 'easy'),
  ('Qual o princípio de tratamento para a Umidade-Calor Invadindo o Baço?', ARRAY['Resolver a Umidade e clarear o Calor.', 'Aquecer o Yang e tonificar o Qi.', 'Nutrir o Yin e os fluidos.', 'Mover o Qi e eliminar a estagnação.']::TEXT[], 0, 'easy'),
  ('Qual o princípio de tratamento para o padrão Estômago Deficiente e Frio?', ARRAY['Resolver a Umidade e clarear o Calor.', 'Aquecer o Estômago, tonificar o Yang e harmonizar o Qi.', 'Nutrir o Yin e os fluidos corporais.', 'Mover o Qi e eliminar a estagnação de sangue.']::TEXT[], 1, 'easy'),
  ('Qual é um dos sintomas fundamentais da Retenção de Alimentos no Estômago?', ARRAY['Membros frios e edema.', 'Dor lombar e micção frequente.', 'Sudorese noturna e boca seca.', 'Plenitude epigástrica, regurgitação ácida e revestimento espesso da língua.']::TEXT[], 3, 'easy'),
  ('No padrão de Afundamento do Qi do Baço, além dos sintomas de deficiência, observa-se frequentemente:', ARRAY['Língua vermelha com saburra amarela.', 'Prolapsos (estômago, útero ou ânus) e tenesmo.', 'Sangue vivo nas fezes.', 'Sede intensa por líquidos frios.']::TEXT[], 1, 'easy'),
  ('Qual a combinação de língua e pulso esperada na Deficiência do Yin do Estômago?', ARRAY['Língua púrpura e pulso em corda.', 'Língua vermelha com saburra amarela e pulso rápido.', 'Língua sem revestimento no centro e pulso flutuante-vazio.', 'Língua pálida e pulso profundo-lento.']::TEXT[], 2, 'easy'),
  ('O padrão Baço não Controlando o Sangue tem como sintomas fundamentais:', ARRAY['Membros frios e edema.', 'Fome excessiva e agitação.', 'Dor epigástrica intensa que piora à noite.', 'Pulso fino, língua pálida e sangramentos.']::TEXT[], 3, 'easy'),
  ('Qual suplemento mineral, se deficiente, está ligado a quadros de retinopatia diabética mais grave?', ARRAY['Magnésio.', 'Cálcio.', 'Zinco.', 'Cromo.']::TEXT[], 0, 'easy'),
  ('A fórmula fitoterápica Li Zhong Tang é indicada para qual condição?', ARRAY['Calor no Estômago.', 'Deficiência do Yang do Baço.', 'Estagnação do Qi do Fígado.', 'Deficiência do Yin do Rim.']::TEXT[], 1, 'medium'),
  ('Na Diabetes (Xiao-Ke), a sede excessiva está relacionada funcionalmente a qual órgão?', ARRAY['Pulmão.', 'Baço.', 'Rim.', 'Fígado.']::TEXT[], 0, 'medium'),
  ('Qual é a característica da dor na Estase de Sangue no Estômago?', ARRAY['Dor que melhora após o vômito.', 'Dor em queimação com desejo de líquidos frios.', 'Dor intensa, em punhalada, que piora à noite.', 'Dor surda que melhora com pressão.']::TEXT[], 2, 'medium'),
  ('Qual padrão energético da Diabetes Mellitus na MTC apresenta micção abundante, urina turva, perda de peso e tontura?', ARRAY['Calor retido no Estômago e Baço.', 'Calor e Secura consumindo fluido pulmonar.', 'Estagnação do Qi do Fígado.', 'Yin Deficiente.']::TEXT[], 3, 'medium'),
  ('O ponto VG20 (Baihui) é adicionado ao protocolo de qual padrão do Baço?', ARRAY['Deficiência do Sangue.', 'Umidade-Frio.', 'Afundamento do Qi.', 'Baço não Controlando o Sangue.']::TEXT[], 2, 'medium'),
  ('Qual fórmula clássica é indicada para tonificar o Qi do Baço e levantar o Yang?', ARRAY['Li Zhong Tang.', 'Bu Zhong Yi Qi Tang.', 'Liu Jun Zi Tang.', 'Si Ni Tang.']::TEXT[], 1, 'medium'),
  ('Qual característica da língua é típica da Umidade-Calor Invadindo o Baço?', ARRAY['Língua pálida e úmida.', 'Língua púrpura.', 'Sem revestimento no centro.', 'Língua vermelha com revestimento amarelo e pegajoso.']::TEXT[], 3, 'medium'),
  ('O desejo constante de beliscar doces é uma manifestação comum de:', ARRAY['Deficiência do Qi do Baço.', 'Excesso de Fogo no Fígado.', 'Deficiência do Yin do Estômago.', 'Frio no Intestino Grosso.']::TEXT[], 0, 'medium'),
  ('Qual o princípio de tratamento para Frio Invadindo o Estômago?', ARRAY['Clarear o calor e nutrir fluidos.', 'Expelir o Frio, aquecer o Estômago e estimular a descida do Qi.', 'Tonificar o Yin do Baço.', 'Drenar o Fogo e mover o Sangue.']::TEXT[], 1, 'medium'),
  ('O ponto BP10 (Xuehai) é utilizado em protocolos para tratar:', ARRAY['Apenas a falta de apetite.', 'Frio nos membros.', 'Sangramentos ou estase de sangue.', 'Deficiência de Yin.']::TEXT[], 2, 'medium'),
  ('Qual é o princípio de tratamento da Retenção de Alimentos no Estômago?', ARRAY['Nutrir o Yin do Estômago.', 'Aquecer o Yang do Baço.', 'Revigorar o Sangue.', 'Resolver a retenção de alimentos e estimular a descida do Qi do Estômago.']::TEXT[], 3, 'medium'),
  ('Sobre a erva Ren Shen (Ginseng), qual sua ação específica descrita na apostila?', ARRAY['Apenas resolve umidade e fleuma.', 'Tonifica o Baço e o Pulmão, restabelece o Qi primário e diminui o açúcar no sangue.', 'Inibe a secreção de ácidos gástricos e previne câncer.', 'É contraindicada para qualquer tipo de diabetes.']::TEXT[], 1, 'medium'),
  ('No diagnóstico diferencial, o pulso Deslizante-Lento é característico de:', ARRAY['Umidade-Frio Invadindo o Baço.', 'Umidade-Calor no Baço.', 'Estase de Sangue no Estômago.', 'Deficiência do Qi do Estômago.']::TEXT[], 0, 'medium'),
  ('Qual a função terapêutica do ponto extra Weiguanxiashu no contexto da Diabetes?', ARRAY['Tratar apenas dores lombares.', 'Reduzir a transpiração noturna.', 'Limpar o calor e gerar fluidos corporais.', 'Aumentar a energia vital geral.']::TEXT[], 2, 'medium'),
  ('Qual sintoma é característico da Rebelião do Qi do Estômago para Cima?', ARRAY['Edema generalizado.', 'Sangramento uterino excessivo.', 'Dor lombar e joelhos fracos.', 'Náusea, eructação, vômito e soluço.']::TEXT[], 3, 'medium'),
  ('Qual órgão está relacionado à sede excessiva na Diabetes Mellitus segundo a MTC?', ARRAY['Fígado.', 'Pulmão.', 'Rim.', 'Baço.']::TEXT[], 1, 'hard'),
  ('Na Deficiência do Sangue do Baço, quais são os sintomas fundamentais que fecham o diagnóstico?', ARRAY['Cansaço, ligeira distensão abdominal, menstruações escassas e língua pálida.', 'Sede, fome e urina abundante.', 'Prolapsos, tenesmo e pulso fraco.', 'Dor em queimação e fezes secas.']::TEXT[], 0, 'hard'),
  ('Qual é um sintoma clássico do padrão Calor Retido no Estômago e Baço na Diabetes Mellitus?', ARRAY['Aversão ao frio e impotência.', 'Falta total de apetite.', 'Fome constante, apetite excessivo e constipação.', 'Micção noturna abundante.']::TEXT[], 2, 'hard'),
  ('O padrão Yin e Yang do Rim Deficiente apresenta como sinais:', ARRAY['Fome constante e emagrecimento rápido.', 'Micção frequente, aversão ao frio e língua com marcas de dente.', 'Sede intensa e tosse seca.', 'Sangramento gengival e hálito fétido.']::TEXT[], 1, 'hard'),
  ('Qual ponto é indicado no tratamento da Diabetes por lesão do Yin por Secura no Estômago para limpar o calor do Estômago?', ARRAY['R-3.', 'VC-4.', 'B-23.', 'E-44 (Neiting).']::TEXT[], 3, 'hard'),
  ('A fórmula Bu Zhong Yi Qi Tang contém Huang Qi, que possui a função de:', ARRAY['Aumentar o Qi do Baço e Estômago, fortalecer a imunidade e remover edema.', 'Esfriar o sangue e parar hemorragias.', 'Nutrir o Yin do Fígado e melhorar a visão.', 'Promover a descida do Qi do Pulmão.']::TEXT[], 0, 'hard'),
  ('Um paciente apresenta dor epigástrica que melhora após comer e com pressão, membros frios e cansaço. Qual o diagnóstico e o pulso provável?', ARRAY['Estagnação do Qi do Estômago; Pulso em Corda.', 'Retenção de Alimentos; Pulso Cheio-Deslizante.', 'Estômago Deficiente e Frio; Pulso Profundo-Fraco-Lento.', 'Fogo do Estômago; Pulso Rápido e Transbordante.']::TEXT[], 2, 'hard'),
  ('Qual destes padrões digestórios NÃO apresenta alterações importantes na língua, exceto em casos mais graves?', ARRAY['Deficiência do Yin do Estômago.', 'Estagnação do Qi do Estômago.', 'Umidade-Calor no Estômago.', 'Estase de Sangue no Estômago.']::TEXT[], 1, 'hard'),
  ('Qual é a principal característica do padrão Yin e Yang do Rim Deficiente na Diabetes Mellitus?', ARRAY['Tosse seca e sede intensa.', 'Fome excessiva e sangramento gengival.', 'Dor epigástrica em queimação e hálito fétido.', 'Micção frequente, aversão ao frio, dor lombar e fraqueza dos joelhos.']::TEXT[], 3, 'hard'),
  ('Qual é a função do ponto B43 no tratamento da Diabetes (padrão de deficiência de Yin e Qi do Pulmão)?', ARRAY['Nutrir o sangue e o Yin, tonificar deficiências e esfriar calor.', 'Eliminar o frio do Triplo Aquecedor.', 'Estimular apenas a descida do Qi do Estômago.', 'Tratar a constipação crônica.']::TEXT[], 0, 'hard'),
  ('A ânsia de vômitos (sem vômito efetivo) é frequentemente associada a qual padrão energético?', ARRAY['Deficiência de Qi do Pulmão.', 'Umidade-Frio no Intestino.', 'Fogo do Fígado Invadindo o Estômago.', 'Estagnação de Alimentos no Baço.']::TEXT[], 2, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (EAD - Acupuntura aplicada a Gastroenterologia).', 40;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Gastroenterologia%';
