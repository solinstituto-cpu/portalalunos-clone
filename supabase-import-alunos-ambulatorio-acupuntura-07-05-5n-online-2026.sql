-- =============================================================================
-- Importação: 43 alunos — Ambulatório de Acupuntura (online) — 07.05.26 5ªN
-- Turma: 07.05.26 - 5ªN - Ambulatório de Acupuntura (online)
--
-- Execute no SQL Editor do Supabase (uma vez).
-- Senha de login = CPF (somente números), em users.password.
-- =============================================================================

ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS cpf VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS birth_date DATE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS city VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS state VARCHAR(2);
ALTER TABLE users ADD COLUMN IF NOT EXISTS zip_code VARCHAR(12);
ALTER TABLE users ADD COLUMN IF NOT EXISTS materials_access BOOLEAN DEFAULT TRUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS materials_block_message TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES courses(id) ON DELETE SET NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS turma_id UUID REFERENCES turmas(id) ON DELETE SET NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS enrolled_disciplinas UUID[] DEFAULT '{}';

ALTER TABLE student_enrollments ADD COLUMN IF NOT EXISTS enrollment_program_type TEXT;
ALTER TABLE student_enrollments ADD COLUMN IF NOT EXISTS enrollment_attendance_type TEXT;
ALTER TABLE student_enrollments ADD COLUMN IF NOT EXISTS status_id UUID;
ALTER TABLE student_enrollments ADD COLUMN IF NOT EXISTS data_inicio_prevista DATE;

DO $$
DECLARE
  v_course_nome text := 'Aulas complementares de ambulatório';
  v_turma_nome text := '07.05.26 - 5ªN - Ambulatório de Acupuntura (online)';
  v_pass text;
  v_course_id uuid;
  v_turma_id uuid;
  v_disciplina_id uuid;
  v_disc_text text[] := '{}';
  v_enroll_extra jsonb := '[]'::jsonb;
  v_enrolled uuid[] := '{}';
  v_user_id uuid;
  v_row record;
  v_disc_ids_udt text;
  v_status_confirmado uuid;
  v_attendance text;
