-- =============================================================================
-- PROVA (banco de questões): Prova integrada — Estudos da Medicina Chinesa
-- Disciplina: Estudos da Medicina Chinesa
-- Curso: Acupuntura na Medicina Tradicional Chinesa
-- Tabela: exam_questions (Gestão → Provas → Banco de Questões)
-- =============================================================================
-- Como rodar:
--   1) Execute no SQL Editor do Supabase.
--   2) correct_answer: índice 0-based (A=0, B=1, C=2, D=3).
--   3) Reexecução: remove as 60 questões desta prova (por enunciado) e reinsere.
--   4) Depois, em Gestão → Provas, crie a prova da turma e selecione
--      questões desta disciplina (ou sorteio automático).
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
  WHERE lower(trim(name)) = lower(trim('Estudos da Medicina Chinesa'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id
    FROM public.disciplinas
    WHERE lower(trim(name)) = lower(trim('Estudos da Medicina Chinesa'))
    LIMIT 1;
  END IF;

  IF v_disciplina_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "Estudos da Medicina Chinesa" não encontrada.';
  END IF;

  DELETE FROM public.exam_questions
  WHERE disciplina_id = v_disciplina_id
    AND (
      question LIKE '[Prova integrada — Estudos da MTC]%'
      OR question IN (
    'Na filosofia chinesa, o termo "Tao" pode ser traduzido como:',
    'De acordo com o Nei Ching, qual das alternativas descreve corretamente a natureza do Yin e do Yang?',
    'No corpo humano, a energia Yang do Céu e a energia Yin da Terra circulam de que maneira?',
    'Qual função orgânica é responsável por transformar as energias do Céu e da Terra em Calor no corpo humano?',
    'A obra fundamental da Medicina Tradicional Chinesa, atribuída ao Imperador Amarelo, chama-se:',
    'Sobre a interdependência de Yin e Yang, é correto afirmar que:',
    'Um paciente apresenta rosto muito vermelho, agitação e ingestão de comida quente. Qual o provável estado de desequilíbrio?',
    'Um quadro de "Calor por Deficiência" é originado por qual condição primária?',
    'Em relação à estrutura corporal, a cabeça é considerada:',
    'As costas são o local onde fluem os meridianos Yang. Qual sua principal função clínica mencionada?',
    'O Vento (Feng) é o principal Qi de qual estação?',
    'Qual é a característica principal das dores causadas pelo fator patogênico Vento?',
    'A Umidade (Shi) é de natureza Yin e tem como característica ser:',
    'Quando o Yang do Baço fica vazio devido à Umidade, o paciente pode apresentar:',
    'A Secura (Zao) tende a lesar primariamente qual órgão Zang?',
    'Qual a diferença fundamental entre a Pestilência (Yi Li) e os seis excessos climáticos comuns?',
    'Qual emoção está ligada ao Fígado?',
    'O medo governa a vontade de sobrevivência e está ligado a qual órgão?',
    'Qual a consequência direta do esforço físico excessivo?',
    'Um sintoma clássico da Estase de Sangue é:',
    'Os Oito Princípios são usados para:',
    'Um paciente apresenta febre, temor ao vento, dores erráticas e pulso superficial e lento. Esse quadro sugere:',
    'Na diferenciação térmica, a presença de sede e pulso rápido indica:',
    'O que caracteriza uma condição de Deficiência (Xu)?',
    'Segundo a teoria do Yin-Yang, qual alternativa representa uma condição de excesso de Yin?',
    'O Colapso de Yang manifesta-se clinicamente por:',
    'Qual é o método de tratamento para Calor por Excesso?',
    'O tratamento das doenças segundo a teoria do Yin-Yang pode envolver:',
    'A língua vermelha com revestimento amarelo é sinal típico de:',
    'O par de princípios que identifica a localização da doença é:',
    'Qual a ordem correta do Ciclo de Geração?',
    'No Ciclo de Controle, qual elemento domina a Terra?',
    'Qual a regra fundamental de tonificação/sedação baseada na relação Mãe-Filho?',
    'No Ciclo de Controle (Ko), qual elemento controla a Terra?',
    'O elemento Metal está associado a qual estação e órgão?',
    'Qual cor está associada ao elemento Água?',
    'Um paciente que sente sabor amargo na boca e apresenta alegria excessiva possui desequilíbrio em qual elemento?',
    'O elemento Fogo está associado principalmente a qual órgão?',
    'Qual elemento é responsável por umedecer e descer?',
    'Segundo a classificação dos terapeutas no Su Wen, o Grande Terapeuta é aquele que:',
    'A circulação completa do Yong Qi pelos 12 meridianos ocorre aproximadamente em:',
    'A circulação do Yong Qi inicia-se às 3 horas da manhã em qual meridiano?',
    'A energia Wei Qi tem como principal função:',
    'Qual energia circula na superfície e protege o corpo contra agressores externos?',
    'Durante o dia, o Wei Qi percorre 25 voltas nos meridianos de qual polaridade?',
    'Durante a noite, o Wei Qi circula no interior do corpo, especificamente nos:',
    'A energia perversa (Xie Qi) pode penetrar no organismo principalmente através:',
    'A troca de polaridade energética entre Yin e Yang ocorre principalmente:',
    'Nos pés ocorre transferência energética principalmente entre:',
    'Os Canais Unitários correspondem à associação entre:',
    'O processo que remove a sujeira e reduz cerca de 80% da carga microbiológica é a:',
    'Para reduzir 100% da carga microbiológica, deve-se realizar:',
    'Qual é o protocolo correto de vacinação para o terapeuta de acupuntura?',
    'São exemplos de Equipamentos de Proteção Individual (EPI):',
    'Qual a regra básica sobre o uso de adornos durante o atendimento?',
    'No protocolo de desinfecção de ventosas, elas devem permanecer imersas em hipoclorito 1% por:',
    'Qual o procedimento correto ao utilizar moxa?',
    'Os resíduos do Grupo A são identificados por:',
    'Onde devem ser descartadas as agulhas utilizadas?',
    'Qual a função da higienização das mãos antes e depois do atendimento?'
      )
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
  ('Na filosofia chinesa, o termo "Tao" pode ser traduzido como:', ARRAY['Energia vital.', 'Caminho, via ou princípio.', 'Equilíbrio absoluto.', 'Força destrutiva.']::TEXT[], 1, 'medium'),
  ('De acordo com o Nei Ching, qual das alternativas descreve corretamente a natureza do Yin e do Yang?', ARRAY['Yin é movimento, Yang é calmo.', 'Yin é calmo, Yang é movimento.', 'Yang preserva, Yin mata.', 'Yang é a Terra, Yin é o Céu.']::TEXT[], 1, 'medium'),
  ('No corpo humano, a energia Yang do Céu e a energia Yin da Terra circulam de que maneira?', ARRAY['Yang sobe pelas partes anteriores; Yin desce pelas posteriores.', 'Yang desce pela parte externa e posterior; Yin sobe pelas partes internas e anteriores.', 'Ambas as energias sobem pelos meridianos Yang.', 'Ambas as energias descem pelo Triplo Aquecedor.']::TEXT[], 1, 'medium'),
  ('Qual função orgânica é responsável por transformar as energias do Céu e da Terra em Calor no corpo humano?', ARRAY['Pulmão.', 'Fígado.', 'Triplo Aquecedor.', 'Zang Fu.']::TEXT[], 2, 'medium'),
  ('A obra fundamental da Medicina Tradicional Chinesa, atribuída ao Imperador Amarelo, chama-se:', ARRAY['Su Wen.', 'Ling Shu.', 'Nei Jing.', 'Tao Te Ching.']::TEXT[], 2, 'medium'),
  ('Sobre a interdependência de Yin e Yang, é correto afirmar que:', ARRAY['Um não pode existir sem o outro, como a atividade não existe sem o descanso.', 'Eles são forças independentes que lutam para se anular.', 'O excesso de um sempre gera a extinção do outro.', 'O equilíbrio estável é o objetivo ideal para a saúde.']::TEXT[], 0, 'medium'),
  ('Um paciente apresenta rosto muito vermelho, agitação e ingestão de comida quente. Qual o provável estado de desequilíbrio?', ARRAY['Debilidade do Yin.', 'Preponderância do Yang (Excesso).', 'Debilidade do Yang.', 'Frio por Deficiência.']::TEXT[], 1, 'medium'),
  ('Um quadro de "Calor por Deficiência" é originado por qual condição primária?', ARRAY['Excesso de Yang.', 'Deficiência de Yin.', 'Invasão de Vento-Calor.', 'Estagnação de Qi do Fígado.']::TEXT[], 1, 'medium'),
  ('Em relação à estrutura corporal, a cabeça é considerada:', ARRAY['Yin em relação ao tórax.', 'Yang em relação ao tórax.', 'Yin por ser a extremidade.', 'Neutra energeticamente.']::TEXT[], 1, 'medium'),
  ('As costas são o local onde fluem os meridianos Yang. Qual sua principal função clínica mencionada?', ARRAY['Nutrir o organismo internamente.', 'Proteger o organismo contra fatores patogênicos exteriores.', 'Armazenar a essência ancestral.', 'Regular o fluxo de Xue à noite.']::TEXT[], 1, 'medium'),
  ('O Vento (Feng) é o principal Qi de qual estação?', ARRAY['Primavera.', 'Verão.', 'Outono.', 'Inverno.']::TEXT[], 0, 'medium'),
  ('Qual é a característica principal das dores causadas pelo fator patogênico Vento?', ARRAY['Dores fixas e profundas.', 'Dores erráticas.', 'Dores que melhoram com o frio.', 'Dores surdas e persistentes.']::TEXT[], 1, 'medium'),
  ('A Umidade (Shi) é de natureza Yin e tem como característica ser:', ARRAY['Leve e volátil.', 'Pesada, impura e colante.', 'Seca e adstringente.', 'Ascendente e rápida.']::TEXT[], 1, 'medium'),
  ('Quando o Yang do Baço fica vazio devido à Umidade, o paciente pode apresentar:', ARRAY['Sede excessiva e urina escura.', 'Sudorese noturna e fogachos.', 'Falta de apetite, fezes pastosas e rosto amarelo.', 'Agitação mental e insônia.']::TEXT[], 2, 'medium'),
  ('A Secura (Zao) tende a lesar primariamente qual órgão Zang?', ARRAY['Coração.', 'Fígado.', 'Pulmão.', 'Rim.']::TEXT[], 2, 'medium'),
  ('Qual a diferença fundamental entre a Pestilência (Yi Li) e os seis excessos climáticos comuns?', ARRAY['A pestilência é altamente infecciosa e independe da constituição do indivíduo.', 'A pestilência só ataca idosos e crianças.', 'A pestilência é causada apenas por emoções.', 'A pestilência entra somente pela pele.']::TEXT[], 0, 'medium'),
  ('Qual emoção está ligada ao Fígado?', ARRAY['Alegria.', 'Tristeza.', 'Cólera (Raiva).', 'Medo.']::TEXT[], 2, 'medium'),
  ('O medo governa a vontade de sobrevivência e está ligado a qual órgão?', ARRAY['Baço.', 'Pulmão.', 'Rim.', 'Coração.']::TEXT[], 2, 'medium'),
  ('Qual a consequência direta do esforço físico excessivo?', ARRAY['Estagnação do Qi do Fígado.', 'Depauperação do Qi e do Xue.', 'Aumento da libido.', 'Bloqueio do Triplo Aquecedor.']::TEXT[], 1, 'medium'),
  ('Um sintoma clássico da Estase de Sangue é:', ARRAY['Dor tipo distensão que se move.', 'Dor fixa, tipo facada, que agrava à noite.', 'Língua pálida com saburra branca.', 'Inapetência e arrotos.']::TEXT[], 1, 'medium'),
  ('Os Oito Princípios são usados para:', ARRAY['Identificar padrões de desarmonia e estabelecer o tratamento.', 'Apenas contar meridianos.', 'Definir dietas.', 'Substituir o Yin-Yang.']::TEXT[], 0, 'medium'),
  ('Um paciente apresenta febre, temor ao vento, dores erráticas e pulso superficial e lento. Esse quadro sugere:', ARRAY['Invasão de Vento-Frio.', 'Calor por Excesso.', 'Deficiência de Yin do Rim.', 'Estagnação de Qi do Fígado.']::TEXT[], 0, 'medium'),
  ('Na diferenciação térmica, a presença de sede e pulso rápido indica:', ARRAY['Frio.', 'Calor.', 'Deficiência de Qi.', 'Umidade.']::TEXT[], 1, 'medium'),
  ('O que caracteriza uma condição de Deficiência (Xu)?', ARRAY['Presença de fator patogênico muito forte.', 'Debilidade do Qi do corpo.', 'Voz forte e dor intensa.', 'Face muito vermelha.']::TEXT[], 1, 'medium'),
  ('Segundo a teoria do Yin-Yang, qual alternativa representa uma condição de excesso de Yin?', ARRAY['Agitação mental e rosto vermelho intenso.', 'Sensação de calor e sede intensa.', 'Temor ao frio, dores que repuxam e contrações.', 'Sudorese abundante e hiperatividade.']::TEXT[], 2, 'medium'),
  ('O Colapso de Yang manifesta-se clinicamente por:', ARRAY['Membros frios, suor oleoso e respiração débil.', 'Febre alta e sede intensa.', 'Hiperatividade das funções vitais.', 'Língua vermelha rachada.']::TEXT[], 0, 'medium'),
  ('Qual é o método de tratamento para Calor por Excesso?', ARRAY['Nutrir o Yin.', 'Tonificar o Yang.', 'Eliminar o Calor.', 'Aquecer os meridianos.']::TEXT[], 2, 'medium'),
  ('O tratamento das doenças segundo a teoria do Yin-Yang pode envolver:', ARRAY['Apenas dispersar o Yang.', 'Apenas tonificar o Yin.', 'Tonificar deficiências e dispersar excessos.', 'Eliminar exclusivamente fatores externos.']::TEXT[], 2, 'medium'),
  ('A língua vermelha com revestimento amarelo é sinal típico de:', ARRAY['Frio Interior.', 'Deficiência de Qi.', 'Calor por Excesso.', 'Estase de Sangue.']::TEXT[], 2, 'medium'),
  ('O par de princípios que identifica a localização da doença é:', ARRAY['Frio e Calor.', 'Interior e Exterior.', 'Deficiência e Excesso.', 'Yin e Yang.']::TEXT[], 1, 'medium'),
  ('Qual a ordem correta do Ciclo de Geração?', ARRAY['Madeira → Terra → Fogo → Metal → Água.', 'Madeira → Fogo → Terra → Metal → Água.', 'Água → Fogo → Metal → Terra → Madeira.', 'Metal → Madeira → Água → Terra → Fogo.']::TEXT[], 1, 'medium'),
  ('No Ciclo de Controle, qual elemento domina a Terra?', ARRAY['Madeira.', 'Metal.', 'Fogo.', 'Água.']::TEXT[], 0, 'medium'),
  ('Qual a regra fundamental de tonificação/sedação baseada na relação Mãe-Filho?', ARRAY['Se um meridiano estiver vazio, tonifique a mãe; se saturado, disperse o filho.', 'Se um meridiano estiver vazio, disperse a mãe.', 'Sempre tonifique o filho.', 'Se houver excesso, tonifique a mãe.']::TEXT[], 0, 'medium'),
  ('No Ciclo de Controle (Ko), qual elemento controla a Terra?', ARRAY['Madeira.', 'Metal.', 'Fogo.', 'Água.']::TEXT[], 0, 'medium'),
  ('O elemento Metal está associado a qual estação e órgão?', ARRAY['Primavera / Fígado.', 'Verão / Coração.', 'Outono / Pulmão.', 'Inverno / Rim.']::TEXT[], 2, 'medium'),
  ('Qual cor está associada ao elemento Água?', ARRAY['Verde.', 'Vermelho.', 'Amarelo.', 'Preto.']::TEXT[], 3, 'medium'),
  ('Um paciente que sente sabor amargo na boca e apresenta alegria excessiva possui desequilíbrio em qual elemento?', ARRAY['Madeira.', 'Fogo.', 'Terra.', 'Metal.']::TEXT[], 1, 'medium'),
  ('O elemento Fogo está associado principalmente a qual órgão?', ARRAY['Pulmão.', 'Rim.', 'Coração.', 'Fígado.']::TEXT[], 2, 'medium'),
  ('Qual elemento é responsável por umedecer e descer?', ARRAY['Madeira.', 'Fogo.', 'Terra.', 'Água.']::TEXT[], 3, 'medium'),
  ('Segundo a classificação dos terapeutas no Su Wen, o Grande Terapeuta é aquele que:', ARRAY['Apenas alivia sintomas.', 'Trata todas as perturbações gerais.', 'Dá conforto ao paciente e previne futuras doenças.', 'Usa apenas pontos locais.']::TEXT[], 2, 'medium'),
  ('A circulação completa do Yong Qi pelos 12 meridianos ocorre aproximadamente em:', ARRAY['12 horas.', '24 horas.', '2 horas.', '48 horas.']::TEXT[], 1, 'medium'),
  ('A circulação do Yong Qi inicia-se às 3 horas da manhã em qual meridiano?', ARRAY['Pulmão.', 'Fígado.', 'Estômago.', 'Coração.']::TEXT[], 0, 'medium'),
  ('A energia Wei Qi tem como principal função:', ARRAY['Nutrir os órgãos internos.', 'Produzir Sangue.', 'Proteger o organismo contra fatores patogênicos externos.', 'Controlar exclusivamente o Pulmão.']::TEXT[], 2, 'medium'),
  ('Qual energia circula na superfície e protege o corpo contra agressores externos?', ARRAY['Yong Qi.', 'Wei Qi.', 'Xie Qi.', 'Zong Qi.']::TEXT[], 1, 'medium'),
  ('Durante o dia, o Wei Qi percorre 25 voltas nos meridianos de qual polaridade?', ARRAY['Yang.', 'Yin.', 'Curiosos.', 'Tendinomusculares.']::TEXT[], 0, 'medium'),
  ('Durante a noite, o Wei Qi circula no interior do corpo, especificamente nos:', ARRAY['Canais Yang Ming.', 'Órgãos Zang.', 'Capilares energéticos.', 'Vasos maravilhosos.']::TEXT[], 1, 'medium'),
  ('A energia perversa (Xie Qi) pode penetrar no organismo principalmente através:', ARRAY['Da pele, boca e nariz.', 'Apenas do Sangue.', 'Exclusivamente dos rins.', 'Somente dos meridianos Yin.']::TEXT[], 0, 'medium'),
  ('A troca de polaridade energética entre Yin e Yang ocorre principalmente:', ARRAY['Nos órgãos internos.', 'Nas extremidades do corpo.', 'Apenas na cabeça.', 'Somente no tórax.']::TEXT[], 1, 'medium'),
  ('Nos pés ocorre transferência energética principalmente entre:', ARRAY['Meridianos Yin e Yang.', 'Apenas meridianos Yin.', 'Apenas meridianos Yang.', 'Exclusivamente vasos curiosos.']::TEXT[], 0, 'medium'),
  ('Os Canais Unitários correspondem à associação entre:', ARRAY['Dois meridianos da mesma polaridade energética.', 'Dois meridianos Yin exclusivamente.', 'Apenas órgãos Zang.', 'Apenas órgãos Fu.']::TEXT[], 0, 'medium'),
  ('O processo que remove a sujeira e reduz cerca de 80% da carga microbiológica é a:', ARRAY['Limpeza.', 'Desinfecção.', 'Esterilização.', 'Antissepsia.']::TEXT[], 0, 'medium'),
  ('Para reduzir 100% da carga microbiológica, deve-se realizar:', ARRAY['Desinfecção com álcool 70%.', 'Esterilização.', 'Lavagem com hipoclorito.', 'Limpeza simples.']::TEXT[], 1, 'medium'),
  ('Qual é o protocolo correto de vacinação para o terapeuta de acupuntura?', ARRAY['Hepatite B e Tétano.', 'Gripe mensal.', 'Febre Amarela anual.', 'Não há recomendação.']::TEXT[], 0, 'medium'),
  ('São exemplos de Equipamentos de Proteção Individual (EPI):', ARRAY['Luvas, jaleco e sapato fechado.', 'Descarpack e lençol.', 'Bandeja de agulhas e estufa.', 'Álcool e algodão.']::TEXT[], 0, 'medium'),
  ('Qual a regra básica sobre o uso de adornos durante o atendimento?', ARRAY['Devem ser higienizados com álcool.', 'Podem ficar sob a luva.', 'Devem ser retirados obrigatoriamente.', 'Só precisam ser retirados em cirurgias.']::TEXT[], 2, 'medium'),
  ('No protocolo de desinfecção de ventosas, elas devem permanecer imersas em hipoclorito 1% por:', ARRAY['5 minutos.', '10 minutos.', '30 minutos.', '2 horas.']::TEXT[], 2, 'medium'),
  ('Qual o procedimento correto ao utilizar moxa?', ARRAY['Acender diretamente sobre o paciente.', 'Não avisar o paciente.', 'Manter recipiente com água próximo.', 'Guardar ainda acesa.']::TEXT[], 2, 'medium'),
  ('Os resíduos do Grupo A são identificados por:', ARRAY['Símbolo de substância infectante.', 'Saco preto comum.', 'Cor cinza.', 'Símbolo de reciclagem.']::TEXT[], 0, 'medium'),
  ('Onde devem ser descartadas as agulhas utilizadas?', ARRAY['Lixo comum.', 'Lixo reciclável.', 'Coletor de perfurocortantes.', 'Devem ser reutilizadas.']::TEXT[], 2, 'medium'),
  ('Qual a função da higienização das mãos antes e depois do atendimento?', ARRAY['Prevenir transmissão cruzada de microrganismos.', 'Remover cheiro da moxa.', 'Substituir luvas.', 'Tonificar o Qi do terapeuta.']::TEXT[], 0, 'medium')
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (disciplina Estudos da Medicina Chinesa).', 60;
END $$;

SELECT COUNT(*) AS total_questoes_prova
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Estudos da Medicina Chinesa%'
ORDER BY eq.created_at DESC
LIMIT 10;
