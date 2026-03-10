// Script para criar usuário de teste no Supabase
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Carrega variáveis de ambiente
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('❌ Variáveis de ambiente do Supabase não encontradas');
    console.log('VITE_SUPABASE_URL:', supabaseUrl ? '✓ definida' : '❌ não definida');
    console.log('VITE_SUPABASE_ANON_KEY:', supabaseKey ? '✓ definida' : '❌ não definida');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function createTestUser() {
    console.log('🚀 Criando usuário de teste...');
    
    const testUser = {
        email: 'ifrfroger@gmail.com',
        password: 'admin123',
        name: 'Admin Teste',
        role: 'admin',
        status: 'active'
    };

    try {
        // Primeiro, verifica se o usuário já existe
        const { data: existingUser, error: checkError } = await supabase
            .from('users')
            .select('*')
            .eq('email', testUser.email)
            .single();

        if (existingUser) {
            console.log('✅ Usuário já existe:', existingUser);
            return existingUser;
        }

        // Se não existe, cria o usuário
        const { data, error } = await supabase
            .from('users')
            .insert([{
                email: testUser.email,
                password: testUser.password, // Em produção, seria hasheada
                name: testUser.name,
                role: testUser.role,
                status: testUser.status,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            }])
            .select()
            .single();

        if (error) {
            console.error('❌ Erro ao criar usuário:', error);
            return null;
        }

        console.log('✅ Usuário criado com sucesso:', data);
        return data;

    } catch (err) {
        console.error('❌ Erro inesperado:', err);
        return null;
    }
}

// Executa a criação
createTestUser().then((user) => {
    if (user) {
        console.log('\n🎉 Pronto! Agora você pode fazer login com:');
        console.log('Email: ifrfroger@gmail.com');
        console.log('Senha: admin123');
    } else {
        console.log('\n❌ Falha ao criar usuário');
    }
    process.exit(0);
});
