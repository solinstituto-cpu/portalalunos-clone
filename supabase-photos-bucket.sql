-- =============================================
-- Script para criar bucket 'photos' no Supabase Storage
-- Para fotos de perfil de usuários (carteirinha, documentos)
-- =============================================

-- IMPORTANTE: O bucket precisa ser criado manualmente no dashboard do Supabase:
-- Storage > New bucket > name: "photos" > Public: ON

-- Políticas RLS para o bucket 'photos':

-- Remover políticas existentes (se houver) antes de criar
DROP POLICY IF EXISTS "Acesso público de leitura em photos" ON storage.objects;
DROP POLICY IF EXISTS "Permitir upload em photos" ON storage.objects;
DROP POLICY IF EXISTS "Permitir update em photos" ON storage.objects;
DROP POLICY IF EXISTS "Permitir delete em photos" ON storage.objects;

-- Política para permitir leitura pública
CREATE POLICY "Acesso público de leitura em photos"
ON storage.objects FOR SELECT
USING (bucket_id = 'photos');

-- Política para permitir upload (insert) 
CREATE POLICY "Permitir upload em photos"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'photos');

-- Política para permitir atualização
CREATE POLICY "Permitir update em photos"
ON storage.objects FOR UPDATE
USING (bucket_id = 'photos')
WITH CHECK (bucket_id = 'photos');

-- Política para permitir deleção
CREATE POLICY "Permitir delete em photos"
ON storage.objects FOR DELETE
USING (bucket_id = 'photos');

-- =============================================
-- INSTRUÇÕES MANUAIS (caso as políticas acima não funcionem):
-- =============================================
-- 
-- 1. Acesse o Dashboard do Supabase
-- 2. Vá em Storage > Buckets
-- 3. Clique em "New bucket"
-- 4. Nome: photos
-- 5. Marque "Public bucket" = ON
-- 6. Clique em "Create bucket"
-- 
-- 7. Após criar, clique em "photos" > "Policies"
-- 8. Adicione uma política de SELECT: 
--    - Nome: "Public Read"
--    - Target roles: anon, authenticated
--    - Using expression: true
-- 
-- 9. Adicione uma política de INSERT:
--    - Nome: "Public Insert"  
--    - Target roles: anon, authenticated
--    - With check expression: true
--
-- 10. Adicione uma política de UPDATE:
--    - Nome: "Public Update"
--    - Target roles: anon, authenticated
--    - Using expression: true
--    - With check expression: true
--
-- 11. Adicione uma política de DELETE:
--    - Nome: "Public Delete"
--    - Target roles: anon, authenticated
--    - Using expression: true
-- =============================================
