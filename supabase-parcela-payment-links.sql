-- Links públicos de pagamento de parcela (PIX / boleto sem login)
-- Execute no SQL Editor do Supabase.

CREATE TABLE IF NOT EXISTS public.parcela_payment_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text NOT NULL UNIQUE,
  enrollment_id uuid REFERENCES public.student_enrollments(id) ON DELETE SET NULL,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  parcela_numero integer NOT NULL,
  valor_cobranca numeric(12, 2) NOT NULL,
  valor_cheio numeric(12, 2),
  desconto numeric(12, 2),
  data_vencimento date,
  course_name text,
  student_display_name text,
  student_email text NOT NULL,
  created_by uuid,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_parcela_payment_links_token
  ON public.parcela_payment_links (token);

CREATE INDEX IF NOT EXISTS idx_parcela_payment_links_student
  ON public.parcela_payment_links (student_id, enrollment_id, parcela_numero);

COMMENT ON TABLE public.parcela_payment_links IS
  'Token de URL pública para o aluno pagar uma parcela via PIX ou boleto sem login.';

ALTER TABLE public.parcela_payment_links ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role full parcela_payment_links" ON public.parcela_payment_links;
CREATE POLICY "Service role full parcela_payment_links"
  ON public.parcela_payment_links
  FOR ALL
  USING (true)
  WITH CHECK (true);
