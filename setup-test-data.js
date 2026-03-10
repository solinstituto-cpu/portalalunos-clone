// Script para vincular disciplinas aos professores e criar planejamentos de teste
console.log('🚀 Iniciando configuração de dados de teste...');

// 1. Garantir que temos disciplinas cadastradas
const disciplinas = JSON.parse(localStorage.getItem('disciplinas') || '[]');
console.log('📚 Disciplinas encontradas:', disciplinas.length);

if (disciplinas.length === 0) {
  const sampleDisciplinas = [
    { id: 'disc_1', name: 'Matemática', description: 'Matemática básica e avançada' },
    { id: 'disc_2', name: 'Português', description: 'Língua portuguesa e literatura' },
    { id: 'disc_3', name: 'História', description: 'História geral e do Brasil' },
    { id: 'disc_4', name: 'Geografia', description: 'Geografia física e humana' },
    { id: 'disc_5', name: 'Ciências', description: 'Ciências naturais' },
    { id: 'disc_6', name: 'Inglês', description: 'Língua inglesa' }
  ];
  localStorage.setItem('disciplinas', JSON.stringify(sampleDisciplinas));
  console.log('✅ Disciplinas criadas');
}

// 2. Buscar professores e vincular disciplinas
const teachers = JSON.parse(localStorage.getItem('teachers') || '[]');
console.log('👩‍🏫 Professores encontrados:', teachers.length);

// Vincular disciplinas aos professores
const professorsUpdates = [
  { email: 'prof.ana@escola.com', specialties: ['disc_1', 'disc_5'] }, // Ana - Matemática e Ciências
  { email: 'prof.joao@escola.com', specialties: ['disc_2', 'disc_3'] }, // João - Português e História  
  { email: 'prof.maria@escola.com', specialties: ['disc_4', 'disc_6'] }, // Maria - Geografia e Inglês
  { email: 'prof.carlos@escola.com', specialties: ['disc_1', 'disc_2'] } // Carlos - Matemática e Português
];

professorsUpdates.forEach(update => {
  const teacherIndex = teachers.findIndex(t => t.email === update.email);
  if (teacherIndex !== -1) {
    teachers[teacherIndex].specialties = update.specialties;
    console.log(`✅ Professor ${teachers[teacherIndex].name} vinculado a ${update.specialties.length} disciplinas`);
  }
});

localStorage.setItem('teachers', JSON.stringify(teachers));

// 3. Garantir que temos turmas e cursos
const turmas = JSON.parse(localStorage.getItem('turmas') || '[]');
const cursos = JSON.parse(localStorage.getItem('courses') || '[]');

if (turmas.length === 0 || cursos.length === 0) {
  console.log('⚠️ Criando turmas e cursos de exemplo...');
  
  const sampleCoursos = [
    { id: 'curso_1', name: 'Ensino Fundamental', description: 'Ensino fundamental completo', status: 'ativo', createdAt: Date.now() },
    { id: 'curso_2', name: 'Ensino Médio', description: 'Ensino médio completo', status: 'ativo', createdAt: Date.now() }
  ];
  
  const sampleTurmas = [
    { id: 'turma_1', name: '6º Ano A', courseId: 'curso_1', description: 'Turma do 6º ano A', status: 'ativa', createdAt: Date.now() },
    { id: 'turma_2', name: '7º Ano B', courseId: 'curso_1', description: 'Turma do 7º ano B', status: 'ativa', createdAt: Date.now() },
    { id: 'turma_3', name: '1º Ano A', courseId: 'curso_2', description: 'Turma do 1º ano A do ensino médio', status: 'ativa', createdAt: Date.now() }
  ];
  
  localStorage.setItem('courses', JSON.stringify(sampleCoursos));
  localStorage.setItem('turmas', JSON.stringify(sampleTurmas));
  console.log('✅ Cursos e turmas criados');
}

// 4. Criar planejamentos de exemplo para prof.ana
const profAna = teachers.find(t => t.email === 'prof.ana@escola.com');
if (profAna) {
  const planejamentos = JSON.parse(localStorage.getItem('planning_lessons') || '[]');
  
  const samplePlanejamentos = [
    {
      id: 'planning_1',
      title: 'Aula de Álgebra Básica',
      description: 'Introdução à álgebra com exercícios práticos',
      disciplinaId: 'disc_1',
      disciplinaName: 'Matemática',
      turmaId: 'turma_1',
      turmaName: '6º Ano A',
      courseId: 'curso_1',
      courseName: 'Ensino Fundamental',
      date: new Date('2025-08-20').getTime(),
      endDate: new Date('2025-08-27').getTime(),
      startTime: '08:00',
      endTime: '09:00',
      duration: 7, // 7 dias
      location: 'Sala 101',
      requirements: 'Caderno e lápis',
      status: 'em_selecao',
      eligibleProfessors: [profAna.id],
      createdAt: Date.now(),
      updatedAt: Date.now()
    },
    {
      id: 'planning_2',
      title: 'Experimentos de Ciências - Sistema Solar',
      description: 'Atividade prática sobre planetas e sistema solar',
      disciplinaId: 'disc_5',
      disciplinaName: 'Ciências',
      turmaId: 'turma_2',
      turmaName: '7º Ano B',
      courseId: 'curso_1',
      courseName: 'Ensino Fundamental',
      date: new Date('2025-08-22').getTime(),
      endDate: new Date('2025-08-29').getTime(),
      startTime: '10:00',
      endTime: '11:00',
      duration: 7,
      location: 'Laboratório de Ciências',
      requirements: 'Material será fornecido',
      status: 'em_selecao',
      eligibleProfessors: [profAna.id],
      createdAt: Date.now(),
      updatedAt: Date.now()
    }
  ];
  
  // Adicionar apenas se não existirem
  samplePlanejamentos.forEach(planejamento => {
    if (!planejamentos.find(p => p.id === planejamento.id)) {
      planejamentos.push(planejamento);
    }
  });
  
  localStorage.setItem('planning_lessons', JSON.stringify(planejamentos));
  console.log(`✅ ${samplePlanejamentos.length} planejamentos criados para prof.ana`);
}

console.log('🎉 Configuração completa!');
console.log('📋 Resumo:');
console.log('- Disciplinas vinculadas aos professores');
console.log('- Planejamentos criados para prof.ana');
console.log('- Sistema pronto para teste');
console.log('');
console.log('🔗 Acesse:');
console.log('- Gestão → Professores (para ver disciplinas vinculadas)');
console.log('- Login como prof.ana@escola.com para ver planejamentos');
