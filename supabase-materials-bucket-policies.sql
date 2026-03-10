-- Políticas de RLS para o bucket de materiais no Storage do Supabase
-- Execute este script no SQL Editor do Supabase (no seu projeto atual).
-- Ele libera INSERT/SELECT/UPDATE/DELETE para o bucket "materiais" para usuários anônimos/autenticados.

-- Importante:
-- - O bucket já deve existir com o nome exato: materiais
-- - Este script não cria o bucket; apenas as políticas de acesso.

-- Remover policies antigas (se existirem) para evitar erro de "policy already exists"
DROP POLICY IF EXISTS "Public read materials" ON storage.objects;
DROP POLICY IF EXISTS "Public upload materials" ON storage.objects;
DROP POLICY IF EXISTS "Public update materials" ON storage.objects;
DROP POLICY IF EXISTS "Public delete materials" ON storage.objects;

-- Permitir leitura (download/listagem) de objetos do bucket "materiais"
CREATE POLICY "Public read materials"
ON storage.objects
FOR SELECT
USING (bucket_id = 'materiais');

-- Permitir upload/criação de arquivos no bucket "materiais"
CREATE POLICY "Public upload materials"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'materiais');

-- Opcional: permitir atualização de arquivos já existentes
CREATE POLICY "Public update materials"
ON storage.objects
FOR UPDATE
USING (bucket_id = 'materiais')
WITH CHECK (bucket_id = 'materiais');

-- Opcional: permitir exclusão de arquivos
CREATE POLICY "Public delete materials"
ON storage.objects
FOR DELETE
USING (bucket_id = 'materiais');

