-- Templates de mensagem WhatsApp (cobrança, lembretes, etc.) configuráveis em Configurações da Escola.
-- Armazena JSON em texto: [{"key":"inadimplencia","label":"Cobrança inadimplência","message":"Olá {{nome}}..."}]

ALTER TABLE school_settings
  ADD COLUMN IF NOT EXISTS whatsapp_templates text;

COMMENT ON COLUMN school_settings.whatsapp_templates IS 'Templates de mensagem WhatsApp (key, label, message) com placeholders {{nome}}, {{valor}}, etc.';
