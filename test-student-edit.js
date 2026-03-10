// Script para testar edição de alunos com disciplinas
console.log('=== TESTE DE EDIÇÃO DE ALUNOS ===');

// Função para verificar alunos existentes
function checkStudentsWithDisciplinas() {
  const students = JSON.parse(localStorage.getItem('school_students') || '[]');
  const disciplinas = JSON.parse(localStorage.getItem('school_disciplinas') || '[]');
  
  console.log(`\n📚 Verificando ${students.length} alunos:`);
  
  students.forEach((student, index) => {
    console.log(`\n${index + 1}. ${student.name}`);
    console.log(`   Email: ${student.email}`);
    console.log(`   CourseId: ${student.courseId || 'UNDEFINED'}`);
    console.log(`   Disciplinas: ${JSON.stringify(student.enrolledDisciplinas || [])}`);
    
    if (student.enrolledDisciplinas && student.enrolledDisciplinas.length > 0) {
      console.log('   Nomes das disciplinas:');
      student.enrolledDisciplinas.forEach(discId => {
        const disc = disciplinas.find(d => d.id === discId);
        console.log(`     - ${disc ? disc.name : 'Disciplina não encontrada'} (${discId})`);
      });
    }
  });
}

// Função para testar edição de um aluno específico
function testStudentEdit(studentEmail, newDisciplinas) {
  const students = JSON.parse(localStorage.getItem('school_students') || '[]');
  const student = students.find(s => s.email === studentEmail);
  
  if (!student) {
    console.log(`❌ Aluno com email ${studentEmail} não encontrado`);
    return;
  }
  
  console.log(`\n🔧 Editando aluno: ${student.name}`);
  console.log(`   Disciplinas antes: ${JSON.stringify(student.enrolledDisciplinas || [])}`);
  
  // Atualizar disciplinas
  student.enrolledDisciplinas = newDisciplinas;
  
  // Salvar de volta
  const updatedStudents = students.map(s => s.id === student.id ? student : s);
  localStorage.setItem('school_students', JSON.stringify(updatedStudents));
  
  console.log(`   Disciplinas depois: ${JSON.stringify(student.enrolledDisciplinas)}`);
  console.log('✅ Aluno atualizado com sucesso!');
}

// Executar testes
checkStudentsWithDisciplinas();

console.log('\n=== INSTRUÇÕES PARA TESTE MANUAL ===');
console.log('1. Vá para a página de Gestão de Alunos');
console.log('2. Clique em "Editar" em qualquer aluno');
console.log('3. Selecione algumas disciplinas');
console.log('4. Clique em "Salvar"');
console.log('5. Verifique se a coluna "Disciplinas" mostra as disciplinas selecionadas');
console.log('6. Execute este script novamente para ver os dados salvos');

console.log('\n=== FIM DOS TESTES ===');
