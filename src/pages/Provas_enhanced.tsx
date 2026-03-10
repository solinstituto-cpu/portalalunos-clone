import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStudentPreview, useCurrentStudent } from '../contexts/StudentPreviewContext';

// Mock de dados de provas - Melhorado para incluir dados do ADS
const DATA = [
	{
		curso: 'Análise e Desenvolvimento de Sistemas',
		disciplinas: [
			{
				nome: 'Programação I',
				provas: [
					{ titulo: 'Prova 1 - Fundamentos', status: 'disponivel', nota: null },
					{ titulo: 'Prova 2 - POO', status: 'disponivel', nota: null },
					{ titulo: 'Prova Final', status: 'disponivel', nota: null },
				],
			},
			{
				nome: 'Banco de Dados',
				provas: [
					{ titulo: 'Prova 1 - Modelagem', status: 'disponivel', nota: null },
					{ titulo: 'Prova Final', status: 'disponivel', nota: null },
				],
			},
		],
	},
	{
		curso: 'Engenharia',
		disciplinas: [
			{
				nome: 'Cálculo I',
				provas: [
					{ titulo: 'Prova 1', status: 'disponivel', nota: null },
					{ titulo: 'Prova Final', status: 'realizada', nota: 8.5 },
				],
			},
		],
	},
	{
		curso: 'Direito',
		disciplinas: [
			{
				nome: 'Introdução ao Direito',
				provas: [
					{ titulo: 'Prova Única', status: 'disponivel', nota: null },
				],
			},
		],
	},
];

type Status = 'disponivel' | 'pendente' | 'realizada';

const statusLabel: Record<Status, { text: string; color: string }> = {
	disponivel: { text: 'Disponível', color: 'bg-blue-100 text-blue-700' },
	pendente: { text: 'Pendente', color: 'bg-yellow-100 text-yellow-700' },
	realizada: { text: 'Realizada', color: 'bg-green-100 text-green-700' },
};

