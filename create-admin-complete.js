// 👤 SCRIPT COMPLETO - Criar Admin no Supabase
// Execute no console do navegador

console.log('👤 Criando usuário ADMIN completo no Supabase...');

async function createCompleteAdmin() {
  try {
    // Gerar ID único
    const adminId = 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    
    const adminUser = {
      id: adminId,
      email: 'ifrfroger@gmail.com',
      name: 'Administrador do Sistema',
      role: 'admin',
      password: 'admin123', // ⚠️ Em produção, use hash
      status: 'active',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    console.log('📝 Criando admin:', adminUser);
    
    const response = await fetch('https://dtxiatftsktkxkkfvluy.supabase.co/rest/v1/users', {
      method: 'POST',
      headers: {
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR0eGlhdGZ0c2t0a3hra2Z2bHV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzQ1NDU4NjEsImV4cCI6MjA1MDEyMTg2MX0.H-VlZLT1EgcPSP4g7fV8ihGqyJsT_SL8E-6CIU3o_bY',
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR0eGlhdGZ0c2t0a3hra2Z2bHV5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzQ1NDU4NjEsImV4cCI6MjA1MDEyMTg2MX0.H-VlZLT1EgcPSP4g7fV8ihGqyJsT_SL8E-6CIU3o_bY',
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(adminUser)
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log('✅ Admin criado com sucesso!', result);
      console.log('\n📋 CREDENCIAIS PARA LOGIN:');
      console.log('📧 Email/Login: ifrfroger@gmail.com');
      console.log('🔑 Senha: admin123');
      console.log('👤 Role: admin');
      console.log('🆔 ID:', adminId);
      
      console.log('\n🚀 Agora você pode fazer login na tela principal!');
    } else {
      const error = await response.text();
      console.error('❌ Erro ao criar admin:', error);
      
      // Tentar método alternativo
      console.log('🔄 Tentando método alternativo...');
      console.log('Vá para o Supabase Dashboard e crie manualmente:');
      console.log('Tabela: users');
      console.log('Dados:', JSON.stringify(adminUser, null, 2));
    }
    
  } catch (error) {
    console.error('❌ Erro geral:', error);
  }
}

createCompleteAdmin();

console.log('\n📝 SISTEMA DE LOGIN:');
console.log('✅ Login sempre será o EMAIL');
console.log('✅ Senha será definida ao criar usuário');
console.log('✅ Para alunos: email será o login automático');
