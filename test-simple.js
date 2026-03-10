// 🔧 TESTE SIMPLES DE CONEXÃO SUPABASE
// Execute no console do navegador

console.log('🔧 Testando conexão direta com Supabase...');

async function testConnection() {
  try {
    console.log('🔍 Testando busca na tabela users...');
    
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
        
        // Testar login direto
        console.log('🔐 Testando login direto...');
        const loginResponse = await fetch('https://dtxiatftsktkxkkfvluy.supabase.co/rest/v1/users?email=eq.ifrfroger@gmail.com&password=eq.admin123&status=eq.active', {
          method: 'GET',
          headers: {
            'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR0eGlhdGZ0c2t0a3hra2Z2bHV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzQ1NDU4NjEsImV4cCI6MjA1MDEyMTg2MX0.H-VlZLT1EgcPSP4g7fV8ihGqyJsT_SL8E-6CIU3o_bY',
            'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR0eGlhdGZ0c2t0a3hra2Z2bHV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzQ1NDU4NjEsImV4cCI6MjA1MDEyMTg2MX0.H-VlZLT1EgcPSP4g7fV8ihGqyJsT_SL8E-6CIU3o_bY',
            'Content-Type': 'application/json'
          }
        });
        
        if (loginResponse.ok) {
          const loginResult = await loginResponse.json();
          console.log('✅ Login funciona!', loginResult);
        } else {
          console.error('❌ Erro no login:', await loginResponse.text());
        }
        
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

testConnection();
