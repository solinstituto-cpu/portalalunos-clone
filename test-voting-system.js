// Script para testar o sistema de votação em professores
// Execute no console do navegador na página do planejamento

// Disciplinas
const disciplines = [
  { id: 'matematica', name: 'Matemática', description: 'Matemática básica e avançada', workload: 120, isActive: true },
  { id: 'fisica', name: 'Física', description: 'Física geral e experimental', workload: 80, isActive: true },
  { id: 'portugues', name: 'Português', description: 'Língua portuguesa e gramática', workload: 100, isActive: true }
];

// Professores para votação
const teachers = [
  { id: 'prof.ana', name: 'Ana Silva', email: 'ana.silva@escola.com', phone: '(11) 99999-1111', subjects: ['matematica', 'fisica'], isActive: true },
  { id: 'prof.carlos', name: 'Carlos Santos', email: 'carlos.santos@escola.com', phone: '(11) 99999-2222', subjects: ['matematica'], isActive: true },
  { id: 'prof.maria', name: 'Maria Oliveira', email: 'maria.oliveira@escola.com', phone: '(11) 99999-3333', subjects: ['portugues'], isActive: true }
];

// Aula exemplo em seleção de professor
const lessonWithVoting = {
  id: `lesson_${Date.now()}`,
  title: 'Álgebra Linear - Precisa de Professor',
  description: 'Curso que precisa de um professor qualificado',
  disciplinaId: 'matematica',
  disciplinaName: 'Matemática',
  turmaId: 'turma-geral',
  turmaName: 'Turma Geral',
  courseId: 'curso-geral',
  courseName: 'Curso Geral',
  date: new Date('2024-02-01').getTime(),
  endDate: new Date('2024-04-01').getTime(),
  duration: 90,
  startTime: '14:00',
  endTime: '15:30',
  location: 'Sala 201',
  requirements: 'Calculadora científica, caderno',
  hasRecurrence: true,
  repetitions: 8,
  weekDays: [1, 3, 5], // Segunda, Quarta, Sexta
  recurrenceType: 'weekly',
  status: 'em_selecao', // ← Estado que permite votação!
  createdAt: Date.now(),
  updatedAt: Date.now(),
  eligibleProfessors: ['prof.ana', 'prof.carlos'], // Professores que podem lecionar
  interests: [], // Professores interessados
  votes: {} // Votos dos usuários
};

// Exemplo de interesse de professor
const professorInterest = {
  id: `interest_${Date.now()}`,
  planningLessonId: lessonWithVoting.id,
  professorId: 'prof.ana',
  professorName: 'Ana Silva',
  status: 'interessado',
  observations: 'Tenho experiência em álgebra linear e gostaria de lecionar esta disciplina.',
  createdAt: Date.now()
};

// Exemplo de voto
const userVote = {
  id: `vote_${Date.now()}`,
  planningLessonId: lessonWithVoting.id,
  userId: 'user_admin',
  userName: 'Administrador',
  userRole: 'admin',
  professorId: 'prof.ana',
  professorName: 'Ana Silva',
  observations: 'Professora muito qualificada para esta disciplina.',
  createdAt: Date.now()
};

function setupVotingSystem() {
  // Salvar dados necessários
  localStorage.setItem('disciplines', JSON.stringify(disciplines));
  localStorage.setItem('teachers', JSON.stringify(teachers));
  
  // Configurar usuário atual
  localStorage.setItem('userId', 'user_admin');
  localStorage.setItem('userName', 'Administrador');
  
  // Salvar a aula em processo de seleção
  const existingPlannings = JSON.parse(localStorage.getItem('planning_lessons') || '[]');
  existingPlannings.push(lessonWithVoting);
  localStorage.setItem('planning_lessons', JSON.stringify(existingPlannings));
  
  // Salvar interesse do professor
  const existingInterests = JSON.parse(localStorage.getItem('planning_interests') || '[]');
  existingInterests.push(professorInterest);
  localStorage.setItem('planning_interests', JSON.stringify(existingInterests));
  
  // Salvar voto exemplo
  const existingVotes = JSON.parse(localStorage.getItem('planning_votes') || '[]');
  existingVotes.push(userVote);
  localStorage.setItem('planning_votes', JSON.stringify(existingVotes));
  
  console.log('🎉 Sistema de votação configurado!');
  console.log('📋 Para testar:');
  console.log('1. Veja a aula "Álgebra Linear - Precisa de Professor" na lista');
  console.log('2. CLIQUE na linha da aula (tem indicação "Clique para ver detalhes e votar")');
  console.log('3. Você será levado para a página de detalhes onde pode:');
  console.log('   - Ver professores interessados');
  console.log('   - Votar em professores');
  console.log('   - Ver contagem de votos');
  console.log('   - Selecionar o professor final');
  console.log('');
  console.log('⚠️ IMPORTANTE: A funcionalidade de votação está na página de DETALHES da aula!');
  
  // Recarregar para mostrar as mudanças
  window.location.reload();
}

// Executar automaticamente
setupVotingSystem();
