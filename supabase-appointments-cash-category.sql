-- Adicionar coluna cash_category para armazenar a categoria de lancamento no caixa
-- usada quando a consulta e marcada como paga
ALTER TABLE secretaria_appointments ADD COLUMN IF NOT EXISTS cash_category TEXT DEFAULT NULL;
