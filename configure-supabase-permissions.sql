-- 🔓 CONFIGURAR PERMISSÕES SUPABASE
-- Execute no SQL Editor do Supabase

-- 1. Habilitar RLS na tabela users (se não estiver)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- 2. Criar política para permitir SELECT (leitura) de usuários
CREATE POLICY "Enable read access for all users" ON users
FOR SELECT USING (true);

-- 3. Criar política para permitir INSERT (criação) de usuários
CREATE POLICY "Enable insert for all users" ON users
FOR INSERT WITH CHECK (true);

-- 4. Criar política para permitir UPDATE (atualização) de usuários
CREATE POLICY "Enable update for all users" ON users
FOR UPDATE USING (true);

-- 5. Verificar se as políticas foram criadas
SELECT schemaname, tablename, policyname, cmd, qual 
FROM pg_policies 
WHERE tablename = 'users';

-- 6. Verificar se RLS está ativo
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'users';
