// Script para testar o novo sistema com courseId/turmaId nos usuários
console.log('=== TESTE DO NOVO SISTEMA ===');

// Simular limpeza do localStorage
function clearAndReinitialize() {
  // Limpar todos os dados
  const keys = Object.keys(localStorage);
  keys.forEach(key => {
    if (key.startsWith('school_')) {
      localStorage.removeItem(key);
    }
  });
  
  console.log('✅ Dados limpos, forçando reinicialização...');
  
  // Importar e executar inicialização
  if (typeof initializeSampleData === 'function') {
    initializeSampleData();
  }
}

// Testar usuários de aluno
function testStudentUsers() {
  console.log('\n=== TESTANDO USUÁRIOS DE ALUNO ===');
  
  const users = JSON.parse(localStorage.getItem('school_users') || '[]');
  const studentUsers = users.filter(u => u.role === 'aluno');
  
  console.log(`👨‍🎓 Encontrados ${studentUsers.length} usuários alunos:`);
  
  studentUsers.forEach((user, index) => {
    console.log(`\n${index + 1}. ${user.name}`);
    console.log(`   Username: ${user.username}`);
    console.log(`   ID: ${user.id}`);
    console.log(`   CourseId: ${user.courseId || 'UNDEFINED'}`);
    console.log(`   TurmaId: ${user.turmaId || 'UNDEFINED'}`);
    console.log(`   Department: ${user.department}`);
  });
}

// Testar estudantes na tabela separada
function testStudentRecords() {
  console.log('\n=== TESTANDO REGISTROS DE ESTUDANTES ===');
  
  const students = JSON.parse(localStorage.getItem('school_students') || '[]');
  
  console.log(`📚 Encontrados ${students.length} registros de estudantes:`);
  
  students.forEach((student, index) => {
    console.log(`\n${index + 1}. ${student.name}`);
    console.log(`   ID: ${student.id}`);
    console.log(`   UserId: ${student.userId || 'UNDEFINED'}`);
    console.log(`   CourseId: ${student.courseId || 'UNDEFINED'}`);
    console.log(`   TurmaId: ${student.turmaId || 'UNDEFINED'}`);
  });
}

// Testar materiais
function testMaterials() {
  console.log('\n=== TESTANDO MATERIAIS ===');
  
  const materials = JSON.parse(localStorage.getItem('school_materials') || '[]');
  
  console.log(`📄 Encontrados ${materials.length} materiais:`);
  
  materials.forEach((material, index) => {
    console.log(`\n${index + 1}. ${material.title}`);
    console.log(`   CourseId: ${material.courseId || 'UNDEFINED'}`);
    console.log(`   TurmaId: ${material.turmaId || 'UNDEFINED'}`);
    console.log(`   DisciplinaId: ${material.disciplinaId || 'UNDEFINED'}`);
  });
}

// Executar testes
console.log('🧪 Executando bateria de testes...\n');

testStudentUsers();
testStudentRecords();
testMaterials();

console.log('\n=== FIM DOS TESTES ===');
