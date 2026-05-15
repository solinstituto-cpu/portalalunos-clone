-- Metadados de quem lançou a frequência (já presentes em instalações recentes).
-- Execute no Supabase se a coluna não existir (erro ao salvar registered_by / registered_at).

ALTER TABLE public.attendance ADD COLUMN IF NOT EXISTS registered_by uuid;
ALTER TABLE public.attendance ADD COLUMN IF NOT EXISTS registered_at timestamptz;
ALTER TABLE public.attendance ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

COMMENT ON COLUMN public.attendance.registered_by IS 'ID do usuário (users) que salvou a frequência neste registro.';
COMMENT ON COLUMN public.attendance.registered_at IS 'Data/hora em que a frequência foi salva (cliente ou servidor).';
