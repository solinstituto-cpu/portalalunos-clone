// Script para forçar inicialização completa dos dados
console.log('🚀 === INICIALIZAÇÃO FORÇADA DOS DADOS ===');

// Verificar se há dados básicos
const courses = JSON.parse(localStorage.getItem('courses') || '[]');
const students = JSON.parse(localStorage.getItem('students') || '[]');
const users = JSON.parse(localStorage.getItem('users') || '[]');
const materials = JSON.parse(localStorage.getItem('materials') || '[]');

console.log('📊 Estado atual:');
console.log('- Cursos:', courses.length);
console.log('- Estudantes:', students.length);
console.log('- Usuários:', users.length);
console.log('- Materiais:', materials.length);

// Se não há dados, forçar inicialização
if (courses.length === 0 || students.length === 0 || users.length === 0) {
  console.log('🔧 Dados insuficientes. Limpando localStorage e forçando reinicialização...');
  
  // Limpar dados existentes
  localStorage.removeItem('courses');
  localStorage.removeItem('students');
  localStorage.removeItem('users');
  localStorage.removeItem('materials');
  localStorage.removeItem('disciplinas');
  localStorage.removeItem('turmas');
  localStorage.removeItem('teachers');
  localStorage.removeItem('rooms');
  
  console.log('✅ localStorage limpo. Recarregando para inicializar dados frescos...');
  
  // Recarregar para forçar inicialização
  setTimeout(() => {
    location.reload();
  }, 1000);
} else {
  console.log('📋 Dados existem. Verificando relacionamentos...');
  
  // Verificar relacionamentos
  const studentUsers = users.filter(u => u.role === 'aluno');
  console.log('👥 Usuários aluno:', studentUsers.length);
  
  let problemsFound = false;
  
  studentUsers.forEach(user => {
    const linkedStudent = students.find(s => s.userId === user.id);
    if (!linkedStudent) {
      console.log(`❌ Usuário ${user.name} (${user.username}) não tem estudante vinculado`);
      problemsFound = true;
    } else {
      console.log(`✅ Usuário ${user.name} → Estudante ${linkedStudent.name}`);
    }
  });
  
  if (problemsFound) {
    console.log('🔧 Problemas encontrados. Execute fix-student-relationships.js');
  } else {
    console.log('✅ Todos os relacionamentos estão corretos!');
  }
}

console.log('\n=== FIM DA VERIFICAÇÃO ===');
