// INSTRUÇÕES: 
// 1. Abra o navegador em localhost:5173
// 2. Pressione F12 para abrir DevTools  
// 3. Vá na aba Console
// 4. Copie e cole TODO este código abaixo
// 5. Pressione Enter

console.log('🔄 INICIANDO RESET COMPLETO...');

// Limpar localStorage completamente
localStorage.clear();
sessionStorage.clear();

console.log('🗑️ Cache limpo!');

// Aguardar e recarregar
setTimeout(() => {
    console.log('🔄 Recarregando página...');
    window.location.href = window.location.origin + '/login';
}, 1000);

console.log('📋 PASSO A PASSO APÓS RESET:');
console.log('1. ✅ Login: admin / admin');
console.log('2. ✅ Ir para GESTÃO → ALUNOS');
console.log('3. ✅ Encontrar "João Pedro Silva" (curso ADS)');
console.log('4. ✅ Clicar "👁️ Visualizar como Aluno"');
console.log('5. ✅ Clicar "Ver como João" no modal');
console.log('6. ✅ No layout AZUL do aluno, clicar "MATERIAIS"');
console.log('7. ✅ Deve mostrar apenas materiais do curso ADS!');
