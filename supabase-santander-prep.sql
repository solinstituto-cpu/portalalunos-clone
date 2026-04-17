-- Preparacao para futura integracao bancaria (Santander ou outros provedores)
-- Nao substitui tabelas atuais de PIX/BOLETO; adiciona camada unificada.
--
-- Nao exige credenciais do banco: pode rodar no Supabase a qualquer momento.
-- Apos este script, rode tambem `supabase-santander-rls.sql` (leitura anon, escrita so API).

-- 1) Cobrancas unificadas por provedor
CREATE TABLE IF NOT EXISTS bank_charges (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  provider VARCHAR(30) NOT NULL,                      -- ex: 'mercado_pago', 'santander'
  charge_type VARCHAR(20) NOT NULL,                   -- 'pix' | 'boleto'
  provider_charge_id VARCHAR(120),                    -- id da cobranca no provedor
  provider_txid VARCHAR(120),                         -- txid/identificador PIX
  nosso_numero VARCHAR(60),                           -- boleto (quando existir)
  barcode TEXT,
  digitable_line TEXT,
  pdf_url TEXT,

  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  enrollment_id UUID NULL REFERENCES student_enrollments(id) ON DELETE SET NULL,
  parcela_numero INTEGER NOT NULL,

  valor NUMERIC(12,2) NOT NULL,
  data_vencimento DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',      -- pending|paid|expired|canceled|failed|refunded
  paid_at TIMESTAMPTZ,

  request_payload JSONB,
  response_payload JSONB,
  metadata JSONB,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bank_charges_provider ON bank_charges(provider);
CREATE INDEX IF NOT EXISTS idx_bank_charges_status ON bank_charges(status);
CREATE INDEX IF NOT EXISTS idx_bank_charges_student ON bank_charges(student_id);
CREATE INDEX IF NOT EXISTS idx_bank_charges_enrollment ON bank_charges(enrollment_id);
CREATE INDEX IF NOT EXISTS idx_bank_charges_provider_charge ON bank_charges(provider, provider_charge_id);
CREATE INDEX IF NOT EXISTS idx_bank_charges_txid ON bank_charges(provider, provider_txid);
CREATE INDEX IF NOT EXISTS idx_bank_charges_parcela ON bank_charges(student_id, parcela_numero);

-- Evita duplicidade de cobranca pendente por parcela/aluno/provedor/tipo
CREATE UNIQUE INDEX IF NOT EXISTS uq_bank_charges_pending
  ON bank_charges(provider, charge_type, student_id, COALESCE(enrollment_id::text, ''), parcela_numero, status)
  WHERE status = 'pending';

-- 2) Eventos de webhook para auditoria e idempotencia
CREATE TABLE IF NOT EXISTS bank_webhook_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  provider VARCHAR(30) NOT NULL,                      -- 'santander' | 'mercado_pago'
  event_id VARCHAR(150),                              -- id unico do evento no provedor (se houver)
  event_type VARCHAR(120),
  signature_valid BOOLEAN,
  payload JSONB NOT NULL,
  headers JSONB,
  processed BOOLEAN NOT NULL DEFAULT false,
  processed_at TIMESTAMPTZ,
  processing_error TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bank_webhook_events_provider ON bank_webhook_events(provider);
CREATE INDEX IF NOT EXISTS idx_bank_webhook_events_processed ON bank_webhook_events(processed);
CREATE INDEX IF NOT EXISTS idx_bank_webhook_events_created_at ON bank_webhook_events(created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_bank_webhook_provider_event
  ON bank_webhook_events(provider, event_id)
  WHERE event_id IS NOT NULL;

-- 3) Trigger simples para updated_at
CREATE OR REPLACE FUNCTION set_updated_at_bank_charges()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_bank_charges_updated_at ON bank_charges;
CREATE TRIGGER trg_bank_charges_updated_at
  BEFORE UPDATE ON bank_charges
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at_bank_charges();

-- 4) Observacao importante:
-- A baixa automatica continua sendo gravada em student_finance_payments.
-- Esta camada serve para conciliacao/auditoria e troca de provedor sem retrabalho.

