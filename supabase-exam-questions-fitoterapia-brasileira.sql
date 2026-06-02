-- =============================================================================
-- Migração: Fitoterapia Brasileira — Naturopatia e Terapias Holísticas
-- Disciplina: "Fitoterapia Brasileira"
-- Curso:    "Naturopatia e Terapias Holísticas"
-- 35 questões de múltipla escolha (a–d).
-- =============================================================================
-- Como rodar:
--   1) Garanta que a disciplina existe no curso (ou crie em Gestão → Disciplinas).
--   2) Rode este script no SQL Editor do Supabase.
--   3) Para reimportar do zero, descomente o bloco DELETE abaixo.
-- =============================================================================

DO $$
DECLARE
  v_course_id uuid;
  v_disc_id uuid;
BEGIN
  SELECT id INTO v_course_id
  FROM public.courses
  WHERE lower(trim(name)) = lower(trim('Naturopatia e Terapias Holísticas'))
  LIMIT 1;

  IF v_course_id IS NULL THEN
    RAISE EXCEPTION 'Curso "Naturopatia e Terapias Holísticas" não encontrado. Cadastre o curso antes de rodar este script.';
  END IF;

  SELECT id INTO v_disc_id
  FROM public.disciplinas
  WHERE lower(trim(name)) = lower(trim('Fitoterapia Brasileira'))
    AND course_id = v_course_id
  LIMIT 1;

  IF v_disc_id IS NULL THEN
    RAISE EXCEPTION 'Disciplina "Fitoterapia Brasileira" não encontrada no curso "Naturopatia e Terapias Holísticas".';
  END IF;

  -- Reimportação segura: descomente as 2 linhas abaixo para apagar questões antigas desta disciplina
  -- DELETE FROM public.exam_questions WHERE disciplina_id = v_disc_id;

  INSERT INTO public.exam_questions (disciplina_id, question, options, correct_answer, difficulty)
  VALUES
  (
    v_disc_id,
    'Qual portaria do Ministério da Saúde aprovou a Política Nacional de Práticas Integrativas e Complementares (PNPIC) no SUS em 2006?',
    ARRAY[
      'Decreto nº 5.813',
      'Portaria nº 886',
      'Portaria nº 971',
      'Portaria nº 2.960'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'Qual método de preparo consiste na ebulição da droga vegetal em água por tempo determinado?',
    ARRAY[
      'Maceração',
      'Tintura',
      'Decocção',
      'Infusão'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'A maceração é indicada principalmente para plantas:',
    ARRAY[
      'Que precisam de altas temperaturas',
      'Que possuem substâncias degradáveis pelo calor',
      'Que apresentam somente óleos essenciais',
      'Exclusivamente laxativas'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'Por que o uso prolongado de laxantes antraquinônicos é contraindicado?',
    ARRAY[
      'Porque causa dependência intestinal e lesões no cólon',
      'Porque reduz drasticamente a imunidade',
      'Porque provoca hipertensão grave',
      'Porque causa retenção hídrica intensa'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'Qual grupo de flavonoides confere coloração azul ou violeta às plantas?',
    ARRAY[
      'Flavanonas',
      'Isoflavonas',
      'Flavonas',
      'Antocianinas'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'Sobre o uso interno da Arnica (Arnica montana), assinale a alternativa correta:',
    ARRAY[
      'Seguro em pequenas doses',
      'Recomendado para gastrite',
      'Extremamente tóxico',
      'Estimulante imunológico'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'Qual planta possui propriedades adaptógenas e auxilia no combate à fadiga?',
    ARRAY[
      'Alcachofra (Cynara scolymus)',
      'Sene (Cassia senna)',
      'Passiflora (Passiflora incarnata)',
      'Ginseng (Panax ginseng)'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'Qual a principal função biológica dos alcaloides nas plantas?',
    ARRAY[
      'Armazenamento de água',
      'Fotossíntese',
      'Defesa contra predadores',
      'Formação de pigmentos'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'A Ipecacuanha (Psychotria ipecacuanha) é utilizada como:',
    ARRAY[
      'Antidepressivo',
      'Emético e amebicida',
      'Cicatrizante tópico',
      'Calmante muscular'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'O Alcaçuz (Glycyrrhiza glabra) deve ser evitado em pacientes com:',
    ARRAY[
      'Hipertensão e insuficiência renal',
      'Asma leve',
      'Ansiedade',
      'Gripe comum'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'A Bardana (Arctium lappa) é muito utilizada para:',
    ARRAY[
      'Distúrbios cardíacos',
      'Afecções cutâneas e reumatismos',
      'Hemorragias graves',
      'Hipertensão arterial'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'A Salsaparrilha (Smilax brasiliensis) é indicada para:',
    ARRAY[
      'Hipotensão',
      'Eliminação de toxinas e afecções cutâneas',
      'Distúrbios neurológicos',
      'Doenças cardíacas'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'Qual planta é utilizada como calmante suave e clareadora dos cabelos?',
    ARRAY[
      'Alecrim (Rosmarinus officinalis)',
      'Camomila (Matricaria recutita)',
      'Malva (Malva sylvestris)',
      'Hortelã (Mentha piperita)'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'O Quebra-pedra (Phyllanthus niruri) é tradicionalmente utilizado para:',
    ARRAY[
      'Gastrite nervosa',
      'Cálculos renais',
      'Hipertensão grave',
      'Bronquite asmática'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'A Erva-de-bicho (Polygonum punctatum) é contraindicada durante:',
    ARRAY[
      'Dietas ricas em fibras',
      'Exercícios físicos',
      'Gestação, lactação e período menstrual',
      'Tratamentos dermatológicos'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'Na Medicina Tradicional Chinesa, ervas de natureza quente são indicadas para:',
    ARRAY[
      'Doenças relacionadas ao frio',
      'Febres intensas',
      'Excesso de calor interno',
      'Deficiência de Yin com calor'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'O sabor amargo, segundo a Medicina Tradicional Chinesa, possui a função de:',
    ARRAY[
      'Nutrir o sangue',
      'Tonificar o Yin',
      'Promover contração dos tecidos',
      'Limpar calor e direcionar o Qi para baixo'
    ],
    3,
    'medium'
  ),
  (
    v_disc_id,
    'Ervas de sabor salgado atuam principalmente sobre qual órgão?',
    ARRAY[
      'Pulmão',
      'Coração',
      'Rim',
      'Fígado'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'Sobre a Arnica (Arnica montana), assinale a alternativa correta:',
    ARRAY[
      'Deve ser evitada durante gestação e lactação',
      'É indicada para uso oral contínuo',
      'Não apresenta toxicidade',
      'É indicada para úlceras gástricas'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'Qual planta pode provocar cólicas no bebê durante a lactação?',
    ARRAY[
      'Camomila (Matricaria recutita)',
      'Melissa (Melissa officinalis)',
      'Alho (Allium sativum)',
      'Alecrim (Rosmarinus officinalis)'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'O uso excessivo de Canela (Cinnamomum verum) na gestação deve ser evitado porque:',
    ARRAY[
      'Reduz a glicemia fetal',
      'Pode provocar contrações uterinas',
      'Estimula produção de leite',
      'Provoca retenção hídrica'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'Quais plantas são consideradas mais seguras durante gestação e lactação quando utilizadas adequadamente?',
    ARRAY[
      'Arnica (Arnica montana) e Arruda (Ruta graveolens)',
      'Guaco (Mikania glomerata) e Confrei (Symphytum officinale)',
      'Camomila (Matricaria recutita), Melissa (Melissa officinalis), Capim-limão (Cymbopogon citratus) e Erva-doce (Pimpinella anisum)',
      'Sene (Cassia senna) e Cáscara-sagrada (Rhamnus purshiana)'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'Qual a principal função do tecido adiposo?',
    ARRAY[
      'Apenas função estética',
      'Produção de hormônios tireoidianos',
      'Reserva energética e proteção dos órgãos',
      'Produção de células sanguíneas'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'Os triglicerídeos corporais originam-se principalmente de:',
    ARRAY[
      'Excesso de glicose e gorduras alimentares',
      'Baixa ingestão hídrica',
      'Déficit vitamínico',
      'Hiperventilação pulmonar'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'A Síndrome Metabólica caracteriza-se por:',
    ARRAY[
      'Infecção viral sistêmica',
      'Carência vitamínica grave',
      'Associação de obesidade, hipertensão e resistência insulínica',
      'Processo alérgico alimentar'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'Um dos critérios diagnósticos da Síndrome Metabólica é:',
    ARRAY[
      'Circunferência abdominal aumentada',
      'Crescimento capilar excessivo',
      'Aumento da acuidade visual',
      'Bradicardia intensa'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'Qual planta é tradicionalmente utilizada como diurética e auxiliar em retenção de líquidos?',
    ARRAY[
      'Cavalinha (Equisetum arvense)',
      'Mulungu (Erythrina mulungu)',
      'Hipérico (Hypericum perforatum)',
      'Arnica (Arnica montana)'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'Os flavonoides possuem importante ação:',
    ARRAY[
      'Radioativa',
      'Antioxidante',
      'Corrosiva',
      'Hiperglicemiante'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'Os óleos essenciais caracterizam-se principalmente por serem:',
    ARRAY[
      'Insolúveis em álcool',
      'Compostos minerais',
      'Voláteis e aromáticos',
      'Derivados sintéticos'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'A ação expectorante do Guaco (Mikania glomerata) está relacionada principalmente à presença de:',
    ARRAY[
      'Coumarinas',
      'Taninos',
      'Saponinas',
      'Alcaloides tóxicos'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'Qual planta possui importante ação hepatoprotetora e digestiva?',
    ARRAY[
      'Alcachofra (Cynara scolymus)',
      'Confrei (Symphytum officinale)',
      'Arnica (Arnica montana)',
      'Guiné (Petiveria alliacea)'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'As saponinas apresentam como característica principal:',
    ARRAY[
      'Formação de espuma em água',
      'Ação radioativa',
      'Formação de cristais',
      'Ausência de atividade biológica'
    ],
    0,
    'medium'
  ),
  (
    v_disc_id,
    'Qual planta possui importante ação calmante e ansiolítica?',
    ARRAY[
      'Ginseng (Panax ginseng)',
      'Passiflora (Passiflora incarnata)',
      'Guaraná (Paullinia cupana)',
      'Catuaba (Erythroxylum vacciniifolium)'
    ],
    1,
    'medium'
  ),
  (
    v_disc_id,
    'O uso excessivo de fitoterápicos pode causar:',
    ARRAY[
      'Apenas benefícios naturais',
      'Ausência total de efeitos adversos',
      'Toxicidade e interações medicamentosas',
      'Exclusivamente alergias leves'
    ],
    2,
    'medium'
  ),
  (
    v_disc_id,
    'A fitoterapia pode ser definida como:',
    ARRAY[
      'Uso exclusivo de medicamentos sintéticos',
      'Terapia baseada apenas em vitaminas',
      'Técnica exclusivamente energética',
      'Utilização terapêutica de plantas medicinais e seus derivados'
    ],
    3,
    'medium'
  );

  RAISE NOTICE 'Inseridas 35 questões na disciplina "Fitoterapia Brasileira" (curso Naturopatia e Terapias Holísticas).';
END $$;

-- Conferência:
-- SELECT COUNT(*) FROM exam_questions
-- WHERE disciplina_id = (
--   SELECT d.id FROM disciplinas d
--   JOIN courses c ON c.id = d.course_id
--   WHERE lower(trim(d.name)) = lower(trim('Fitoterapia Brasileira'))
--     AND lower(trim(c.name)) = lower(trim('Naturopatia e Terapias Holísticas'))
--   LIMIT 1
-- );