BEGIN
  SELECT id INTO v_status_confirmado FROM enrollment_statuses WHERE name = 'Confirmado' LIMIT 1;

  SELECT id INTO v_course_id FROM courses
  WHERE lower(trim(name)) = lower(trim(v_course_nome))
  LIMIT 1;
  IF v_course_id IS NULL THEN
    SELECT id INTO v_course_id FROM courses
    WHERE regexp_replace(lower(name), '\s+', ' ', 'g') LIKE '%ambulat%'
    ORDER BY length(name)
    LIMIT 1;
  END IF;
  IF v_course_id IS NULL THEN
    INSERT INTO courses (name, status) VALUES (v_course_nome, 'active') RETURNING id INTO v_course_id;
  END IF;

  SELECT id INTO v_disciplina_id FROM disciplinas
  WHERE course_id = v_course_id
    AND regexp_replace(lower(name), '\s+', ' ', 'g') LIKE '%acupuntura%'
  LIMIT 1;
  IF v_disciplina_id IS NULL THEN
    SELECT id INTO v_disciplina_id FROM disciplinas WHERE course_id = v_course_id LIMIT 1;
  END IF;
  IF v_disciplina_id IS NULL THEN
    INSERT INTO disciplinas (name, course_id, status)
    VALUES ('Ambulatório de Acupuntura — online', v_course_id, 'ativa')
    RETURNING id INTO v_disciplina_id;
  END IF;

  SELECT t.id INTO v_turma_id FROM turmas t WHERE trim(t.name) = trim(v_turma_nome) LIMIT 1;
  IF v_turma_id IS NULL THEN
    INSERT INTO turmas (
      name, course_id, disciplina_id,
      start_date, end_date, max_students, status,
      shift, year, semester
    ) VALUES (
      v_turma_nome,
      v_course_id,
      v_disciplina_id,
      '2026-05-07'::date,
      '2027-05-07'::date,
      50,
      'ativa',
      'noite',
      2026,
      1
    ) RETURNING id INTO v_turma_id;

    BEGIN
      UPDATE turmas SET disciplina_ids = ARRAY[v_disciplina_id::text] WHERE id = v_turma_id
        AND EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'turmas' AND column_name = 'disciplina_ids' AND udt_name = '_text'
        );
    EXCEPTION WHEN OTHERS THEN
      BEGIN
        UPDATE turmas SET disciplina_ids = ARRAY[v_disciplina_id] WHERE id = v_turma_id
          AND EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'turmas' AND column_name = 'disciplina_ids' AND udt_name = '_uuid'
          );
      EXCEPTION WHEN OTHERS THEN NULL;
      END;
    END;
  END IF;

  IF v_turma_id IS NULL THEN
    RAISE EXCEPTION 'Falha ao criar ou localizar turma.';
  END IF;

  SELECT t.course_id, t.disciplina_id INTO v_course_id, v_disciplina_id FROM turmas t WHERE t.id = v_turma_id;

  SELECT c.udt_name INTO v_disc_ids_udt FROM information_schema.columns c
  WHERE c.table_schema = 'public' AND c.table_name = 'turmas' AND c.column_name = 'disciplina_ids';
  BEGIN
    IF v_disc_ids_udt = '_text' THEN
      EXECUTE 'SELECT COALESCE(array_agg(trim(u)), ARRAY[]::text[]) FROM turmas t, unnest(COALESCE(t.disciplina_ids, ARRAY[]::text[])) AS u WHERE t.id = $1'
        INTO v_disc_text USING v_turma_id;
    ELSIF v_disc_ids_udt = '_uuid' THEN
      EXECUTE 'SELECT COALESCE(array_agg(u::text), ARRAY[]::text[]) FROM turmas t, unnest(COALESCE(t.disciplina_ids, ARRAY[]::uuid[])) AS u WHERE t.id = $1'
        INTO v_disc_text USING v_turma_id;
    END IF;
  EXCEPTION WHEN OTHERS THEN v_disc_text := NULL;
  END;
  IF v_disc_text IS NULL OR COALESCE(cardinality(v_disc_text), 0) = 0 THEN
    v_disc_text := ARRAY[v_disciplina_id::text];
  END IF;

  SELECT COALESCE(array_agg(trim(x)::uuid), '{}') INTO v_enrolled FROM unnest(v_disc_text) AS x;
  v_enroll_extra := jsonb_build_array(
    jsonb_build_object('disciplina_ids', (SELECT COALESCE(to_jsonb(array_agg(trim(x))), '[]'::jsonb) FROM unnest(v_disc_text) AS x))
  );

  FOR v_row IN
    SELECT * FROM (VALUES
      ('Adelaide de Araujo da Silva','adelaide741@hotmail.com','174.862.698-13','(11) 97766-7605','1974-12-16'::date,'271028142','Rua Mar Báltico, 57 - Parque Ribeiro de Lima - Barueri - SP - 06405-040','Rua Mar Báltico','57',NULL,'Parque Ribeiro de Lima','Barueri','SP','06405-040','presencial','2026-04-27'::date,'2026-05-07'::date),
      ('ADRIANA GARCIA MORISHITA','agarcia.mori@gmail.com','185.959.508-14','(11) 98278-3599','1973-10-05'::date,'249742822','Rua Dona Benedita, 164 - Vila Rosália - Guarulhos - SP - 07072-130','Rua Dona Benedita','164',NULL,'Vila Rosália','Guarulhos','SP','07072-130','ead','2026-05-03'::date,'2026-05-07'::date),
      ('Alana Batista dos Santos','alanafisio94@gmail.com','360.248.778-46','(11) 95209-9640','1994-03-26'::date,'43.797.012-7','Rua Guaracapá, 96 - Cidade Nitro Operária - São Paulo - SP - 08010-390','Rua Guaracapá','96',NULL,'Cidade Nitro Operária','São Paulo','SP','08010-390','hibrido','2026-04-30'::date,'2026-05-07'::date),
      ('Alessandra Miola Marcos','ale.marcoss01@gmail.com','181.779.318-73','(11) 95473-2297','1972-11-23'::date,'131904085','Rua Gil de Oliveira, 131 casa - Chácara Seis de Outubro - São Paulo - SP - 03509-020','Rua Gil de Oliveira','131','casa','Chácara Seis de Outubro','São Paulo','SP','03509-020','presencial','2026-04-30'::date,'2026-05-07'::date),
      ('ALINE TRINDADE GRANERO TAKEUTI','aline-trin@hotmail.com','315.057.278-98','(11) 94246-9438','1983-08-22'::date,'33.440.662-6','Rua Afonso Cunha, 595 - Jardim Cumbica - Guarulhos - SP - 07240-370','Rua Afonso Cunha','595',NULL,'Jardim Cumbica','Guarulhos','SP','07240-370','hibrido','2026-05-10'::date,'2026-05-07'::date),
      ('Ana Paula Pereira Da Silva','anapaula2748@hotmail.com','290.045.688-67','(11) 94213-1881','1982-02-20'::date,'348908064','AVENIDA ELIAS ZUGAIB, 316 CASA - CIDADE KEMEL - SÃO PAULO - SP - 08554-300','AVENIDA ELIAS ZUGAIB','316','CASA','CIDADE KEMEL','SÃO PAULO','SP','08554-300','presencial','2026-04-27'::date,'2026-05-07'::date),
      ('ANA RAQUEL XAVIER RAMOS','ana.raquelxr@gmail.com','069.302.574-35','(11) 93941-0079','1988-08-01'::date,'7655464','Rua Faustolo, 974 Ap 903 - Água Branca - São Paulo - SP - 05041-000','Rua Faustolo','974','Ap 903','Água Branca','São Paulo','SP','05041-000','hibrido','2026-04-30'::date,'2026-05-07'::date),
      ('ARLETE MARGARIDA PEDRO','arletekika65@gmail.com','083.403.188-45','(11) 98347-3980',NULL,'16634944','Rua Rodolfo, 18 - Vila Ré - São Paulo - SP - 03656-050','Rua Rodolfo','18',NULL,'Vila Ré','São Paulo','SP','03656-050','hibrido','2026-05-01'::date,'2026-05-07'::date),
      ('Bleyka de Oliveira Salim','bleykao40@gmail.com','030.561.575-01','(11) 96730-4749','1987-01-21'::date,'572173477','Rua Mário Wilches, 10 - Parque Maria Fernandes - São Paulo - SP - 04858-390','Rua Mário Wilches','10',NULL,'Parque Maria Fernandes','São Paulo','SP','04858-390','presencial','2026-05-04'::date,'2026-05-07'::date),
      ('CARLA CRISTINA RODRIGUES','kk.carla@gmail.com','082.057.098-23','(11) 98033-3332','1965-05-25'::date,'14.044.524','Rua Copacabana, 331 Portão ao lado mercadinho - Santa Teresinha - São Paulo - SP - 02461-000','Rua Copacabana','331','Portão ao lado mercadinho','Santa Teresinha','São Paulo','SP','02461-000','hibrido','2026-05-05'::date,'2026-05-07'::date),
      ('Cibele Amaral Dos Santos','m_cibele@hotmail.com','284.882.858-76','(11) 99745-4650','1979-09-26'::date,'23.517.326-5','Avenida Cipriano Rodrigues, 340 124 torre 3 - Vila Formosa - São Paulo - SP - 03361-010','Avenida Cipriano Rodrigues','340','124 torre 3','Vila Formosa','São Paulo','SP','03361-010','presencial','2026-05-05'::date,'2026-05-07'::date),
      ('Claudia Altavista','caltavista123@gmail.com','126.342.568-25','(11) 97132-0021','1965-11-20'::date,'18.202.179-8','Rua Luís Antônio dos Santos, 535 apto 14 - Santa Teresinha - São Paulo - SP - 02460-000','Rua Luís Antônio dos Santos','535','apto 14','Santa Teresinha','São Paulo','SP','02460-000','presencial','2026-04-29'::date,'2026-05-07'::date),
      ('Claudia Sanches da Costa','csancosta@gmail.com','139.165.888-42','(11) 99769-1779','1971-02-21'::date,'205534405','Rua Condessa Amália, 307 ap 12 - Jardim Santa Mena - Guarulhos - SP - 07096-010','Rua Condessa Amália','307','ap 12','Jardim Santa Mena','Guarulhos','SP','07096-010','hibrido','2026-04-25'::date,'2026-05-07'::date),
      ('Claudineia de Almeida Souza','claudineia.as@gmail.com','292.741.398-37','(11) 95814-4979','1982-03-15'::date,'30.742.358-X','Rua Ponta do Tubarão, 94 - Vila Aimoré - São Paulo - SP - 08190-270','Rua Ponta do Tubarão','94',NULL,'Vila Aimoré','São Paulo','SP','08190-270','presencial','2026-04-24'::date,'2026-05-07'::date),
      ('Cristiane Sa Lemos','cristianle@bol.com.br','063.812.508-10','(11) 99791-1446','1965-11-11'::date,'15599776-2','RUA OLGA SALIM TAHAN, 24 V carmosina - ITAQUERA - SÃO PAULO - SP - 08290-007','RUA OLGA SALIM TAHAN','24','V carmosina','ITAQUERA','SÃO PAULO','SP','08290-007','presencial','2026-04-24'::date,'2026-05-07'::date),
      ('ELINEIA ROSEMILDA SOUTO','rose.souto@yahoo.com.br','251.597.918-17','(11) 99928-8063','1976-11-21'::date,'27955252-X','Rua Pinheiro Guimarães, 733 Ap 91 - Parque da Vila Prudente - São Paulo - SP - 03141-030','Rua Pinheiro Guimarães','733','Ap 91','Parque da Vila Prudente','São Paulo','SP','03141-030','presencial','2026-04-28'::date,'2026-05-07'::date),
      ('Flávia Barcelos Vieira Dias','flavinhabarcelos@hotmail.com','318.843.198-82','(16) 99119-6096','1984-08-03'::date,'43963146-4','Rua Paulino Liboni, 400 - São Joaquim - Franca - SP - 14406-340','Rua Paulino Liboni','400',NULL,'São Joaquim','Franca','SP','14406-340','presencial','2026-04-27'::date,'2026-05-07'::date),
      ('FRANCYELLEN DOS SANTOS NOGUEIRA TROVAO','francyellen70@gmail.com','484.827.558-03','(11) 98890-2988','1998-02-18'::date,'53.959.046-0','Rua Morubixaba, 400 AP 53 bloco 1 - Cidade Líder - São Paulo - SP - 08280-630','Rua Morubixaba','400','AP 53 bloco 1','Cidade Líder','São Paulo','SP','08280-630','online','2026-04-30'::date,'2026-05-07'::date),
      ('GIOVANA APARECIDA RIBAS SOARES CAVALCANTI','giovanarsc2013@gmail.com','146.236.328-81','(11) 99919-2517','1972-06-28'::date,'20015239-7','Rua José de Cassio Mendes, 21 - Jardim Belém - São Paulo - SP - 03810-020','Rua José de Cassio Mendes','21',NULL,'Jardim Belém','São Paulo','SP','03810-020','hibrido','2026-04-27'::date,'2026-05-07'::date),
      ('Gustavo Jose Alexandre','gjalexandre@gmail.com','036.858.239-65','(11) 96371-5735','1982-09-17'::date,'65583085-6','Rua Araci Vaz Callado, 1240 apto 201 - Canto - Florianópolis - SC - 88070-750','Rua Araci Vaz Callado','1240','apto 201','Canto','Florianópolis','SC','88070-750','hibrido','2026-05-07'::date,'2026-05-07'::date),
      ('Indaiá de Araújo Espósito','indaiaesposito@gmail.com','303.573.198-50','(11) 97995-0344','1984-02-02'::date,'32016089-00','Rua Tejuguaçu, 101 - Vila Jacuí - São Paulo - SP - 08060-310','Rua Tejuguaçu','101',NULL,'Vila Jacuí','São Paulo','SP','08060-310','presencial','2026-04-24'::date,'2026-05-07'::date),
      ('JOICE MARA DA COSTA GIRIBOLA','joicecosta89@gmail.com','099.514.978-02','(11) 98488-1750','1970-09-15'::date,'20725267','Rua Carolina Pavone, 66a Casa - Penha - São Paulo - SP - 03638-090','Rua Carolina Pavone','66a','Casa','Penha','São Paulo','SP','03638-090','presencial','2026-05-06'::date,'2026-05-07'::date),
      ('Juliana Guerra Mostaço','jumostaco@outlook.com','413.701.938-07','(11) 98146-6050','1991-08-13'::date,'35.101.761-6','Rua Wenceslau Brás, 99 apto 31 - Santa Paula - São Caetano do Sul - SP - 09541-200','Rua Wenceslau Brás','99','apto 31','Santa Paula','São Caetano do Sul','SP','09541-200','hibrido','2026-05-05'::date,'2026-05-07'::date),
      ('Laila Sabeh Harb Armond','lailaharbbr@yahoo.com.br','212.897.748-70','(11) 98069-6445','1976-08-10'::date,'25474350','Rua Santa Teresinha, 157 - Maranhão - São Paulo - SP - 03073-060','Rua Santa Teresinha','157',NULL,'Maranhão','São Paulo','SP','03073-060','presencial','2026-04-24'::date,'2026-05-07'::date),
      ('Leni Da Silva','lenisilva63@gmail.com','103.301.698-58','(11) 99486-1669','1963-02-01'::date,'16.936.467-7','AV PARADA PINTO, 745 161 Bloco H - VILA NOVA CACHOEIRINHA - SÃO PAULO - SP - 02611-003','AV PARADA PINTO','745','161 Bloco H','VILA NOVA CACHOEIRINHA','SÃO PAULO','SP','02611-003','hibrido','2026-05-07'::date,'2026-05-07'::date),
      ('Lumena Rios da Cunha Pereira','lumenarios18@gmail.com','317.748.528-37','(11) 97730-4149','2000-02-12'::date,'38.233.022-5','Rua Padre Gabriel de Campos, 71 ap. 121 - Conjunto Habitacional Padre Manoel da Nóbrega - São Paulo - SP - 03590-160','Rua Padre Gabriel de Campos','71','ap. 121','Conjunto Habitacional Padre Manoel da Nóbrega','São Paulo','SP','03590-160','hibrido','2026-05-02'::date,'2026-05-07'::date),
      ('MAITÊ POSSANI DO ESPIRITO SANTO','maite.possani@gmail.com','390.932.248-40','(11) 99628-7102','1993-03-13'::date,'413288390','Rua Astorga, 482 apto 41 - Vila Guilhermina - São Paulo - SP - 03542-000','Rua Astorga','482','apto 41','Vila Guilhermina','São Paulo','SP','03542-000','hibrido','2026-04-28'::date,'2026-05-07'::date),
      ('Maria Alves de Oliveira','mariaalvesoliveira46@gmail.com','125.393.248-43','(11) 95882-4447','1966-02-25'::date,'19449031-2','Rua Cavintu, 27A - Vila Neila - São Paulo - SP - 08110-620','Rua Cavintu','27A',NULL,'Vila Neila','São Paulo','SP','08110-620','presencial','2026-04-24'::date,'2026-05-07'::date),
      ('MARIA ANTONIETA ANDRADE','mantonietaandrade@gmail.com','680.985.456-87','(31) 99667-3319','1966-05-30'::date,'MG3401112','Rua Senador Severo Gomes, 257 apto 201 - Praia Grande - Ubatuba - SP - 11687-504','Rua Senador Severo Gomes','257','apto 201','Praia Grande','Ubatuba','SP','11687-504','hibrido','2026-04-28'::date,'2026-05-07'::date),
      ('Maria Estela Pop Veneziane','teh.estela@gmail.com','328.959.918-39','(11) 98064-7010','1984-08-07'::date,'301367942','PRAÇA DOUTOR PEREIRA DO REGO, 42 B - JARDIM TRIANA - SÃO PAULO - SP - 03553-050','PRAÇA DOUTOR PEREIRA DO REGO','42','B','JARDIM TRIANA','SÃO PAULO','SP','03553-050','presencial','2026-05-05'::date,'2026-05-07'::date),
      ('Maria Ester Barbosa Nogueira De Oliveira','esterbanogueira@gmail.com','118.539.318-88','(11) 97672-4060','1971-09-25'::date,'20.812.668-5','Avenida Imigrante Japonês, 179 Fundos - Jardim Trussardi - São Paulo - SP - 05519-030','Avenida Imigrante Japonês','179','Fundos','Jardim Trussardi','São Paulo','SP','05519-030','presencial','2026-04-27'::date,'2026-05-07'::date),
      ('MARIA KAZUMI ADATI','mariakazumiadati@gmail.com','084.332.968-84','(11) 99484-1650','1965-12-08'::date,'','Rua Francisca De Paula, 95 Apto 133 - Carrão - São Paulo - SP - 03436-000','Rua Francisca De Paula','95','Apto 133','Carrão','São Paulo','SP','03436-000','presencial','2026-05-07'::date,'2026-05-07'::date),
      ('Marianne Basile Colugnati','mcolugnati@hotmail.com','255.822.488-38','(11) 98383-0074','1973-03-09'::date,'27734314-8','Rua José Maria Lisboa, 388 ap 05 - Jardim Paulista - São Paulo - SP - 01423-000','Rua José Maria Lisboa','388','ap 05','Jardim Paulista','São Paulo','SP','01423-000','hibrido','2026-04-24'::date,'2026-05-07'::date),
      ('MICHELLE CUENCA GUARESCHI','michellejcuenca@hotmail.com','391.177.358-74','(11) 97304-2879','1990-12-29'::date,'472251168','Rua Claudino Barbosa, 640 ap 66B - Macedo - Guarulhos - SP - 07113-040','Rua Claudino Barbosa','640','ap 66B','Macedo','Guarulhos','SP','07113-040','hibrido','2026-05-05'::date,'2026-05-07'::date),
      ('Mirian Luciana Piedade Da Cruz','mirianlpcruz@hotmail.com','064.615.218-10','(11) 99821-8246','1965-05-14'::date,'169035852','Rua Vitória Perpétua, 88 - Santana - São Paulo - SP - 02038-050','Rua Vitória Perpétua','88',NULL,'Santana','São Paulo','SP','02038-050','presencial','2026-04-29'::date,'2026-05-07'::date),
      ('PEDRO HENRIQUE BEZERRA TERTULIANO DE SOUZA','enf.pedrotertuliano@gmail.com','399.277.608-50','(11) 97510-9750','1997-05-31'::date,'52.133.673-9','Rua Cândido Pereira Pessoa, 28 - Vila Carrão - São Paulo - SP - 03437-010','Rua Cândido Pereira Pessoa','28',NULL,'Vila Carrão','São Paulo','SP','03437-010','hibrido','2026-05-07'::date,'2026-05-07'::date),
      ('Rosângela dos Santos Silva','rosangeladossantos1011@gmail.com','284.872.178-26','(11) 95974-7656','1978-11-10'::date,'359139735','Rua Antônio Castanho da Silva, 207 casa1 - Jardim Campos - São Paulo - SP - 08151-607','Rua Antônio Castanho da Silva','207','casa1','Jardim Campos','São Paulo','SP','08151-607','presencial','2026-05-12'::date,'2026-05-07'::date),
      ('Rosimeire Maria da Silva Siqueira','meire.estetica@hotmail.com','174.602.418-65','(11) 98190-0208','1975-08-10'::date,'276856478','Rua Vitória, 215 - Chácara Três Meninas - São Paulo - SP - 08090-278','Rua Vitória','215',NULL,'Chácara Três Meninas','São Paulo','SP','08090-278','presencial','2026-05-12'::date,'2026-05-07'::date),
      ('Sandra Regina Silva Chiarelli','sandraregina_chiarelli@hotmail.com','298.248.518-44','(11) 97215-3050','1981-12-19'::date,'296425217','Rua Benvenuto Cellini, 341 - Jardim das Vertentes - São Paulo - SP - 05541-240','Rua Benvenuto Cellini','341',NULL,'Jardim das Vertentes','São Paulo','SP','05541-240','presencial','2026-05-08'::date,'2026-05-08'::date),
      ('SUELI APARECIDA RETORI','suretori@gmail.com','085.941.058-78','(11) 91464-5021','1969-09-18'::date,'188399331','Rua Brasílio Machado, 533 apto 143A - Centro - São Bernardo do Campo - SP - 09715-140','Rua Brasílio Machado','533','apto 143A','Centro','São Bernardo do Campo','SP','09715-140','presencial','2026-04-29'::date,'2026-05-07'::date),
      ('Vanessa Candido Bittencourt Teixeira','educandido3005@gmail.com','215.883.088-39','(11) 94712-9467','1983-04-11'::date,'41961008x','Rua dos Guatambus, 88 - Vila Nova Mazzei - São Paulo - SP - 02316-080','Rua dos Guatambus','88',NULL,'Vila Nova Mazzei','São Paulo','SP','02316-080','hibrido','2026-04-25'::date,'2026-05-07'::date),
      ('Vanessa Santos Miranda','vanessasilsan@yahoo.com.br','312.985.998-57','(11) 95468-6513','1983-06-20'::date,'44.438.502-2','Rua Paraturá, 13 - Parque Santa Madalena - São Paulo - SP - 03982-140','Rua Paraturá','13',NULL,'Parque Santa Madalena','São Paulo','SP','03982-140','presencial','2026-05-03'::date,'2026-05-07'::date),
      ('VANESSA SUELEN POIANO ARCAS','poiano.vanessa@gmail.com','345.613.988-80','(11) 91038-3008','1987-05-05'::date,'442445507','Rua Dom Manuel da Cruz, 10 - Vila Gomes Cardim - São Paulo - SP - 03317-005','Rua Dom Manuel da Cruz','10',NULL,'Vila Gomes Cardim','São Paulo','SP','03317-005','presencial','2026-05-04'::date,'2026-05-07'::date)
    ) AS t(
      nome, email, cpf, telefone, nascimento, rg, endereco_completo,
      logradouro, numero, complemento, bairro, cidade, estado, cep,
      registro, data_matricula, data_inicio
    )
  LOOP
    v_user_id := NULL;
    v_pass := regexp_replace(TRIM(COALESCE(v_row.cpf, '')), '[^0-9]', '', 'g');
    IF v_pass = '' THEN
      RAISE EXCEPTION 'CPF vazio ou inválido para % (%)', v_row.nome, v_row.email;
    END IF;

    v_attendance := COALESCE(NULLIF(TRIM(v_row.registro), ''), 'presencial');
    IF v_attendance ~* '(híb|hibr|gravada)' OR (v_attendance ~* 'online' AND v_attendance ~* 'presencial') THEN
      v_attendance := 'hibrido';
    ELSIF v_attendance ~* 'ead' THEN
      v_attendance := 'online';
    ELSIF v_attendance ~* '^online' OR (v_attendance ~* 'online' AND v_attendance !~* 'presencial') THEN
      v_attendance := 'online';
    ELSE
      v_attendance := 'presencial';
    END IF;

    INSERT INTO users (
      email, name, password, role, status,
      phone, cpf, birth_date, address, city, state, zip_code,
      materials_access, course_id, turma_id, enrolled_disciplinas
    )
    SELECT
      TRIM(v_row.email), TRIM(v_row.nome), v_pass, 'student', 'active',
      TRIM(v_row.telefone), TRIM(v_row.cpf), v_row.nascimento,
      TRIM(v_row.endereco_completo) || CASE WHEN COALESCE(TRIM(v_row.rg), '') = '' THEN '' ELSE E'\nRG: ' || TRIM(v_row.rg) END,
      TRIM(v_row.cidade), TRIM(v_row.estado), TRIM(v_row.cep),
      TRUE, v_course_id, v_turma_id, v_enrolled
    WHERE NOT EXISTS (SELECT 1 FROM users WHERE lower(trim(email)) = lower(trim(v_row.email)))
    RETURNING id INTO v_user_id;

    IF v_user_id IS NULL THEN
      SELECT id INTO v_user_id FROM users WHERE lower(trim(email)) = lower(trim(v_row.email)) LIMIT 1;
      UPDATE users SET
        password = v_pass,
        name = TRIM(v_row.nome),
        phone = TRIM(v_row.telefone),
        cpf = TRIM(v_row.cpf),
        birth_date = COALESCE(v_row.nascimento, users.birth_date),
        address = TRIM(v_row.endereco_completo) || CASE WHEN COALESCE(TRIM(v_row.rg), '') = '' THEN '' ELSE E'\nRG: ' || TRIM(v_row.rg) END,
        city = TRIM(v_row.cidade),
        state = TRIM(v_row.estado),
        zip_code = TRIM(v_row.cep),
        course_id = v_course_id,
        turma_id = v_turma_id,
        enrolled_disciplinas = (
          SELECT array_agg(DISTINCT x)
          FROM unnest(COALESCE(users.enrolled_disciplinas, '{}') || v_enrolled) AS x
        ),
        materials_access = TRUE,
        status = 'active'
      WHERE id = v_user_id;
    END IF;

    INSERT INTO students (
      id, user_id, name, email, phone, cpf, birth_date, address,
      course_id, turma_id, course_ids, turma_ids, enrollments_extra,
      status, enrollment_date, materials_access
    ) VALUES (
      v_user_id, v_user_id, TRIM(v_row.nome), TRIM(v_row.email), TRIM(v_row.telefone),
      TRIM(v_row.cpf), v_row.nascimento,
      TRIM(v_row.endereco_completo) || CASE WHEN COALESCE(TRIM(v_row.rg), '') = '' THEN '' ELSE E'\nRG: ' || TRIM(v_row.rg) END,
      v_course_id, v_turma_id, ARRAY[v_course_id], ARRAY[v_turma_id], v_enroll_extra,
      'ativo', v_row.data_matricula, TRUE
    )
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      email = EXCLUDED.email,
      phone = EXCLUDED.phone,
      cpf = EXCLUDED.cpf,
      birth_date = COALESCE(EXCLUDED.birth_date, students.birth_date),
      address = EXCLUDED.address,
      course_id = EXCLUDED.course_id,
      turma_id = EXCLUDED.turma_id,
      course_ids = (
        SELECT array_agg(DISTINCT x)
        FROM unnest(COALESCE(students.course_ids, '{}') || ARRAY[v_course_id]) AS x
      ),
      turma_ids = (
        SELECT array_agg(DISTINCT x)
        FROM unnest(COALESCE(students.turma_ids, '{}') || ARRAY[v_turma_id]) AS x
      ),
      enrollments_extra = COALESCE(students.enrollments_extra, '[]'::jsonb) || v_enroll_extra,
      status = EXCLUDED.status,
      enrollment_date = COALESCE(students.enrollment_date, EXCLUDED.enrollment_date),
      materials_access = EXCLUDED.materials_access;

    INSERT INTO student_enrollments (
      student_id, user_id, course_id, turma_id, disciplina_ids,
      enrollment_program_type, enrollment_attendance_type,
      status_id, data_inicio_prevista
    )
    VALUES (
      v_user_id, v_user_id, v_course_id, v_turma_id, v_disc_text,
      'curso_livre', v_attendance, v_status_confirmado, v_row.data_inicio
    )
    ON CONFLICT (student_id, turma_id) DO UPDATE SET
      course_id = EXCLUDED.course_id,
      disciplina_ids = EXCLUDED.disciplina_ids,
      enrollment_program_type = EXCLUDED.enrollment_program_type,
      enrollment_attendance_type = EXCLUDED.enrollment_attendance_type,
      status_id = COALESCE(EXCLUDED.status_id, student_enrollments.status_id),
      data_inicio_prevista = EXCLUDED.data_inicio_prevista,
      updated_at = NOW();
  END LOOP;
