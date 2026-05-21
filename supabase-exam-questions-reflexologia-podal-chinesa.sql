-- =============================================================================
-- Prova: Reflexologia Podal Chinesa (78 questoes, multipla escolha A-D)
-- Disciplina alvo: "Reflexologia Podal Chinesa"
-- Execute no SQL Editor do Supabase (apos existir tabela exam_questions).
--
-- correct_answer: indice 0-based (A=0, B=1, C=2, D=3).
-- Idempotencia: remove todas as questoes desta disciplina antes de inserir (reexecucao segura).
-- =============================================================================

INSERT INTO disciplinas (name, description, status)
SELECT
  'Reflexologia Podal Chinesa',
  'Reflexologia podal na visao da Medicina Tradicional Chinesa (material teorico).',
  'ativa'
WHERE NOT EXISTS (
  SELECT 1 FROM disciplinas WHERE name = 'Reflexologia Podal Chinesa'
);

DELETE FROM exam_questions
WHERE disciplina_id = (SELECT id FROM disciplinas WHERE name = 'Reflexologia Podal Chinesa' LIMIT 1);

INSERT INTO exam_questions (disciplina_id, question, options, correct_answer, difficulty)
SELECT d.id, q.question, q.options, q.correct_answer, q.difficulty
FROM (
  SELECT id FROM disciplinas WHERE name = 'Reflexologia Podal Chinesa' LIMIT 1
) d
CROSS JOIN (VALUES
  ('Qual é considerada uma componente essencial da Medicina Tradicional Chinesa, utilizada para auxiliar na prevenção e tratamento de patologias?', ARRAY['Aromaterapia', 'Reflexologia Podal Chinesa', 'Fitoterapia Ayurvédica', 'Cromoterapia']::TEXT[], 1, 'medium'),
  ('De acordo com a tradição chinesa, quais são os dois pilares da vitalidade promovidos pela reflexologia?', ARRAY['Ar e fogo', 'Energia (Qi) e Sangue (Xué)', 'Pensamento e ação', 'Descanso e dieta']::TEXT[], 1, 'medium'),
  ('Em que ano o Dr. Wang Wei possuía uma figura humana fundida em bronze com marcações dos pontos de acupuntura?', ARRAY['2330 a.C.', '1582 d.C.', '1017 d.C.', '1900 d.C.']::TEXT[], 2, 'medium'),
  ('Qual civilização possui o registro arqueológico mais antigo relacionado à prática de massagem nos pés?', ARRAY['Chinesa', 'Indiana', 'Egípcia', 'Grega']::TEXT[], 2, 'medium'),
  ('Quem sistematizou a reflexologia dividindo o corpo em 10 zonas longitudinais?', ARRAY['Dra. Eunice Ingham', 'Dr. William Fitzgerald', 'Dr. P. Nogier', 'Dr. Adamus']::TEXT[], 1, 'medium'),
  ('O livro "A história que os pés podem contar" foi escrito por:', ARRAY['Dr. Wang Wei', 'Dr. A''tatis', 'Dra. Eunice Ingham', 'Dr. Fitzgerald']::TEXT[], 2, 'medium'),
  ('Qual o objetivo central da Reflexologia Podal Chinesa?', ARRAY['Curar doenças infecciosas', 'Promover o retorno ao estado de equilíbrio do organismo', 'Substituir a medicina convencional', 'Realizar diagnósticos médicos']::TEXT[], 1, 'medium'),
  ('Na visão de Wang Wei, por que a pressão é aplicada especificamente nos pés?', ARRAY['Por serem a parte menos sensível do corpo', 'Porque pelos pés passam os principais meridianos de energia', 'Apenas por conforto do paciente', 'Porque os pés não possuem terminações nervosas']::TEXT[], 1, 'medium'),
  ('O princípio "é melhor prevenir do que remediar" orienta:', ARRAY['Apenas a acupuntura', 'Toda a prática reflexológica', 'Apenas o escalda-pés', 'Apenas a medicina ocidental']::TEXT[], 1, 'medium'),
  ('O termo "Qi" significa:', ARRAY['Sangue', 'Energia vital', 'Músculo', 'Osso']::TEXT[], 1, 'medium'),
  ('Em 1582, quais médicos publicaram o primeiro livro sobre "Terapia por Zonas"?', ARRAY['Fitzgerald e Ingham', 'Adamus e A''tatis', 'Nogier e Wei', 'Wang e Xué']::TEXT[], 1, 'medium'),
  ('A reflexologia é considerada uma técnica:', ARRAY['Invasiva e medicamentosa', 'Natural e auxiliar na prevenção de patologias', 'Exclusivamente estética', 'Apenas esportiva']::TEXT[], 1, 'medium'),
  ('Qual nível da reflexologia atua na redução da ansiedade e do estresse?', ARRAY['Fisiológico', 'Psicológico', 'Estrutural', 'Muscular']::TEXT[], 1, 'medium'),
  ('A técnica de Wang Wei combinava pressão nos pés com:', ARRAY['Cirurgias', 'Agulhas de acupuntura', 'Dietas rigorosas', 'Exercícios físicos']::TEXT[], 1, 'medium'),
  ('Segundo o material, os reflexos dos pés durante a caminhada:', ARRAY['São inibidos', 'São estimulados naturalmente pela pressão corporal', 'Perdem sensibilidade', 'Tornam-se prejudiciais']::TEXT[], 1, 'medium'),
  ('Quantos ossos compõem o pé humano?', ARRAY['20', '26', '32', '14']::TEXT[], 1, 'medium'),
  ('O tarso é composto por quantos ossos?', ARRAY['5', '7', '10', '14']::TEXT[], 1, 'medium'),
  ('Qual é o nome técnico do dedão do pé?', ARRAY['Calcâneo', 'Tálus', 'Hálux', 'Falange']::TEXT[], 2, 'medium'),
  ('Quais são os dois principais ossos do tarso?', ARRAY['Cuboide e Navicular', 'Calcâneo e Tálus', 'Metatarso e Falange', 'Sesamoide e Navicular']::TEXT[], 1, 'medium'),
  ('Na reflexologia, o calcâneo corresponde principalmente às áreas:', ARRAY['Cranianas', 'Pélvicas e lombares', 'Torácicas', 'Cervicais']::TEXT[], 1, 'medium'),
  ('Onde se localiza a linha do diafragma no pé?', ARRAY['No calcanhar', 'Na base dos metatarsos', 'Nas pontas dos dedos', 'Na borda lateral']::TEXT[], 1, 'medium'),
  ('Quantas falanges existem em cada pé?', ARRAY['5', '7', '14', '10']::TEXT[], 2, 'medium'),
  ('Qual osso conecta o pé à perna pela articulação do tornozelo?', ARRAY['Calcâneo', 'Tálus', 'Cuboide', 'Navicular']::TEXT[], 1, 'medium'),
  ('A borda medial do pé está associada a qual estrutura reflexológica?', ARRAY['Ombros', 'Coluna vertebral', 'Sistema digestivo', 'Quadril']::TEXT[], 1, 'medium'),
  ('A borda lateral relaciona-se principalmente a:', ARRAY['Ombros, braços e quadril', 'Cérebro e olhos', 'Pulmões e coração', 'Estômago e fígado']::TEXT[], 0, 'medium'),
  ('Qual região do pé representa cérebro e hipófise?', ARRAY['Calcanhar', 'Metatarso', 'Dedos, especialmente o hálux', 'Arco plantar']::TEXT[], 2, 'medium'),
  ('O que é a fáscia plantar?', ARRAY['Um osso do pé', 'Uma banda fibrosa que sustenta o arco plantar', 'Um nervo sensitivo', 'Uma glândula']::TEXT[], 1, 'medium'),
  ('Qual é o principal nervo relacionado à rica inervação dos pés?', ARRAY['Nervo radial', 'Nervo tibial', 'Nervo femoral', 'Nervo óptico']::TEXT[], 1, 'medium'),
  ('Segundo o material, como diferenciar sensibilidade reflexa de tensão muscular?', ARRAY['Não existe diferença', 'Sensibilidade reflexa é pontual; tensão muscular é difusa', 'Ambas são iguais', 'Toda dor no pé é reflexa']::TEXT[], 1, 'medium'),
  ('O tendão de Aquiles conecta o calcâneo à musculatura:', ARRAY['Abdominal', 'Cervical', 'Da panturrilha', 'Do braço']::TEXT[], 2, 'medium'),
  ('Os arcos plantares têm como função principal:', ARRAY['Produzir calor', 'Distribuir peso e absorver impacto', 'Melhorar a transpiração', 'Proteger unhas']::TEXT[], 1, 'medium'),
  ('Acima da linha do diafragma encontram-se áreas relacionadas a:', ARRAY['Pelve e rins', 'Cabeça e tórax', 'Intestinos', 'Sistema urinário']::TEXT[], 1, 'medium'),
  ('As calosidades podem indicar:', ARRAY['Apenas ressecamento', 'Excesso de pressão em determinadas áreas', 'Infecção obrigatória', 'Problemas cardíacos']::TEXT[], 1, 'medium'),
  ('Qual é o maior e mais forte tendão do corpo humano?', ARRAY['Patelar', 'Aquiles', 'Bíceps', 'Flexor do hálux']::TEXT[], 1, 'medium'),
  ('Os dedos dos pés representam principalmente:', ARRAY['Região pélvica', 'Cabeça, olhos, ouvidos e seios da face', 'Intestinos', 'Ombros']::TEXT[], 1, 'medium'),
  ('O hálux possui destaque especial por sua relação com:', ARRAY['Pulmões', 'Hipófise e estruturas cerebrais centrais', 'Intestinos', 'Região lombar']::TEXT[], 1, 'medium'),
  ('O sistema digestivo está localizado principalmente em qual região do pé?', ARRAY['Dedos', 'Arco plantar', 'Calcanhar', 'Dorso do pé']::TEXT[], 1, 'medium'),
  ('Na Medicina Tradicional Chinesa, os rins relacionam-se principalmente à emoção:', ARRAY['Alegria', 'Raiva', 'Medo', 'Tristeza']::TEXT[], 2, 'medium'),
  ('Os pulmões estão representados reflexamente em:', ARRAY['Apenas no pé esquerdo', 'Ambos os pés, na região metatársica', 'Apenas no hálux', 'Apenas no calcanhar']::TEXT[], 1, 'medium'),
  ('O pâncreas auxilia principalmente na:', ARRAY['Respiração', 'Regulação glicêmica', 'Audição', 'Visão']::TEXT[], 1, 'medium'),
  ('A bexiga possui representação reflexa principalmente na região:', ARRAY['Hálux', 'Pelve e calcanhar', 'Metatarso', 'Segundo dedo']::TEXT[], 1, 'medium'),
  ('As suprarrenais relacionam-se principalmente à produção de:', ARRAY['Insulina', 'Cortisol', 'Melatonina', 'Serotonina']::TEXT[], 1, 'medium'),
  ('Segundo o material, qual é o principal objetivo da linha do diafragma?', ARRAY['Separar músculos e ossos', 'Dividir o pé em zonas funcionais', 'Identificar nervos', 'Localizar vasos sanguíneos']::TEXT[], 1, 'medium'),
  ('Qual é a principal função reflexa da tireoide?', ARRAY['Controlar metabolismo e energia', 'Produzir bile', 'Regular visão', 'Filtrar sangue']::TEXT[], 0, 'medium'),
  ('O nervo ciático possui representação reflexa na região do:', ARRAY['Hálux', 'Calcanhar', 'Segundo dedo', 'Metatarso']::TEXT[], 1, 'medium'),
  ('Estimular a área dos intestinos pode auxiliar em casos de:', ARRAY['Miopia', 'Constipação intestinal', 'Dor no braço', 'Labirintite']::TEXT[], 1, 'medium'),
  ('Segundo a Medicina Tradicional Chinesa, pés aquecidos indicam:', ARRAY['Excesso energético', 'Saúde plena e boa circulação da energia vital', 'Falta de circulação', 'Necessidade de repouso']::TEXT[], 1, 'medium'),
  ('Abaixo da linha do diafragma localizam-se principalmente regiões:', ARRAY['Cranianas', 'Abdominais e pélvicas', 'Torácicas', 'Cervicais']::TEXT[], 1, 'medium'),
  ('Qual elemento relaciona-se ao fígado e à primavera?', ARRAY['Água', 'Metal', 'Madeira', 'Terra']::TEXT[], 2, 'medium'),
  ('O elemento Terra relaciona-se principalmente a quais órgãos?', ARRAY['Pulmão e intestino grosso', 'Rim e bexiga', 'Baço e estômago', 'Fígado e vesícula biliar']::TEXT[], 2, 'medium'),
  ('O elemento Fogo está associado à cor:', ARRAY['Azul', 'Vermelha', 'Verde', 'Branca']::TEXT[], 1, 'medium'),
  ('O elemento Metal relaciona-se principalmente ao sentido:', ARRAY['Audição', 'Olfato', 'Visão', 'Paladar']::TEXT[], 1, 'medium'),
  ('O elemento Água está associado à emoção:', ARRAY['Raiva', 'Medo', 'Alegria', 'Preocupação']::TEXT[], 1, 'medium'),
  ('Qual tecido corporal relaciona-se ao elemento Madeira?', ARRAY['Ossos', 'Tendões', 'Vasos sanguíneos', 'Pele']::TEXT[], 1, 'medium'),
  ('O sabor salgado pertence ao elemento:', ARRAY['Metal', 'Fogo', 'Água', 'Terra']::TEXT[], 2, 'medium'),
  ('O clima secura afeta principalmente qual elemento?', ARRAY['Madeira', 'Metal', 'Água', 'Fogo']::TEXT[], 1, 'medium'),
  ('Qual elemento possui relação com os ouvidos?', ARRAY['Água', 'Terra', 'Fogo', 'Madeira']::TEXT[], 0, 'medium'),
  ('A emoção alegria em excesso afeta principalmente qual órgão?', ARRAY['Rim', 'Fígado', 'Coração', 'Estômago']::TEXT[], 2, 'medium'),
  ('Qual é a primeira etapa obrigatória antes do atendimento reflexológico?', ARRAY['Alongamento', 'Anamnese e ficha de avaliação', 'Escalda-pés', 'Aplicação de óleos']::TEXT[], 1, 'medium'),
  ('Qual das opções representa contraindicação absoluta?', ARRAY['Estresse', 'Insônia', 'Trombose venosa profunda', 'Cansaço muscular']::TEXT[], 2, 'medium'),
  ('É indicado realizar reflexologia em pés com feridas abertas?', ARRAY['Sim', 'Apenas com pressão leve', 'Não', 'Apenas com autorização médica']::TEXT[], 2, 'medium'),
  ('Em gestantes de risco, a conduta correta é:', ARRAY['Pressão intensa no calcanhar', 'Pressão suave e cautela', 'Trabalhar apenas os dedos', 'Não há restrições']::TEXT[], 1, 'medium'),
  ('Qual a duração média recomendada para a primeira sessão?', ARRAY['15 minutos', '30 minutos', '1 hora', '3 horas']::TEXT[], 2, 'medium'),
  ('Pacientes diabéticos exigem atenção especial devido:', ARRAY['À fragilidade da pele e perda de sensibilidade', 'Ao excesso de suor', 'À dificuldade respiratória', 'À dor muscular intensa']::TEXT[], 0, 'medium'),
  ('A temperatura ideal para o escalda-pés deve ser:', ARRAY['Gelada', 'Morna a quente', 'Fervente', 'Fria']::TEXT[], 1, 'medium'),
  ('Segundo o protocolo, o escalda-pés deve durar entre:', ARRAY['5 e 10 minutos', '15 e 25 minutos', '30 e 40 minutos', '1 e 2 horas']::TEXT[], 1, 'medium'),
  ('Segundo o protocolo do escalda-pés desintoxicante, por que não se deve ultrapassar 25 minutos?', ARRAY['Porque a água esfria', 'Para evitar que as toxinas retornem ao corpo', 'Para evitar transpiração', 'Porque não há benefício']::TEXT[], 1, 'medium'),
  ('O sal grosso marinho auxilia principalmente em:', ARRAY['Aquecer a água', 'Drenagem de líquidos e reposição mineral', 'Tingimento da pele', 'Crescimento das unhas']::TEXT[], 1, 'medium'),
  ('Qual óleo essencial possui ação fungicida e auxilia em frieiras?', ARRAY['Arnica', 'Tea Tree', 'Laranja', 'Alecrim']::TEXT[], 1, 'medium'),
  ('O óleo de alecrim é conhecido por promover:', ARRAY['Sonolência intensa', 'Estímulo mental e físico', 'Redução da circulação', 'Sedação profunda']::TEXT[], 1, 'medium'),
  ('Caso o cliente relate dor intensa durante a sessão, o terapeuta deve:', ARRAY['Aumentar a pressão', 'Ajustar imediatamente a pressão', 'Ignorar a dor', 'Encerrar o atendimento imediatamente']::TEXT[], 1, 'medium'),
  ('Após o relaxamento inicial, o terapeuta deve:', ARRAY['Aplicar pressão intensa imediatamente', 'Seguir uma sequência organizada e confortável', 'Trabalhar apenas pontos dolorosos', 'Evitar avaliar os pés']::TEXT[], 1, 'medium'),
  ('O reflexologista pode realizar diagnóstico médico?', ARRAY['Sim', 'Apenas com experiência', 'Não', 'Apenas em clínicas']::TEXT[], 2, 'medium'),
  ('A postura ergonômica correta do terapeuta inclui:', ARRAY['Curvar excessivamente a coluna', 'Manter coluna alinhada', 'Aplicar força apenas com os dedos', 'Trabalhar somente em pé']::TEXT[], 1, 'medium'),
  ('Qual óleo essencial auxilia em problemas respiratórios e cansaço?', ARRAY['Lavanda', 'Eucalipto', 'Sálvia', 'Calêndula']::TEXT[], 1, 'medium'),
  ('O Spa dos Pés é indicado principalmente para:', ARRAY['Tratar fraturas', 'Promover acolhimento e relaxamento', 'Substituir consulta médica', 'Tratar apenas idosos']::TEXT[], 1, 'medium'),
  ('Qual óleo atua como tônico e antidepressivo natural?', ARRAY['Hortelã', 'Alecrim', 'Sálvia', 'Arnica']::TEXT[], 2, 'medium'),
  ('A higiene das mãos do terapeuta deve ocorrer:', ARRAY['Apenas no final do dia', 'Antes e após cada atendimento', 'Apenas quando necessário', 'Uma vez por semana']::TEXT[], 1, 'medium')
) AS q(question, options, correct_answer, difficulty);

-- Validacao:
-- SELECT COUNT(*) FROM exam_questions WHERE disciplina_id = (SELECT id FROM disciplinas WHERE name = 'Reflexologia Podal Chinesa' LIMIT 1);
