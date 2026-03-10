// 🧹 SCRIPT SUPER LIMPEZA - Remove TUDO do sistema
// Execute no console do navegador

console.log('🧹 SUPER LIMPEZA - Removendo TUDO...');

// Primeiro, mostrar o que existe
console.log('📋 Estado atual do localStorage:');
Object.keys(localStorage).forEach(key => {
  console.log(`  📦 ${key}`);
});

console.log('\n🔥 Iniciando limpeza TOTAL...');

// Remover por padrões
const patterns = [
  'school_',
  'turma_',
  'student_', 
  'planning_',
  'secretaria_',
  'user_',
  'course_',
  'disciplina_',
  'material_',
  'exam_',
  'question_'
];

let removedCount = 0;

// Coletar todas as chaves primeiro (para evitar problemas de iteração)
const allKeys = Object.keys(localStorage);

allKeys.forEach(key => {
  // Verificar se a chave corresponde a algum padrão
  const shouldRemove = patterns.some(pattern => key.includes(pattern)) || 
                       ['role', 'currentUser'].includes(key);
  
  if (shouldRemove) {
    console.log(`❌ Removendo: ${key}`);
    localStorage.removeItem(key);
    removedCount++;
  }
});

// Limpeza final - qualquer coisa que sobrou e parece ser do sistema
const finalCheck = Object.keys(localStorage);
finalCheck.forEach(key => {
  const value = localStorage.getItem(key) || '';
  
  // Se o valor contém estruturas que parecem ser do nosso sistema
  if (value.includes('"id":') && value.includes('"name":') && value.includes('"email":')) {
    console.log(`🎯 Removendo estrutura suspeita: ${key}`);
    localStorage.removeItem(key);
    removedCount++;
  }
});

console.log(`\n✅ Limpeza concluída! ${removedCount} itens removidos.`);

// Verificação final
const remaining = Object.keys(localStorage);
console.log(`📊 Chaves restantes: ${remaining.length}`);

if (remaining.length > 0) {
  console.log('📋 Chaves que sobraram:');
  remaining.forEach(key => {
    console.log(`  📦 ${key}: ${localStorage.getItem(key)?.substring(0, 30)}...`);
  });
} else {
  console.log('🎉 localStorage completamente limpo!');
}

console.log('\n🔄 Recarregue a página para ver o sistema limpo.');
