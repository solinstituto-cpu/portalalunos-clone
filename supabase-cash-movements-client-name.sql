-- Adiciona coluna client_name na tabela secretaria_cash_movements (Caixa - nome do cliente).
-- Execute no SQL Editor do Supabase se a tabela já existir.

ALTER TABLE secretaria_cash_movements
ADD COLUMN IF NOT EXISTS client_name TEXT;
