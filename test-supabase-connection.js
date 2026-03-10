// 🔧 TESTE DE CONEXÃO SUPABASE
// Execute no console do navegador para testar a conexão

console.log('🔧 Testando conexão com Supabase...');

// Teste 1: Verificar se as variáveis de ambiente estão carregadas
console.log('📋 Variáveis de ambiente:');
console.log('VITE_SUPABASE_URL:', import.meta.env.VITE_SUPABASE_URL);
console.log('VITE_SUPABASE_ANON_KEY:', import.meta.env.VITE_SUPABASE_ANON_KEY ? '✅ Carregada' : '❌ Não carregada');

// Teste 2: Buscar dados da tabela users
async function testSupabaseConnection() {
  try {
    console.log('\n🔍 Testando busca na tabela users...');
    
    const response = await fetch('https://dtxiatftsktkxkkfvluy.supabase.co/rest/v1/users', {
      method: 'GET',
      headers: {
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR0eGlhdGZ0c2t0a3hra2Z2bHV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzQ1NDU4NjEsImV4cCI6MjA1MDEyMTg2MX0.H-VlZLT1EgcPSP4g7fV8ihGqyJsT_SL8E-6CIU3o_bY',
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR0eGlhdGZ0c2t0a3hra2Z2bHV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzQ1NDU4NjEsImV4cCI6MjA1MDEyMTg2MX0.H-VlZLT1EgcPSP4g7fV8ihGqyJsT_SL8E-6CIU3o_bY',
        'Content-Type': 'application/json'
      }
    });
    
    if (response.ok) {
      const users = await response.json();
      console.log('✅ Conexão OK! Usuários encontrados:', users.length);
      console.log('👤 Usuários:', users);
      
      // Verificar se nosso admin está lá
      const admin = users.find(u => u.email === 'ifrfroger@gmail.com');
      if (admin) {
        console.log('🎯 Admin encontrado:', admin);
      } else {
        console.log('❌ Admin não encontrado');
      }
    } else {
      console.error('❌ Erro na conexão:', await response.text());
    }
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

testSupabaseConnection();
