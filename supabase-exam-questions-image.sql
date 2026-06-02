-- =============================================================================
-- exam_questions: adicionar suporte a imagem na pergunta
-- =============================================================================
-- Execute no SQL Editor do Supabase.
--
-- 1) Coluna image_url em exam_questions
-- 2) Bucket "photos" já existe (usado para fotos de perfil) e será reutilizado
--    para imagens das questões — pasta "exam-questions/".
-- =============================================================================

ALTER TABLE public.exam_questions
  ADD COLUMN IF NOT EXISTS image_url TEXT;

COMMENT ON COLUMN public.exam_questions.image_url IS
  'URL pública da imagem (opcional) que compõe o enunciado da questão. Armazenada no bucket "photos" em exam-questions/.';