END $$;

DO $$
DECLARE
  v_turma_nome text := '07.05.26 - 5ªN - Ambulatório de Acupuntura (online)';
  v_turma_id uuid;
  v_ids uuid[];
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'turmas' AND column_name = 'student_ids'
  ) THEN
    SELECT id INTO v_turma_id FROM turmas WHERE TRIM(name) = TRIM(v_turma_nome) LIMIT 1;
    IF v_turma_id IS NOT NULL THEN
      SELECT array_agg(s.id) INTO v_ids FROM students s WHERE s.turma_id = v_turma_id;
      IF v_ids IS NOT NULL THEN
        UPDATE turmas SET student_ids = (
          SELECT array_agg(DISTINCT x) FROM unnest(COALESCE(turmas.student_ids, '{}') || v_ids) AS x
        ) WHERE id = v_turma_id;
      END IF;
    END IF;
  END IF;
END $$;

-- Conferência após importação (deve retornar 43)
SELECT COUNT(*) AS alunos_na_turma
FROM student_enrollments se
JOIN turmas t ON t.id = se.turma_id
WHERE trim(t.name) = '07.05.26 - 5ªN - Ambulatório de Acupuntura (online)';

SELECT s.name, s.email, s.cpf, se.enrollment_attendance_type, se.data_inicio_prevista
FROM students s
JOIN student_enrollments se ON se.student_id = s.id
JOIN turmas t ON t.id = se.turma_id
WHERE trim(t.name) = '07.05.26 - 5ªN - Ambulatório de Acupuntura (online)'
ORDER BY s.name;
