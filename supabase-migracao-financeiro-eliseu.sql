-- =============================================================================
-- Migração financeira — CSV "Teste para migração"
-- Aluno: Eliseu Silva Medina Siqueira dos Santos
-- E-mail responsável: eliseusiqueirasantos@gmail.com
--
-- O Financeiro Alunos só lista matrículas com:
--   num_parcelas > 0, data_vencimento preenchida,
--   valor_sem_desconto OU valor_com_desconto > 0
-- (ver FinanceiroAlunosPage.tsx / computeParcelasFromEnrollment)
--
-- Execute no SQL Editor do Supabase (portal SOL).
-- =============================================================================

DO $$
DECLARE
  v_student_id        UUID;
  v_enrollment_id     UUID;
  v_student_name      TEXT;
BEGIN
  -- ---------------------------------------------------------------------------
  -- 1) Localizar aluno (e-mail do aluno OU do responsável financeiro OU nome)
  -- ---------------------------------------------------------------------------
  SELECT s.id, s.name
  INTO v_student_id, v_student_name
  FROM students s
  WHERE lower(trim(coalesce(s.email, ''))) = 'eliseusiqueirasantos@gmail.com'
     OR lower(trim(coalesce(s.resp_financeiro_email, ''))) = 'eliseusiqueirasantos@gmail.com'
     OR s.name ILIKE '%Eliseu Silva Medina Siqueira%'
  ORDER BY s.created_at NULLS LAST
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'Aluno não encontrado. Ajuste o e-mail/nome no script ou cadastre o aluno antes.';
  END IF;

  RAISE NOTICE 'Aluno: % (id=%)', v_student_name, v_student_id;

  -- ---------------------------------------------------------------------------
  -- 2) Matrícula: prioriza a que ainda NÃO tem financeiro; senão a mais antiga
  --    (troque o ORDER BY se quiser uma matrícula específica)
  -- ---------------------------------------------------------------------------
  SELECT e.id
  INTO v_enrollment_id
  FROM student_enrollments e
  WHERE e.student_id = v_student_id
  ORDER BY
    CASE
      WHEN coalesce(e.num_parcelas, 0) = 0
       AND e.data_vencimento IS NULL
       AND coalesce(e.valor_sem_desconto, 0) = 0
       AND coalesce(e.valor_com_desconto, 0) = 0
      THEN 0 ELSE 1
    END,
    e.created_at NULLS LAST
  LIMIT 1;

  IF v_enrollment_id IS NULL THEN
    RAISE EXCEPTION 'Nenhuma matrícula (student_enrollments) para o aluno %. Crie a matrícula no cadastro antes.', v_student_name;
  END IF;

  RAISE NOTICE 'Matrícula usada: %', v_enrollment_id;

  -- ---------------------------------------------------------------------------
  -- 3) Preencher Dados do Contrato na matrícula (obrigatório para Financeiro)
  -- ---------------------------------------------------------------------------
  UPDATE student_enrollments
  SET
    num_parcelas            = 18,
    data_vencimento         = '2026-04-08'::date,
    dia_vencimento_parcelas = 8,
    valor_sem_desconto      = 329.00,
    valor_com_desconto      = 263.20,
    data_inicio_prevista    = coalesce(data_inicio_prevista, '2026-04-08'::date),
    updated_at              = NOW()
  WHERE id = v_enrollment_id;

  -- ---------------------------------------------------------------------------
  -- 4) Datas exatas do CSV (algumas parcelas não caem no dia 8 fixo)
  -- ---------------------------------------------------------------------------
  INSERT INTO enrollment_parcela_overrides (
    enrollment_id, parcela_numero, data_vencimento_override, valor_override, motivo
  ) VALUES
    (v_enrollment_id, 1,  '2026-04-08', 263.20, 'Migração CSV'),
    (v_enrollment_id, 2,  '2026-05-08', 263.20, 'Migração CSV'),
    (v_enrollment_id, 3,  '2026-06-08', 263.20, 'Migração CSV'),
    (v_enrollment_id, 4,  '2026-07-08', 263.20, 'Migração CSV'),
    (v_enrollment_id, 5,  '2026-08-10', 263.20, 'Migração CSV'),
    (v_enrollment_id, 6,  '2026-09-08', 263.20, 'Migração CSV'),
    (v_enrollment_id, 7,  '2026-10-08', 263.20, 'Migração CSV'),
    (v_enrollment_id, 8,  '2026-11-09', 263.20, 'Migração CSV'),
    (v_enrollment_id, 9,  '2026-12-08', 263.20, 'Migração CSV'),
    (v_enrollment_id, 10, '2027-01-08', 263.20, 'Migração CSV'),
    (v_enrollment_id, 11, '2027-02-10', 263.20, 'Migração CSV'),
    (v_enrollment_id, 12, '2027-03-08', 263.20, 'Migração CSV'),
    (v_enrollment_id, 13, '2027-04-08', 263.20, 'Migração CSV'),
    (v_enrollment_id, 14, '2027-05-10', 263.20, 'Migração CSV'),
    (v_enrollment_id, 15, '2027-06-08', 263.20, 'Migração CSV'),
    (v_enrollment_id, 16, '2027-07-08', 263.20, 'Migração CSV'),
    (v_enrollment_id, 17, '2027-08-09', 263.20, 'Migração CSV'),
    (v_enrollment_id, 18, '2027-09-08', 263.20, 'Migração CSV')
  ON CONFLICT (enrollment_id, parcela_numero) DO UPDATE SET
    data_vencimento_override = EXCLUDED.data_vencimento_override,
    valor_override           = EXCLUDED.valor_override,
    motivo                   = EXCLUDED.motivo;

  -- ---------------------------------------------------------------------------
  -- 5) Baixas (parcelas já recebidas no CSV)
  -- ---------------------------------------------------------------------------
  INSERT INTO student_finance_payments (
    student_id, enrollment_id, parcela_numero,
    valor_parcela, valor_pago, data_vencimento, data_pagamento
  ) VALUES
    (v_student_id, v_enrollment_id, 1, 263.20, 263.20, '2026-04-08', '2026-04-08'),
    (v_student_id, v_enrollment_id, 2, 263.20, 335.91, '2026-05-08', '2026-05-11')
  ON CONFLICT (student_id, enrollment_id, parcela_numero) DO UPDATE SET
    valor_parcela   = EXCLUDED.valor_parcela,
    valor_pago      = EXCLUDED.valor_pago,
    data_vencimento = EXCLUDED.data_vencimento,
    data_pagamento  = EXCLUDED.data_pagamento;

  -- Curso exibido no financeiro (opcional, se a coluna existir)
  BEGIN
    UPDATE students s
    SET finance_course_id = e.course_id
    FROM student_enrollments e
    WHERE e.id = v_enrollment_id
      AND s.id = v_student_id
      AND (s.finance_course_id IS NULL OR s.finance_course_id <> e.course_id);
  EXCEPTION WHEN undefined_column THEN
    NULL;
  END;

  RAISE NOTICE 'Migração concluída. Atualize Financeiro > Financeiro Alunos e o cadastro do aluno.';
