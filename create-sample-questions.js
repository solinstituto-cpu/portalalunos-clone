// Script para criar questões de exemplo para testar o sistema de provas
console.log('🔧 Criando questões de exemplo...');

// Simular localStorage
const localStorage = {
  data: {},
  setItem(key, value) {
    this.data[key] = value;
  },
  getItem(key) {
    return this.data[key] || null;
  }
};

// Função para gerar ID único
function uid(prefix = 'item') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Carregar dados existentes ou criar novos
let questions = [];
let disciplinas = [];

// Criar disciplinas de exemplo se não existirem
disciplinas = [
  {
    id: 'disc_mtc_001',
    name: 'Fundamentos da MTC',
    courseId: 'course_001',
    description: 'Disciplina de fundamentos básicos',
    status: 'ativo',
    createdAt: Date.now()
  },
  {
    id: 'disc_anatomia_001', 
    name: 'Anatomia e Fisiologia',
    courseId: 'course_001',
    description: 'Disciplina de anatomia básica',
    status: 'ativo',
    createdAt: Date.now()
  }
];

// Criar questões de exemplo para "Fundamentos da MTC"
const fundamentosMTCQuestions = [
  {
    id: uid('question'),
    disciplinaId: 'disc_mtc_001',
    courseId: 'course_001',
    question: 'Qual é o conceito fundamental do Yin e Yang na Medicina Tradicional Chinesa?',
    type: 'multiple',
    options: [
      'Duas forças opostas e complementares que governam todos os aspectos da vida',
      'Dois tipos diferentes de energia que não se relacionam',
      'Apenas conceitos filosóficos sem aplicação prática',
      'Métodos de diagnóstico exclusivos'
    ],
    correctAnswer: 'Duas forças opostas e complementares que governam todos os aspectos da vida',
    points: 2,
    difficulty: 'facil',
    createdAt: Date.now()
  },
  {
    id: uid('question'),
    disciplinaId: 'disc_mtc_001',
    courseId: 'course_001',
    question: 'Quantos meridianos principais existem no corpo humano segundo a MTC?',
    type: 'multiple',
    options: ['10', '12', '14', '16'],
    correctAnswer: '12',
    points: 1,
    difficulty: 'medio',
    createdAt: Date.now()
  },
  {
    id: uid('question'),
    disciplinaId: 'disc_mtc_001',
    courseId: 'course_001',
    question: 'O Qi é considerado a energia vital na MTC?',
    type: 'truefalse',
    options: ['Verdadeiro', 'Falso'],
    correctAnswer: 'Verdadeiro',
    points: 1,
    difficulty: 'facil',
    createdAt: Date.now()
  },
  {
    id: uid('question'),
    disciplinaId: 'disc_mtc_001',
    courseId: 'course_001',
    question: 'Explique os cinco elementos (Wu Xing) e suas correspondências na MTC.',
    type: 'essay',
    options: [],
    correctAnswer: 'Resposta dissertativa sobre os cinco elementos: Madeira, Fogo, Terra, Metal e Água, suas características e correspondências com órgãos, emoções, estações, etc.',
    points: 5,
    difficulty: 'dificil',
    createdAt: Date.now()
  },
  {
    id: uid('question'),
    disciplinaId: 'disc_mtc_001',
    courseId: 'course_001',
    question: 'Qual meridiano está associado ao elemento Fogo?',
    type: 'multiple',
    options: ['Fígado', 'Coração', 'Baço', 'Pulmão'],
    correctAnswer: 'Coração',
    points: 2,
    difficulty: 'medio',
    createdAt: Date.now()
  },
  {
    id: uid('question'),
    disciplinaId: 'disc_mtc_001',
    courseId: 'course_001',
    question: 'A acupuntura utiliza pontos específicos nos meridianos?',
    type: 'truefalse',
    options: ['Verdadeiro', 'Falso'],
    correctAnswer: 'Verdadeiro',
    points: 1,
    difficulty: 'facil',
    createdAt: Date.now()
  },
  {
    id: uid('question'),
    disciplinaId: 'disc_mtc_001',
    courseId: 'course_001',
    question: 'Qual é o método principal de diagnóstico na MTC?',
    type: 'multiple',
    options: [
      'Apenas exames laboratoriais',
      'Observação, palpação do pulso, análise da língua e anamnese',
      'Somente radiografias',
      'Apenas análise de sintomas'
    ],
    correctAnswer: 'Observação, palpação do pulso, análise da língua e anamnese',
    points: 3,
    difficulty: 'medio',
    createdAt: Date.now()
  },
  {
    id: uid('question'),
    disciplinaId: 'disc_mtc_001',
    courseId: 'course_001',
    question: 'O Shen representa qual aspecto na MTC?',
    type: 'multiple',
    options: ['Energia física', 'Mente/Espírito', 'Digestão', 'Circulação'],
    correctAnswer: 'Mente/Espírito',
    points: 2,
    difficulty: 'medio',
    createdAt: Date.now()
  },
  {
    id: uid('question'),
    disciplinaId: 'disc_mtc_001',
    courseId: 'course_001',
    question: 'Descreva a diferença entre Qi verdadeiro e Qi patogênico.',
    type: 'essay',
    options: [],
    correctAnswer: 'Qi verdadeiro é a energia vital saudável que mantém as funções corporais, enquanto Qi patogênico são energias nocivas que causam doenças.',
    points: 4,
    difficulty: 'dificil',
    createdAt: Date.now()
  },
  {
    id: uid('question'),
    disciplinaId: 'disc_mtc_001',
    courseId: 'course_001',
    question: 'A fitoterapia chinesa pode ser combinada com acupuntura?',
    type: 'truefalse',
    options: ['Verdadeiro', 'Falso'],
    correctAnswer: 'Verdadeiro',
    points: 1,
    difficulty: 'facil',
    createdAt: Date.now()
  },
  {
    id: uid('question'),
    disciplinaId: 'disc_mtc_001',
    courseId: 'course_001',
    question: 'Qual é o horário de maior atividade do meridiano do Fígado?',
    type: 'multiple',
    options: ['1h às 3h', '3h às 5h', '11h às 13h', '23h às 1h'],
    correctAnswer: '1h às 3h',
    points: 2,
    difficulty: 'dificil',
    createdAt: Date.now()
  },
  {
    id: uid('question'),
    disciplinaId: 'disc_mtc_001',
    courseId: 'course_001',
    question: 'O conceito de Jing se refere à essência vital?',
    type: 'truefalse',
    options: ['Verdadeiro', 'Falso'],
    correctAnswer: 'Verdadeiro',
    points: 1,
    difficulty: 'medio',
    createdAt: Date.now()
  },
  {
    id: uid('question'),
    disciplinaId: 'disc_mtc_001',
    courseId: 'course_001',
    question: 'Explique o conceito de Zang-Fu na MTC.',
    type: 'essay',
    options: [],
    correctAnswer: 'Zang-Fu refere-se ao sistema de órgãos e vísceras na MTC, onde Zang são os órgãos sólidos (coração, fígado, baço, pulmão, rim) e Fu são as vísceras ocas (intestinos, estômago, vesícula biliar, bexiga).',
    points: 5,
    difficulty: 'dificil',
    createdAt: Date.now()
  },
  {
    id: uid('question'),
    disciplinaId: 'disc_mtc_001',
    courseId: 'course_001',
    question: 'Qual elemento está associado à emoção do medo?',
    type: 'multiple',
    options: ['Madeira', 'Fogo', 'Terra', 'Água'],
    correctAnswer: 'Água',
    points: 2,
    difficulty: 'medio',
    createdAt: Date.now()
  },
  {
    id: uid('question'),
    disciplinaId: 'disc_mtc_001',
    courseId: 'course_001',
    question: 'A moxabustão utiliza a planta Artemísia?',
    type: 'truefalse',
    options: ['Verdadeiro', 'Falso'],
    correctAnswer: 'Verdadeiro',
    points: 1,
    difficulty: 'facil',
    createdAt: Date.now()
  }
];

