/**
 * Gera supabase-exam-questions-empreendedorismo-ead.sql
 * Uso: node scripts/gen-empreendedorismo-exam-sql.js
 */
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const DISCIPLINA = 'EAD - Empreendedorismo';
const CURSO = 'Naturopatia e Terapias Holísticas';

const questions = [
  [
    'Segundo Dornelas (2001), quem é o empreendedor?',
    [
      'Um profissional que evita riscos e mudanças.',
      'Aquele que faz acontecer, antecipa-se aos fatos e tem visão futura.',
      'Alguém que apenas executa ordens de terceiros.',
      'Um gestor focado exclusivamente no passado.',
    ],
    1,
    'easy',
  ],
  [
    'Qual o conceito de Organização segundo Maximiano (2009)?',
    [
      'Um grupo de pessoas sem objetivos definidos.',
      'Uma combinação de esforços individuais para realizar propósitos coletivos.',
      'Uma estrutura voltada apenas para objetivos individuais.',
      'Um conjunto de recursos materiais.',
    ],
    1,
    'easy',
  ],
  [
    "O que compõe os tradicionais 4 P's do Marketing?",
    [
      'Pessoas, Processos, Perfil e Planejamento.',
      'Planejamento, Produto, Público e Praça.',
      'Produto, Preço, Praça e Promoção.',
      'Promoção, Público, Produto e Posicionamento.',
    ],
    2,
    'easy',
  ],
  [
    'Na análise SWOT (FOFA), o que representam as Forças?',
    [
      'Ameaças externas.',
      'Pontos fortes do ambiente interno.',
      'Oportunidades de mercado.',
      'Problemas financeiros da empresa.',
    ],
    1,
    'easy',
  ],
  [
    'Qual característica é comum aos empreendedores?',
    [
      'Evitar riscos.',
      'Desistir diante dos erros.',
      'Manter sempre as mesmas estratégias.',
      'Transformar erros em lições.',
    ],
    3,
    'easy',
  ],
  [
    'O termo Know-How refere-se a:',
    [
      'Saber como realizar uma determinada atividade.',
      'Capital disponível para investimento.',
      'Quantidade de clientes atendidos.',
      'Localização da empresa.',
    ],
    0,
    'easy',
  ],
  [
    'Qual dos itens abaixo é considerado um pecado capital da administração?',
    [
      'Fazer um plano de negócios.',
      'Controlar os gastos.',
      'Usar o dinheiro da empresa para despesas pessoais.',
      'Planejar investimentos.',
    ],
    2,
    'medium',
  ],
  [
    'O que caracteriza a intangibilidade dos serviços?',
    [
      'Possibilidade de armazenamento.',
      'Não podem ser vistos ou tocados antes da compra.',
      'São produzidos em série.',
      'São independentes do prestador.',
    ],
    1,
    'medium',
  ],
  [
    'O que define a missão de uma empresa?',
    [
      'O lucro esperado.',
      'A visão de futuro.',
      'Os valores da empresa.',
      'Sua razão de existir e as necessidades que atende.',
    ],
    3,
    'medium',
  ],
  [
    'A segmentação demográfica utiliza critérios como:',
    [
      'Estilo de vida.',
      'Região geográfica.',
      'Idade, renda, gênero e escolaridade.',
      'Hábitos de consumo.',
    ],
    2,
    'medium',
  ],
  [
    'O Marketing Pessoal está relacionado a:',
    [
      'Trabalhar a imagem, postura e conduta profissional.',
      'Investir apenas em publicidade.',
      'Fazer muitas publicações em redes sociais.',
      'Realizar vendas agressivas.',
    ],
    0,
    'medium',
  ],
  [
    'Qual dos itens abaixo é considerado motivo para o sucesso de uma empresa?',
    [
      'Concorrência reduzida.',
      'Perseverança e persistência.',
      'Baixa tributação.',
      'Centralização das funções.',
    ],
    1,
    'medium',
  ],
  [
    'O marketing inicia-se:',
    [
      'Após a venda.',
      'No momento da entrega do serviço.',
      'Quando o cliente reclama.',
      'Antes mesmo da definição do produto ou serviço.',
    ],
    3,
    'hard',
  ],
  [
    'A análise SWOT também é conhecida como:',
    ['FAMA.', 'FOGO.', 'FOFA.', 'FATO.'],
    2,
    'hard',
  ],
  [
    'Qual é o foco da segmentação geográfica?',
    [
      'Estilo de vida.',
      'Regiões e características locais.',
      'Faixa etária.',
      'Classe social.',
    ],
    1,
    'hard',
  ],
  [
    'Diferentemente da venda, o marketing busca:',
    [
      'Criar, comunicar e entregar valor ao cliente.',
      'Apenas aumentar o faturamento.',
      'Promover descontos.',
      'Realizar propaganda.',
    ],
    0,
    'hard',
  ],
  [
    'O que significa inseparabilidade nos serviços?',
    [
      'O serviço pode ser armazenado.',
      'É produzido e consumido simultaneamente.',
      'Possui padrão fixo.',
      'Independe do cliente.',
    ],
    1,
    'hard',
  ],
  [
    'Na análise SWOT, as ameaças representam:',
    [
      'Pontos fortes internos.',
      'Fraquezas internas.',
      'Oportunidades externas.',
      'Fatores externos que podem prejudicar a empresa.',
    ],
    3,
    'hard',
  ],
  [
    'Um bom comunicador é aquele que:',
    [
      'Fala constantemente.',
      'Faz muitas publicações.',
      'Consegue ser compreendido e transmitir boas ideias.',
      'Faz muitas ligações.',
    ],
    2,
    'hard',
  ],
  [
    'O investimento fixo faz parte da:',
    [
      'Estratégia de marketing.',
      'Análise financeira.',
      'Missão empresarial.',
      'Segmentação de mercado.',
    ],
    1,
    'hard',
  ],
  [
    'O que é um Plano de Negócios?',
    [
      'Um documento que estrutura ideias e avalia a viabilidade do negócio.',
      'Um contrato social da empresa.',
      'Um material publicitário.',
      'Um cadastro de clientes.',
    ],
    0,
    'hard',
  ],
  [
    'A segmentação psicográfica baseia-se em:',
    [
      'Localização geográfica.',
      'Faixa etária.',
      'Estilo de vida, personalidade e classe social.',
      'Escolaridade e renda.',
    ],
    2,
    'hard',
  ],
  [
    'Qual a principal função da análise de mercado?',
    [
      'Definir salários dos colaboradores.',
      'Identificar o mercado-alvo e o perfil do cliente.',
      'Escolher a decoração da clínica.',
      'Calcular impostos.',
    ],
    1,
    'hard',
  ],
  [
    'O conceito de perecibilidade dos serviços significa que:',
    [
      'Os serviços podem ser armazenados.',
      'Os serviços possuem validade limitada.',
      'Os serviços são descartáveis.',
      'Os serviços não podem ser estocados.',
    ],
    3,
    'hard',
  ],
  [
    'A variabilidade dos serviços ocorre porque:',
    [
      'A qualidade pode variar conforme quem, onde e quando executa o serviço.',
      'Os preços mudam diariamente.',
      'O governo altera as regras frequentemente.',
      'Os clientes são diferentes.',
    ],
    0,
    'hard',
  ],
  [
    'De acordo com a legislação vigente, terapeutas holísticos e massoterapeutas:',
    [
      'Devem ser obrigatoriamente MEI.',
      'Não podem ser enquadrados como MEI devido à exigência de conhecimento técnico.',
      'Precisam atuar apenas como funcionários.',
      'Não podem abrir empresa.',
    ],
    1,
    'hard',
  ],
  [
    'Qual o CBO do Terapeuta Holístico?',
    ['3221-20', '3221-05', '3221-25', '8690-9/01'],
    2,
    'hard',
  ],
  [
    'Ao identificar fraquezas na análise SWOT, deve-se analisar:',
    [
      'Apenas os concorrentes.',
      'Apenas fatores econômicos.',
      'Somente oportunidades.',
      'Aspectos internos que aumentam custos ou reduzem vendas.',
    ],
    3,
    'hard',
  ],
  [
    'A análise financeira da empresa inclui:',
    [
      'Apenas o controle das redes sociais.',
      'Apenas o cadastro dos clientes.',
      'O histórico escolar dos colaboradores.',
      'Indicadores de desempenho, recursos necessários e prazo de retorno do investimento.',
    ],
    3,
    'hard',
  ],
  [
    'No composto de marketing, a Praça refere-se a:',
    [
      'Distribuição, localização e disponibilidade dos serviços.',
      'Política de preços.',
      'Comunicação da empresa.',
      'Desenvolvimento do produto.',
    ],
    0,
    'hard',
  ],
  [
    'Segundo Caravantes (2006), a administração busca atingir objetivos de forma:',
    [
      'Rápida e econômica.',
      'Eficiente, eficaz e efetiva.',
      'Centralizada.',
      'Empírica.',
    ],
    1,
    'hard',
  ],
  [
    'Para Schumpeter (1949), o empreendedor é aquele que:',
    [
      'Mantém a ordem econômica existente.',
      'Segue modelos já estabelecidos.',
      'Introduz inovações que transformam a economia.',
      'Atua apenas no comércio.',
    ],
    2,
    'hard',
  ],
  [
    'Qual exemplo representa um custo variável?',
    ['Comissão sobre vendas.', 'Retirada dos sócios.', 'Aluguel da clínica.', 'IPTU.'],
    0,
    'hard',
  ],
  [
    'Qual portaria aprovou a Política Nacional de Práticas Integrativas e Complementares (PNPIC)?',
    ['Portaria nº 702/2018.', 'Portaria nº 849/2017.', 'Portaria nº 633/2017.', 'Portaria GM nº 971/2006.'],
    3,
    'hard',
  ],
  [
    'Qual o principal CNAE indicado para as atividades terapêuticas?',
    ['3221-25', '8690-9/01', '3221-05', '134'],
    1,
    'hard',
  ],
  [
    'Qual das práticas abaixo é integrante das PICs no SUS?',
    ['Astrologia Terapêutica', 'Reiki', 'Numerologia', 'Tarologia'],
    1,
    'hard',
  ],
  [
    'Qual dos itens abaixo NÃO faz parte da análise financeira apresentada na apostila?',
    [
      'Rentabilidade.',
      'Lucratividade.',
      'Margem de contribuição.',
      'Histórico escolar dos colaboradores.',
    ],
    3,
    'hard',
  ],
  [
    'Na descrição da empresa, uma das perguntas que deve ser respondida é:',
    [
      'Qual a cor da marca?',
      'Quantos funcionários existem?',
      'Em que estágio de vida está a empresa?',
      'Qual o valor do aluguel.',
    ],
    2,
    'hard',
  ],
  [
    'Qual das perguntas deve ser respondida ao definir a missão e os objetivos da empresa?',
    [
      'Qual a cor da logomarca?',
      'Quantos funcionários terão férias em janeiro?',
      'Quem são os concorrentes diretos do negócio?',
      'Qual o modelo do computador utilizado?',
    ],
    2,
    'hard',
  ],
  [
    'Qual é a sequência correta do processo empreendedor?',
    [
      'Identificar ideias, avaliar oportunidades, desenvolver o plano de negócios, captar recursos e gerenciar a empresa.',
      'Gerenciar, captar recursos, identificar ideias e desenvolver o plano.',
      'Captar recursos, gerenciar e depois avaliar oportunidades.',
      'Avaliar oportunidades, captar recursos e identificar ideias.',
    ],
    0,
    'hard',
  ],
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
-- PROVA (banco de questões): Empreendedorismo
-- Disciplina: ${DISCIPLINA}
-- Curso: ${CURSO}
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
WHERE d.name ILIKE '%Empreendedorismo%';
`;

const out = join(__dirname, '..', 'supabase-exam-questions-empreendedorismo-ead.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
