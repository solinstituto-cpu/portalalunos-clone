-- Caixa Cofre, Sessões e Transferências
-- Execute no SQL Editor do Supabase após as tabelas da secretaria existirem.

-- 1. Sessões de caixa (dias abertos/fechados)
CREATE TABLE IF NOT EXISTS public.secretaria_cash_sessions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  opened_at bigint NOT NULL,
  closed_at bigint,
  opening_balance decimal(10,2) NOT NULL DEFAULT 0,
  closing_balance decimal(10,2),
  total_entries decimal(10,2) NOT NULL DEFAULT 0,
  total_exits decimal(10,2) NOT NULL DEFAULT 0,
  opened_by text NOT NULL DEFAULT '',
  closed_by text,
  observations text,
  created_at bigint NOT NULL DEFAULT 0
);

-- Índice para buscar sessão aberta (closed_at IS NULL)
CREATE INDEX IF NOT EXISTS idx_secretaria_cash_sessions_closed_at
  ON public.secretaria_cash_sessions(closed_at) WHERE closed_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_secretaria_cash_sessions_opened_at
  ON public.secretaria_cash_sessions(opened_at DESC);

-- 2. Cofre (uma única linha)
CREATE TABLE IF NOT EXISTS public.secretaria_cash_cofre (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  balance decimal(10,2) NOT NULL DEFAULT 0,
  updated_at bigint NOT NULL DEFAULT 0
);

-- Inserir linha inicial do cofre se não existir
INSERT INTO public.secretaria_cash_cofre (id, balance, updated_at)
SELECT gen_random_uuid(), 0, EXTRACT(EPOCH FROM NOW())::bigint * 1000
WHERE NOT EXISTS (SELECT 1 FROM public.secretaria_cash_cofre LIMIT 1);

-- 3. Transferências (Caixa↔Cofre e Caixa↔Caixa)
CREATE TABLE IF NOT EXISTS public.secretaria_cash_transfers (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  transfer_type varchar(30) NOT NULL CHECK (transfer_type IN ('caixa_to_cofre', 'cofre_to_caixa', 'caixa_to_caixa')),
  amount decimal(10,2) NOT NULL,
  source_session_id uuid REFERENCES public.secretaria_cash_sessions(id),
  target_session_id uuid REFERENCES public.secretaria_cash_sessions(id),
  created_at bigint NOT NULL,
  created_by text NOT NULL DEFAULT '',
  observations text
);

CREATE INDEX IF NOT EXISTS idx_secretaria_cash_transfers_created_at
  ON public.secretaria_cash_transfers(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_secretaria_cash_transfers_type
  ON public.secretaria_cash_transfers(transfer_type);

-- 4. Adicionar session_id em secretaria_cash_movements (nullable para movimentações antigas)
ALTER TABLE public.secretaria_cash_movements
  ADD COLUMN IF NOT EXISTS session_id uuid REFERENCES public.secretaria_cash_sessions(id);

CREATE INDEX IF NOT EXISTS idx_secretaria_cash_movements_session_id
  ON public.secretaria_cash_movements(session_id);

-- RLS
ALTER TABLE public.secretaria_cash_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.secretaria_cash_cofre ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.secretaria_cash_transfers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all secretaria_cash_sessions" ON public.secretaria_cash_sessions;
CREATE POLICY "Allow all secretaria_cash_sessions" ON public.secretaria_cash_sessions FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all secretaria_cash_cofre" ON public.secretaria_cash_cofre;
CREATE POLICY "Allow all secretaria_cash_cofre" ON public.secretaria_cash_cofre FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all secretaria_cash_transfers" ON public.secretaria_cash_transfers;
CREATE POLICY "Allow all secretaria_cash_transfers" ON public.secretaria_cash_transfers FOR ALL USING (true) WITH CHECK (true);
