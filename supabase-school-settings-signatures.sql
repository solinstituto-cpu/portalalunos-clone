-- Assinaturas para documentos (evitar assinatura manual)
-- Execute no SQL Editor do Supabase (Dashboard → SQL Editor → New query).

ALTER TABLE school_settings ADD COLUMN IF NOT EXISTS director_signature_url TEXT;
ALTER TABLE school_settings ADD COLUMN IF NOT EXISTS coordinator_signature_url TEXT;
ALTER TABLE school_settings ADD COLUMN IF NOT EXISTS school_stamp_url TEXT;

COMMENT ON COLUMN school_settings.director_signature_url IS 'Imagem da assinatura do(a) diretor(a) para documentos (base64 ou URL).';
COMMENT ON COLUMN school_settings.coordinator_signature_url IS 'Imagem da assinatura do(a) coordenador(a) para documentos (base64 ou URL).';
COMMENT ON COLUMN school_settings.school_stamp_url IS 'Imagem do carimbo da instituição para documentos (base64 ou URL).';
