-- Banner da tela de login: imagem e link opcional (anúncios, cursos, recados)
-- Execute no SQL Editor do Supabase.

ALTER TABLE school_settings
  ADD COLUMN IF NOT EXISTS login_banner_image_url TEXT,
  ADD COLUMN IF NOT EXISTS login_banner_link TEXT;

COMMENT ON COLUMN school_settings.login_banner_image_url IS 'URL ou base64 da imagem exibida no painel esquerdo da tela de login (anúncios, cursos).';
COMMENT ON COLUMN school_settings.login_banner_link IS 'Se preenchido, o banner da tela de login será clicável e abrirá este link.';
