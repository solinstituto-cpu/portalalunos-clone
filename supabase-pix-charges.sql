-- Tabela de cobranças PIX (integração gateway)
-- Executar no Supabase SQL Editor

CREATE TABLE IF NOT EXISTS pix_charges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id UUID REFERENCES student_enrollments(id),
  student_id UUID NOT NULL REFERENCES students(id),
  parcela_numero INTEGER NOT NULL,
  valor DECIMAL(10,2) NOT NULL,
  data_vencimento DATE,
  txid TEXT UNIQUE,
  qr_code TEXT,
  qr_code_text TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'expired', 'cancelled')),
  expires_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  gateway_response JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pix_charges_txid ON pix_charges(txid);
CREATE INDEX IF NOT EXISTS idx_pix_charges_student ON pix_charges(student_id);
CREATE INDEX IF NOT EXISTS idx_pix_charges_status ON pix_charges(status);

COMMENT ON TABLE pix_charges IS 'Cobranças PIX geradas para parcelas do portal do aluno (Mercado Pago ou outro gateway).';
