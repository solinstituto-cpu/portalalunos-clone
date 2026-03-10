-- 30 questões de Introdução à Acupuntura para exam_questions
-- Execute no SQL Editor do Supabase (pode rodar o arquivo inteiro de uma vez).

-- 1) Criar a disciplina "Introdução à Acupuntura" se ainda não existir (opcional)
INSERT INTO disciplinas (name, description, status)
SELECT 'Introdução à Acupuntura', 'Fundamentos da acupuntura: meridianos, Yin-Yang, pontos e teoria básica', 'active'
WHERE NOT EXISTS (SELECT 1 FROM disciplinas WHERE name ILIKE '%Introdução%Acupuntura%');

-- 2) Inserir as 30 questões. O disciplina_id é resolvido pelo nome da disciplina.
-- Se a disciplina tiver outro nome no seu banco, ajuste a condição WHERE no SELECT abaixo.

INSERT INTO exam_questions (disciplina_id, question, options, correct_answer, difficulty)
SELECT d.id, q.question, q.options, q.correct_answer, q.difficulty
FROM (SELECT id FROM disciplinas WHERE name ILIKE '%Introdução%Acupuntura%' OR name ILIKE '%Introdução de Acupuntura%' OR name ILIKE '%Introdução à Acupuntura%' LIMIT 1) d
CROSS JOIN (VALUES
  ('Qual o significado etimológico da palavra "acupuntura"?', ARRAY['Punctura com agulha', 'Punctura com fogo', 'Punctura com ventosa', 'Punctura com moxa']::TEXT[], 0, 'easy'),
  ('Em qual obra clássica a teoria dos meridianos e pontos é sistematizada pela primeira vez?', ARRAY['Huang Di Nei Jing', 'Shang Han Lun', 'Jia Yi Jing', 'Ben Cao Gang Mu']::TEXT[], 0, 'medium'),
  ('O conceito de Yin e Yang na Medicina Tradicional Chinesa refere-se a:', ARRAY['Forças opostas e complementares que regem o universo e o corpo', 'Dois órgãos principais', 'Dois meridianos especiais', 'Duas estações do ano']::TEXT[], 0, 'easy'),
  ('Quantos meridianos principais (regulares) existem na teoria clássica?', ARRAY['12', '14', '8', '6']::TEXT[], 0, 'easy'),
  ('Os meridianos Yin do membro superior conectam-se com quais órgãos?', ARRAY['Pulmão, pericárdio e coração', 'Intestino grosso, triplo aquecedor e intestino delgado', 'Estômago, vesícula biliar e bexiga', 'Baço, fígado e rim']::TEXT[], 0, 'medium'),
  ('O meridiano do Pulmão (Shou Tai Yin) termina onde?', ARRAY['No polegar', 'No indicador', 'No dedo médio', 'No punho']::TEXT[], 0, 'medium'),
  ('Qual órgão é considerado "Mestre do Coração" na MTC?', ARRAY['Pericárdio (Xin Bao)', 'Coração (Xin)', 'Pulmão', 'Fígado']::TEXT[], 0, 'medium'),
  ('O ponto P7 (Lieque) pertence ao meridiano de:', ARRAY['Pulmão', 'Pericárdio', 'Coração', 'Intestino grosso']::TEXT[], 0, 'easy'),
  ('O que são os pontos Shu (Back Shu)?', ARRAY['Pontos na região dorsal que refletem a energia dos órgãos', 'Pontos apenas na cabeça', 'Pontos nos membros inferiores', 'Pontos de emergência']::TEXT[], 0, 'medium'),
  ('O meridiano do Estômago (Zu Yang Ming) é um meridiano:', ARRAY['Yang do membro inferior', 'Yin do membro inferior', 'Yang do membro superior', 'Yin do membro superior']::TEXT[], 0, 'medium'),
  ('Qual elemento da teoria dos 5 elementos está associado ao Pulmão?', ARRAY['Metal', 'Água', 'Madeira', 'Fogo']::TEXT[], 0, 'easy'),
  ('O ponto E36 (Zusanli) localiza-se:', ARRAY['Na perna, abaixo da rótula, 3 cun do bordo lateral do joelho', 'No abdome', 'No punho', 'No cotovelo']::TEXT[], 0, 'easy'),
  ('O que é Qi (Chi) na MTC?', ARRAY['Energia vital que circula pelo corpo', 'Apenas o ar respirado', 'O sangue', 'O líquido corporal']::TEXT[], 0, 'easy'),
  ('Qual meridiano extra (vaso maravilhoso) percorre a linha média anterior do corpo?', ARRAY['Vaso Concepção (Ren Mai)', 'Vaso Governador (Du Mai)', 'Vaso da Cintura', 'Vaso da Bexiga']::TEXT[], 0, 'medium'),
  ('O ponto IG4 (Hegu) é frequentemente usado para:', ARRAY['Dor de cabeça e face, analgesia', 'Apenas dor no pé', 'Apenas dor no abdome', 'Apenas insônia']::TEXT[], 0, 'medium'),
  ('Quantos pontos principais (oficiais) existem na teoria dos 12 meridianos regulares (aproximadamente)?', ARRAY['Mais de 360', 'Exatamente 60', 'Exatamente 12', 'Menos de 100']::TEXT[], 0, 'hard'),
  ('O meridiano do Fígado (Zu Jue Yin) começa:', ARRAY['No dedo grande do pé', 'No joelho', 'No abdome', 'No peito']::TEXT[], 0, 'medium'),
  ('Yin e Yang do Rim correspondem, na teoria dos órgãos, a:', ARRAY['Rim (Yin) e Bexiga (Yang)', 'Rim e Fígado', 'Rim e Pulmão', 'Rim e Coração']::TEXT[], 0, 'medium'),
  ('O que é a técnica de moxabustão?', ARRAY['Aplicação de calor (geralmente com Artemísia) em pontos ou regiões', 'Aplicação apenas de agulhas', 'Aplicação de ventosas sem calor', 'Aplicação de eletricidade']::TEXT[], 0, 'easy'),
  ('O ponto B62 (Shenmai) pertence ao meridiano:', ARRAY['Bexiga (Vaso Yang do Pé)', 'Rim', 'Estômago', 'Vesícula Biliar']::TEXT[], 0, 'hard'),
  ('Qual órgão é responsável por "governar a água" na MTC?', ARRAY['Rim', 'Bexiga', 'Baço', 'Pulmão']::TEXT[], 0, 'medium'),
  ('O ciclo de geração (Sheng) dos 5 elementos descreve:', ARRAY['Como um elemento nutre o seguinte (ex: Madeira gera Fogo)', 'Como um elemento destrói o outro', 'Apenas a relação Yin-Yang', 'Apenas os meridianos']::TEXT[], 0, 'medium'),
  ('O ponto VC6 (Qihai) localiza-se:', ARRAY['No abdome, na linha média, aproximadamente 1,5 cun abaixo do umbigo', 'No peito', 'Nas costas', 'No crânio']::TEXT[], 0, 'medium'),
  ('Qual meridiano sobe pela face até a região periocular?', ARRAY['Estômago (E)', 'Intestino Grosso (IG)', 'Bexiga (B)', 'Vesícula Biliar (VB)']::TEXT[], 0, 'medium'),
  ('O Baço-Pâncreas (Pi) na MTC está associado ao elemento:', ARRAY['Terra', 'Metal', 'Água', 'Fogo']::TEXT[], 0, 'easy'),
  ('O que são pontos Yuan (Fonte)?', ARRAY['Pontos onde o Qi original dos órgãos se concentra', 'Pontos apenas nos pés', 'Pontos de sangria', 'Pontos exclusivos do vaso governador']::TEXT[], 0, 'hard'),
  ('O meridiano do Coração (Shou Shao Yin) tem trajeto no:', ARRAY['Membro superior, face medial', 'Membro inferior', 'Apenas no tórax', 'Apenas na cabeça']::TEXT[], 0, 'easy'),
  ('Qual ponto é conhecido como "mar da medula" e fica no topo da cabeça?', ARRAY['VG20 (Baihui)', 'VC17 (Shanzhong)', 'E36 (Zusanli)', 'B40 (Weizhong)']::TEXT[], 0, 'medium'),
  ('O ciclo de controle (Ke) dos 5 elementos descreve:', ARRAY['Como um elemento controla/restringe outro (ex: Madeira controla Terra)', 'Como um elemento gera outro', 'Apenas os órgãos Yin', 'Apenas os meridianos Yang']::TEXT[], 0, 'medium'),
  ('A unidade de medida "cun" (tsun) na localização de pontos refere-se a:', ARRAY['Medida proporcional ao corpo do paciente (ex: largura do polegar)', 'Sempre 1 cm fixo', 'Apenas no abdome', 'Apenas nos membros']::TEXT[], 0, 'easy')
) AS q(question, options, correct_answer, difficulty);

-- Se nenhuma linha for inserida, verifique se existe uma disciplina com nome contendo "Introdução" e "Acupuntura".
-- Você pode listar as disciplinas com: SELECT id, name FROM disciplinas;
