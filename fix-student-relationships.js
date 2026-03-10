// Script para corrigir relacionamentos entre usuários e estudantes
console.log('🔧 === CORREÇÃO DE RELACIONAMENTOS ===');

// Função para sincronizar usuários e estudantes
function fixStudentUserRelationships() {
  const users = JSON.parse(localStorage.getItem('users') || '[]');
  const students = JSON.parse(localStorage.getItem('students') || '[]');
  
  console.log('📊 Estado atual:');
  console.log('- Usuários:', users.length);
  console.log('- Estudantes:', students.length);
  
  const studentUsers = users.filter(u => u.role === 'aluno');
  console.log('- Usuários aluno:', studentUsers.length);
  
  let fixes = 0;
  
  // 1. Para cada usuário aluno, garantir que existe um estudante vinculado
  studentUsers.forEach(user => {
    const existingStudent = students.find(s => s.userId === user.id);
    
    if (!existingStudent) {
      console.log(`🔧 Criando estudante para usuário: ${user.name}`);
      
      // Buscar curso ADS (primeiro curso ativo)
      const courses = JSON.parse(localStorage.getItem('courses') || '[]');
      const adsCourse = courses.find(c => c.name.includes('Análise') || c.name.includes('ADS')) || courses[0];
      
      // Buscar primeira turma ativa do curso
      const turmas = JSON.parse(localStorage.getItem('turmas') || '[]');
      const firstTurma = turmas.find(t => t.courseId === adsCourse?.id && t.status === 'ativa') || turmas[0];
      
      const newStudent = {
        id: `student_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: user.name,
        email: user.email,
        courseId: adsCourse?.id,
        turmaId: firstTurma?.id,
        userId: user.id, // VINCULAR AO USUÁRIO
        status: 'ativo',
        enrollmentDate: Date.now(),
        createdAt: Date.now()
      };
      
      students.push(newStudent);
      fixes++;
      
      console.log(`✅ Estudante criado: ${newStudent.name} → Curso: ${adsCourse?.name} → Turma: ${firstTurma?.name}`);
    } else {
      console.log(`✅ Usuário ${user.name} já vinculado ao estudante ${existingStudent.name}`);
    }
  });
  
  // 2. Para estudantes sem userId, tentar vincular a usuários existentes
  students.forEach(student => {
    if (!student.userId) {
      const matchingUser = users.find(u => 
        u.role === 'aluno' && 
        (u.name === student.name || u.email === student.email)
      );
      
      if (matchingUser) {
        console.log(`🔧 Vinculando estudante ${student.name} ao usuário ${matchingUser.name}`);
        student.userId = matchingUser.id;
        fixes++;
      } else {
        console.log(`⚠️ Estudante ${student.name} não tem usuário correspondente`);
      }
    }
  });
  
  // 3. Atualizar turmas com IDs dos estudantes
  const turmas = JSON.parse(localStorage.getItem('turmas') || '[]');
  turmas.forEach(turma => {
    const turmaStudents = students.filter(s => s.turmaId === turma.id);
    turma.studentIds = turmaStudents.map(s => s.id);
    console.log(`📚 Turma ${turma.name}: ${turma.studentIds.length} estudantes`);
  });
  
  // Salvar dados corrigidos
  localStorage.setItem('students', JSON.stringify(students));
  localStorage.setItem('turmas', JSON.stringify(turmas));
  
  console.log(`\n✅ Correção concluída! ${fixes} problemas corrigidos.`);
  
  return { fixes, students: students.length, studentUsers: studentUsers.length };
}

// Função para verificar se há materiais suficientes
function ensureMaterials() {
  const materials = JSON.parse(localStorage.getItem('materials') || '[]');
  const courses = JSON.parse(localStorage.getItem('courses') || '[]');
  const disciplinas = JSON.parse(localStorage.getItem('disciplinas') || '[]');
  const turmas = JSON.parse(localStorage.getItem('turmas') || '[]');
  
  console.log('\n📖 Verificando materiais...');
  console.log('Materiais existentes:', materials.length);
  
  if (materials.length === 0) {
    console.log('🔧 Criando materiais de exemplo...');
    
    const adsCourse = courses.find(c => c.name.includes('Análise') || c.name.includes('ADS'));
    const firstTurma = turmas.find(t => t.courseId === adsCourse?.id);
    const firstDisciplina = disciplinas.find(d => d.courseId === adsCourse?.id);
    
    if (adsCourse && firstTurma && firstDisciplina) {
      const sampleMaterials = [
        {
          id: `material_${Date.now()}_1`,
          title: 'Introdução à Programação - Aula 01',
          description: 'Material introdutório sobre conceitos básicos de programação',
          url: '#',
          fileType: 'pdf',
          disciplinaId: firstDisciplina.id,
          courseId: adsCourse.id,
          turmaId: firstTurma.id
        },
        {
          id: `material_${Date.now()}_2`,
          title: 'Exercícios Práticos - Lista 01',
          description: 'Lista de exercícios para praticar os conceitos aprendidos',
          url: '#',
          fileType: 'pdf',
          disciplinaId: firstDisciplina.id,
          courseId: adsCourse.id,
          turmaId: firstTurma.id
        },
        {
          id: `material_${Date.now()}_3`,
          title: 'Videoaula - Variáveis e Tipos',
          description: 'Videoaula explicando variáveis e tipos de dados',
          url: '#',
          fileType: 'video',
          disciplinaId: firstDisciplina.id,
          courseId: adsCourse.id,
          turmaId: firstTurma.id
        }
      ];
      
      localStorage.setItem('materials', JSON.stringify(sampleMaterials));
      console.log(`✅ ${sampleMaterials.length} materiais criados para ${adsCourse.name}`);
    }
  }
}

// Executar correções
const result = fixStudentUserRelationships();
ensureMaterials();

console.log('\n🎉 CORREÇÃO COMPLETA!');
console.log('Agora teste fazer login como aluno e acessar materiais.');
console.log('\n📝 Credenciais de teste:');
console.log('- Usuário: aluno.joao');
console.log('- Senha: aluno123');
console.log('');
console.log('- Usuário: aluno.maria');
console.log('- Senha: aluno123');
console.log('');
console.log('- Usuário: aluno.carlos');
console.log('- Senha: aluno123');

// Recarregar a página após alguns segundos
setTimeout(() => {
  console.log('🔄 Recarregando a página para aplicar as correções...');
  location.reload();
}, 3000);
