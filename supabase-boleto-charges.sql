-- Tabela de cobranças em boleto (Mercado Pago / gateway)
-- Executar no Supabase SQL Editor

CREATE TABLE IF NOT EXISTS boleto_charges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID REFERENCES student_enrollments(id),
  student_id UUID NOT NULL REFERENCES students(id),
  parcela_numero INTEGER NOT NULL,
  valor DECIMAL(10,2) NOT NULL,
  data_vencimento DATE,
  txid TEXT UNIQUE,
  barcode TEXT,
  digitable_line TEXT,
  pdf_url TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'expired', 'cancelled')),
  expires_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  gateway_response JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_boleto_charges_txid ON boleto_charges(txid);
CREATE INDEX IF NOT EXISTS idx_boleto_charges_student ON boleto_charges(student_id);
CREATE INDEX IF NOT EXISTS idx_boleto_charges_status ON boleto_charges(status);

COMMENT ON TABLE boleto_charges IS 'Cobranças em boleto geradas para parcelas do portal do aluno (Mercado Pago ou outro gateway).';
