// Script para forçar inicialização de dados
console.log('🔧 === FORÇANDO INICIALIZAÇÃO DE DADOS ===\n');

// Simular a função uid (gerar IDs únicos)
function uid(prefix = 'id') {
  const rnd = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rnd}`;
}

// Função para criar dados base completos
function forceSampleDataCreation() {
  console.log('📋 CRIANDO DADOS BASE COMPLETOS...\n');
  
  // 1. Criar Cursos
  const sampleCourses = [
    {
      id: 'course_ads_fixed_id',
      name: 'Análise e Desenvolvimento de Sistemas',
      description: 'Curso superior de tecnologia focado em desenvolvimento de software',
      duration: 2400,
      status: 'ativo',
      createdAt: Date.now()
    },
    {
      id: uid('course'),
      name: 'Administração',
      description: 'Curso de bacharelado em administração de empresas',
      duration: 3200,
      status: 'ativo',
      createdAt: Date.now()
    },
    {
      id: uid('course'),
      name: 'Engenharia de Software',
      description: 'Curso de engenharia focado em desenvolvimento de sistemas complexos',
      duration: 4000,
      status: 'ativo',
      createdAt: Date.now()
    }
  ];
  
  console.log('📚 CURSOS CRIADOS:');
  sampleCourses.forEach((course, i) => {
    console.log(`${i+1}. ${course.name} (${course.id})`);
  });
  
  // 2. Criar Disciplinas para o curso ADS
  const adsCourse = sampleCourses[0];
  const sampleDisciplinas = [
    {
      id: uid('disc'),
      name: 'Programação I',
      description: 'Introdução à programação com Python',
      courseId: adsCourse.id,
      hours: 80,
      semester: 1,
      status: 'ativa',
      createdAt: Date.now()
    },
    {
      id: uid('disc'),
      name: 'Banco de Dados',
      description: 'Fundamentos de bancos de dados relacionais',
      courseId: adsCourse.id,
      hours: 60,
      semester: 2,
      status: 'ativa',
      createdAt: Date.now()
    },
    {
      id: uid('disc'),
      name: 'Desenvolvimento Web',
      description: 'HTML, CSS, JavaScript e frameworks modernos',
      courseId: adsCourse.id,
      hours: 100,
      semester: 3,
      status: 'ativa',
      createdAt: Date.now()
    },
    {
      id: uid('disc'),
      name: 'Engenharia de Software',
      description: 'Metodologias e boas práticas de desenvolvimento',
      courseId: adsCourse.id,
      hours: 80,
      semester: 4,
      status: 'ativa',
      createdAt: Date.now()
    },
    {
      id: uid('disc'),
      name: 'Estruturas de Dados',
      description: 'Algoritmos e estruturas de dados fundamentais',
      courseId: adsCourse.id,
      hours: 80,
      semester: 2,
      status: 'ativa',
      createdAt: Date.now()
    }
  ];
  
  console.log('\n📖 DISCIPLINAS CRIADAS:');
  sampleDisciplinas.forEach((disc, i) => {
    console.log(`${i+1}. ${disc.name} (${disc.id})`);
  });
  
  // 3. Criar Turmas
  const sampleTurmas = [
    {
      id: 'turma_a_fixed_id',
      name: 'ADS 2024.1 - Turma A',
      description: 'Turma matutina de Análise e Desenvolvimento de Sistemas',
      courseId: adsCourse.id,
      disciplinaId: sampleDisciplinas[0].id,
      teacherId: 'teacher_joao_id',
      startDate: new Date('2024-02-01').getTime(),
      endDate: new Date('2024-06-30').getTime(),
      maxStudents: 30,
      schedule: 'Segunda e Quarta 08h-11h',
      status: 'ativa',
      studentIds: [],
      createdAt: Date.now()
    },
    {
      id: 'turma_b_fixed_id',
      name: 'ADS 2024.1 - Turma B',
      description: 'Turma noturna de Análise e Desenvolvimento de Sistemas',
      courseId: adsCourse.id,
      disciplinaId: sampleDisciplinas[1].id,
      teacherId: 'teacher_maria_id',
      startDate: new Date('2024-02-01').getTime(),
      endDate: new Date('2024-06-30').getTime(),
      maxStudents: 25,
      schedule: 'Terça e Quinta 19h-22h',
      status: 'ativa',
      studentIds: [],
      createdAt: Date.now()
    },
    {
      id: uid('turma'),
      name: 'ADS 2024.2 - Turma C',
      description: 'Turma integral de Análise e Desenvolvimento de Sistemas',
      courseId: adsCourse.id,
      disciplinaId: sampleDisciplinas[2].id,
      teacherId: 'teacher_carlos_id',
      startDate: new Date('2024-07-01').getTime(),
      endDate: new Date('2024-12-31').getTime(),
      maxStudents: 35,
      schedule: 'Segunda a Sexta 14h-17h',
      status: 'ativa',
      studentIds: [],
      createdAt: Date.now()
    }
  ];
  
  console.log('\n🎓 TURMAS CRIADAS:');
  sampleTurmas.forEach((turma, i) => {
    console.log(`${i+1}. ${turma.name} (${turma.id})`);
    console.log(`   - Curso: ${turma.courseId}`);
    console.log(`   - Disciplina: ${turma.disciplinaId}`);
  });
  
  return { sampleCourses, sampleDisciplinas, sampleTurmas };
}

const resultado = forceSampleDataCreation();

console.log('\n✅ SOLUÇÃO RÁPIDA: DADOS PARA COPIAR NO CONSOLE DO NAVEGADOR\n');

// Dados simplificados para copiar no console
console.log('// 1. COPIE E COLE ESTE BLOCO NO CONSOLE DO NAVEGADOR:');
console.log('');
console.log('localStorage.setItem("school_courses", JSON.stringify([');
console.log('  {id: "course_ads_fixed_id", name: "Análise e Desenvolvimento de Sistemas", status: "ativo", createdAt: Date.now()},');
console.log('  {id: "course_adm_123", name: "Administração", status: "ativo", createdAt: Date.now()},');
console.log('  {id: "course_eng_123", name: "Engenharia de Software", status: "ativo", createdAt: Date.now()}');
console.log(']));');
console.log('');
console.log('localStorage.setItem("school_disciplinas", JSON.stringify([');
console.log('  {id: "disc_prog_123", name: "Programação I", courseId: "course_ads_fixed_id", status: "ativa", createdAt: Date.now()},');
console.log('  {id: "disc_bd_123", name: "Banco de Dados", courseId: "course_ads_fixed_id", status: "ativa", createdAt: Date.now()},');
console.log('  {id: "disc_web_123", name: "Desenvolvimento Web", courseId: "course_ads_fixed_id", status: "ativa", createdAt: Date.now()},');
console.log('  {id: "disc_eng_123", name: "Engenharia de Software", courseId: "course_ads_fixed_id", status: "ativa", createdAt: Date.now()}');
console.log(']));');
console.log('');
console.log('localStorage.setItem("school_turmas", JSON.stringify([');
console.log('  {id: "turma_a_fixed_id", name: "ADS 2024.1 - Turma A", courseId: "course_ads_fixed_id", disciplinaId: "disc_prog_123", status: "ativa", studentIds: [], createdAt: Date.now()},');
console.log('  {id: "turma_b_fixed_id", name: "ADS 2024.1 - Turma B", courseId: "course_ads_fixed_id", disciplinaId: "disc_bd_123", status: "ativa", studentIds: [], createdAt: Date.now()},');
console.log('  {id: "turma_c_123", name: "ADS 2024.2 - Turma C", courseId: "course_ads_fixed_id", disciplinaId: "disc_web_123", status: "ativa", studentIds: [], createdAt: Date.now()}');
console.log(']));');
console.log('');
console.log('console.log("✅ Dados salvos! Recarregando página...");');
console.log('window.location.reload();');
console.log('');
console.log('// 2. DEPOIS DE EXECUTAR, VERIFIQUE SE OS DADOS FORAM SALVOS:');
console.log('// console.log("Cursos:", JSON.parse(localStorage.getItem("school_courses")));');
