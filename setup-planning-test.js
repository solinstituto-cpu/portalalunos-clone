// Script para configurar dados de teste do sistema de planejamento
// Execute no console do navegador na página do planejamento

// Dados de teste para professores
const teachers = [
  {
    id: 'prof.ana',
    name: 'Ana Silva',
    email: 'ana.silva@escola.com',
    phone: '(11) 99999-1111',
    subjects: ['matematica', 'fisica'],
    isActive: true
  },
  {
    id: 'prof.carlos',
    name: 'Carlos Santos',
    email: 'carlos.santos@escola.com',
    phone: '(11) 99999-2222',
    subjects: ['portugues', 'literatura'],
    isActive: true
  }
];

// Dados de teste para disciplinas
const disciplines = [
  {
    id: 'matematica',
    name: 'Matemática',
    description: 'Matemática básica e avançada',
    workload: 120,
    isActive: true
  },
  {
    id: 'fisica',
    name: 'Física',
    description: 'Física geral e experimental',
    workload: 80,
    isActive: true
  },
  {
    id: 'portugues',
    name: 'Português',
    description: 'Língua portuguesa e gramática',
    workload: 100,
    isActive: true
  }
];

// Exemplo de planejamento com recorrência
const samplePlanning = {
  id: 'plan_001',
  teacherId: 'prof.ana',
  disciplineId: 'matematica',
  title: 'Álgebra Linear - Curso Completo',
  date: '2024-01-15',
  startTime: '14:00',
  endTime: '15:30',
  duration: 90,
  location: 'Sala 201',
  description: 'Curso completo de álgebra linear com exercícios práticos',
  requirements: 'Calculadora científica, caderno',
  hasRecurrence: true,
  repetitions: 12,
  weekDays: [1, 3, 5], // Segunda, Quarta, Sexta
  recurrenceType: 'weekly',
  endDate: '2024-03-11', // Calculado automaticamente
  status: 'pending',
  createdAt: new Date().toISOString(),
  interests: [],
  votes: {}
};

// Função para configurar os dados
function setupTestData() {
  // Salvar professores
  localStorage.setItem('teachers', JSON.stringify(teachers));
  console.log('✅ Professores cadastrados:', teachers.length);

  // Salvar disciplinas
  localStorage.setItem('disciplines', JSON.stringify(disciplines));
  console.log('✅ Disciplinas cadastradas:', disciplines.length);

  // Salvar relacionamento professor-disciplina
  const teacherDisciplines = [
    { teacherId: 'prof.ana', disciplineId: 'matematica' },
    { teacherId: 'prof.ana', disciplineId: 'fisica' },
    { teacherId: 'prof.carlos', disciplineId: 'portugues' }
  ];
  localStorage.setItem('teacherDisciplines', JSON.stringify(teacherDisciplines));
  console.log('✅ Relacionamentos professor-disciplina configurados');

  // Salvar planejamento de exemplo
  const existingPlannings = JSON.parse(localStorage.getItem('plannings') || '[]');
  existingPlannings.push(samplePlanning);
  localStorage.setItem('plannings', JSON.stringify(existingPlannings));
  console.log('✅ Planejamento de exemplo criado com recorrência');

  console.log('\n🎉 Dados de teste configurados com sucesso!');
  console.log('📋 Para testar:');
  console.log('1. Acesse /gestao/professores para ver professores e disciplinas');
  console.log('2. Acesse /gestao/planejamento para ver o planejamento com recorrência');
  console.log('3. Crie um novo planejamento testando a recorrência automática');
  
  // Recarregar a página para atualizar os dados
  window.location.reload();
}

// Executar automaticamente
setupTestData();
