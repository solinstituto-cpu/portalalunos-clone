-- 🔧 SCRIPT PARA ADICIONAR CAMPO PASSWORD - Execute no SQL Editor do Supabase
-- Vá para: https://dtxiatftsktkxkkfvluy.supabase.co → SQL Editor → New Query

-- Adicionar campo password na tabela users
ALTER TABLE users ADD COLUMN IF NOT EXISTS password VARCHAR(255);

-- Verificar se a coluna foi adicionada
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'users' 
ORDER BY ordinal_position;