END $$;

-- =============================================================================
-- Conferência
-- =============================================================================
SELECT
  s.name AS aluno,
  s.email,
  e.id AS enrollment_id,
  c.name AS curso,
  t.name AS turma,
  e.num_parcelas,
  e.data_vencimento,
  e.dia_vencimento_parcelas,
  e.valor_sem_desconto,
  e.valor_com_desconto,
  CASE
    WHEN coalesce(e.num_parcelas, 0) > 0
     AND e.data_vencimento IS NOT NULL
     AND (coalesce(e.valor_com_desconto, 0) > 0 OR coalesce(e.valor_sem_desconto, 0) > 0)
    THEN 'SIM — aparece no Financeiro'
    ELSE 'NÃO — falta preencher contrato'
  END AS financeiro_ok
FROM students s
JOIN student_enrollments e ON e.student_id = s.id
LEFT JOIN courses c ON c.id = e.course_id
LEFT JOIN turmas t ON t.id = e.turma_id
WHERE s.name ILIKE '%Eliseu Silva Medina%'
   OR lower(trim(coalesce(s.email, ''))) = 'eliseusiqueirasantos@gmail.com'
   OR lower(trim(coalesce(s.resp_financeiro_email, ''))) = 'eliseusiqueirasantos@gmail.com'
ORDER BY e.created_at;

SELECT
  p.parcela_numero,
  p.valor_parcela,
  p.valor_pago,
  p.data_vencimento,
  p.data_pagamento
FROM student_finance_payments p
JOIN students s ON s.id = p.student_id
WHERE s.name ILIKE '%Eliseu Silva Medina%'
   OR lower(trim(coalesce(s.email, ''))) = 'eliseusiqueirasantos@gmail.com'
ORDER BY p.parcela_numero;
