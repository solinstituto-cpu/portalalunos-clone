import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStudentPreview, useCurrentStudent } from '../contexts/StudentPreviewContext';
import { 
  getDisciplinas, 
  getCourses, 
  getCurrentUser, 
  getDisciplinasByStudent, 
  getTurmaExamsByStudent,
  getStudentExamAttempts,
  saveStudentExamAnswer,
  generateExamQuestions,
  calculateExamScore,
  type TurmaExamItem,
  type StudentAnswerItem,
  type QuestionItem
} from '../lib/storage';

export default function Provas() {
    const [selectedDisciplina, setSelectedDisciplina] = useState<string | null>(null);
    const [provaAberta, setProvaAberta] = useState<string | null>(null); // Agora usa ID da prova
    const [respostas, setRespostas] = useState<number[]>([]);
    const [nota, setNota] = useState<number | null>(null);
    const [questoesSorteadas, setQuestoesSorteadas] = useState<QuestionItem[]>([]);
    const [studentDisciplinas, setStudentDisciplinas] = useState<any[]>([]);
    const [courseInfo, setCourseInfo] = useState<any>(null);
    const [turmaExams, setTurmaExams] = useState<TurmaExamItem[]>([]);
    const [currentUser, setCurrentUser] = useState<any>(null);
    const navigate = useNavigate();
    
    const { isPreviewMode } = useStudentPreview();
    const currentStudent = useCurrentStudent();

    useEffect(() => {
        loadStudentData();
    }, [isPreviewMode, currentStudent]);

    const loadStudentData = () => {
        console.log('=== DEBUG Provas ===');
        console.log('isPreviewMode:', isPreviewMode);
        console.log('currentStudent:', currentStudent);
        
        let relevantDisciplinas: any[] = [];
        let user: any = null;
        
        if (isPreviewMode && currentStudent) {
            console.log('🎯 MODO PREVIEW - Carregando provas para:', currentStudent.name);
            
            // No modo preview, usar disciplinas do curso
            const allDisciplinas = getDisciplinas();
            const allCourses = getCourses();
            const course = allCourses.find(c => c.id === currentStudent.courseId);
            setCourseInfo(course);
            
            relevantDisciplinas = allDisciplinas.filter(d => 
                d.courseId === currentStudent.courseId
            );
            
            // Simular usuário para buscar provas
            user = {
                role: 'aluno',
                turmaId: currentStudent.turmaId,
                courseId: currentStudent.courseId,
                id: currentStudent.id
            };
        } else {
            const currentUserData = getCurrentUser();
            if (currentUserData && currentUserData.role === 'aluno') {
                console.log('👨‍🎓 ALUNO REAL - Usando dados do usuário');
                
                user = currentUserData;
                setCurrentUser(currentUserData);
                
                // Usar a nova função que considera enrolledDisciplinas
                relevantDisciplinas = getDisciplinasByStudent(currentUserData);
                console.log('📚 Disciplinas encontradas:', relevantDisciplinas.length);
                
                const allCourses = getCourses();
                const course = allCourses.find(c => c.id === currentUserData.courseId);
                setCourseInfo(course);
            }
        }
        
        if (relevantDisciplinas.length === 0) {
            console.log('⚠️ Nenhuma disciplina encontrada para o aluno');
        }
        
        setStudentDisciplinas(relevantDisciplinas);
        
        // Carregar provas dinâmicas da turma
        if (user) {
            const examsByTurma = getTurmaExamsByStudent(user);
            console.log('🎯 Provas da turma encontradas:', examsByTurma.length);
            setTurmaExams(examsByTurma);
        }
    };

    // Calcular progresso geral das provas
    const calculateProvasProgress = () => {
        let totalProvas = 0;
        let provasAprovadas = 0;

        // Usar provas dinâmicas em vez das hard-coded
        turmaExams.forEach(exam => {
            totalProvas++;
            const attempts = currentUser ? getStudentExamAttempts(currentUser.id, exam.id) : [];
            if (attempts.length > 0) {
                const bestScore = Math.max(...attempts.map(a => a.score));
                if (bestScore >= 7.0) { // Média padrão de aprovação
                    provasAprovadas++;
                }
            }
        });

        const percent = totalProvas > 0 ? Math.round((provasAprovadas / totalProvas) * 100) : 0;
        return { percent, aprovadas: provasAprovadas, total: totalProvas };
    };

    // Calcular progresso por disciplina
    const calculateDisciplinaProgress = (disciplinaNome: string) => {
        const disciplina = studentDisciplinas.find(d => d.name === disciplinaNome);
        if (!disciplina) return { percent: 0, aprovadas: 0, total: 0 };

        const disciplinaExams = turmaExams.filter(exam => exam.disciplinaId === disciplina.id);
        let aprovadas = 0;

        disciplinaExams.forEach(exam => {
            const attempts = currentUser ? getStudentExamAttempts(currentUser.id, exam.id) : [];
            if (attempts.length > 0) {
                const bestScore = Math.max(...attempts.map(a => a.score));
                if (bestScore >= 7.0) {
                    aprovadas++;
                }
            }
        });

        const percent = disciplinaExams.length > 0 ? Math.round((aprovadas / disciplinaExams.length) * 100) : 0;
        return { percent, aprovadas, total: disciplinaExams.length };
    };

    const provasProgress = calculateProvasProgress();

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
            {/* Header com gradiente */}
            <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white shadow-lg">
                <div className="max-w-7xl mx-auto px-4 py-8">
                    <div className="flex justify-between items-center">
                        <div>
                            <h1 className="text-3xl font-bold mb-2">
                                Sistema de Provas Online
                            </h1>
                            <p className="text-blue-100">
                                {courseInfo?.name || 'Análise e Desenvolvimento de Sistemas'}
                            </p>
                            {isPreviewMode && currentStudent && (
                                <p className="text-blue-100">
                                    Visualizando como: {currentStudent?.name}
                                </p>
                            )}
                        </div>
                        <button
                            onClick={() => navigate('/')}
                            className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg transition-colors"
                        >
                            ← Voltar
                        </button>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 py-8">
                {/* Breadcrumb */}
                <div className="mb-6 flex items-center space-x-2 text-sm">
                    <span className="text-gray-500">Você está em:</span>
                    {!selectedDisciplina && <span className="font-medium text-blue-600">Visão Geral das Provas</span>}
                    {selectedDisciplina && (
                        <>
                            <button 
                                onClick={() => setSelectedDisciplina(null)} 
                                className="text-blue-600 hover:underline"
                            >
                                Visão Geral
                            </button>
                            <span className="text-gray-400">→</span>
                            <span className="font-medium text-blue-600">
                                {studentDisciplinas.find(d => d.id === selectedDisciplina)?.name}
                            </span>
                        </>
                    )}
                </div>

                {/* Visão Geral das Provas */}
                {!selectedDisciplina && provaAberta === null && (
                    <div className="space-y-6">
                        {/* Card de Progresso das Provas */}
                        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">
                            <div className="flex items-center justify-between mb-6">
                                <div>
                                    <h2 className="text-2xl font-bold text-gray-800">
                                        Progresso das Avaliações
                                    </h2>
                                    <p className="text-gray-600 mt-1">Acompanhe seu desempenho nas provas</p>
                                </div>
                                <div className="text-right">
                                    <div className="text-3xl font-bold text-green-600">{provasProgress.percent}%</div>
                                    <div className="text-sm text-gray-500">aprovado</div>
                                </div>
                            </div>
                            
                            {/* Barra de Progresso Principal */}
                            <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden mb-4">
                                <div
                                    className="h-full bg-gradient-to-r from-green-400 to-emerald-500 rounded-full transition-all duration-700"
                                    style={{ width: `${provasProgress.percent}%` }}
                                ></div>
                            </div>
                            
                            <div className="flex justify-between text-sm text-gray-600">
                                <span>{provasProgress.aprovadas} de {provasProgress.total} provas aprovadas</span>
                                <span>{provasProgress.total - provasProgress.aprovadas} restantes</span>
                            </div>
                        </div>

                        {/* Lista de Disciplinas */}
                        <div className="bg-white rounded-xl shadow-lg border border-gray-200">
                            <div className="p-6 border-b border-gray-200">
                                <h3 className="text-xl font-semibold text-gray-900">
                                    Disciplinas com Provas
                                </h3>
                                <p className="text-gray-600 mt-1">
                                    Clique em uma disciplina para acessar as provas
                                </p>
                            </div>

                            {studentDisciplinas.length === 0 ? (
                                <div className="p-8 text-center">
                                    <div className="text-6xl mb-4">📝</div>
                                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                                        Nenhuma disciplina encontrada
                                    </h3>
                                    <p className="text-gray-600">
                                        Provas em breve para este curso!
                                    </p>
                                </div>
                            ) : (
                                <div className="divide-y divide-gray-200">
                                    {studentDisciplinas.map((disciplina) => {
                                        const progress = calculateDisciplinaProgress(disciplina.name);
                                        const disciplinaExams = turmaExams.filter(exam => exam.disciplinaId === disciplina.id);
                                        
                                        return (
                                            <div
                                                key={disciplina.id}
                                                className="p-6 hover:bg-gray-50 transition-colors cursor-pointer"
                                                onClick={() => setSelectedDisciplina(disciplina.id)}
                                            >
                                                <div className="flex items-center justify-between mb-4">
                                                    <div>
                                                        <h4 className="text-lg font-semibold text-gray-900">
                                                            {disciplina.name}
                                                        </h4>
                                                        <p className="text-gray-600 text-sm mt-1">
                                                            {disciplinaExams.length} prova{disciplinaExams.length !== 1 ? 's' : ''} disponível{disciplinaExams.length !== 1 ? 'eis' : ''}
                                                        </p>
                                                    </div>
                                                    <div className="text-right">
                                                        <div className="text-lg font-bold text-blue-600">
                                                            {progress.percent}%
                                                        </div>
                                                        <div className="text-xs text-gray-500">
                                                            {progress.aprovadas}/{progress.total}
                                                        </div>
                                                    </div>
                                                </div>
                                                
                                                {/* Barra de progresso da disciplina */}
                                                <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                                                    <div
                                                        className="h-full bg-gradient-to-r from-blue-400 to-indigo-500 rounded-full transition-all duration-500"
                                                        style={{ width: `${progress.percent}%` }}
                                                    ></div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Lista de Provas da Disciplina Selecionada */}
                {selectedDisciplina && provaAberta === null && (
                    <div className="space-y-6">
                        {(() => {
                            const disciplina = studentDisciplinas.find(d => d.id === selectedDisciplina);
                            const disciplinaExams = turmaExams.filter(exam => exam.disciplinaId === disciplina?.id);
                            
                            return (
                                <>
                                    {/* Card de Progresso da Disciplina */}
                                    <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                                        <div className="flex items-center justify-between mb-4">
                                            <div>
                                                <h2 className="text-xl font-bold text-gray-800">
                                                    {disciplina?.name}
                                                </h2>
                                                <p className="text-gray-600 text-sm">
                                                    {disciplinaExams.length} prova{disciplinaExams.length !== 1 ? 's' : ''} nesta disciplina
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-2xl font-bold text-blue-600">
                                                    {calculateDisciplinaProgress(disciplina?.name || '').percent}%
                                                </div>
                                                <div className="text-sm text-gray-500">aprovado</div>
                                            </div>
                                        </div>
                                        
                                        <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-gradient-to-r from-blue-400 to-indigo-500 rounded-full transition-all duration-500"
                                                style={{ width: `${calculateDisciplinaProgress(disciplina?.name || '').percent}%` }}
                                            ></div>
                                        </div>
                                    </div>

                                    {/* Lista de Provas */}
                                    <div className="bg-white rounded-xl shadow-lg border border-gray-200">
                                        <div className="p-6 border-b border-gray-200">
                                            <h3 className="text-lg font-semibold text-gray-900">
                                                Provas Disponíveis
                                            </h3>
                                            <p className="text-gray-600 text-sm mt-1">
                                                Clique em uma prova para realizá-la
                                            </p>
                                        </div>

                                        <div className="divide-y divide-gray-200">
                                            {disciplinaExams.map((exam) => {
                                                const attempts = currentUser ? getStudentExamAttempts(currentUser.id, exam.id) : [];
                                                const bestScore = attempts.length > 0 ? Math.max(...attempts.map(a => a.score)) : null;
                                                const lastScore = attempts.length > 0 ? attempts[attempts.length - 1].score : null;
                                                const approved = bestScore !== null && bestScore >= 7.0;
                                                const canSecondAttempt = attempts.length === 1 && !approved;
                                                const canThirdAttempt = attempts.length === 2 && !approved;
                                                const now = Date.now();
                                                const isAvailable = now >= exam.startDate && now <= exam.endDate;

                                                return (
                                                    <div key={exam.id} className="p-6">
                                                        <div className="flex items-center justify-between mb-4">
                                                            <div>
                                                                <h4 className="text-lg font-semibold text-gray-900 mb-1">
                                                                    {exam.examTitle}
                                                                </h4>
                                                                <div className="flex items-center space-x-4 text-sm text-gray-600">
                                                                    <span>Questões: {exam.questionCount}</span>
                                                                    <span>Duração: {exam.duration} min</span>
                                                                    <span>Tentativas: {attempts.length}/2</span>
                                                                    <span>Status: {exam.status}</span>
                                                                </div>
                                                                <div className="text-sm text-gray-500 mt-1">
                                                                    {new Date(exam.startDate).toLocaleString()} - {new Date(exam.endDate).toLocaleString()}
                                                                </div>
                                                            </div>
                                                            
                                                            <div className="text-right">
                                                                {approved && (
                                                                    <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 mb-2">
                                                                        ✓ Aprovado
                                                                    </div>
                                                                )}
                                                                {bestScore !== null && (
                                                                    <div className="text-lg font-bold text-gray-900">
                                                                        Maior nota: {bestScore.toFixed(1)}
                                                                    </div>
                                                                )}
                                                                {lastScore !== null && bestScore !== lastScore && (
                                                                    <div className="text-sm text-gray-600">
                                                                        Última: {lastScore.toFixed(1)}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Histórico de tentativas */}
                                                        {attempts.length > 0 && (
                                                            <div className="mb-4">
                                                                <div className="text-sm text-gray-600 mb-2">Histórico de tentativas:</div>
                                                                <div className="flex space-x-2">
                                                                    {attempts.map((attempt, i) => (
                                                                        <div 
                                                                            key={i}
                                                                            className={`px-2 py-1 rounded text-xs font-medium ${
                                                                                attempt.score >= 7.0 
                                                                                    ? 'bg-green-100 text-green-800' 
                                                                                    : 'bg-red-100 text-red-800'
                                                                            }`}
                                                                        >
                                                                            {i + 1}ª: {attempt.score.toFixed(1)}
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* Botões de ação */}
                                                        <div className="flex space-x-3">
                                                            {/* Primeira tentativa ou nova tentativa normal */}
                                                            {(attempts.length === 0 || canSecondAttempt) && isAvailable && (
                                                                <button
                                                                    onClick={() => {
                                                                        setProvaAberta(exam.id);
                                                                        setRespostas([]);
                                                                        setNota(null);
                                                                        const questoes = generateExamQuestions(exam.disciplinaId, exam.questionCount);
                                                                        setQuestoesSorteadas(questoes);
                                                                    }}
                                                                    className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                                                                >
                                                                    {attempts.length === 0 ? 'Iniciar Prova' : '2ª Tentativa'}
                                                                </button>
                                                            )}

                                                            {/* Mensagem se não está no período */}
                                                            {!isAvailable && !approved && (
                                                                <div className="bg-yellow-100 text-yellow-800 px-4 py-2 rounded-lg font-medium">
                                                                    {now < exam.startDate ? 
                                                                        '🕐 Prova ainda não iniciada' : 
                                                                        '⏰ Prazo da prova expirado'
                                                                    }
                                                                </div>
                                                            )}

                                                            {/* Prova já aprovada */}
                                                            {approved && (
                                                                <div className="bg-green-100 text-green-800 px-4 py-2 rounded-lg font-medium">
                                                                    ✓ Prova concluída com sucesso
                                                                </div>
                                                            )}

                                                            {/* Limite de tentativas atingido */}
                                                            {canThirdAttempt && (
                                                                <div className="bg-red-100 text-red-800 px-4 py-2 rounded-lg font-medium">
                                                                    ❌ Limite de tentativas atingido
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </>
                            );
                        })()}
                    </div>
                )}

                {/* Tela de Realização da Prova */}
                {provaAberta !== null && (
                    <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">
                        {(() => {
                            const exam = turmaExams.find(e => e.id === provaAberta);
                            const disciplina = studentDisciplinas.find(d => d.id === exam?.disciplinaId);
                            const attempts = currentUser && exam ? getStudentExamAttempts(currentUser.id, exam.id) : [];

                            if (!exam) {
                                return <div>Prova não encontrada</div>;
                            }

                            return (
                                <>
                                    <div className="mb-6">
                                        <h2 className="text-2xl font-bold text-gray-900 mb-2">
                                            {exam.examTitle}
                                        </h2>
                                        <div className="flex items-center space-x-4 text-sm text-gray-600">
                                            <span>Disciplina: {disciplina?.name}</span>
                                            <span>Tentativa: {attempts.length + 1}</span>
                                            <span>Questões: {exam.questionCount}</span>
                                            <span>Duração: {exam.duration} min</span>
                                        </div>
                                    </div>

                                    {nota === null ? (
                                        <form onSubmit={(e) => {
                                            e.preventDefault();
                                            
                                            // Calcular nota usando questões dinâmicas
                                            const score = calculateExamScore(questoesSorteadas, respostas);
                                            setNota(score);
                                            
                                            // Em modo "Visualizar como Aluno" não persiste progresso
                                            if (currentUser && exam && !isPreviewMode) {
                                                const studentAnswer: StudentAnswerItem = {
                                                    id: `answer_${Date.now()}`,
                                                    turmaExamId: exam.id,
                                                    studentId: currentUser.id,
                                                    studentUserId: currentUser.id,
                                                    answers: respostas,
                                                    score: score,
                                                    completedAt: Date.now(),
                                                    attempt: attempts.length + 1
                                                };
                                                saveStudentExamAnswer(studentAnswer);
                                            }
                                            
                                            // Voltar para lista após 3 segundos
                                            setTimeout(() => {
                                                setProvaAberta(null);
                                                setNota(null);
                                                setRespostas([]);
                                                setQuestoesSorteadas([]);
                                                loadStudentData(); // Recarregar dados
                                            }, 3000);
                                        }}>
                                            <div className="space-y-6 mb-8">
                                                {questoesSorteadas.map((questao, index) => (
                                                    <div key={index} className="border border-gray-200 rounded-lg p-6">
                                                        <div className="font-semibold text-lg text-gray-900 mb-4">
                                                            {index + 1}. {questao.question}
                                                        </div>
                                                        
                                                        <div className="space-y-3">
                                                            {questao.options && questao.options.map((opcao: string, opcaoIndex: number) => (
                                                                <label 
                                                                    key={opcaoIndex}
                                                                    className={`flex items-center p-3 rounded-lg border cursor-pointer transition-colors ${
                                                                        respostas[index] === opcaoIndex
                                                                            ? 'bg-blue-50 border-blue-300 text-blue-900'
                                                                            : 'border-gray-200 hover:bg-gray-50'
                                                                    }`}
                                                                >
                                                                    <input
                                                                        type="radio"
                                                                        name={`questao-${index}`}
                                                                        value={opcaoIndex}
                                                                        checked={respostas[index] === opcaoIndex}
                                                                        onChange={() => {
                                                                            const novasRespostas = [...respostas];
                                                                            novasRespostas[index] = opcaoIndex;
                                                                            setRespostas(novasRespostas);
                                                                        }}
                                                                        className="mr-3 text-blue-600"
                                                                    />
                                                                    <span className="font-medium text-gray-700">
                                                                        {String.fromCharCode(65 + opcaoIndex)}) {opcao}
                                                                    </span>
                                                                </label>
                                                            ))}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>

                                            <div className="flex space-x-4">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setProvaAberta(null);
                                                        setRespostas([]);
                                                        setQuestoesSorteadas([]);
                                                    }}
                                                    className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                                                >
                                                    Cancelar
                                                </button>
                                                <button
                                                    type="submit"
                                                    disabled={respostas.length < questoesSorteadas.length}
                                                    className="bg-green-500 hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-medium transition-colors flex-1"
                                                >
                                                    Finalizar Prova
                                                </button>
                                            </div>
                                        </form>
                                    ) : (
                                        <div className="text-center py-8">
                                            <div className="text-6xl mb-4">
                                                {nota >= 7.0 ? '🎉' : '😔'}
                                            </div>
                                            <div className="text-3xl font-bold mb-2">
                                                Sua nota: {nota.toFixed(1)}
                                            </div>
                                            <div className={`text-lg font-medium mb-4 ${
                                                nota >= 7.0 ? 'text-green-600' : 'text-red-600'
                                            }`}>
                                                {nota >= 7.0 ? '✅ Aprovado!' : '❌ Reprovado'}
                                            </div>
                                            <div className="text-gray-600">
                                                Redirecionando em 3 segundos...
                                            </div>
                                        </div>
                                    )}
                                </>
                            );
                        })()}
                    </div>
                )}
            </div>
        </div>
    );
}