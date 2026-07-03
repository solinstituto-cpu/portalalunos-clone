-- Campos de forma de pagamento e origem da baixa em student_finance_payments.
-- Execute no SQL Editor do Supabase.

ALTER TABLE public.student_finance_payments
  ADD COLUMN IF NOT EXISTS payment_method TEXT,
  ADD COLUMN IF NOT EXISTS baixa_origem TEXT;

COMMENT ON COLUMN public.student_finance_payments.payment_method IS 'Forma de pagamento: dinheiro, pix, cartao_credito, cartao_debito, etc.';
COMMENT ON COLUMN public.student_finance_payments.baixa_origem IS 'Origem da baixa: manual, pix, boleto, importacao';
