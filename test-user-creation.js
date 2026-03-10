// Script para testar criação de novos usuários no sistema
console.log('=== TESTE DE CRIAÇÃO DE USUÁRIOS ===');

// Simular import da função (você faria: import { createNewUser } from '../lib/storage')
// const { createNewUser } = require('./src/lib/storage');

// Exemplo 1: Criar um novo aluno com disciplinas
function exemploAlunoComDisciplinas() {
  console.log('\n🧪 Exemplo 1: Criando aluno com disciplinas...');
  
  try {
    // Primeiro, buscar disciplinas disponíveis
    const disciplinas = JSON.parse(localStorage.getItem('school_disciplinas') || '[]');
    const disciplinaIds = disciplinas.slice(0, 3).map(d => d.id); // Primeiras 3 disciplinas
    
    const novoAluno = {
      username: 'aluno.teste',
      email: 'teste.aluno@escola.com',
      password: 'senha123',
      name: 'Aluno de Teste',
      role: 'aluno',
      department: 'ADS 2024.2',
      courseId: 'course_ads_fixed_id',
      turmaId: 'turma_a_fixed_id',
      enrolledDisciplinas: disciplinaIds
    };
    
    // Esta função criaria o usuário (descomente quando a função estiver disponível)
    // const usuario = createNewUser(novoAluno, 'admin');
    // console.log('✅ Aluno criado:', usuario.username);
    
    console.log('📝 Dados que seriam criados:', novoAluno);
    console.log('🎯 O aluno poderia fazer login imediatamente com:', {
      username: novoAluno.username,
      password: novoAluno.password
    });
    
  } catch (error) {
    console.error('❌ Erro:', error);
  }
}

// Exemplo 2: Criar um professor
function exemploProfessor() {
  console.log('\n🧪 Exemplo 2: Criando professor...');
  
  const novoProfessor = {
    username: 'prof.teste',
    email: 'teste.professor@escola.com',
    password: 'prof123',
    name: 'Professor de Teste',
    role: 'professor',
    department: 'Tecnologia'
  };
  
  console.log('📝 Dados que seriam criados:', novoProfessor);
  console.log('🎯 O professor poderia fazer login imediatamente');
}

// Exemplo 3: Criar funcionário administrativo
function exemploFuncionario() {
  console.log('\n🧪 Exemplo 3: Criando funcionário...');
  
  const novoFuncionario = {
    username: 'func.teste',
    email: 'teste.funcionario@escola.com',
    password: 'func123',
    name: 'Funcionário de Teste',
    role: 'funcionario',
    department: 'Administração'
  };
  
  console.log('📝 Dados que seriam criados:', novoFuncionario);
}

// Executar exemplos
exemploAlunoComDisciplinas();
exemploProfessor();
exemploFuncionario();

console.log('\n=== VANTAGENS DO NOVO SISTEMA ===');
console.log('✅ Usuário pode fazer login imediatamente após criação');
console.log('✅ Alunos têm courseId/turmaId diretamente no usuário');
console.log('✅ Disciplinas são salvas no campo enrolledDisciplinas');
console.log('✅ Permissões são atribuídas automaticamente');
console.log('✅ Dados são consistentes entre tabelas');

console.log('\n=== COMO USAR NO SISTEMA ===');
console.log('1. No painel administrativo, criar formulário de novo usuário');
console.log('2. Para alunos, permitir seleção de curso, turma e disciplinas');
console.log('3. Chamar createNewUser() com os dados');
console.log('4. Usuário já pode fazer login imediatamente');
console.log('5. Sistema funciona tanto com dados do usuário quanto StudentItem');

console.log('\n=== FIM DOS TESTES ===');
