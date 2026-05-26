-- Progresso de materiais por aluno (portal) — persiste entre dispositivos e navegadores
-- Execute no SQL Editor do Supabase após deploy do frontend.

CREATE TABLE IF NOT EXISTS public.student_material_views (
  owner_user_id UUID NOT NULL,
  material_id UUID NOT NULL REFERENCES public.materials(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  unviewed_at TIMESTAMPTZ,
  PRIMARY KEY (owner_user_id, material_id)
);

CREATE INDEX IF NOT EXISTS idx_student_material_views_owner
  ON public.student_material_views (owner_user_id, viewed_at DESC);

COMMENT ON TABLE public.student_material_views IS
  'Materiais marcados como visualizados/concluídos pelo aluno no portal (owner_user_id = users.id do login).';

ALTER TABLE public.student_material_views ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all for anon" ON public.student_material_views;
CREATE POLICY "Allow all for anon" ON public.student_material_views
  FOR ALL TO anon USING (true) WITH CHECK (true);
