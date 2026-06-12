import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const questions = [
  ['Na filosofia chinesa, o termo "Tao" pode ser traduzido como:', ['Energia vital.', 'Caminho, via ou princípio.', 'Equilíbrio absoluto.', 'Força destrutiva.'], 1],
  ['De acordo com o Nei Ching, qual das alternativas descreve corretamente a natureza do Yin e do Yang?', ['Yin é movimento, Yang é calmo.', 'Yin é calmo, Yang é movimento.', 'Yang preserva, Yin mata.', 'Yang é a Terra, Yin é o Céu.'], 1],
  ['No corpo humano, a energia Yang do Céu e a energia Yin da Terra circulam de que maneira?', ['Yang sobe pelas partes anteriores; Yin desce pelas posteriores.', 'Yang desce pela parte externa e posterior; Yin sobe pelas partes internas e anteriores.', 'Ambas as energias sobem pelos meridianos Yang.', 'Ambas as energias descem pelo Triplo Aquecedor.'], 1],
  ['Qual função orgânica é responsável por transformar as energias do Céu e da Terra em Calor no corpo humano?', ['Pulmão.', 'Fígado.', 'Triplo Aquecedor.', 'Zang Fu.'], 2],
  ['A obra fundamental da Medicina Tradicional Chinesa, atribuída ao Imperador Amarelo, chama-se:', ['Su Wen.', 'Ling Shu.', 'Nei Jing.', 'Tao Te Ching.'], 2],
  ['Sobre a interdependência de Yin e Yang, é correto afirmar que:', ['Um não pode existir sem o outro, como a atividade não existe sem o descanso.', 'Eles são forças independentes que lutam para se anular.', 'O excesso de um sempre gera a extinção do outro.', 'O equilíbrio estável é o objetivo ideal para a saúde.'], 0],
  ['Um paciente apresenta rosto muito vermelho, agitação e ingestão de comida quente. Qual o provável estado de desequilíbrio?', ['Debilidade do Yin.', 'Preponderância do Yang (Excesso).', 'Debilidade do Yang.', 'Frio por Deficiência.'], 1],
  ['Um quadro de "Calor por Deficiência" é originado por qual condição primária?', ['Excesso de Yang.', 'Deficiência de Yin.', 'Invasão de Vento-Calor.', 'Estagnação de Qi do Fígado.'], 1],
  ['Em relação à estrutura corporal, a cabeça é considerada:', ['Yin em relação ao tórax.', 'Yang em relação ao tórax.', 'Yin por ser a extremidade.', 'Neutra energeticamente.'], 1],
  ['As costas são o local onde fluem os meridianos Yang. Qual sua principal função clínica mencionada?', ['Nutrir o organismo internamente.', 'Proteger o organismo contra fatores patogênicos exteriores.', 'Armazenar a essência ancestral.', 'Regular o fluxo de Xue à noite.'], 1],
  ['O Vento (Feng) é o principal Qi de qual estação?', ['Primavera.', 'Verão.', 'Outono.', 'Inverno.'], 0],
  ['Qual é a característica principal das dores causadas pelo fator patogênico Vento?', ['Dores fixas e profundas.', 'Dores erráticas.', 'Dores que melhoram com o frio.', 'Dores surdas e persistentes.'], 1],
  ['A Umidade (Shi) é de natureza Yin e tem como característica ser:', ['Leve e volátil.', 'Pesada, impura e colante.', 'Seca e adstringente.', 'Ascendente e rápida.'], 1],
  ['Quando o Yang do Baço fica vazio devido à Umidade, o paciente pode apresentar:', ['Sede excessiva e urina escura.', 'Sudorese noturna e fogachos.', 'Falta de apetite, fezes pastosas e rosto amarelo.', 'Agitação mental e insônia.'], 2],
  ['A Secura (Zao) tende a lesar primariamente qual órgão Zang?', ['Coração.', 'Fígado.', 'Pulmão.', 'Rim.'], 2],
  ['Qual a diferença fundamental entre a Pestilência (Yi Li) e os seis excessos climáticos comuns?', ['A pestilência é altamente infecciosa e independe da constituição do indivíduo.', 'A pestilência só ataca idosos e crianças.', 'A pestilência é causada apenas por emoções.', 'A pestilência entra somente pela pele.'], 0],
  ['Qual emoção está ligada ao Fígado?', ['Alegria.', 'Tristeza.', 'Cólera (Raiva).', 'Medo.'], 2],
  ['O medo governa a vontade de sobrevivência e está ligado a qual órgão?', ['Baço.', 'Pulmão.', 'Rim.', 'Coração.'], 2],
  ['Qual a consequência direta do esforço físico excessivo?', ['Estagnação do Qi do Fígado.', 'Depauperação do Qi e do Xue.', 'Aumento da libido.', 'Bloqueio do Triplo Aquecedor.'], 1],
  ['Um sintoma clássico da Estase de Sangue é:', ['Dor tipo distensão que se move.', 'Dor fixa, tipo facada, que agrava à noite.', 'Língua pálida com saburra branca.', 'Inapetência e arrotos.'], 1],
  ['Os Oito Princípios são usados para:', ['Identificar padrões de desarmonia e estabelecer o tratamento.', 'Apenas contar meridianos.', 'Definir dietas.', 'Substituir o Yin-Yang.'], 0],
  ['Um paciente apresenta febre, temor ao vento, dores erráticas e pulso superficial e lento. Esse quadro sugere:', ['Invasão de Vento-Frio.', 'Calor por Excesso.', 'Deficiência de Yin do Rim.', 'Estagnação de Qi do Fígado.'], 0],
  ['Na diferenciação térmica, a presença de sede e pulso rápido indica:', ['Frio.', 'Calor.', 'Deficiência de Qi.', 'Umidade.'], 1],
  ['O que caracteriza uma condição de Deficiência (Xu)?', ['Presença de fator patogênico muito forte.', 'Debilidade do Qi do corpo.', 'Voz forte e dor intensa.', 'Face muito vermelha.'], 1],
  ['Segundo a teoria do Yin-Yang, qual alternativa representa uma condição de excesso de Yin?', ['Agitação mental e rosto vermelho intenso.', 'Sensação de calor e sede intensa.', 'Temor ao frio, dores que repuxam e contrações.', 'Sudorese abundante e hiperatividade.'], 2],
  ['O Colapso de Yang manifesta-se clinicamente por:', ['Membros frios, suor oleoso e respiração débil.', 'Febre alta e sede intensa.', 'Hiperatividade das funções vitais.', 'Língua vermelha rachada.'], 0],
  ['Qual é o método de tratamento para Calor por Excesso?', ['Nutrir o Yin.', 'Tonificar o Yang.', 'Eliminar o Calor.', 'Aquecer os meridianos.'], 2],
  ['O tratamento das doenças segundo a teoria do Yin-Yang pode envolver:', ['Apenas dispersar o Yang.', 'Apenas tonificar o Yin.', 'Tonificar deficiências e dispersar excessos.', 'Eliminar exclusivamente fatores externos.'], 2],
  ['A língua vermelha com revestimento amarelo é sinal típico de:', ['Frio Interior.', 'Deficiência de Qi.', 'Calor por Excesso.', 'Estase de Sangue.'], 2],
  ['O par de princípios que identifica a localização da doença é:', ['Frio e Calor.', 'Interior e Exterior.', 'Deficiência e Excesso.', 'Yin e Yang.'], 1],
  ['Qual a ordem correta do Ciclo de Geração?', ['Madeira → Terra → Fogo → Metal → Água.', 'Madeira → Fogo → Terra → Metal → Água.', 'Água → Fogo → Metal → Terra → Madeira.', 'Metal → Madeira → Água → Terra → Fogo.'], 1],
  ['No Ciclo de Controle, qual elemento domina a Terra?', ['Madeira.', 'Metal.', 'Fogo.', 'Água.'], 0],
  ['Qual a regra fundamental de tonificação/sedação baseada na relação Mãe-Filho?', ['Se um meridiano estiver vazio, tonifique a mãe; se saturado, disperse o filho.', 'Se um meridiano estiver vazio, disperse a mãe.', 'Sempre tonifique o filho.', 'Se houver excesso, tonifique a mãe.'], 0],
  ['No Ciclo de Controle (Ko), qual elemento controla a Terra?', ['Madeira.', 'Metal.', 'Fogo.', 'Água.'], 0],
  ['O elemento Metal está associado a qual estação e órgão?', ['Primavera / Fígado.', 'Verão / Coração.', 'Outono / Pulmão.', 'Inverno / Rim.'], 2],
  ['Qual cor está associada ao elemento Água?', ['Verde.', 'Vermelho.', 'Amarelo.', 'Preto.'], 3],
  ['Um paciente que sente sabor amargo na boca e apresenta alegria excessiva possui desequilíbrio em qual elemento?', ['Madeira.', 'Fogo.', 'Terra.', 'Metal.'], 1],
  ['O elemento Fogo está associado principalmente a qual órgão?', ['Pulmão.', 'Rim.', 'Coração.', 'Fígado.'], 2],
  ['Qual elemento é responsável por umedecer e descer?', ['Madeira.', 'Fogo.', 'Terra.', 'Água.'], 3],
  ['Segundo a classificação dos terapeutas no Su Wen, o Grande Terapeuta é aquele que:', ['Apenas alivia sintomas.', 'Trata todas as perturbações gerais.', 'Dá conforto ao paciente e previne futuras doenças.', 'Usa apenas pontos locais.'], 2],
  ['A circulação completa do Yong Qi pelos 12 meridianos ocorre aproximadamente em:', ['12 horas.', '24 horas.', '2 horas.', '48 horas.'], 1],
  ['A circulação do Yong Qi inicia-se às 3 horas da manhã em qual meridiano?', ['Pulmão.', 'Fígado.', 'Estômago.', 'Coração.'], 0],
  ['A energia Wei Qi tem como principal função:', ['Nutrir os órgãos internos.', 'Produzir Sangue.', 'Proteger o organismo contra fatores patogênicos externos.', 'Controlar exclusivamente o Pulmão.'], 2],
  ['Qual energia circula na superfície e protege o corpo contra agressores externos?', ['Yong Qi.', 'Wei Qi.', 'Xie Qi.', 'Zong Qi.'], 1],
  ['Durante o dia, o Wei Qi percorre 25 voltas nos meridianos de qual polaridade?', ['Yang.', 'Yin.', 'Curiosos.', 'Tendinomusculares.'], 0],
  ['Durante a noite, o Wei Qi circula no interior do corpo, especificamente nos:', ['Canais Yang Ming.', 'Órgãos Zang.', 'Capilares energéticos.', 'Vasos maravilhosos.'], 1],
  ['A energia perversa (Xie Qi) pode penetrar no organismo principalmente através:', ['Da pele, boca e nariz.', 'Apenas do Sangue.', 'Exclusivamente dos rins.', 'Somente dos meridianos Yin.'], 0],
  ['A troca de polaridade energética entre Yin e Yang ocorre principalmente:', ['Nos órgãos internos.', 'Nas extremidades do corpo.', 'Apenas na cabeça.', 'Somente no tórax.'], 1],
  ['Nos pés ocorre transferência energética principalmente entre:', ['Meridianos Yin e Yang.', 'Apenas meridianos Yin.', 'Apenas meridianos Yang.', 'Exclusivamente vasos curiosos.'], 0],
  ['Os Canais Unitários correspondem à associação entre:', ['Dois meridianos da mesma polaridade energética.', 'Dois meridianos Yin exclusivamente.', 'Apenas órgãos Zang.', 'Apenas órgãos Fu.'], 0],
  ['O processo que remove a sujeira e reduz cerca de 80% da carga microbiológica é a:', ['Limpeza.', 'Desinfecção.', 'Esterilização.', 'Antissepsia.'], 0],
  ['Para reduzir 100% da carga microbiológica, deve-se realizar:', ['Desinfecção com álcool 70%.', 'Esterilização.', 'Lavagem com hipoclorito.', 'Limpeza simples.'], 1],
  ['Qual é o protocolo correto de vacinação para o terapeuta de acupuntura?', ['Hepatite B e Tétano.', 'Gripe mensal.', 'Febre Amarela anual.', 'Não há recomendação.'], 0],
  ['São exemplos de Equipamentos de Proteção Individual (EPI):', ['Luvas, jaleco e sapato fechado.', 'Descarpack e lençol.', 'Bandeja de agulhas e estufa.', 'Álcool e algodão.'], 0],
  ['Qual a regra básica sobre o uso de adornos durante o atendimento?', ['Devem ser higienizados com álcool.', 'Podem ficar sob a luva.', 'Devem ser retirados obrigatoriamente.', 'Só precisam ser retirados em cirurgias.'], 2],
  ['No protocolo de desinfecção de ventosas, elas devem permanecer imersas em hipoclorito 1% por:', ['5 minutos.', '10 minutos.', '30 minutos.', '2 horas.'], 2],
  ['Qual o procedimento correto ao utilizar moxa?', ['Acender diretamente sobre o paciente.', 'Não avisar o paciente.', 'Manter recipiente com água próximo.', 'Guardar ainda acesa.'], 2],
  ['Os resíduos do Grupo A são identificados por:', ['Símbolo de substância infectante.', 'Saco preto comum.', 'Cor cinza.', 'Símbolo de reciclagem.'], 0],
  ['Onde devem ser descartadas as agulhas utilizadas?', ['Lixo comum.', 'Lixo reciclável.', 'Coletor de perfurocortantes.', 'Devem ser reutilizadas.'], 2],
  ['Qual a função da higienização das mãos antes e depois do atendimento?', ['Prevenir transmissão cruzada de microrganismos.', 'Remover cheiro da moxa.', 'Substituir luvas.', 'Tonificar o Qi do terapeuta.'], 0],
];

