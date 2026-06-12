-- =============================================================================
-- PROVA (banco de questões): Técnicas Não Invasivas
-- Disciplina: 10. Técnicas Não Invasivas
-- Curso: Acupuntura - EAD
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
  WHERE lower(trim(name)) = lower(trim('Acupuntura - EAD'))
  LIMIT 1;

  IF v_course_id IS NULL THEN
    RAISE EXCEPTION 'Curso "Acupuntura - EAD" não encontrado.';
  END IF;

  SELECT id INTO v_disciplina_id
  FROM public.disciplinas
  WHERE lower(trim(name)) = lower(trim('10. Técnicas Não Invasivas'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('10. Técnicas Não Invasivas'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "10. Técnicas Não Invasivas" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Onde foi descoberta a pedra composta de ferro e oxigênio que deu origem ao termo magnetismo?',
    'Segundo a lei fundamental do magnetismo, o que ocorre entre dois polos iguais?',
    'Qual das alternativas apresenta corretamente uma propriedade terapêutica do Polo Norte?',
    'Qual das situações abaixo contraindica o uso do Polo Sul?',
    'Qual cuidado deve ser observado ao utilizar ímãs próximos a equipamentos eletrônicos?',
    'Qual material é recomendado para neutralizar efeitos indesejados causados pelo excesso de magnetismo?',
    'Após uma sessão com ímãs potentes, qual orientação é dada ao paciente?',
    'Para ativar o fluxo energético de um meridiano, qual posicionamento dos ímãs deve ser utilizado?',
    'Qual o principal efeito dos polos alternados?',
    'Na magnetoquiroprática, qual polo é utilizado para auxiliar na correção de desvios vertebrais?',
    'Qual é a dosagem indicada de água magnetizada para tratamento?',
    'Para tratamento de insônia, qual aplicação é sugerida na apostila?',
    'O que confere a propriedade magnética aos materiais?',
    'Qual é a unidade de medida da densidade de fluxo magnético no Sistema Internacional?',
    'Um Tesla equivale a:',
    'De que é composta a pastilha de Stiper?',
    'Qual é a principal ação do Stiper sobre o organismo?',
    'Por quanto tempo, em média, o Stiper permanece atuando após a aplicação?',
    'O que é Colorpuntura?',
    'Segundo a Medicina Chinesa apresentada na apostila, qual cor está associada ao elemento Terra e ao fortalecimento do sistema digestório?'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Onde foi descoberta a pedra composta de ferro e oxigênio que deu origem ao termo magnetismo?', ARRAY['Baviera, na Alemanha', 'Tibete', 'Magnésia, na antiga Ásia Menor', 'Índia']::TEXT[], 2, 'easy'),
  ('Segundo a lei fundamental do magnetismo, o que ocorre entre dois polos iguais?', ARRAY['Repulsão', 'Atração', 'Neutralização', 'Geração de eletricidade']::TEXT[], 0, 'easy'),
  ('Qual das alternativas apresenta corretamente uma propriedade terapêutica do Polo Norte?', ARRAY['Vasodilatação e regeneração', 'Estimulação e aquecimento', 'Tonificação energética', 'Vasoconstrição e ação sedativa']::TEXT[], 3, 'easy'),
  ('Qual das situações abaixo contraindica o uso do Polo Sul?', ARRAY['Fraqueza muscular', 'Infecção e câncer', 'Cicatrização de tecidos', 'Recuperação pós-trauma']::TEXT[], 1, 'easy'),
  ('Qual cuidado deve ser observado ao utilizar ímãs próximos a equipamentos eletrônicos?', ARRAY['Aumentam a vida útil dos aparelhos', 'Melhoram a memória digital', 'Podem causar perda de dados', 'Não produzem interferência']::TEXT[], 2, 'easy'),
  ('Qual material é recomendado para neutralizar efeitos indesejados causados pelo excesso de magnetismo?', ARRAY['Zinco', 'Cobre', 'Alumínio', 'Prata']::TEXT[], 0, 'easy'),
  ('Após uma sessão com ímãs potentes, qual orientação é dada ao paciente?', ARRAY['Fazer atividade física intensa', 'Tomar banho quente imediatamente', 'Tomar café forte', 'Não tomar banho nem ingerir gelados por 1 a 2 horas']::TEXT[], 3, 'medium'),
  ('Para ativar o fluxo energético de um meridiano, qual posicionamento dos ímãs deve ser utilizado?', ARRAY['Dois polos norte', 'Norte atrás e Sul à frente', 'Dois polos sul', 'Sul atrás e Norte à frente']::TEXT[], 1, 'medium'),
  ('Qual o principal efeito dos polos alternados?', ARRAY['Sedação profunda', 'Neutralização energética', 'Ativação da circulação de energia e sangue', 'Exclusivamente aquecimento local']::TEXT[], 2, 'medium'),
  ('Na magnetoquiroprática, qual polo é utilizado para auxiliar na correção de desvios vertebrais?', ARRAY['Norte', 'Sul', 'Bipolar', 'Indeterminado']::TEXT[], 0, 'medium'),
  ('Qual é a dosagem indicada de água magnetizada para tratamento?', ARRAY['500 ml por dia', '1 litro por dia', '5 litros por dia', '2 a 4 litros por dia']::TEXT[], 3, 'medium'),
  ('Para tratamento de insônia, qual aplicação é sugerida na apostila?', ARRAY['Polo Sul na nuca', 'Polo Norte no centro da testa por 10 minutos', 'Polo Norte nos pés', 'Ímã bipolar no abdômen']::TEXT[], 1, 'hard'),
  ('O que confere a propriedade magnética aos materiais?', ARRAY['Quantidade de nêutrons', 'Temperatura do material', 'Distribuição dos elétrons e alinhamento molecular', 'Peso molecular']::TEXT[], 2, 'hard'),
  ('Qual é a unidade de medida da densidade de fluxo magnético no Sistema Internacional?', ARRAY['Tesla', 'Gauss', 'Ampère', 'Hertz']::TEXT[], 0, 'hard'),
  ('Um Tesla equivale a:', ARRAY['100 Gauss', '1.000 Gauss', '100.000 Gauss', '10.000 Gauss']::TEXT[], 3, 'hard'),
  ('De que é composta a pastilha de Stiper?', ARRAY['Ferro e cobre', 'Silício cristalizado e celulose vegetal', 'Magnetita e zinco', 'Quartzo e alumínio']::TEXT[], 1, 'hard'),
  ('Qual é a principal ação do Stiper sobre o organismo?', ARRAY['Liberar calor constante', 'Produzir campo magnético permanente', 'Absorver e devolver energia de forma regulada', 'Liberar minerais para a circulação']::TEXT[], 2, 'hard'),
  ('Por quanto tempo, em média, o Stiper permanece atuando após a aplicação?', ARRAY['5 dias', '24 horas', '48 horas', '15 dias']::TEXT[], 0, 'hard'),
  ('O que é Colorpuntura?', ARRAY['Aplicação de agulhas coloridas', 'Técnica de pintura corporal terapêutica', 'Uso de cristais coloridos', 'Utilização de frequências de luz nos pontos e meridianos de acupuntura']::TEXT[], 3, 'hard'),
  ('Segundo a Medicina Chinesa apresentada na apostila, qual cor está associada ao elemento Terra e ao fortalecimento do sistema digestório?', ARRAY['Azul', 'Amarelo', 'Verde', 'Vermelho']::TEXT[], 1, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (10. Técnicas Não Invasivas).', 20;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Técnicas Não Invasivas%';
