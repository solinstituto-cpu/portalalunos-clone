-- =============================================================================
-- RLS: permitir INSERT/UPDATE/DELETE no projeto Supabase do Vercel
-- Execute no SQL Editor do projeto bxlakjlgcsenrqmrixfv (Vercel).
-- Isso corrige: "new row violates row-level security policy" em courses e disciplinas.
-- =============================================================================

-- COURSES: permitir tudo para anon (demonstração)
ALTER TABLE IF EXISTS public.courses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "courses_select" ON public.courses;
DROP POLICY IF EXISTS "courses_insert" ON public.courses;
DROP POLICY IF EXISTS "courses_update" ON public.courses;
DROP POLICY IF EXISTS "courses_delete" ON public.courses;
DROP POLICY IF EXISTS "Allow all for anon" ON public.courses;

CREATE POLICY "Allow all for anon" ON public.courses
  FOR ALL TO anon
  USING (true)
  WITH CHECK (true);

-- DISCIPLINAS: permitir tudo para anon
ALTER TABLE IF EXISTS public.disciplinas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "disciplinas_select" ON public.disciplinas;
DROP POLICY IF EXISTS "disciplinas_insert" ON public.disciplinas;
DROP POLICY IF EXISTS "disciplinas_update" ON public.disciplinas;
DROP POLICY IF EXISTS "disciplinas_delete" ON public.disciplinas;
DROP POLICY IF EXISTS "Allow all for anon" ON public.disciplinas;

CREATE POLICY "Allow all for anon" ON public.disciplinas
  FOR ALL TO anon
  USING (true)
  WITH CHECK (true);

-- Se outras tabelas derem 42501 (RLS), no SQL Editor crie a mesma política:
-- CREATE POLICY "Allow all for anon" ON public.<nome_da_tabela> FOR ALL TO anon USING (true) WITH CHECK (true);
-- Tabelas comuns: turmas, teachers, students, users, events, materials, rooms.
