-- =============================================================================
-- PROVA (banco de questões): Empreendedorismo
-- Disciplina: EAD - Empreendedorismo
-- Curso: Naturopatia e Terapias Holísticas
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
  WHERE lower(trim(name)) = lower(trim('Naturopatia e Terapias Holísticas'))
  LIMIT 1;

  IF v_course_id IS NULL THEN
    RAISE EXCEPTION 'Curso "Naturopatia e Terapias Holísticas" não encontrado.';
  END IF;

  SELECT id INTO v_disciplina_id
  FROM public.disciplinas
  WHERE lower(trim(name)) = lower(trim('EAD - Empreendedorismo'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('EAD - Empreendedorismo'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "EAD - Empreendedorismo" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND question IN (
    'Segundo Dornelas (2001), quem é o empreendedor?',
    'Qual o conceito de Organização segundo Maximiano (2009)?',
    'O que compõe os tradicionais 4 P''s do Marketing?',
    'Na análise SWOT (FOFA), o que representam as Forças?',
    'Qual característica é comum aos empreendedores?',
    'O termo Know-How refere-se a:',
    'Qual dos itens abaixo é considerado um pecado capital da administração?',
    'O que caracteriza a intangibilidade dos serviços?',
    'O que define a missão de uma empresa?',
    'A segmentação demográfica utiliza critérios como:',
    'O Marketing Pessoal está relacionado a:',
    'Qual dos itens abaixo é considerado motivo para o sucesso de uma empresa?',
    'O marketing inicia-se:',
    'A análise SWOT também é conhecida como:',
    'Qual é o foco da segmentação geográfica?',
    'Diferentemente da venda, o marketing busca:',
    'O que significa inseparabilidade nos serviços?',
    'Na análise SWOT, as ameaças representam:',
    'Um bom comunicador é aquele que:',
    'O investimento fixo faz parte da:',
    'O que é um Plano de Negócios?',
    'A segmentação psicográfica baseia-se em:',
    'Qual a principal função da análise de mercado?',
    'O conceito de perecibilidade dos serviços significa que:',
    'A variabilidade dos serviços ocorre porque:',
    'De acordo com a legislação vigente, terapeutas holísticos e massoterapeutas:',
    'Qual o CBO do Terapeuta Holístico?',
    'Ao identificar fraquezas na análise SWOT, deve-se analisar:',
    'A análise financeira da empresa inclui:',
    'No composto de marketing, a Praça refere-se a:',
    'Segundo Caravantes (2006), a administração busca atingir objetivos de forma:',
    'Para Schumpeter (1949), o empreendedor é aquele que:',
    'Qual exemplo representa um custo variável?',
    'Qual portaria aprovou a Política Nacional de Práticas Integrativas e Complementares (PNPIC)?',
    'Qual o principal CNAE indicado para as atividades terapêuticas?',
    'Qual das práticas abaixo é integrante das PICs no SUS?',
    'Qual dos itens abaixo NÃO faz parte da análise financeira apresentada na apostila?',
    'Na descrição da empresa, uma das perguntas que deve ser respondida é:',
    'Qual das perguntas deve ser respondida ao definir a missão e os objetivos da empresa?',
    'Qual é a sequência correta do processo empreendedor?'
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Segundo Dornelas (2001), quem é o empreendedor?', ARRAY['Um profissional que evita riscos e mudanças.', 'Aquele que faz acontecer, antecipa-se aos fatos e tem visão futura.', 'Alguém que apenas executa ordens de terceiros.', 'Um gestor focado exclusivamente no passado.']::TEXT[], 1, 'easy'),
  ('Qual o conceito de Organização segundo Maximiano (2009)?', ARRAY['Um grupo de pessoas sem objetivos definidos.', 'Uma combinação de esforços individuais para realizar propósitos coletivos.', 'Uma estrutura voltada apenas para objetivos individuais.', 'Um conjunto de recursos materiais.']::TEXT[], 1, 'easy'),
  ('O que compõe os tradicionais 4 P''s do Marketing?', ARRAY['Pessoas, Processos, Perfil e Planejamento.', 'Planejamento, Produto, Público e Praça.', 'Produto, Preço, Praça e Promoção.', 'Promoção, Público, Produto e Posicionamento.']::TEXT[], 2, 'easy'),
  ('Na análise SWOT (FOFA), o que representam as Forças?', ARRAY['Ameaças externas.', 'Pontos fortes do ambiente interno.', 'Oportunidades de mercado.', 'Problemas financeiros da empresa.']::TEXT[], 1, 'easy'),
  ('Qual característica é comum aos empreendedores?', ARRAY['Evitar riscos.', 'Desistir diante dos erros.', 'Manter sempre as mesmas estratégias.', 'Transformar erros em lições.']::TEXT[], 3, 'easy'),
  ('O termo Know-How refere-se a:', ARRAY['Saber como realizar uma determinada atividade.', 'Capital disponível para investimento.', 'Quantidade de clientes atendidos.', 'Localização da empresa.']::TEXT[], 0, 'easy'),
  ('Qual dos itens abaixo é considerado um pecado capital da administração?', ARRAY['Fazer um plano de negócios.', 'Controlar os gastos.', 'Usar o dinheiro da empresa para despesas pessoais.', 'Planejar investimentos.']::TEXT[], 2, 'medium'),
  ('O que caracteriza a intangibilidade dos serviços?', ARRAY['Possibilidade de armazenamento.', 'Não podem ser vistos ou tocados antes da compra.', 'São produzidos em série.', 'São independentes do prestador.']::TEXT[], 1, 'medium'),
  ('O que define a missão de uma empresa?', ARRAY['O lucro esperado.', 'A visão de futuro.', 'Os valores da empresa.', 'Sua razão de existir e as necessidades que atende.']::TEXT[], 3, 'medium'),
  ('A segmentação demográfica utiliza critérios como:', ARRAY['Estilo de vida.', 'Região geográfica.', 'Idade, renda, gênero e escolaridade.', 'Hábitos de consumo.']::TEXT[], 2, 'medium'),
  ('O Marketing Pessoal está relacionado a:', ARRAY['Trabalhar a imagem, postura e conduta profissional.', 'Investir apenas em publicidade.', 'Fazer muitas publicações em redes sociais.', 'Realizar vendas agressivas.']::TEXT[], 0, 'medium'),
  ('Qual dos itens abaixo é considerado motivo para o sucesso de uma empresa?', ARRAY['Concorrência reduzida.', 'Perseverança e persistência.', 'Baixa tributação.', 'Centralização das funções.']::TEXT[], 1, 'medium'),
  ('O marketing inicia-se:', ARRAY['Após a venda.', 'No momento da entrega do serviço.', 'Quando o cliente reclama.', 'Antes mesmo da definição do produto ou serviço.']::TEXT[], 3, 'hard'),
  ('A análise SWOT também é conhecida como:', ARRAY['FAMA.', 'FOGO.', 'FOFA.', 'FATO.']::TEXT[], 2, 'hard'),
  ('Qual é o foco da segmentação geográfica?', ARRAY['Estilo de vida.', 'Regiões e características locais.', 'Faixa etária.', 'Classe social.']::TEXT[], 1, 'hard'),
  ('Diferentemente da venda, o marketing busca:', ARRAY['Criar, comunicar e entregar valor ao cliente.', 'Apenas aumentar o faturamento.', 'Promover descontos.', 'Realizar propaganda.']::TEXT[], 0, 'hard'),
  ('O que significa inseparabilidade nos serviços?', ARRAY['O serviço pode ser armazenado.', 'É produzido e consumido simultaneamente.', 'Possui padrão fixo.', 'Independe do cliente.']::TEXT[], 1, 'hard'),
  ('Na análise SWOT, as ameaças representam:', ARRAY['Pontos fortes internos.', 'Fraquezas internas.', 'Oportunidades externas.', 'Fatores externos que podem prejudicar a empresa.']::TEXT[], 3, 'hard'),
  ('Um bom comunicador é aquele que:', ARRAY['Fala constantemente.', 'Faz muitas publicações.', 'Consegue ser compreendido e transmitir boas ideias.', 'Faz muitas ligações.']::TEXT[], 2, 'hard'),
  ('O investimento fixo faz parte da:', ARRAY['Estratégia de marketing.', 'Análise financeira.', 'Missão empresarial.', 'Segmentação de mercado.']::TEXT[], 1, 'hard'),
  ('O que é um Plano de Negócios?', ARRAY['Um documento que estrutura ideias e avalia a viabilidade do negócio.', 'Um contrato social da empresa.', 'Um material publicitário.', 'Um cadastro de clientes.']::TEXT[], 0, 'hard'),
  ('A segmentação psicográfica baseia-se em:', ARRAY['Localização geográfica.', 'Faixa etária.', 'Estilo de vida, personalidade e classe social.', 'Escolaridade e renda.']::TEXT[], 2, 'hard'),
  ('Qual a principal função da análise de mercado?', ARRAY['Definir salários dos colaboradores.', 'Identificar o mercado-alvo e o perfil do cliente.', 'Escolher a decoração da clínica.', 'Calcular impostos.']::TEXT[], 1, 'hard'),
  ('O conceito de perecibilidade dos serviços significa que:', ARRAY['Os serviços podem ser armazenados.', 'Os serviços possuem validade limitada.', 'Os serviços são descartáveis.', 'Os serviços não podem ser estocados.']::TEXT[], 3, 'hard'),
  ('A variabilidade dos serviços ocorre porque:', ARRAY['A qualidade pode variar conforme quem, onde e quando executa o serviço.', 'Os preços mudam diariamente.', 'O governo altera as regras frequentemente.', 'Os clientes são diferentes.']::TEXT[], 0, 'hard'),
  ('De acordo com a legislação vigente, terapeutas holísticos e massoterapeutas:', ARRAY['Devem ser obrigatoriamente MEI.', 'Não podem ser enquadrados como MEI devido à exigência de conhecimento técnico.', 'Precisam atuar apenas como funcionários.', 'Não podem abrir empresa.']::TEXT[], 1, 'hard'),
  ('Qual o CBO do Terapeuta Holístico?', ARRAY['3221-20', '3221-05', '3221-25', '8690-9/01']::TEXT[], 2, 'hard'),
  ('Ao identificar fraquezas na análise SWOT, deve-se analisar:', ARRAY['Apenas os concorrentes.', 'Apenas fatores econômicos.', 'Somente oportunidades.', 'Aspectos internos que aumentam custos ou reduzem vendas.']::TEXT[], 3, 'hard'),
  ('A análise financeira da empresa inclui:', ARRAY['Apenas o controle das redes sociais.', 'Apenas o cadastro dos clientes.', 'O histórico escolar dos colaboradores.', 'Indicadores de desempenho, recursos necessários e prazo de retorno do investimento.']::TEXT[], 3, 'hard'),
  ('No composto de marketing, a Praça refere-se a:', ARRAY['Distribuição, localização e disponibilidade dos serviços.', 'Política de preços.', 'Comunicação da empresa.', 'Desenvolvimento do produto.']::TEXT[], 0, 'hard'),
  ('Segundo Caravantes (2006), a administração busca atingir objetivos de forma:', ARRAY['Rápida e econômica.', 'Eficiente, eficaz e efetiva.', 'Centralizada.', 'Empírica.']::TEXT[], 1, 'hard'),
  ('Para Schumpeter (1949), o empreendedor é aquele que:', ARRAY['Mantém a ordem econômica existente.', 'Segue modelos já estabelecidos.', 'Introduz inovações que transformam a economia.', 'Atua apenas no comércio.']::TEXT[], 2, 'hard'),
  ('Qual exemplo representa um custo variável?', ARRAY['Comissão sobre vendas.', 'Retirada dos sócios.', 'Aluguel da clínica.', 'IPTU.']::TEXT[], 0, 'hard'),
  ('Qual portaria aprovou a Política Nacional de Práticas Integrativas e Complementares (PNPIC)?', ARRAY['Portaria nº 702/2018.', 'Portaria nº 849/2017.', 'Portaria nº 633/2017.', 'Portaria GM nº 971/2006.']::TEXT[], 3, 'hard'),
  ('Qual o principal CNAE indicado para as atividades terapêuticas?', ARRAY['3221-25', '8690-9/01', '3221-05', '134']::TEXT[], 1, 'hard'),
  ('Qual das práticas abaixo é integrante das PICs no SUS?', ARRAY['Astrologia Terapêutica', 'Reiki', 'Numerologia', 'Tarologia']::TEXT[], 1, 'hard'),
  ('Qual dos itens abaixo NÃO faz parte da análise financeira apresentada na apostila?', ARRAY['Rentabilidade.', 'Lucratividade.', 'Margem de contribuição.', 'Histórico escolar dos colaboradores.']::TEXT[], 3, 'hard'),
  ('Na descrição da empresa, uma das perguntas que deve ser respondida é:', ARRAY['Qual a cor da marca?', 'Quantos funcionários existem?', 'Em que estágio de vida está a empresa?', 'Qual o valor do aluguel.']::TEXT[], 2, 'hard'),
  ('Qual das perguntas deve ser respondida ao definir a missão e os objetivos da empresa?', ARRAY['Qual a cor da logomarca?', 'Quantos funcionários terão férias em janeiro?', 'Quem são os concorrentes diretos do negócio?', 'Qual o modelo do computador utilizado?']::TEXT[], 2, 'hard'),
  ('Qual é a sequência correta do processo empreendedor?', ARRAY['Identificar ideias, avaliar oportunidades, desenvolver o plano de negócios, captar recursos e gerenciar a empresa.', 'Gerenciar, captar recursos, identificar ideias e desenvolver o plano.', 'Captar recursos, gerenciar e depois avaliar oportunidades.', 'Avaliar oportunidades, captar recursos e identificar ideias.']::TEXT[], 0, 'hard')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (EAD - Empreendedorismo).', 40;
END $$;

SELECT COUNT(*) AS total_questoes
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Empreendedorismo%';
