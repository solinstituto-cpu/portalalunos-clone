/**
 * Script para resetar dados do localStorage e recriar dados de exemplo
 * Execute no console do navegador para testar a vinculação de materiais
 */

// Função para resetar completamente
function resetarDadosCompleto() {
    console.log('🗑️ Limpando TODOS os dados do localStorage...');
    
    // Listar todas as chaves antes de limpar
    const keys = Object.keys(localStorage);
    console.log('📋 Chaves encontradas:', keys);
    
    // Limpar completamente
    localStorage.clear();
    
    // Verificar se realmente limpou
    console.log('✅ LocalStorage limpo. Chaves restantes:', Object.keys(localStorage).length);
    
    // Forçar recriação de dados
    console.log('🔄 Recarregando página para forçar criação de novos dados...');
    
    // Aguardar e recarregar
    setTimeout(() => {
        window.location.href = window.location.origin + '/login';
    }, 500);
}

// Executar reset
resetarDadosCompleto();

console.log('🚀 INSTRUÇÕES APÓS RESET:');
console.log('1. Página vai recarregar automaticamente');
console.log('2. Faça login: admin / admin');
console.log('3. Vá para ALUNOS');
console.log('4. Encontre "João Pedro Silva"');
console.log('5. Clique "Visualizar como Aluno"');
console.log('6. No menu DO ALUNO (azul), clique MATERIAIS');
console.log('7. Deve aparecer apenas materiais do curso ADS!');
