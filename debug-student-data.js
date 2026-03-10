// Script para diagnosticar problema de relacionamento entre usuários e estudantes
console.log('🔍 === DIAGNÓSTICO DE DADOS DE ESTUDANTES ===');

// 1. Verificar usuários existentes
const users = JSON.parse(localStorage.getItem('users') || '[]');
console.log('\n👥 USUÁRIOS NO SISTEMA:');
console.log('Total de usuários:', users.length);

const studentUsers = users.filter(u => u.role === 'aluno');
console.log('Usuários com role "aluno":', studentUsers.length);

studentUsers.forEach(user => {
  console.log(`- ${user.name} (${user.username}) - ID: ${user.id}`);
});

// 2. Verificar estudantes cadastrados
const students = JSON.parse(localStorage.getItem('students') || '[]');
console.log('\n📚 ESTUDANTES CADASTRADOS:');
console.log('Total de estudantes:', students.length);

students.forEach(student => {
  console.log(`- ${student.name} - ID: ${student.id} - UserID: ${student.userId || 'NÃO DEFINIDO'}`);
});

// 3. Verificar relacionamentos
console.log('\n🔗 VERIFICAÇÃO DE RELACIONAMENTOS:');
let problemsFound = 0;

studentUsers.forEach(user => {
  const linkedStudent = students.find(s => s.userId === user.id);
  if (linkedStudent) {
    console.log(`✅ ${user.name} → VINCULADO ao estudante ${linkedStudent.name}`);
  } else {
    console.log(`❌ ${user.name} → NÃO VINCULADO a nenhum estudante`);
    problemsFound++;
  }
});

students.forEach(student => {
  if (!student.userId) {
    console.log(`⚠️ Estudante ${student.name} sem userId definido`);
    problemsFound++;
  } else {
    const linkedUser = users.find(u => u.id === student.userId);
    if (!linkedUser) {
      console.log(`❌ Estudante ${student.name} vinculado a usuário inexistente: ${student.userId}`);
      problemsFound++;
    }
  }
});

// 4. Verificar cursos e turmas
const courses = JSON.parse(localStorage.getItem('courses') || '[]');
const turmas = JSON.parse(localStorage.getItem('turmas') || '[]');

console.log('\n🎓 CURSOS E TURMAS:');
console.log('Cursos:', courses.length);
console.log('Turmas:', turmas.length);

students.forEach(student => {
  const course = courses.find(c => c.id === student.courseId);
  const turma = turmas.find(t => t.id === student.turmaId);
  
  console.log(`📋 ${student.name}:`);
  console.log(`   Curso: ${course ? course.name : 'NÃO ENCONTRADO'} (${student.courseId})`);
  console.log(`   Turma: ${turma ? turma.name : 'NÃO ENCONTRADA'} (${student.turmaId})`);
});

// 5. Verificar materiais
const materials = JSON.parse(localStorage.getItem('materials') || '[]');
console.log('\n📖 MATERIAIS DISPONÍVEIS:');
console.log('Total de materiais:', materials.length);

materials.forEach(material => {
  console.log(`- ${material.title} - Curso: ${material.courseId} - Turma: ${material.turmaId}`);
});

// 6. Resumo final
console.log('\n📊 RESUMO DO DIAGNÓSTICO:');
console.log(`- Usuários aluno: ${studentUsers.length}`);
console.log(`- Estudantes cadastrados: ${students.length}`);
console.log(`- Problemas encontrados: ${problemsFound}`);
console.log(`- Cursos: ${courses.length}`);
console.log(`- Turmas: ${turmas.length}`);
console.log(`- Materiais: ${materials.length}`);

if (problemsFound > 0) {
  console.log('\n🚨 AÇÃO NECESSÁRIA: Problemas de relacionamento encontrados!');
  console.log('Execute o script de correção para resolver os problemas.');
} else {
  console.log('\n✅ Todos os relacionamentos estão corretos!');
}

console.log('\n=== FIM DO DIAGNÓSTICO ===');
