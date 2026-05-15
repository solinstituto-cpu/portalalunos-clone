-- Prova: Massagem Terapeutica Integrativa (70 questoes)
-- Disciplina alvo: "Massagem Terapêutica Integrativa Profissional"
-- Execute no SQL Editor do Supabase.

-- 1) Garante a disciplina com acento (evita duplicidade sem acento)
INSERT INTO disciplinas (name, description, status)
SELECT
  'Massagem Terapêutica Integrativa Profissional',
  'Disciplina com foco em anamnese, anatomia basica aplicada, alongamentos e manobras de massagem terapeutica.',
  'ativa'
WHERE NOT EXISTS (
  SELECT 1
  FROM disciplinas
  WHERE name = 'Massagem Terapêutica Integrativa Profissional'
);

-- 2) Insere as 70 questoes em exam_questions
INSERT INTO exam_questions (disciplina_id, question, options, correct_answer, difficulty)
SELECT d.id, q.question, q.options, q.correct_answer, q.difficulty
FROM (
  SELECT id
  FROM disciplinas
  WHERE name = 'Massagem Terapêutica Integrativa Profissional'
  LIMIT 1
) d
CROSS JOIN (VALUES
  ('[M1-Q1] A anamnese tem como principal finalidade:', ARRAY['Registrar dados financeiros', 'Coletar informacoes relevantes sobre a saude do cliente', 'Definir o valor da sessao', 'Preencher cadastro']::TEXT[], 1, 'easy'),
  ('[M1-Q2] O historico de saude deve incluir:', ARRAY['Apenas idade', 'Apenas peso', 'Doencas, tratamentos e queixas atuais', 'Preferencias pessoais']::TEXT[], 2, 'easy'),
  ('[M1-Q3] A escala de dor e utilizada para:', ARRAY['Diagnosticar doencas', 'Comparar clientes', 'Avaliar a intensidade da dor relatada', 'Definir o tempo da sessao']::TEXT[], 2, 'easy'),
  ('[M1-Q4] O mapa corporal serve para:', ARRAY['Avaliar postura', 'Identificar as regioes de dor indicadas pelo cliente', 'Diagnosticar patologias', 'Controlar atendimento']::TEXT[], 1, 'easy'),
  ('[M1-Q5] A assinatura do cliente indica:', ARRAY['Pagamento realizado', 'Concordancia com as informacoes fornecidas', 'Frequencia de sessoes', 'Agendamento']::TEXT[], 1, 'easy'),
  ('[M1-Q6] Informacoes incorretas na anamnese podem:', ARRAY['Nao interferir no atendimento', 'Melhorar o resultado', 'Comprometer a seguranca do atendimento', 'Reduzir o tempo da sessao']::TEXT[], 2, 'easy'),
  ('[M1-Q7] O registro de evolucao deve ser feito:', ARRAY['Apenas no inicio', 'Apenas no final', 'Ao longo das sessoes', 'Nao e necessario']::TEXT[], 2, 'easy'),
  ('[M1-Q8] A investigacao de dor deve considerar:', ARRAY['Apenas intensidade', 'Apenas localizacao', 'Localizacao, intensidade e caracteristicas', 'Apenas duracao']::TEXT[], 2, 'easy'),
  ('[M1-Q9] O profissional deve perguntar sobre medicamentos porque:', ARRAY['E obrigatorio sempre', 'Pode interferir na resposta do corpo a massagem', 'Define o valor da sessao', 'E parte administrativa']::TEXT[], 1, 'easy'),
  ('[M1-Q10] O termo de responsabilidade tem como objetivo:', ARRAY['Garantir resultados', 'Definir horarios', 'Registrar ciencia do cliente sobre o atendimento', 'Organizar agenda']::TEXT[], 2, 'easy'),
  ('[M1-Q11] A presenca de dor deve ser registrada:', ARRAY['Apenas verbalmente', 'No mapa corporal e na ficha de anamnese', 'Apenas mentalmente', 'Apenas no final']::TEXT[], 1, 'easy'),
  ('[M1-Q12] O historico de cirurgias e importante porque:', ARRAY['Define o valor', 'Nao interfere', 'Pode indicar restricoes no atendimento', 'E opcional']::TEXT[], 2, 'easy'),
  ('[M1-Q13] A avaliacao inicial deve ser:', ARRAY['Rapida', 'Superficial', 'Completa e detalhada', 'Opcional']::TEXT[], 2, 'easy'),
  ('[M1-Q14] O objetivo da anamnese e tambem:', ARRAY['Criar vinculo apenas', 'Planejar o atendimento de forma segura', 'Aumentar o tempo da sessao', 'Reduzir esforco']::TEXT[], 1, 'easy'),
  ('[M1-Q15] O cliente deve relatar:', ARRAY['Apenas dor atual', 'Apenas doencas antigas', 'Todo historico relevante de saude', 'Apenas preferencias']::TEXT[], 2, 'easy'),
  ('[M1-Q16] O profissional deve manter os registros:', ARRAY['Apenas na memoria', 'Apenas no inicio', 'Atualizados e organizados', 'Apenas digitais']::TEXT[], 2, 'easy'),
  ('[M1-Q17] A ficha de anamnese auxilia na:', ARRAY['Divulgacao', 'Organizacao do atendimento', 'Venda de produtos', 'Agenda']::TEXT[], 1, 'easy'),
  ('[M1-Q18] A queixa principal do cliente deve ser:', ARRAY['Ignorada', 'Secundaria', 'Prioridade no atendimento', 'Opcional']::TEXT[], 2, 'easy'),
  ('[M1-Q19] A comunicacao durante a anamnese deve ser:', ARRAY['Tecnica e distante', 'Rapida', 'Clara e acolhedora', 'Limitada']::TEXT[], 2, 'easy'),
  ('[M1-Q20] A anamnese deve ser realizada:', ARRAY['Apos a massagem', 'Antes do atendimento', 'Apenas quando necessario', 'No final']::TEXT[], 1, 'easy'),

  ('[M2-Q21] O musculo trapezio esta localizado na:', ARRAY['Coxa', 'Regiao superior das costas e pescoco', 'Abdome', 'Panturrilha']::TEXT[], 1, 'easy'),
  ('[M2-Q22] O quadriceps esta relacionado com:', ARRAY['Braco', 'Parte anterior da coxa', 'Costas', 'Abdome']::TEXT[], 1, 'easy'),
  ('[M2-Q23] Os musculos posteriores da coxa realizam:', ARRAY['Extensao do joelho', 'Flexao do joelho', 'Rotacao do pe', 'Flexao do braco']::TEXT[], 1, 'easy'),
  ('[M2-Q24] O musculo deltoide esta na regiao:', ARRAY['Abdome', 'Ombro', 'Perna', 'Costas']::TEXT[], 1, 'easy'),
  ('[M2-Q25] A panturrilha e composta principalmente por:', ARRAY['Biceps', 'Triceps', 'Gastrocnemio', 'Peitoral']::TEXT[], 2, 'easy'),
  ('[M2-Q26] A regiao cervical corresponde ao:', ARRAY['Abdome', 'Pescoco', 'Torax', 'Quadril']::TEXT[], 1, 'easy'),
  ('[M2-Q27] A regiao lombar esta localizada:', ARRAY['No pescoco', 'No torax', 'Na parte inferior das costas', 'No abdome']::TEXT[], 2, 'easy'),
  ('[M2-Q28] O biceps atua na:', ARRAY['Extensao', 'Flexao do cotovelo', 'Rotacao', 'Aducao']::TEXT[], 1, 'easy'),
  ('[M2-Q29] O triceps atua na:', ARRAY['Flexao', 'Extensao do cotovelo', 'Aducao', 'Rotacao']::TEXT[], 1, 'easy'),
  ('[M2-Q30] O sistema muscular e responsavel por:', ARRAY['Digestao', 'Movimento corporal', 'Respiracao', 'Circulacao']::TEXT[], 1, 'easy'),

  ('[M3-Q31] O alongamento deve respeitar:', ARRAY['Dor intensa', 'Limite do cliente', 'Tempo fixo', 'Forca maxima']::TEXT[], 1, 'easy'),
  ('[M3-Q32] O tempo medio de alongamento e:', ARRAY['5 segundos', '10 segundos', '1 minuto', 'Cerca de 30 segundos']::TEXT[], 3, 'easy'),
  ('[M3-Q33] Alongamentos devem ser realizados de forma:', ARRAY['Rapida', 'Lenta e controlada', 'Brusca', 'Aleatoria']::TEXT[], 1, 'easy'),
  ('[M3-Q34] O retorno do alongamento deve ser:', ARRAY['Rapido', 'Gradual', 'Livre', 'Brusco']::TEXT[], 1, 'easy'),
  ('[M3-Q35] Alongamento inadequado pode causar:', ARRAY['Relaxamento', 'Lesoes', 'Sono', 'Aquecimento']::TEXT[], 1, 'easy'),
  ('[M3-Q36] A respiracao durante o alongamento deve ser:', ARRAY['Presa', 'Natural', 'Rapida', 'Irregular']::TEXT[], 1, 'easy'),
  ('[M3-Q37] O alongamento melhora:', ARRAY['Apenas circulacao', 'Apenas forca', 'Flexibilidade e mobilidade', 'Apenas postura']::TEXT[], 2, 'easy'),
  ('[M3-Q38] Deve-se evitar alongamento em:', ARRAY['Sedentarios', 'Regioes lesionadas', 'Idosos', 'Atletas']::TEXT[], 1, 'easy'),
  ('[M3-Q39] Posicao dorsal significa:', ARRAY['De brucos', 'Deitado de costas', 'De lado', 'Sentado']::TEXT[], 1, 'easy'),
  ('[M3-Q40] Posicao ventral significa:', ARRAY['De costas', 'Deitado de brucos', 'De lado', 'Sentado']::TEXT[], 1, 'easy'),

  ('[M4-Q41] A massagem terapeutica tem como objetivo:', ARRAY['Curar doencas', 'Promover relaxamento e bem-estar', 'Substituir tratamentos', 'Crescimento muscular']::TEXT[], 1, 'easy'),
  ('[M4-Q42] O deslizamento superficial e utilizado para:', ARRAY['Alongar musculos', 'Aquecer os tecidos', 'Causar dor', 'Trabalhar ossos']::TEXT[], 1, 'easy'),
  ('[M4-Q43] O deslizamento profundo atua em:', ARRAY['Pele', 'Camadas mais profundas', 'Ossos', 'Articulacoes']::TEXT[], 1, 'easy'),
  ('[M4-Q44] O amassamento consiste em:', ARRAY['Deslizamento', 'Compressao ritmica do musculo', 'Vibracao', 'Friccao']::TEXT[], 1, 'easy'),
  ('[M4-Q45] A friccao e caracterizada por:', ARRAY['Movimentos longos', 'Movimentos curtos e localizados', 'Vibracao', 'Percussao']::TEXT[], 1, 'easy'),
  ('[M4-Q46] A percussao e realizada com:', ARRAY['Pressao continua', 'Toques ritmicos', 'Deslizamento', 'Alongamento']::TEXT[], 1, 'easy'),
  ('[M4-Q47] A vibracao consiste em:', ARRAY['Pressao forte', 'Movimentos rapidos e leves', 'Amassamento', 'Friccao']::TEXT[], 1, 'easy'),
  ('[M4-Q48] A sequencia da massagem deve ser:', ARRAY['Aleatoria', 'Organizada e logica', 'Rapida', 'Livre']::TEXT[], 1, 'easy'),
  ('[M4-Q49] Antes de iniciar na cabeca, deve-se:', ARRAY['Aplicar oleo', 'Solicitar autorizacao', 'Pressionar', 'Iniciar direto']::TEXT[], 1, 'easy'),
  ('[M4-Q50] A massagem na face segue direcao:', ARRAY['Laterais para centro', 'Centro para laterais', 'Vertical', 'Aleatoria']::TEXT[], 1, 'easy'),
  ('[M4-Q51] A massagem abdominal deve seguir:', ARRAY['Anti-horario', 'Sentido horario', 'Vertical', 'Livre']::TEXT[], 1, 'easy'),
  ('[M4-Q52] A repeticao das manobras ocorre em media:', ARRAY['2 vezes', '10 vezes', '4 a 8 vezes', '20 vezes']::TEXT[], 2, 'easy'),
  ('[M4-Q53] A pressao aplicada deve ser:', ARRAY['Igual para todos', 'Adaptada ao cliente', 'Sempre forte', 'Sempre leve']::TEXT[], 1, 'easy'),
  ('[M4-Q54] A comunicacao durante a massagem deve ser:', ARRAY['Ausente', 'Constante e adequada', 'Rapida', 'Tecnica apenas']::TEXT[], 1, 'easy'),
  ('[M4-Q55] O ambiente deve ser:', ARRAY['Barulhento', 'Confortavel e tranquilo', 'Iluminado forte', 'Frio']::TEXT[], 1, 'easy'),
  ('[M4-Q56] A postura do terapeuta deve ser:', ARRAY['Relaxada demais', 'Adequada e ergonomica', 'Curvada', 'Rigida']::TEXT[], 1, 'easy'),
  ('[M4-Q57] O uso de oleo serve para:', ARRAY['Decorar', 'Facilitar o deslizamento', 'Aquecer ambiente', 'Limpar pele']::TEXT[], 1, 'easy'),
  ('[M4-Q58] A finalizacao da massagem deve ser:', ARRAY['Rapida', 'Suave e gradual', 'Forte', 'Brusca']::TEXT[], 1, 'easy'),
  ('[M4-Q59] A regiao dorsal refere-se:', ARRAY['Abdome', 'Costas', 'Face', 'Peito']::TEXT[], 1, 'easy'),
  ('[M4-Q60] Decubito ventral significa:', ARRAY['De costas', 'De brucos', 'De lado', 'Sentado']::TEXT[], 1, 'easy'),
  ('[M4-Q61] Decubito dorsal significa:', ARRAY['De brucos', 'De costas', 'De lado', 'Sentado']::TEXT[], 1, 'easy'),
  ('[M4-Q62] A massagem deve respeitar:', ARRAY['Tempo fixo', 'Condicoes do cliente', 'Velocidade', 'Tecnica unica']::TEXT[], 1, 'easy'),
  ('[M4-Q63] A intensidade deve ser:', ARRAY['Sempre forte', 'Progressiva', 'Sempre leve', 'Aleatoria']::TEXT[], 1, 'easy'),
  ('[M4-Q64] O objetivo da sequencia e:', ARRAY['Rapidez', 'Organizacao do atendimento', 'Estetica', 'Tempo']::TEXT[], 1, 'easy'),
  ('[M4-Q65] A massagem nas costas deve seguir:', ARRAY['Aleatoria', 'Direcao organizada dos movimentos', 'Rapida', 'Livre']::TEXT[], 1, 'easy'),
  ('[M4-Q66] A regiao cervical exige:', ARRAY['Pressao intensa', 'Cuidado e suavidade', 'Vibracao forte', 'Percussao intensa']::TEXT[], 1, 'easy'),
  ('[M4-Q67] A massagem nos pes envolve:', ARRAY['Apenas pressao', 'Movimentos variados', 'Apenas deslizamento', 'Apenas vibracao']::TEXT[], 1, 'easy'),
  ('[M4-Q68] O ritmo da massagem deve ser:', ARRAY['Irregular', 'Constante e harmonioso', 'Rapido', 'Aleatorio']::TEXT[], 1, 'easy'),
  ('[M4-Q69] A adaptacao da tecnica depende:', ARRAY['Do tempo', 'Da resposta do cliente', 'Do ambiente', 'Do valor']::TEXT[], 1, 'easy'),
  ('[M4-Q70] O objetivo final da massagem e:', ARRAY['Cansaco', 'Relaxamento e equilibrio', 'Dor', 'Pressao']::TEXT[], 1, 'easy')
) AS q(question, options, correct_answer, difficulty);

-- Dica de validacao:
-- SELECT id, name FROM disciplinas WHERE name ILIKE '%Massagem%Terap%Integrativa%Profissional%';
-- SELECT COUNT(*) FROM exam_questions WHERE disciplina_id = (SELECT id FROM disciplinas WHERE name = 'Massagem Terapêutica Integrativa Profissional' LIMIT 1);