// Banco de questões por curso > disciplina > prova - Expandido para ADS
const BANCO_QUESTOES: Record<string, { pergunta: string; opcoes: string[]; correta: number }[]> = {
  // === ADS - Programação I ===
  'Análise e Desenvolvimento de Sistemas|Programação I|Prova 1 - Fundamentos': [
    { pergunta: 'O que é uma variável em programação?', opcoes: ['Um valor constante', 'Um espaço na memória para armazenar dados', 'Um tipo de função', 'Um comando de repetição'], correta: 1 },
    { pergunta: 'Qual é o resultado de 5 + 3 * 2 em Python?', opcoes: ['16', '11', '13', '10'], correta: 1 },
    { pergunta: 'O que significa "debugging"?', opcoes: ['Criar bugs', 'Encontrar e corrigir erros', 'Executar código', 'Comentar código'], correta: 1 },
    { pergunta: 'Qual estrutura de dados organiza elementos em LIFO?', opcoes: ['Fila', 'Pilha', 'Array', 'Lista'], correta: 1 },
    { pergunta: 'O que é um algoritmo?', opcoes: ['Um programa', 'Uma linguagem', 'Uma sequência de passos para resolver problemas', 'Um tipo de variável'], correta: 2 },
  ],
  'Análise e Desenvolvimento de Sistemas|Programação I|Prova 2 - POO': [
    { pergunta: 'O que é encapsulamento em POO?', opcoes: ['Herdar características', 'Esconder detalhes internos', 'Criar objetos', 'Polimorfismo'], correta: 1 },
    { pergunta: 'Uma classe é:', opcoes: ['Um objeto específico', 'Um molde para criar objetos', 'Uma função', 'Uma variável'], correta: 1 },
    { pergunta: 'O que é herança?', opcoes: ['Criar objetos', 'Receber características de outra classe', 'Esconder dados', 'Destruir objetos'], correta: 1 },
    { pergunta: 'Qual palavra-chave cria um objeto em Python?', opcoes: ['new', 'create', 'object', 'Não precisa de palavra-chave especial'], correta: 3 },
    { pergunta: 'O que é polimorfismo?', opcoes: ['Ter muitas formas', 'Ter uma forma', 'Esconder dados', 'Criar classes'], correta: 0 },
  ],
  'Análise e Desenvolvimento de Sistemas|Programação I|Prova Final': [
    { pergunta: 'Qual a complexidade do algoritmo de busca binária?', opcoes: ['O(n)', 'O(log n)', 'O(n²)', 'O(1)'], correta: 1 },
    { pergunta: 'O que é recursão?', opcoes: ['Função que chama a si mesma', 'Função que retorna valor', 'Função sem parâmetros', 'Função principal'], correta: 0 },
    { pergunta: 'MVC significa:', opcoes: ['Model View Controller', 'Multiple View Control', 'Main Visual Component', 'Modern Version Control'], correta: 0 },
    { pergunta: 'O que é uma API?', opcoes: ['Uma linguagem', 'Interface de Programação de Aplicação', 'Um banco de dados', 'Um framework'], correta: 1 },
    { pergunta: 'Git é usado para:', opcoes: ['Executar código', 'Controle de versão', 'Banco de dados', 'Interface gráfica'], correta: 1 },
  ],
  
  // === ADS - Banco de Dados ===
  'Análise e Desenvolvimento de Sistemas|Banco de Dados|Prova 1 - Modelagem': [
    { pergunta: 'O que é uma chave primária?', opcoes: ['Campo que pode ser nulo', 'Campo que identifica unicamente um registro', 'Campo opcional', 'Campo de texto'], correta: 1 },
    { pergunta: 'DER significa:', opcoes: ['Diagrama Entidade Relacionamento', 'Dados Estruturados Relacionais', 'Database Entity Relation', 'Documento Estrutural Relacional'], correta: 0 },
    { pergunta: 'Qual comando SQL insere dados?', opcoes: ['SELECT', 'INSERT', 'UPDATE', 'DELETE'], correta: 1 },
    { pergunta: 'O que é normalização?', opcoes: ['Processo para reduzir redundância', 'Processo para aumentar dados', 'Backup de dados', 'Validação de dados'], correta: 0 },
    { pergunta: 'Cardinalidade 1:N significa:', opcoes: ['Um para nenhum', 'Um para muitos', 'Nenhum para um', 'Muitos para muitos'], correta: 1 },
  ],
  'Análise e Desenvolvimento de Sistemas|Banco de Dados|Prova Final': [
    { pergunta: 'ACID em bancos de dados representa:', opcoes: ['Atomicidade, Consistência, Isolamento, Durabilidade', 'Access, Control, Index, Data', 'Application, Connection, Interface, Database', 'Advanced, Concurrent, Integrated, Dynamic'], correta: 0 },
    { pergunta: 'O que é um JOIN?', opcoes: ['Comando para deletar', 'Comando para unir tabelas', 'Comando para criar tabela', 'Comando para atualizar'], correta: 1 },
    { pergunta: 'NoSQL é adequado para:', opcoes: ['Dados estruturados apenas', 'Dados não estruturados e semi-estruturados', 'Apenas texto', 'Apenas números'], correta: 1 },
    { pergunta: 'O que é um índice?', opcoes: ['Estrutura para acelerar consultas', 'Backup de tabela', 'Tipo de dado', 'Comando SQL'], correta: 0 },
    { pergunta: 'MongoDB é um banco:', opcoes: ['Relacional', 'Orientado a documentos', 'Em memória', 'Apenas para texto'], correta: 1 },
  ],
  
  // === Questões existentes (Engenharia) ===
  'Engenharia|Cálculo I|Prova 1': [
    { pergunta: 'Qual o limite de x→0 para f(x) = x²?', opcoes: ['0', '1', '2', 'Infinito'], correta: 0 },
    { pergunta: 'A derivada de x³ é:', opcoes: ['3x²', 'x²', '3x', 'x³'], correta: 0 },
    { pergunta: 'O valor de π é aproximadamente:', opcoes: ['2,14', '3,14', '4,13', '3,41'], correta: 1 },
    { pergunta: 'Qual a integral de 2x dx?', opcoes: ['x² + C', '2x + C', 'x + C', 'x²/2 + C'], correta: 0 },
    { pergunta: 'O que é uma função contínua?', opcoes: ['Sem buracos', 'Sem limites', 'Sem derivada', 'Sem integral'], correta: 0 },
  ],
  'Engenharia|Cálculo I|Prova Final': [
    { pergunta: 'O seno de 90° é:', opcoes: ['0', '1', '-1', '0,5'], correta: 1 },
    { pergunta: 'A derivada de sen(x) é:', opcoes: ['cos(x)', '-cos(x)', 'sen(x)', '-sen(x)'], correta: 0 },
    { pergunta: 'A integral de 1/x dx é:', opcoes: ['ln|x| + C', 'x + C', '1/x + C', 'x² + C'], correta: 0 },
    { pergunta: 'O cosseno de 0° é:', opcoes: ['0', '1', '-1', '0,5'], correta: 1 },
    { pergunta: 'A regra da cadeia é usada para:', opcoes: ['Somar funções', 'Multiplicar funções', 'Derivar funções compostas', 'Integrar funções'], correta: 2 },
  ],
  
  // === Questões existentes (Direito) ===
  'Direito|Introdução ao Direito|Prova Única': [
    { pergunta: 'O que é Direito?', opcoes: ['Conjunto de normas', 'Conjunto de deveres', 'Conjunto de punições', 'Conjunto de benefícios'], correta: 0 },
    { pergunta: 'A Constituição é a lei:', opcoes: ['Ordinária', 'Suprema', 'Complementar', 'Delegada'], correta: 1 },
    { pergunta: 'Direito Público se refere a:', opcoes: ['Relações entre particulares', 'Relações com o Estado', 'Direitos autorais', 'Direitos trabalhistas'], correta: 1 },
    { pergunta: 'O que é jurisprudência?', opcoes: ['Lei escrita', 'Decisões judiciais', 'Doutrina', 'Costume'], correta: 1 },
    { pergunta: 'A hierarquia das leis coloca no topo:', opcoes: ['Lei ordinária', 'Decreto', 'Constituição', 'Medida provisória'], correta: 2 },
  ],
};

