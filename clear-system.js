// 🧹 SCRIPT PARA LIMPAR TUDO E COMEÇAR DO ZERO
// Execute no console do navegador

console.log('🧹 Limpando localStorage...');

// Limpar todas as chaves relacionadas ao sistema
const keysToRemove = [
  'school_courses',
  'school_disciplinas', 
  'school_students',
  'school_teachers',
  'school_turmas',
  'school_materials',
  'school_questions',
  'school_events',
  'turma_exams',
  'student_answers',
  'planning_lessons',
  'secretaria_products',
  'role',
  'currentUser',
  // Chaves adicionais que apareceram no print
  'student_med357w_bzna1r:course_mff4vgb_033h8h',
  'school_holidays',
  'planning_interests',
  'school_rooms',
  'school_users',
  'planning_votes',
  'school_exams'
];

keysToRemove.forEach(key => {
  if (localStorage.getItem(key)) {
    console.log(`❌ Removendo: ${key}`);
    localStorage.removeItem(key);
  }
});

console.log('✅ localStorage limpo! Sistema começará do zero.');
console.log('🔄 Recarregue a página para ver o sistema limpo.');

// Verificar se realmente limpou
const remainingKeys = Object.keys(localStorage).filter(key => 
  key.includes('school_') || key.includes('turma_') || key.includes('student_') || key.includes('planning_') || key.includes('secretaria_')
);

console.log('📋 Verificação detalhada:');
console.log('Total de chaves no localStorage:', Object.keys(localStorage).length);
console.log('Chaves do sistema que sobraram:', remainingKeys);

// Mostrar TODAS as chaves para debug
console.log('🔍 TODAS as chaves no localStorage:');
Object.keys(localStorage).forEach(key => {
  console.log(`  - ${key}: ${localStorage.getItem(key)?.substring(0, 50)}...`);
});

if (remainingKeys.length === 0) {
  console.log('✅ Confirmado: Todos os dados foram removidos!');
} else {
  console.log('⚠️ Ainda existem chaves relacionadas ao sistema:', remainingKeys);
  
  // Tentar remover as que sobraram
  console.log('🧹 Tentando remover as chaves restantes...');
  remainingKeys.forEach(key => {
    console.log(`❌ Removendo sobra: ${key}`);
    localStorage.removeItem(key);
  });
  
  console.log('✅ Limpeza completa finalizada!');
}
