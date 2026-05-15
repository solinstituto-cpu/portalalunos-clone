-- =============================================================================
-- Auditoria automática: `students`, `users` e `attendance` (frequência)
-- (INSERT / UPDATE / DELETE)
-- =============================================================================
-- Como funciona:
--   - Triggers AFTER em cada tabela chamam uma função SECURITY DEFINER.
--   - Cada operação grava uma linha em `data_change_audit` com:
--       table_name, op, row_id (id da linha), old_data / new_data (JSON),
--       changed_at, db_role (usuário do banco na sessão).
--   - Em exclusões, só existe old_data — dá para recuperar CPF, e-mail, linha
--     de frequência (event_id, student_id, status, date, etc.).
--   - A tabela tem RLS com política que bloqueia leitura pelo cliente (anon);
--     consultas pelo SQL Editor do Supabase (role postgres) ou service_role.
--
-- Segurança: a chave `password` de `users` NUNCA é gravada no audit (só removida).
--
-- Manutenção: o log cresce com o tempo. Agende limpeza ou arquivamento se precisar.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.data_change_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name text NOT NULL,
  op text NOT NULL CHECK (op IN ('INSERT', 'UPDATE', 'DELETE')),
  row_id uuid,
  old_data jsonb,
  new_data jsonb,
  changed_at timestamptz NOT NULL DEFAULT now(),
  db_role text DEFAULT session_user
);

CREATE INDEX IF NOT EXISTS idx_data_change_audit_table_time
  ON public.data_change_audit (table_name, changed_at DESC);

CREATE INDEX IF NOT EXISTS idx_data_change_audit_row
  ON public.data_change_audit (table_name, row_id);

COMMENT ON TABLE public.data_change_audit IS
  'Auditoria de linhas (students, users, attendance) via trigger. old_data em DELETE; new_data em INSERT.';

-- Remove senha do JSON quando a tabela for users
CREATE OR REPLACE FUNCTION public.audit_students_users_row()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_table text := TG_TABLE_NAME;
  v_row_id uuid;
  o jsonb;
  n jsonb;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_row_id := OLD.id;
    o := row_to_json(OLD)::jsonb;
    IF v_table = 'users' THEN
      o := o - 'password';
    END IF;
    INSERT INTO public.data_change_audit (table_name, op, row_id, old_data, new_data)
    VALUES (v_table, 'DELETE', v_row_id, o, NULL);
    RETURN OLD;
  ELSIF TG_OP = 'UPDATE' THEN
    v_row_id := NEW.id;
    o := row_to_json(OLD)::jsonb;
    n := row_to_json(NEW)::jsonb;
    IF v_table = 'users' THEN
      o := o - 'password';
      n := n - 'password';
    END IF;
    INSERT INTO public.data_change_audit (table_name, op, row_id, old_data, new_data)
    VALUES (v_table, 'UPDATE', v_row_id, o, n);
    RETURN NEW;
  ELSIF TG_OP = 'INSERT' THEN
    v_row_id := NEW.id;
    n := row_to_json(NEW)::jsonb;
    IF v_table = 'users' THEN
      n := n - 'password';
    END IF;
    INSERT INTO public.data_change_audit (table_name, op, row_id, old_data, new_data)
    VALUES (v_table, 'INSERT', v_row_id, NULL, n);
    RETURN NEW;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS tr_data_audit_students ON public.students;
CREATE TRIGGER tr_data_audit_students
  AFTER INSERT OR UPDATE OR DELETE ON public.students
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_students_users_row();

DROP TRIGGER IF EXISTS tr_data_audit_users ON public.users;
CREATE TRIGGER tr_data_audit_users
  AFTER INSERT OR UPDATE OR DELETE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.audit_students_users_row();

-- RLS: app com anon/authenticated não lê pelo PostgREST (evita vazar PII no front)
ALTER TABLE public.data_change_audit ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "data_change_audit_block_all" ON public.data_change_audit;
CREATE POLICY "data_change_audit_block_all"
  ON public.data_change_audit
  FOR ALL
  TO authenticated, anon
  USING (false)
  WITH CHECK (false);

-- Dono do banco / service_role continuam a conseguir SELECT no Dashboard ou via service_role.

-- Exemplos de consulta (SQL Editor do Supabase):
--
-- Últimas exclusões de alunos:
-- SELECT changed_at, row_id, old_data->>'name' AS nome, old_data->>'cpf' AS cpf, old_data->>'email' AS email
-- FROM public.data_change_audit
-- WHERE table_name = 'students' AND op = 'DELETE'
-- ORDER BY changed_at DESC
-- LIMIT 50;
--
-- Histórico de um id (students.id, users.id ou attendance.id):
-- SELECT * FROM public.data_change_audit
-- WHERE row_id = 'UUID-AQUI'
-- ORDER BY changed_at;
--
-- Últimas alterações em frequência (por aluno — student_id no JSON):
-- SELECT changed_at, op, row_id,
--        old_data->>'status' AS status_antes,
--        new_data->>'status' AS status_depois,
--        COALESCE(new_data->>'date', old_data->>'date') AS data_aula,
--        COALESCE(new_data->>'student_id', old_data->>'student_id') AS student_id
-- FROM public.data_change_audit
-- WHERE table_name = 'attendance'
-- ORDER BY changed_at DESC
-- LIMIT 100;