function sortearQuestoes(curso: string, disciplina: string, prova: string, jaUsadas: number[] = [], n = 2) {
  const todas = BANCO_QUESTOES[`${curso}|${disciplina}|${prova}`] || [];
  const indices = todas.map((_, i) => i).filter(i => !jaUsadas.includes(i));
  const sorteadas: number[] = [];
  while (sorteadas.length < Math.min(n, indices.length)) {
    const idx = indices[Math.floor(Math.random() * indices.length)];
    if (!sorteadas.includes(idx)) sorteadas.push(idx);
  }
  return sorteadas.map(i => ({ ...todas[i], _idx: i }));
}

type Prova = { titulo: string; status: Status; nota: number | null };

export default function Provas() {
	const [curso, setCurso] = useState<string | null>(null);
	const [disciplina, setDisciplina] = useState<string | null>(null);
	const [provaAberta, setProvaAberta] = useState<number | null>(null);
	const [respostas, setRespostas] = useState<number[]>([]);
	const [nota, setNota] = useState<number | null>(null);
	const [tentativa, setTentativa] = useState(0);
	const [questoesSorteadas, setQuestoesSorteadas] = useState<any[]>([]);
	// const [recStatus, setRecStatus] = useState<'none' | 'solicitada' | 'disponivel'>('none'); // Reservado para futura funcionalidade
	const navigate = useNavigate();
	
	// Verificar se está em modo de impersonação
	const { isPreviewMode } = useStudentPreview();
	const currentStudent = useCurrentStudent();

	// Filtrar dados baseado no modo
	let cursos: string[], cursoObj: any, disciplinas: any[], disciplinaObj: any, provas: Prova[];
	// let studentId = isPreviewMode && currentStudent ? currentStudent.id : undefined; // Reservado para futura funcionalidade
	
	if (isPreviewMode && currentStudent) {
		// MODO PREVIEW: Filtrar pelo curso do aluno (ADS)
		const filteredData = DATA.filter(d => d.curso === 'Análise e Desenvolvimento de Sistemas');
		
		cursos = filteredData.map(c => c.curso);
		if (!curso && filteredData.length > 0) setCurso(filteredData[0].curso);
		
		cursoObj = filteredData.find(c => c.curso === curso);
		disciplinas = cursoObj ? cursoObj.disciplinas : [];
		disciplinaObj = disciplinas.find(d => d.nome === disciplina);
		provas = disciplinaObj ? disciplinaObj.provas : [];
	} else {
		// MODO NORMAL: Todos os cursos
		cursos = DATA.map(c => c.curso);
		cursoObj = DATA.find(c => c.curso === curso);
		disciplinas = cursoObj ? cursoObj.disciplinas : [];
		disciplinaObj = disciplinas.find(d => d.nome === disciplina);
		provas = disciplinaObj ? disciplinaObj.provas : [];
	}

	function getProvaKey() {
		return `provas_${curso}_${disciplina}_${provas[provaAberta!].titulo}`;
	}

	function getProvaInfo() {
		return JSON.parse(localStorage.getItem(getProvaKey()) || '{"tentativas":0,"notas":[],"usadas":[]}');
	}

	function setProvaInfo(info: any) {
		localStorage.setItem(getProvaKey(), JSON.stringify(info));
	}

	function getMaiorNotaDisciplina() {
		if (!curso || !disciplina) return null;
		let notas: number[] = [];
		disciplinaObj.provas.forEach((prova: any) => {
			const key = `provas_${curso}_${disciplina}_${prova.titulo}`;
			const info = JSON.parse(localStorage.getItem(key) || '{"tentativas":0,"notas":[],"usadas":[]}');
			if (info.notas && info.notas.length) notas = notas.concat(info.notas);
		});
		return notas.length ? Math.max(...notas) : null;
	}

	const isPreviewHeader = isPreviewMode && currentStudent;

	return (
		<div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50">
			{/* Header com design melhorado */}
			<div className="bg-gradient-to-r from-purple-500 to-pink-600 text-white shadow-xl">
				<div className="max-w-7xl mx-auto px-4 py-6">
					<div className="flex items-center justify-between">
						<div>
							<h1 className="text-3xl font-bold mb-2">
								{isPreviewHeader ? '👁️ Portal do Aluno' : '🎯 Provas Online'}
							</h1>
							{isPreviewHeader && (
								<div className="text-purple-200 text-sm">
									Visualizando como: <span className="font-semibold text-white">{currentStudent.name}</span> • 
									Curso: <span className="font-semibold text-white">ADS 2024.1</span>
								</div>
							)}
						</div>
						<button
							onClick={() => navigate(-1)}
							className="bg-white/20 hover:bg-white/30 backdrop-blur-sm px-4 py-2 rounded-lg font-semibold transition-all duration-200 flex items-center gap-2"
						>
							← Voltar
						</button>
					</div>
				</div>
			</div>

			<div className="max-w-7xl mx-auto px-4 py-8">
				{/* Breadcrumb melhorado */}
				<div className="mb-6 flex items-center space-x-2 text-sm">
					<span className="text-gray-500">Você está em:</span>
					{!curso && <span className="font-medium text-purple-600">Selecionar Curso</span>}
					{curso && !disciplina && (
						<>
							<button onClick={() => setCurso(null)} className="text-purple-600 hover:underline">{curso}</button>
							<span className="text-gray-400">→</span>
							<span className="font-medium text-purple-600">Selecionar Disciplina</span>
						</>
					)}
					{curso && disciplina && provaAberta === null && (
						<>
							<button onClick={() => setCurso(null)} className="text-purple-600 hover:underline">{curso}</button>
							<span className="text-gray-400">→</span>
							<button onClick={() => setDisciplina(null)} className="text-purple-600 hover:underline">{disciplina}</button>
							<span className="text-gray-400">→</span>
							<span className="font-medium text-purple-600">Provas</span>
						</>
					)}
					{provaAberta !== null && (
						<>
							<button onClick={() => setCurso(null)} className="text-purple-600 hover:underline">{curso}</button>
							<span className="text-gray-400">→</span>
							<button onClick={() => setDisciplina(null)} className="text-purple-600 hover:underline">{disciplina}</button>
							<span className="text-gray-400">→</span>
							<button onClick={() => setProvaAberta(null)} className="text-purple-600 hover:underline">Provas</button>
							<span className="text-gray-400">→</span>
							<span className="font-medium text-purple-600">{provas[provaAberta]?.titulo}</span>
						</>
					)}
				</div>

				{/* Seleção de curso - Design aprimorado */}
				{!curso && (
					<div className="space-y-4">
						<h2 className="text-2xl font-bold text-gray-800 mb-6">Selecione seu Curso</h2>
						<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
							{cursos.map((c) => (
								<div
									key={c}
									onClick={() => setCurso(c)}
									className="bg-white rounded-xl shadow-lg hover:shadow-xl border-2 border-transparent hover:border-purple-200 p-6 cursor-pointer transition-all duration-300 transform hover:scale-105"
								>
									<div className="flex items-center space-x-4">
										<div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-pink-500 rounded-lg flex items-center justify-center text-white text-xl font-bold">
											🎯
										</div>
										<div>
											<h3 className="font-bold text-lg text-gray-800">{c}</h3>
											<p className="text-gray-600 text-sm">Clique para acessar provas</p>
										</div>
									</div>
								</div>
							))}
						</div>
					</div>
				)}

				{/* Lista de disciplinas com design melhorado */}
				{!disciplina && curso && (
					<div className="space-y-6">
						<h2 className="text-2xl font-bold text-gray-800">Disciplinas - {curso}</h2>
						<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
							{disciplinas.map((d: any) => (
								<div
									key={d.nome}
									className="bg-white rounded-xl shadow-lg hover:shadow-xl border border-gray-200 p-6 cursor-pointer transition-all duration-300 transform hover:scale-102"
									onClick={() => setDisciplina(d.nome)}
								>
									<div className="flex justify-between items-start mb-4">
										<h3 className="font-bold text-xl text-gray-800">{d.nome}</h3>
										<span className="px-3 py-1 rounded-full text-sm font-semibold bg-purple-100 text-purple-800">
											{d.provas.length} prova(s)
										</span>
									</div>
									<div className="space-y-2">
										{d.provas.map((p: any, i: number) => (
											<div key={i} className="flex justify-between items-center text-sm">
												<span className="text-gray-600">{p.titulo}</span>
												<span className={`px-2 py-1 rounded text-xs font-semibold ${statusLabel[p.status as Status].color}`}>
													{statusLabel[p.status as Status].text}
												</span>
											</div>
										))}
									</div>
								</div>
							))}
						</div>
						{disciplinas.length === 0 && (
							<div className="text-center py-12">
								<div className="text-6xl mb-4">🎯</div>
								<h3 className="text-xl font-semibold text-gray-600 mb-2">Nenhuma disciplina encontrada</h3>
								<p className="text-gray-500">Provas em breve para este curso!</p>
							</div>
						)}
					</div>
				)}

				{/* Provas da disciplina */}
				{disciplina && provaAberta === null && (
					<div className="space-y-6">
						<div className="flex items-center justify-between">
							<h2 className="text-2xl font-bold text-gray-800">Provas - {disciplina}</h2>
							{getMaiorNotaDisciplina() !== null && (
								<div className="text-lg font-semibold text-green-600">
									Maior Nota: {getMaiorNotaDisciplina()}
								</div>
							)}
						</div>
						
						<div className="grid grid-cols-1 gap-6">
							{provas.map((prova, i) => {
								const key = `provas_${curso}_${disciplina}_${prova.titulo}`;
								const info = JSON.parse(localStorage.getItem(key) || '{"tentativas":0,"notas":[],"usadas":[]}');
								const notas: number[] = info.notas || [];
								const maior = notas.length ? Math.max(...notas) : null;
								const ultima = notas.length ? notas[notas.length - 1] : null;
								const status = prova.status as Status;
								const podeIniciar = !!curso && !!disciplina && status !== 'realizada';

								return (
									<div key={prova.titulo} className="bg-white rounded-xl shadow-lg border-2 border-gray-200 p-6 transition-all duration-300 hover:shadow-xl">
										<div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
											<div className="flex-1">
												<div className="flex items-center gap-3 mb-2">
													<h3 className="font-bold text-xl text-gray-800">{prova.titulo}</h3>
													<span className={`px-3 py-1 rounded-full text-sm font-semibold ${statusLabel[status].color}`}>
														{statusLabel[status].text}
													</span>
												</div>
												<div className="flex flex-wrap gap-4 text-sm text-gray-600">
													{maior !== null && (
														<span className="font-semibold text-green-600">Maior Nota: {maior}</span>
													)}
													{notas.length > 1 && ultima !== null && (
														<span className="font-semibold text-blue-600">Última: {ultima}</span>
													)}
													{info.tentativas > 0 && (
														<span className="text-gray-500">Tentativas: {info.tentativas}/2</span>
													)}
												</div>
											</div>
											<div className="flex-shrink-0">
												{status === 'realizada' ? (
													<button className="bg-gray-300 text-gray-600 px-6 py-3 rounded-lg font-semibold cursor-default" disabled>
														Finalizada
													</button>
												) : status === 'pendente' ? (
													<button className="bg-yellow-400 text-white px-6 py-3 rounded-lg font-semibold cursor-not-allowed" disabled>
														Pendente
													</button>
												) : (
													<button
														className={`px-6 py-3 rounded-lg font-semibold transition-all duration-200 ${
															podeIniciar 
																? 'bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white transform hover:scale-105' 
																: 'bg-gray-300 text-gray-600 cursor-not-allowed'
														}`}
														disabled={!podeIniciar}
														onClick={() => {
															if (!curso || !disciplina) return;
															setProvaAberta(i);
															setRespostas([]);
															setNota(null);
															setTentativa(info.tentativas || 0);
															setQuestoesSorteadas(sortearQuestoes(curso, disciplina, prova.titulo, info.usadas || [], 2));
														}}
													>
														{info.tentativas === 0 ? '🚀 Iniciar Prova' : '🔄 Refazer Prova'}
													</button>
												)}
											</div>
										</div>
									</div>
								);
							})}
						</div>
						
						{provas.length === 0 && (
							<div className="text-center py-12">
								<div className="text-6xl mb-4">📝</div>
								<h3 className="text-xl font-semibold text-gray-600 mb-2">Nenhuma prova encontrada</h3>
								<p className="text-gray-500">Provas em breve para esta disciplina!</p>
							</div>
						)}
					</div>
				)}

				{/* Tela de realização da prova */}
				{disciplina && provaAberta !== null && (
					<div className="max-w-4xl mx-auto">
						<div className="bg-white rounded-xl shadow-xl border-2 border-purple-200 p-8">
							<div className="text-center mb-8">
								<h3 className="text-3xl font-bold text-gray-800 mb-2">{provas[provaAberta].titulo}</h3>
								<p className="text-purple-600 font-semibold">Tentativa {tentativa + 1}/2 • Disciplina: {disciplina}</p>
							</div>
							
							{nota === null ? (
								<form onSubmit={e => {
									e.preventDefault();
									// Corrige e salva tentativa
									const questoes = questoesSorteadas;
									let acertos = 0;
									questoes.forEach((q, idx) => {
										if (respostas[idx] === q.correta) acertos++;
									});
									const notaFinal = questoes.length ? Math.round((acertos / questoes.length) * 10 * 100) / 100 : 0;
									setNota(notaFinal);
									// Atualiza info da prova
									const info = getProvaInfo();
									info.tentativas = (info.tentativas || 0) + 1;
									info.notas = [...(info.notas || []), notaFinal];
									info.usadas = [...(info.usadas || []), ...questoes.map(q => q._idx)];
									setProvaInfo(info);
									setTimeout(() => {
										setProvaAberta(null);
										setNota(null);
										window.location.reload();
									}, 3000);
								}}>
									<div className="space-y-8 mb-8">
										{questoesSorteadas.map((q, idx) => (
											<div key={idx} className="bg-gray-50 rounded-lg p-6">
												<div className="font-bold text-lg mb-4 text-gray-800">
													<span className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm mr-3">
														{idx + 1}
													</span>
													{q.pergunta}
												</div>
												<div className="space-y-3">
													{(q.opcoes as string[]).map((op: string, j: number) => (
														<label 
															key={j} 
															className={`flex items-center p-4 rounded-lg border-2 cursor-pointer transition-all duration-200 ${
																respostas[idx] === j 
																	? 'border-purple-400 bg-purple-50 text-purple-800' 
																	: 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
															}`}
														> 
															<input
																type="radio"
																name={`q${idx}`}
																value={j}
																checked={respostas[idx] === j}
																onChange={() => {
																	const r = [...respostas];
																	r[idx] = j;
																	setRespostas(r);
																}}
																className="mr-4 w-4 h-4 text-purple-600"
															/>
															<span className="font-medium">{op}</span>
														</label>
													))}
												</div>
											</div>
										))}
									</div>
									<button className="w-full bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white px-8 py-4 rounded-lg font-bold text-lg transition-all duration-200 transform hover:scale-105 shadow-lg">
										✅ Enviar Prova
									</button>
								</form>
							) : (
								<div className="text-center py-12">
									<div className="text-6xl mb-4">🎉</div>
									<div className="text-4xl font-bold mb-4 text-gray-800">Sua nota: {nota}</div>
									<div className="text-lg text-gray-600 mb-4">Prova enviada com sucesso!</div>
									<div className="text-sm text-gray-500">Redirecionando em instantes...</div>
								</div>
							)}
						</div>
					</div>
				)}
			</div>
		</div>
	);
}