// Criar questões para Anatomia
const anatomiaQuestions = [
  {
    id: uid('question'),
    disciplinaId: 'disc_anatomia_001',
    courseId: 'course_001',
    question: 'Quantos ossos possui o corpo humano adulto?',
    type: 'multiple',
    options: ['206', '208', '210', '204'],
    correctAnswer: '206',
    points: 1,
    difficulty: 'medio',
    createdAt: Date.now()
  },
  {
    id: uid('question'),
    disciplinaId: 'disc_anatomia_001',
    courseId: 'course_001',
    question: 'O coração possui quatro câmaras?',
    type: 'truefalse',
    options: ['Verdadeiro', 'Falso'],
    correctAnswer: 'Verdadeiro',
    points: 1,
    difficulty: 'facil',
    createdAt: Date.now()
  },
  {
    id: uid('question'),
    disciplinaId: 'disc_anatomia_001',
    courseId: 'course_001',
    question: 'Descreva as funções do sistema respiratório.',
    type: 'essay',
    options: [],
    correctAnswer: 'O sistema respiratório é responsável pela troca gasosa (oxigênio e dióxido de carbono), regulação do pH sanguíneo, vocalização e proteção contra patógenos.',
    points: 4,
    difficulty: 'medio',
    createdAt: Date.now()
  }
];

// Combinar todas as questões
questions = [...fundamentosMTCQuestions, ...anatomiaQuestions];

console.log(`✅ Criadas ${questions.length} questões de exemplo:`);
console.log(`📚 Fundamentos da MTC: ${fundamentosMTCQuestions.length} questões`);
console.log(`🫁 Anatomia e Fisiologia: ${anatomiaQuestions.length} questões`);

// Simular salvamento no localStorage (seria feito no navegador)
console.log(`
🎯 PRÓXIMOS PASSOS:
1. Copie este código para o console do navegador na página de provas
2. Execute: localStorage.setItem('questions', JSON.stringify(${JSON.stringify(questions)}))
3. Execute: localStorage.setItem('disciplinas', JSON.stringify(${JSON.stringify(disciplinas)}))
4. Recarregue a página

💡 TESTE O SISTEMA:
- Crie uma prova com 5 questões para "Fundamentos da MTC"
- Configure 2 tentativas 
- Ative "Embaralhar questões"
- Veja como o sistema seleciona questões automaticamente!
`);

// Exportar para poder ser usado
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { questions, disciplinas };
}