const esc = (s) => s.replace(/'/g, "''");
const rows = questions
  .map(([q, opts, ans]) => {
    const optsSql = `ARRAY[${opts.map((o) => `'${esc(o)}'`).join(', ')}]::TEXT[]`;
    return `  ('${esc(q)}', ${optsSql}, ${ans}, 'medium')`;
  })
  .join(',\n');

const deleteInList = questions
  .map(([q]) => `    '${esc(q)}'`)
  .join(',\n');

const sql = `-- =============================================================================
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
${deleteInList}
      )
    );

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  SELECT v_disciplina_id, q.question, q.options, q.correct_answer, q.difficulty
  FROM (VALUES
${rows}
  ) AS q(question, options, correct_answer, difficulty);

  RAISE NOTICE 'Inseridas % questões no banco de provas (disciplina Estudos da Medicina Chinesa).', ${questions.length};
END $$;

SELECT COUNT(*) AS total_questoes_prova
FROM public.exam_questions eq
JOIN public.disciplinas d ON d.id = eq.disciplina_id
WHERE d.name ILIKE '%Estudos da Medicina Chinesa%'
ORDER BY eq.created_at DESC
LIMIT 10;
`;

const out = join(__dirname, '..', 'supabase-exam-questions-estudos-mtc-prova-integrada.sql');
writeFileSync(out, sql, 'utf8');
console.log('Written', out, 'questions:', questions.length);
