// Script para configurar dados de teste do sistema de planejamento
// Execute no console do navegador na página do planejamento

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

// Exemplo de planejamento com recorrência (será criado via interface)
const samplePlanning = {
  id: `lesson_${Date.now()}`,
  title: 'Álgebra Linear - Curso Completo',
  description: 'Curso completo de álgebra linear com exercícios práticos',
  disciplinaId: 'matematica',
  disciplinaName: 'Matemática',
  turmaId: 'turma-geral',
  turmaName: 'Turma Geral',
  courseId: 'curso-geral',
  courseName: 'Curso Geral',
  date: new Date('2024-01-15').getTime(),
  endDate: new Date('2024-03-11').getTime(), // Calculado automaticamente
  duration: 90,
  startTime: '14:00',
  endTime: '15:30',
  location: 'Sala 201',
  requirements: 'Calculadora científica, caderno',
  hasRecurrence: true,
  repetitions: 12,
  weekDays: [1, 3, 5], // Segunda, Quarta, Sexta
  recurrenceType: 'weekly',
  status: 'em_selecao',
  createdAt: Date.now(),
  updatedAt: Date.now(),
  eligibleProfessors: []
};

// Função para configurar os dados
function setupTestData() {
  // Salvar disciplinas
  localStorage.setItem('disciplines', JSON.stringify(disciplines));
  console.log('✅ Disciplinas cadastradas:', disciplines.length);

  // Salvar planejamento de exemplo
  const existingPlannings = JSON.parse(localStorage.getItem('plannings') || '[]');
  existingPlannings.push(samplePlanning);
  localStorage.setItem('plannings', JSON.stringify(existingPlannings));
  console.log('✅ Planejamento de exemplo criado com recorrência');

  console.log('\n🎉 Dados de teste configurados com sucesso!');
  console.log('📋 Para testar o sistema de recorrência:');
  console.log('1. Clique em "+ Nova Aula"');
  console.log('2. Preencha os dados básicos');
  console.log('3. Marque "Aula recorrente"');
  console.log('4. Defina repetições e dias da semana');
  console.log('5. Veja a data final calculada automaticamente');
  console.log('6. O sistema funciona exatamente como a agenda!');
  
  // Recarregar a página para atualizar os dados
  window.location.reload();
}

// Executar automaticamente
setupTestData();
