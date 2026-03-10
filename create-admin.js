// 👤 SCRIPT PARA CRIAR USUÁRIO ADMIN NO SUPABASE
// Execute no console do navegador APÓS recarregar a página

console.log('👤 Criando usuário ADMIN no Supabase...');

// Função para criar admin
async function createAdminUser() {
  try {
    // Importar o adapter (que agora usa Supabase)
    const { createUser } = await import('./src/lib/adapter.js');
    
    const adminUser = {
      email: 'admin@escola.com',
      name: 'Administrador do Sistema', 
      role: 'admin',
      password: 'admin123',
      status: 'active'
    };
    
    console.log('📝 Criando admin:', adminUser.email);
    const result = await createUser(adminUser);
    
    if (result) {
      console.log('✅ Admin criado com sucesso!');
      console.log('📧 Email:', adminUser.email);
      console.log('🔑 Senha:', adminUser.password);
      console.log('👤 Role:', adminUser.role);
      console.log('\n🚀 Agora você pode fazer login!');
    } else {
      console.log('❌ Erro ao criar admin');
    }
    
  } catch (error) {
    console.error('❌ Erro:', error);
    
    // Método alternativo - criar direto no Supabase
    console.log('🔄 Tentando método alternativo...');
    
    // Assumindo que o supabase está disponível globalmente
    if (window.supabase) {
      const { data, error } = await window.supabase
        .from('users')
        .insert({
          email: 'admin@escola.com',
          name: 'Administrador do Sistema',
          role: 'admin', 
          password: 'admin123',
          status: 'active'
        })
        .select()
        .single();
        
      if (error) {
        console.error('❌ Erro Supabase:', error);
      } else {
        console.log('✅ Admin criado via Supabase direto!', data);
      }
    }
  }
}

// Executar
createAdminUser();

console.log('\n📋 CREDENCIAIS DO ADMIN:');
console.log('Email: admin@escola.com');
console.log('Senha: admin123');
console.log('Role: admin');
