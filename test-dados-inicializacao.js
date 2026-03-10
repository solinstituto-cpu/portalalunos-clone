// Teste de inicialização de dados
console.log('🔍 === VERIFICANDO DADOS DE INICIALIZAÇÃO ===\n');

// Simular localStorage vazio e inicializar dados
function testInitialization() {
  console.log('📊 VERIFICANDO DADOS BASE:');
  
  // Simular que temos dados vazios
  const coursesEmpty = [];
  const turmasEmpty = [];
  const disciplinasEmpty = [];
  
  console.log('• Cursos:', coursesEmpty.length);
  console.log('• Turmas:', turmasEmpty.length);
  console.log('• Disciplinas:', disciplinasEmpty.length);
  
  console.log('\n🏗️ DADOS QUE DEVEM SER CRIADOS:');
  
  // Simular criação de cursos
  const sampleCourses = [
    {
      id: 'course_ads_fixed_id',
      name: 'Análise e Desenvolvimento de Sistemas',
      description: 'Curso superior de tecnologia focado em desenvolvimento de software',
      duration: 2400,
      status: 'ativo'
    },
    {
      id: 'course_adm_' + Date.now(),
      name: 'Administração',
      description: 'Curso de bacharelado em administração de empresas',
      duration: 3200,
      status: 'ativo'
    },
    {
      id: 'course_eng_' + Date.now(),
      name: 'Engenharia de Software',
      description: 'Curso de engenharia focado em desenvolvimento de sistemas complexos',
      duration: 4000,
      status: 'ativo'
    }
  ];
  
  console.log('📚 CURSOS A SEREM CRIADOS:');
  sampleCourses.forEach((course, index) => {
    console.log(`${index + 1}. ${course.name} (ID: ${course.id})`);
  });
  
  // Simular criação de disciplinas
  const sampleDisciplinas = [
    {
      id: 'disc_prog_' + Date.now(),
      name: 'Programação I',
      description: 'Introdução à programação com Python',
      courseId: 'course_ads_fixed_id',
      hours: 80,
      semester: 1,
      status: 'ativa'
    },
    {
      id: 'disc_bd_' + Date.now(),
      name: 'Banco de Dados',
      description: 'Fundamentos de bancos de dados relacionais',
      courseId: 'course_ads_fixed_id',
      hours: 60,
      semester: 2,
      status: 'ativa'
    },
    {
      id: 'disc_web_' + Date.now(),
      name: 'Desenvolvimento Web',
      description: 'HTML, CSS, JavaScript e frameworks modernos',
      courseId: 'course_ads_fixed_id',
      hours: 100,
      semester: 3,
      status: 'ativa'
    },
    {
      id: 'disc_eng_' + Date.now(),
      name: 'Engenharia de Software',
      description: 'Metodologias e boas práticas de desenvolvimento',
      courseId: 'course_ads_fixed_id',
      hours: 80,
      semester: 4,
      status: 'ativa'
    }
  ];
  
  console.log('\n📖 DISCIPLINAS A SEREM CRIADAS:');
  sampleDisciplinas.forEach((disc, index) => {
    console.log(`${index + 1}. ${disc.name} (ID: ${disc.id}) - Curso: ${disc.courseId}`);
  });
  
  // Simular criação de turmas
  const sampleTurmas = [
    {
      id: 'turma_a_fixed_id',
      name: 'ADS 2024.1 - Turma A',
      description: 'Turma matutina de Análise e Desenvolvimento de Sistemas',
      courseId: 'course_ads_fixed_id',
      disciplinaId: sampleDisciplinas[0].id,
      startDate: new Date('2024-02-01').getTime(),
      endDate: new Date('2024-06-30').getTime(),
      maxStudents: 30,
      schedule: 'Segunda e Quarta 08h-11h',
      status: 'ativa',
      studentIds: []
    },
    {
      id: 'turma_b_fixed_id',
      name: 'ADS 2024.1 - Turma B',
      description: 'Turma noturna de Análise e Desenvolvimento de Sistemas',
      courseId: 'course_ads_fixed_id',
      disciplinaId: sampleDisciplinas[1].id,
      startDate: new Date('2024-02-01').getTime(),
      endDate: new Date('2024-06-30').getTime(),
      maxStudents: 25,
      schedule: 'Terça e Quinta 19h-22h',
      status: 'ativa',
      studentIds: []
    },
    {
      id: 'turma_c_' + Date.now(),
      name: 'ADS 2024.2 - Turma C',
      description: 'Turma integral de Análise e Desenvolvimento de Sistemas',
      courseId: 'course_ads_fixed_id',
      disciplinaId: sampleDisciplinas[2].id,
      startDate: new Date('2024-07-01').getTime(),
      endDate: new Date('2024-12-31').getTime(),
      maxStudents: 35,
      schedule: 'Segunda a Sexta 14h-17h',
      status: 'ativa',
      studentIds: []
    }
  ];
  
  console.log('\n🎓 TURMAS A SEREM CRIADAS:');
  sampleTurmas.forEach((turma, index) => {
    console.log(`${index + 1}. ${turma.name} (ID: ${turma.id})`);
    console.log(`   - Curso: ${turma.courseId}`);
    console.log(`   - Disciplina: ${turma.disciplinaId}`);
    console.log(`   - Horário: ${turma.schedule}`);
  });
  
  console.log('\n🔧 PROCESSO DE INICIALIZAÇÃO:');
  console.log('1. ✅ Verificar se já existem cursos');
  console.log('2. ✅ Se não existem, criar cursos base');
  console.log('3. ✅ Criar disciplinas vinculadas aos cursos');
  console.log('4. ✅ Criar turmas vinculadas a cursos e disciplinas');
  console.log('5. ✅ Criar professores com especialidades');
  console.log('6. ✅ Criar salas e equipamentos');
  console.log('7. ✅ Todos os dados ficam disponíveis para seleção');
  
  console.log('\n📋 DADOS RESULTANTES PARA O FORMULÁRIO:');
  console.log('• Dropdown "Curso" terá 3 opções');
  console.log('• Dropdown "Turma" terá 3 opções (filtradas por curso)');
  console.log('• Checkbox "Disciplinas" terá 4 opções');
  
  console.log('\n💡 SOLUÇÃO PARA O PROBLEMA:');
  console.log('• O problema pode ser que initializeSampleData() não está sendo chamada');
  console.log('• Ou os dados estão sendo salvos mas não carregados no componente');
  console.log('• Verificar se getCourses(), getTurmas(), getDisciplinas() estão funcionando');
  
  return {
    courses: sampleCourses,
    disciplinas: sampleDisciplinas,
    turmas: sampleTurmas
  };
}

const resultado = testInitialization();

console.log('\n🎯 DADOS COMPLETOS GERADOS:');
console.log('Cursos:', resultado.courses.length);
console.log('Disciplinas:', resultado.disciplinas.length);
console.log('Turmas:', resultado.turmas.length);

console.log('\n📱 DADOS PARA DEBUG NO NAVEGADOR:');
console.log('// Cole isso no console do navegador para verificar:');
console.log('console.log("Cursos:", JSON.parse(localStorage.getItem("school_courses") || "[]"));');
console.log('console.log("Turmas:", JSON.parse(localStorage.getItem("school_turmas") || "[]"));');
console.log('console.log("Disciplinas:", JSON.parse(localStorage.getItem("school_disciplinas") || "[]"));');
