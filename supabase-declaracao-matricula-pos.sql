-- Declaração de Matrícula - Pós: instituições certificadoras e modelo editável
ALTER TABLE school_settings
  ADD COLUMN IF NOT EXISTS certifying_institutions JSONB DEFAULT '[]'::jsonb;

ALTER TABLE school_settings
  ADD COLUMN IF NOT EXISTS declaracao_matricula_pos_template JSONB;

COMMENT ON COLUMN school_settings.certifying_institutions IS
  'Instituições que emitem certificação na Declaração de Matrícula Pós: id, name, legal_name, cnpj, mec_portaria, logo_url.';

COMMENT ON COLUMN school_settings.declaracao_matricula_pos_template IS
  'Textos editáveis da Declaração de Matrícula Pós (título, corpo, linhas, polo, assinatura). Placeholders {{NOME_ALUNO}}, etc.';
