-- =============================================================================
-- Corrige nomes com mojibake (UTF-8 lido como Latin-1 e gravado assim).
-- Ex.: "ConceiÃ§Ã£o" -> "Conceição"; "JosÃ©" -> "José"
-- A UI pode mostrar isso parecido com "Concei├º├úo" conforme fonte/cópia.
--
-- Ajusta apenas linhas com padrão típico (Ã ou Â seguidos de byte comum).
-- Nomes já corretos em UTF-8 (ex.: "José" com um único caractere acentuado)
-- em geral NÃO contêm "Ã" e não são alterados.
--
-- (Sem updated_at: colunas opcionais — students pode não ter essa coluna na sua base.)
-- =============================================================================

-- Prévia (opcional): usuários com padrão suspeito
-- SELECT id, email, name FROM public.users
-- WHERE name ~ '[ÃÂ]' ORDER BY name LIMIT 100;

CREATE OR REPLACE FUNCTION public._try_fix_mojibake_latin1_utf8(p_text text)
RETURNS text
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  b bytea;
  r text;
BEGIN
  IF p_text IS NULL OR length(btrim(p_text)) = 0 THEN
    RETURN p_text;
  END IF;
  -- Só tenta quando parece texto corrompido por Latin-1/Windows-1252
  IF p_text !~ '[ÃÂ]' THEN
    RETURN p_text;
  END IF;
  b := convert_to(p_text, 'LATIN1');
  BEGIN
    r := convert_from(b, 'UTF8');
    RETURN r;
  EXCEPTION
    WHEN OTHERS THEN
      RETURN p_text;
  END;
END;
$$;

DO $$
DECLARE
  n int := 0;
  r record;
  fixed text;
BEGIN
  -- users.name
  FOR r IN
    SELECT id, name
    FROM public.users
    WHERE name IS NOT NULL
      AND (name ~ '[ÃÂ]' OR name LIKE '%' || chr(9500) || '%')
  LOOP
    fixed := public._try_fix_mojibake_latin1_utf8(r.name);
    IF fixed LIKE '%' || chr(9500) || '%' THEN
      fixed := replace(replace(fixed, chr(9500) || chr(186), 'ç'), chr(9500) || chr(250), 'ã');
    END IF;
    IF fixed IS DISTINCT FROM r.name THEN
      UPDATE public.users SET name = fixed WHERE id = r.id;
      n := n + 1;
    END IF;
  END LOOP;

  -- students.name
  FOR r IN
    SELECT id, name
    FROM public.students
    WHERE name IS NOT NULL
      AND (name ~ '[ÃÂ]' OR name LIKE '%' || chr(9500) || '%')
  LOOP
    fixed := public._try_fix_mojibake_latin1_utf8(r.name);
    IF fixed LIKE '%' || chr(9500) || '%' THEN
      fixed := replace(replace(fixed, chr(9500) || chr(186), 'ç'), chr(9500) || chr(250), 'ã');
    END IF;
    IF fixed IS DISTINCT FROM r.name THEN
      UPDATE public.students SET name = fixed WHERE id = r.id;
      n := n + 1;
    END IF;
  END LOOP;

  -- teachers.name
  FOR r IN
    SELECT id, name
    FROM public.teachers
    WHERE name IS NOT NULL
      AND (name ~ '[ÃÂ]' OR name LIKE '%' || chr(9500) || '%')
  LOOP
    fixed := public._try_fix_mojibake_latin1_utf8(r.name);
    IF fixed LIKE '%' || chr(9500) || '%' THEN
      fixed := replace(replace(fixed, chr(9500) || chr(186), 'ç'), chr(9500) || chr(250), 'ã');
    END IF;
    IF fixed IS DISTINCT FROM r.name THEN
      UPDATE public.teachers SET name = fixed WHERE id = r.id;
      n := n + 1;
    END IF;
  END LOOP;

  RAISE NOTICE 'Mojibake: % linha(s) atualizada(s) em users/students/teachers.', n;
END $$;

-- Opcional: remover função auxiliar após rodar (descomente se quiser)
-- DROP FUNCTION IF EXISTS public._try_fix_mojibake_latin1_utf8(text);
