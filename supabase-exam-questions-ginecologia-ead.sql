-- =============================================================================
-- PROVA (banco de questões): EAD - Acupuntura aplicada a Ginecologia
-- Disciplina: EAD - Acupuntura aplicada a Ginecologia
-- Curso: Acupuntura na Medicina Tradicional Chinesa
-- Tabela: exam_questions (Gestão → Provas → Banco de Questões)
-- =============================================================================
-- Como rodar:
--   1) Execute no SQL Editor do Supabase.
--   2) correct_answer: índice 0-based (A=0, B=1, C=2, D=3).
--   3) Reexecução: remove as questões desta prova (por enunciado) e reinsere.
--   4) Depois crie a prova por turma em Gestão → Provas.
-- NOTA: Questões 1, 6, 10, 12 e 14 foram inferidas (enunciados ausentes).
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
  WHERE lower(trim(name)) = lower(trim('EAD - Acupuntura aplicada a Ginecologia'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('EAD - Acupuntura aplicada a Ginecologia'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "EAD - Acupuntura aplicada a Ginecologia" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Na visão ocidental, qual estrutura é responsável pela produção dos óvulos?',
    'Na visão ocidental, qual hormônio hipofisário é responsável por estimular a atividade folicular e a produção de estrogênios?',
    'De acordo com a Medicina Tradicional Chinesa (MTC), a vida da mulher é regida por ciclos de quantos anos?',
    'Como é chamado o primeiro fluxo menstrual na vida de uma mulher?',
    'Qual o nome da camada muscular do útero?',
    'Segundo a MTC, onde a Essência (Jing) é armazenada?',
    'Segundo a MTC, quem é considerado o "comandante do sangue"?',
    'Qual vaso extraordinário é conhecido como o "Mar dos Meridianos Yin" e é a base do crescimento da mulher?',
    'No ciclo uterino ocidental, a fase que ocorre após a menstruação e dura cerca de 9 dias, onde o endométrio se regenera, é a:',
    'Na fase luteínica do ciclo ovariano, qual hormônio predomina?',
    'Aos 49 anos, segundo a MTC, quais alterações fisiológicas marcam o fim da fertilidade feminina?',
    'Na MTC, o Qi e o Sangue da mulher são produzidos e transformados principalmente pelo:',
    'Qual órgão Zang Fu conserva o sangue e o libera conforme a necessidade do organismo, influenciando diretamente a menstruação?',
    'No Ciclo Irregular por Deficiência de Sangue, o fluxo menstrual tende a ser:',
    'No quadro de Ciclo Encurtado por Calor no Sangue, o sangue menstrual costuma apresentar-se:',
    'Na MTC, a fase pós-menstrual caracteriza-se por:',
    'Segundo a MTC, qual vaso extraordinário é conhecido como o "Mar do Sangue"?',
    'O climatério, na visão ocidental, corresponde:',
    'Qual padrão energético está frequentemente associado à TPM com irritabilidade e distensão mamária?',
    'Na visão ocidental, qual alteração caracteriza a menopausa?',
    'Segundo a MTC, qual órgão está diretamente conectado ao Útero pelo canal BAOMAI?',
    'Qual característica à palpação sugere Estase de Sangue em nódulos mamários (Ru Yuan)?',
    'Qual a principal função do Dai Mai (Canal da Cintura)?',
    'Qual órgão está relacionado ao primeiro mês da formação fetal segundo a Medicina Chinesa?',
    'Na visão da Medicina Tradicional Chinesa, qual é a principal base energética para a ocorrência da menopausa?',
    'Qual a relação entre o Meridiano do Estômago e o Chong Mai?',
    'Durante o terceiro mês da gestação, qual órgão nutre o feto segundo a MTC?',
    'Na MTC, qual fator externo pode prejudicar a saúde feminina quando ocorre pela ingestão de alimentos gelados e crus?',
    'Na dismenorreia, a dor que melhora com calor geralmente indica:',
    'Qual é a função do ponto extra Zi Gong (Útero)?',
    'Qual a duração média do fluxo menstrual normal?',
    'O que ocorre na fase luteínica do ciclo ovariano?',
    'Na MTC, a alimentação rica em frutas, verduras e carnes cruas pode favorecer qual fator patogênico interno?',
    'Segundo a MTC, qual órgão conserva a Essência (Jing) e possui relação direta com o Ren Mai, Chong Mai e a Matriz?',
    'Qual ponto é tradicionalmente utilizado para auxiliar na correção da posição fetal no final da gestação?',
    'Qual órgão governa o sangue e abriga o Shen (Mente)?',
    'Para o tratamento do Ciclo Alongado causado por Frio, recomenda-se principalmente:',
    'De acordo com a descrição da formação fetal na MTC, qual órgão corresponde ao 7º mês de gestação?',
    'A relação dos Rins com a reprodução feminina ocorre porque eles:',
    'O que caracteriza a Dismenorreia Secundária na visão ocidental?'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Na visão ocidental, qual estrutura é responsável pela produção dos óvulos?', ARRAY['Útero', 'Ovário', 'Trompa de Falópio', 'Vagina']::TEXT[], 1, 'easy'),
  ('Na visão ocidental, qual hormônio hipofisário é responsável por estimular a atividade folicular e a produção de estrogênios?', ARRAY['FSH (Hormônio Folículo-Estimulante)', 'LH (Hormônio Lúteo-Estimulante)', 'Progesterona', 'Estradiol']::TEXT[], 0, 'easy'),
  ('De acordo com a Medicina Tradicional Chinesa (MTC), a vida da mulher é regida por ciclos de quantos anos?', ARRAY['5 anos', '8 anos', '7 anos', '10 anos']::TEXT[], 2, 'easy'),
  ('Como é chamado o primeiro fluxo menstrual na vida de uma mulher?', ARRAY['Menopausa', 'Climatério', 'Menarca', 'Menacme']::TEXT[], 2, 'easy'),
  ('Qual o nome da camada muscular do útero?', ARRAY['Endométrio', 'Miométrio', 'Perimétrio', 'Epitélio']::TEXT[], 1, 'easy'),
  ('Segundo a MTC, onde a Essência (Jing) é armazenada?', ARRAY['Fígado', 'Coração', 'Rim', 'Baço']::TEXT[], 2, 'easy'),
  ('Segundo a MTC, quem é considerado o "comandante do sangue"?', ARRAY['Sangue (Xue)', 'Qi (Qi)', 'Essência (Jing)', 'Matriz (Bao Zang)']::TEXT[], 1, 'easy'),
  ('Qual vaso extraordinário é conhecido como o "Mar dos Meridianos Yin" e é a base do crescimento da mulher?', ARRAY['Chong Mai', 'Ren Mai', 'Du Mai', 'Dai Mai']::TEXT[], 1, 'easy'),
  ('No ciclo uterino ocidental, a fase que ocorre após a menstruação e dura cerca de 9 dias, onde o endométrio se regenera, é a:', ARRAY['Fase Proliferativa', 'Fase Secretora', 'Fase Luteínica', 'Fase Folicular']::TEXT[], 0, 'easy'),
  ('Na fase luteínica do ciclo ovariano, qual hormônio predomina?', ARRAY['FSH', 'Estrogênio', 'Progesterona', 'Prolactina']::TEXT[], 2, 'easy'),
  ('Aos 49 anos, segundo a MTC, quais alterações fisiológicas marcam o fim da fertilidade feminina?', ARRAY['O Qi do Rim estaciona e os dentes do siso surgem.', 'O Yang da cabeça perece e o rosto começa a murchar.', 'O Ren Mai torna-se flácido e o Chong Mai atrofiado.', 'O Qi do Rim torna-se florescente.']::TEXT[], 2, 'medium'),
  ('Na MTC, o Qi e o Sangue da mulher são produzidos e transformados principalmente pelo:', ARRAY['Fígado', 'Baço', 'Coração', 'Pulmão']::TEXT[], 1, 'medium'),
  ('Qual órgão Zang Fu conserva o sangue e o libera conforme a necessidade do organismo, influenciando diretamente a menstruação?', ARRAY['Baço', 'Fígado', 'Coração', 'Pulmão']::TEXT[], 1, 'medium'),
  ('No Ciclo Irregular por Deficiência de Sangue, o fluxo menstrual tende a ser:', ARRAY['Pálido, escasso e fluido', 'Vermelho escuro com coágulos', 'Roxo e com dor intensa', 'Abundante e espesso']::TEXT[], 0, 'medium'),
  ('No quadro de Ciclo Encurtado por Calor no Sangue, o sangue menstrual costuma apresentar-se:', ARRAY['Pálido e fluido', 'Rosado e escasso', 'Vermelho escuro, espesso e com coágulos', 'Claro e abundante']::TEXT[], 2, 'medium'),
  ('Na MTC, a fase pós-menstrual caracteriza-se por:', ARRAY['Ascensão do Yang e movimentação do Qi do Fígado.', 'Relativo vazio de Sangue e Yin.', 'Plenitude de Sangue e Yang.', 'Acúmulo de Umidade-Calor.']::TEXT[], 1, 'medium'),
  ('Segundo a MTC, qual vaso extraordinário é conhecido como o "Mar do Sangue"?', ARRAY['Chong Mai', 'Ren Mai', 'Du Mai', 'Dai Mai']::TEXT[], 0, 'medium'),
  ('O climatério, na visão ocidental, corresponde:', ARRAY['À transição entre a fase reprodutiva e não reprodutiva da mulher.', 'Ao primeiro fluxo menstrual.', 'Ao último fluxo menstrual.', 'Ao período gestacional.']::TEXT[], 0, 'medium'),
  ('Qual padrão energético está frequentemente associado à TPM com irritabilidade e distensão mamária?', ARRAY['Deficiência de Rim', 'Sangue Frio', 'Estagnação do Qi do Fígado', 'Deficiência de Pulmão']::TEXT[], 2, 'medium'),
  ('Na visão ocidental, qual alteração caracteriza a menopausa?', ARRAY['Aumento da produção de progesterona pelos ovários.', 'Produção contínua de folículos ovarianos.', 'Aumento permanente dos níveis de estrogênio.', 'Falência dos ovários e cessação dos ciclos ovarianos e menstruais.']::TEXT[], 3, 'medium'),
  ('Segundo a MTC, qual órgão está diretamente conectado ao Útero pelo canal BAOMAI?', ARRAY['Fígado', 'Baço', 'Coração', 'Rim']::TEXT[], 2, 'hard'),
  ('Qual característica à palpação sugere Estase de Sangue em nódulos mamários (Ru Yuan)?', ARRAY['Nódulo mole e móvel', 'Nódulo duro e imóvel', 'Nódulo doloroso apenas à pressão', 'Nódulo que desaparece à palpação']::TEXT[], 1, 'hard'),
  ('Qual a principal função do Dai Mai (Canal da Cintura)?', ARRAY['Nutrir o feto.', 'Governar todos os meridianos Yang.', 'Conter e estabilizar os demais meridianos extraordinários.', 'Produzir Sangue.']::TEXT[], 2, 'hard'),
  ('Qual órgão está relacionado ao primeiro mês da formação fetal segundo a Medicina Chinesa?', ARRAY['Fígado', 'Vesícula Biliar', 'Baço', 'Rim']::TEXT[], 0, 'hard'),
  ('Na visão da Medicina Tradicional Chinesa, qual é a principal base energética para a ocorrência da menopausa?', ARRAY['Excesso de Yang do Fígado.', 'Declínio do Qi dos Rins, Chong Mai e Ren Mai.', 'Acúmulo de Umidade-Calor.', 'Deficiência de Pulmão.']::TEXT[], 1, 'hard'),
  ('Qual a relação entre o Meridiano do Estômago e o Chong Mai?', ARRAY['Encontram-se no ponto E30 (Qi Chong).', 'Encontram-se no VC4.', 'Encontram-se no BP6.', 'Não possuem relação energética.']::TEXT[], 0, 'hard'),
  ('Durante o terceiro mês da gestação, qual órgão nutre o feto segundo a MTC?', ARRAY['Fígado', 'Vesícula Biliar', 'Coração (Mestre do Coração)', 'Rim']::TEXT[], 2, 'hard'),
  ('Na MTC, qual fator externo pode prejudicar a saúde feminina quando ocorre pela ingestão de alimentos gelados e crus?', ARRAY['Calor', 'Umidade', 'Frio', 'Vento']::TEXT[], 2, 'hard'),
  ('Na dismenorreia, a dor que melhora com calor geralmente indica:', ARRAY['Calor no Sangue', 'Estagnação de Qi', 'Frio ou Estase de Sangue', 'Deficiência de Yin']::TEXT[], 2, 'hard'),
  ('Qual é a função do ponto extra Zi Gong (Útero)?', ARRAY['Tratar cefaleias.', 'Auxiliar nos distúrbios ginecológicos e infertilidade.', 'Tonificar Pulmão.', 'Eliminar Umidade do Estômago.']::TEXT[], 1, 'hard'),
  ('Qual a duração média do fluxo menstrual normal?', ARRAY['2 dias', '3 dias', '5 dias', '10 dias']::TEXT[], 2, 'hard'),
  ('O que ocorre na fase luteínica do ciclo ovariano?', ARRAY['Crescimento folicular.', 'Ovulação.', 'Formação do corpo lúteo.', 'Descamação do endométrio.']::TEXT[], 2, 'hard'),
  ('Na MTC, a alimentação rica em frutas, verduras e carnes cruas pode favorecer qual fator patogênico interno?', ARRAY['Vento', 'Calor', 'Umidade', 'Secura']::TEXT[], 2, 'hard'),
  ('Segundo a MTC, qual órgão conserva a Essência (Jing) e possui relação direta com o Ren Mai, Chong Mai e a Matriz?', ARRAY['Fígado', 'Coração', 'Baço', 'Rim']::TEXT[], 3, 'hard'),
  ('Qual ponto é tradicionalmente utilizado para auxiliar na correção da posição fetal no final da gestação?', ARRAY['BP6', 'E36', 'B67', 'VC12']::TEXT[], 2, 'hard'),
  ('Qual órgão governa o sangue e abriga o Shen (Mente)?', ARRAY['Rim', 'Coração', 'Baço', 'Pulmão']::TEXT[], 1, 'hard'),
  ('Para o tratamento do Ciclo Alongado causado por Frio, recomenda-se principalmente:', ARRAY['Dispersão e sangria.', 'Tonificação e moxabustão.', 'Sedação do Fígado.', 'Apenas auriculoterapia.']::TEXT[], 1, 'hard'),
  ('De acordo com a descrição da formação fetal na MTC, qual órgão corresponde ao 7º mês de gestação?', ARRAY['Baço', 'Estômago', 'Pulmão', 'Rim']::TEXT[], 2, 'hard'),
  ('A relação dos Rins com a reprodução feminina ocorre porque eles:', ARRAY['Produzem diretamente o sangue menstrual.', 'Armazenam a Essência (Jing) e sustentam Chong Mai e Ren Mai.', 'Produzem leite materno.', 'Controlam exclusivamente o útero.']::TEXT[], 1, 'hard'),
  ('O que caracteriza a Dismenorreia Secundária na visão ocidental?', ARRAY['Dor sem causa orgânica identificável.', 'Dor relacionada a doença pélvica orgânica.', 'Dor apenas após a menstruação.', 'Ausência de alterações ginecológicas.']::TEXT[], 1, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (EAD - Acupuntura aplicada a Ginecologia).', 40;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Ginecologia%';
