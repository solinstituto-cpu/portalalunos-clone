-- =============================================================================
-- RLS: restringir escrita nas tabelas financeiras apenas ao backend (service_role)
-- Execute no Supabase SQL Editor após as migrações das tabelas financeiras.
-- Com isso, o front (chave anon) só pode LER; INSERT/UPDATE/DELETE só via APIs
-- (que usam SUPABASE_SERVICE_ROLE_KEY e contornam RLS).
-- =============================================================================

-- ---------- student_finance_payments ----------
ALTER TABLE student_finance_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff can manage all finance payments" ON student_finance_payments;

-- Anon pode apenas SELECT (para o front listar parcelas e pagamentos)
CREATE POLICY "anon_select_student_finance_payments"
  ON student_finance_payments FOR SELECT
  TO anon
  USING (true);

-- Nenhuma política de INSERT/UPDATE/DELETE para anon = anon não pode escrever.
-- service_role (usado pelas APIs) ignora RLS e pode escrever.

-- ---------- pix_charges ----------
ALTER TABLE pix_charges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_all_pix_charges" ON pix_charges;
DROP POLICY IF EXISTS "anon_select_pix_charges" ON pix_charges;

CREATE POLICY "anon_select_pix_charges"
  ON pix_charges FOR SELECT
  TO anon
  USING (true);

-- ---------- boleto_charges ----------
ALTER TABLE boleto_charges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_all_boleto_charges" ON boleto_charges;
DROP POLICY IF EXISTS "anon_select_boleto_charges" ON boleto_charges;

CREATE POLICY "anon_select_boleto_charges"
  ON boleto_charges FOR SELECT
  TO anon
  USING (true);

-- Fim: anon só leitura; escrita apenas via APIs (service_role).
