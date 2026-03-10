-- Criar usuários: administrador e usuário de teste
-- Execute no SQL Editor do Supabase (projeto que o portal usa).

-- 1) Administrador: deni.morais777@gmail.com / senha: deni123
INSERT INTO users (email, name, password, role, status)
VALUES (
  'deni.morais777@gmail.com',
  'Deni (Admin)',
  'deni123',
  'admin',
  'active'
)
ON CONFLICT (email) DO UPDATE SET
  name = EXCLUDED.name,
  password = EXCLUDED.password,
  role = EXCLUDED.role,
  status = EXCLUDED.status,
  updated_at = NOW();

-- 2) Usuário de teste: testes@gmail.com / senha: teste123
INSERT INTO users (email, name, password, role, status)
VALUES (
  'testes@gmail.com',
  'Usuário Teste',
  'teste123',
  'student',
  'active'
)
ON CONFLICT (email) DO UPDATE SET
  name = EXCLUDED.name,
  password = EXCLUDED.password,
  role = EXCLUDED.role,
  status = EXCLUDED.status,
  updated_at = NOW();
