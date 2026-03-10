-- Colunas que o app de Materiais envia e que podem faltar na tabela materials.
-- Execute no SQL Editor do Supabase se der erro 400 ao criar/editar material
-- (ex.: "Could not find the 'type' column" ou similar).
--
-- Para PDF por upload: no Supabase vá em Storage > New bucket > nome "materiais", marque Public.

-- Tipo do material: link | video | documento (PDF) | arquivo | texto
ALTER TABLE materials ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'link';

-- Garantir que a constraint de tipo aceite todos os valores usados pelo app
ALTER TABLE materials DROP CONSTRAINT IF EXISTS materials_type_check;
ALTER TABLE materials
  ADD CONSTRAINT materials_type_check
  CHECK (type IN ('link', 'video', 'documento', 'arquivo', 'pdf', 'texto'));

-- Conteúdo HTML/texto para material tipo "texto" (exibido direto no portal)
ALTER TABLE materials ADD COLUMN IF NOT EXISTS content TEXT;

-- Lista de arquivos (JSONB) para tipo "arquivo"
ALTER TABLE materials ADD COLUMN IF NOT EXISTS files JSONB DEFAULT '[]';

-- Ordem de exibição para o aluno (menor = mais acima)
ALTER TABLE materials ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;

-- Material ativo ou oculto
ALTER TABLE materials ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
