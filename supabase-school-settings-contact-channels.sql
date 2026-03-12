-- Canais de contato (Fale Conosco) configuráveis na tabela school_settings.
-- Armazena JSON em texto: [{"id":"...","type":"Suporte","phone":"+55 11 99999-9999","message":"Olá, sou aluno e preciso de ajuda..."}]

ALTER TABLE school_settings
  ADD COLUMN IF NOT EXISTS contact_channels text;

COMMENT ON COLUMN school_settings.contact_channels IS 'Canais de contato (tipo, telefone, mensagem WhatsApp) usados no Fale Conosco do portal do aluno.';

