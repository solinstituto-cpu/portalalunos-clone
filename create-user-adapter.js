// Script para criar usuário usando nosso adapter
import { createUser } from './src/lib/adapter.js';

async function createTestUser() {
    console.log('🚀 Criando usuário de teste usando adapter...');
    
    const testUser = {
        email: 'ifrfroger@gmail.com',
        password: 'admin123',
        name: 'Admin Teste',
        role: 'admin'
    };

    try {
        const result = await createUser(testUser);
        
        if (result) {
            console.log('✅ Usuário criado com sucesso:', result);
            console.log('\n🎉 Pronto! Agora você pode fazer login com:');
            console.log('Email: ifrfroger@gmail.com');
            console.log('Senha: admin123');
        } else {
            console.log('❌ Falha ao criar usuário');
        }
    } catch (error) {
        console.error('❌ Erro ao criar usuário:', error);
    }
}

// Executa a criação
createTestUser();
