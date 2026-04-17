-- =============================================================================
-- RLS: bank_charges e bank_webhook_events — apenas leitura para anon;
-- escrita somente via APIs (SUPABASE_SERVICE_ROLE_KEY), como demais tabelas financeiras.
-- Execute no SQL Editor APÓS `supabase-santander-prep.sql`.
-- =============================================================================

-- ---------- bank_charges ----------
ALTER TABLE bank_charges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_bank_charges" ON bank_charges;
CREATE POLICY "anon_select_bank_charges"
  ON bank_charges FOR SELECT
  TO anon
  USING (true);

-- ---------- bank_webhook_events ----------
ALTER TABLE bank_webhook_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_bank_webhook_events" ON bank_webhook_events;
CREATE POLICY "anon_select_bank_webhook_events"
  ON bank_webhook_events FOR SELECT
  TO anon
  USING (true);

-- service_role ignora RLS; nenhuma política de escrita para anon.
