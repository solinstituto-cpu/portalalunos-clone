-- Tabelas do módulo Secretaria (Supabase)
-- Execute no SQL Editor do Supabase se as tabelas ainda não existirem.

-- Profissionais (para agendamento de consultas)
CREATE TABLE IF NOT EXISTS secretaria_professionals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  specialty VARCHAR(255) NOT NULL,
  crm_or_equivalent VARCHAR(100),
  is_active BOOLEAN DEFAULT true,
  prices JSONB DEFAULT '[]',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Se a tabela já existia sem a coluna prices (erro "Could not find the 'prices' column"), execute:
ALTER TABLE secretaria_professionals ADD COLUMN IF NOT EXISTS prices JSONB DEFAULT '[]';

-- Salas de atendimento (Configurações > Salas de Atendimento; usadas no agendamento de consultas)
CREATE TABLE IF NOT EXISTS secretaria_rooms (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  status VARCHAR(20) DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo')),
  capacity INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Agendamentos de consultas (Consultas > Agenda)
CREATE TABLE IF NOT EXISTS secretaria_appointments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id TEXT NOT NULL,
  patient_name VARCHAR(255) NOT NULL,
  professional_id UUID,
  professional_name VARCHAR(255),
  package_id UUID,
  package_name VARCHAR(255),
  room_id UUID NOT NULL,
  room_name VARCHAR(255) NOT NULL,
  date BIGINT NOT NULL,
  duration INTEGER DEFAULT 30,
  status VARCHAR(20) DEFAULT 'agendado' CHECK (status IN ('agendado', 'confirmado', 'atendido', 'faltou', 'cancelado')),
  type VARCHAR(20) NOT NULL CHECK (type IN ('individual', 'package')),
  selected_price JSONB,
  payment_status VARCHAR(20) DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'cancelled')),
  payment_method VARCHAR(50),
  package_sessions_used INTEGER,
  observations TEXT,
  created_by TEXT NOT NULL,
  created_at BIGINT NOT NULL
);

-- Pacotes/Planos (Estoque > Pacotes/Planos)
CREATE TABLE IF NOT EXISTS secretaria_packages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT DEFAULT '',
  price DECIMAL(10,2) DEFAULT 0,
  sessions INTEGER DEFAULT 0,
  category VARCHAR(100) DEFAULT '',
  stock_quantity INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Produtos (Estoque e Vendas Produtos)
CREATE TABLE IF NOT EXISTS secretaria_products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(100),
  description TEXT,
  price DECIMAL(10,2) DEFAULT 0,
  category VARCHAR(100) DEFAULT '',
  stock_quantity INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at BIGINT DEFAULT 0
);

-- Vendas de produtos (registro ao finalizar venda)
CREATE TABLE IF NOT EXISTS secretaria_product_sales (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  type VARCHAR(20) DEFAULT 'produto',
  items JSONB DEFAULT '[]',
  customer_name VARCHAR(255),
  customer_document VARCHAR(50),
  total_amount DECIMAL(10,2) DEFAULT 0,
  payment_method VARCHAR(50),
  date BIGINT NOT NULL,
  sold_by TEXT,
  status VARCHAR(20) DEFAULT 'pago',
  created_at BIGINT NOT NULL
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_secretaria_professionals_active ON secretaria_professionals(is_active);
CREATE INDEX IF NOT EXISTS idx_secretaria_packages_active ON secretaria_packages(is_active);
CREATE INDEX IF NOT EXISTS idx_secretaria_packages_category ON secretaria_packages(category);
CREATE INDEX IF NOT EXISTS idx_secretaria_rooms_status ON secretaria_rooms(status);
CREATE INDEX IF NOT EXISTS idx_secretaria_appointments_date ON secretaria_appointments(date);
CREATE INDEX IF NOT EXISTS idx_secretaria_appointments_status ON secretaria_appointments(status);
CREATE INDEX IF NOT EXISTS idx_secretaria_products_category ON secretaria_products(category);
CREATE INDEX IF NOT EXISTS idx_secretaria_product_sales_date ON secretaria_product_sales(date);

-- RLS (ajuste conforme sua política)
ALTER TABLE secretaria_professionals ENABLE ROW LEVEL SECURITY;
ALTER TABLE secretaria_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE secretaria_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE secretaria_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE secretaria_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE secretaria_product_sales ENABLE ROW LEVEL SECURITY;

-- Políticas: DROP IF EXISTS evita erro "policy already exists" ao rodar o script de novo
DROP POLICY IF EXISTS "Allow all secretaria_professionals" ON secretaria_professionals;
CREATE POLICY "Allow all secretaria_professionals" ON secretaria_professionals FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all secretaria_packages" ON secretaria_packages;
CREATE POLICY "Allow all secretaria_packages" ON secretaria_packages FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all secretaria_rooms" ON secretaria_rooms;
CREATE POLICY "Allow all secretaria_rooms" ON secretaria_rooms FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all secretaria_appointments" ON secretaria_appointments;
CREATE POLICY "Allow all secretaria_appointments" ON secretaria_appointments FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all secretaria_products" ON secretaria_products;
CREATE POLICY "Allow all secretaria_products" ON secretaria_products FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all secretaria_product_sales" ON secretaria_product_sales;
CREATE POLICY "Allow all secretaria_product_sales" ON secretaria_product_sales FOR ALL USING (true) WITH CHECK (true);
