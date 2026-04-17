import { useEffect, useState, useCallback } from 'react';
import { getCurrentUser } from '../lib/storage';
import { useStudentPreview, useCurrentStudent } from '../contexts/StudentPreviewContext';
import { getDisciplinas, getStudents, getPortalStudentEnrollments, getTurmas, type DisciplinaItem } from '../lib/supabaseService';
import { useTheme } from '../contexts/ThemeContext';
import {
  getAvailableExercisesForStudent,
  getExerciseWithQuestions,
  startExerciseAttempt,
  submitExerciseAttempt,
  checkAndGrantBonus,
  getCompletedAttempts,
  getAllInProgressAttempts,
  calculateTimeRemaining,
  type ExerciseWithAttempts,
  type ExerciseQuestion,
  type ExerciseSubmission
} from '../features/exercicios';
import {
  AcademicCapIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  PlayIcon,
  GiftIcon,
  ArrowLeftIcon,
  EyeIcon,
  ChevronRightIcon,
  ChevronLeftIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';

function isStudentRole(role: string): boolean {
  return ['aluno', 'student', 'Student'].includes(role);
}

interface ExerciseDisplay extends ExerciseWithAttempts {
  submissions?: ExerciseSubmission[];
}

export default function StudentExercicios() {
  const { isPreviewMode } = useStudentPreview();
  const currentStudent = useCurrentStudent();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [exercises, setExercises] = useState<ExerciseDisplay[]>([]);
  const [disciplinas, setDisciplinas] = useState<DisciplinaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'todos' | 'pendentes' | 'concluidos'>('todos');
  const [filterDisciplina, setFilterDisciplina] = useState('');

  // Estado do exercício em andamento
  const [activeExercise, setActiveExercise] = useState<{
    exercise: ExerciseDisplay;
    questions: ExerciseQuestion[];
    answers: Map<string, string | number>;
    submission?: ExerciseSubmission;
    timeRemaining?: number;
    submitting: boolean;
  } | null>(null);

  // Resultado
  const [result, setResult] = useState<{
    exercise: ExerciseDisplay;
    submission: ExerciseSubmission;
    bonusGranted?: number;
    questions: ExerciseQuestion[];
  } | null>(null);

  // Visualização de tentativas anteriores
  const [viewingAttempts, setViewingAttempts] = useState<{
    exercise: ExerciseDisplay;
    attempts: ExerciseSubmission[];
    questions: ExerciseQuestion[];
    selectedAttempt: ExerciseSubmission | null;
  } | null>(null);

  // Tentativas em andamento (para mostrar indicador no card)
  const [inProgressAttempts, setInProgressAttempts] = useState<Record<string, ExerciseSubmission>>({});

  // Timer
  useEffect(() => {
    if (!activeExercise?.timeRemaining || activeExercise.timeRemaining <= 0) return;
    
    const timer = setInterval(() => {
      setActiveExercise(prev => {
        if (!prev || !prev.timeRemaining) return prev;
        const newTime = prev.timeRemaining - 1;
        if (newTime <= 0) {
          // Tempo esgotado - submeter automaticamente
          handleSubmit();
          return null;
        }
        return { ...prev, timeRemaining: newTime };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeExercise?.timeRemaining]);

  const loadData = useCallback(async () => {
    const user = getCurrentUser();
    const isStudent = user && isStudentRole(user.role);
    const isPreviewWithStudent = isPreviewMode && currentStudent;
    
    if (!isStudent && !isPreviewWithStudent) {
      setLoading(false);
      return;
    }

    const userId = isPreviewWithStudent ? currentStudent.id : user?.id;
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      let studentId: string | undefined;
      if (isPreviewWithStudent) {
        studentId = currentStudent.id;
      } else if (user) {
        const studentsData = await getStudents();
        const student = studentsData.find(s => s.user_id === user.id);
        studentId = student?.id;
      }

      if (!studentId) {
        setLoading(false);
        return;
      }

      const [disciplinasData, inProgressData, enrollments, turmasData] = await Promise.all([
        getDisciplinas(),
        getAllInProgressAttempts(studentId!),
        getPortalStudentEnrollments(userId),
        getTurmas(),
      ]);

      const allowedDiscIds = new Set<string>();
      for (const e of enrollments) {
        const discIds = Array.isArray(e.disciplina_ids) ? e.disciplina_ids : [];
        if (discIds.length > 0) {
          discIds.forEach((id) => allowedDiscIds.add(id));
          continue;
        }
        const turma = turmasData.find((t) => t.id === e.turma_id);
        if (!turma) continue;
        if (Array.isArray(turma.disciplina_ids) && turma.disciplina_ids.length > 0) {
          turma.disciplina_ids.forEach((id) => allowedDiscIds.add(id));
        } else if (turma.disciplina_id) {
          allowedDiscIds.add(turma.disciplina_id);
        }
      }
      // Fallback legada: sem matrículas, mantém comportamento antigo (todas disciplinas).
      const disciplinaScope = allowedDiscIds.size > 0 ? Array.from(allowedDiscIds) : disciplinasData.map((d) => d.id);
      const exercisesData = await getAvailableExercisesForStudent(studentId!, disciplinaScope);

      // Exercícios já vêm com attemptsUsed, bestScore e disciplinaName do service
      setExercises(exercisesData as ExerciseDisplay[]);
      setDisciplinas(disciplinasData);
      setInProgressAttempts(inProgressData);
    } catch (error) {
      console.error('Erro ao carregar exercícios:', error);
    } finally {
      setLoading(false);
    }
  }, [isPreviewMode, currentStudent]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const getStudentId = async (): Promise<string | null> => {
    const user = getCurrentUser();
    const isPreviewWithStudent = isPreviewMode && currentStudent;
    
    if (isPreviewWithStudent) {
      return currentStudent.id;
    } else if (user) {
      const studentsData = await getStudents();
      const student = studentsData.find(s => s.user_id === user.id);
      return student?.id || null;
    }
    return null;
  };

  const handleStartExercise = async (exercise: ExerciseDisplay) => {
    const studentId = await getStudentId();
    if (!studentId) return;

    // Verificar se pode tentar
    if (exercise.attemptsUsed && exercise.attemptsUsed >= exercise.max_attempts) {
      alert('Você já usou todas as tentativas permitidas para este exercício.');
      return;
    }

    try {
      // Buscar exercício com questões
      const fullExercise = await getExerciseWithQuestions(exercise.id);
      if (!fullExercise || !fullExercise.questions?.length) {
        alert('Este exercício não possui questões.');
        return;
      }

      // Criar ou retomar tentativa
      const result = await startExerciseAttempt(exercise.id, studentId);
      if (!result) {
        alert('Erro ao iniciar exercício.');
        return;
      }

      const { submission, isResumed, timeRemaining } = result;

      // Se retomando, mostrar mensagem
      if (isResumed) {
        const timeMsg = timeRemaining !== undefined 
          ? `Tempo restante: ${Math.floor(timeRemaining / 60)}:${String(timeRemaining % 60).padStart(2, '0')}`
          : '';
        console.log(`Retomando tentativa anterior. ${timeMsg}`);
      }

      // Preparar questões
      let questions = [...fullExercise.questions];
      
      // Se retomando, usar as mesmas questões que foram respondidas anteriormente
      if (isResumed && submission.answers && submission.answers.length > 0) {
        // Filtrar apenas as questões que estão na submission
        const answeredQuestionIds = submission.answers.map(a => a.questionId);
        questions = questions.filter(q => answeredQuestionIds.includes(q.id));
        
        // Se não tem questões, buscar todas
        if (questions.length === 0) {
          questions = [...fullExercise.questions];
        }
      } else {
        // Nova tentativa - embaralhar se configurado
        if (exercise.shuffle_questions) {
          questions = questions.sort(() => Math.random() - 0.5);
        }

        // Limitar questões por tentativa (sortear N questões)
        const questionsPerAttempt = fullExercise.questions_per_attempt || 0;
        if (questionsPerAttempt > 0 && questions.length > questionsPerAttempt) {
          questions = questions.slice(0, questionsPerAttempt);
        }
      }

      // Embaralhar opções de múltipla escolha (apenas para nova tentativa)
      if (!isResumed && exercise.shuffle_options) {
        questions = questions.map(q => {
          if (q.question_type === 'multiple_choice' && q.options) {
            return {
              ...q,
              options: [...q.options].sort(() => Math.random() - 0.5)
            };
          }
          return q;
        });
      }

      // Se retomando, carregar respostas anteriores
      const initialAnswers = new Map<string, string | number>();
      if (isResumed && submission.answers) {
        submission.answers.forEach(a => {
          initialAnswers.set(a.questionId, a.answer as string | number);
        });
      }

      // Remover do mapa de in_progress (vai aparecer na tela de exercício)
      setInProgressAttempts(prev => {
        const updated = { ...prev };
        delete updated[exercise.id];
        return updated;
      });

      setActiveExercise({
        exercise,
        questions,
        answers: initialAnswers,
        submission,
        timeRemaining: timeRemaining,
        submitting: false
      });
    } catch (error) {
      console.error('Erro ao iniciar exercício:', error);
      alert('Erro ao iniciar exercício.');
    }
  };

  const handleAnswer = (questionId: string, answer: string | number) => {
    if (!activeExercise) return;
    const newAnswers = new Map(activeExercise.answers);
    newAnswers.set(questionId, answer);
    setActiveExercise({ ...activeExercise, answers: newAnswers });
  };

  const handleSubmit = async () => {
    if (!activeExercise || activeExercise.submitting) return;

    setActiveExercise({ ...activeExercise, submitting: true });

    try {
      // Preparar respostas
      const answersArray = activeExercise.questions.map(q => {
        const userAnswer = activeExercise.answers.get(q.id);
        let isCorrect = false;
        let points = 0;
        let answerText = '';

        if (q.question_type === 'multiple_choice' && q.options) {
          // userAnswer é o índice da opção selecionada (na ordem atual, que pode estar embaralhada)
          const selectedIdx = typeof userAnswer === 'number' ? userAnswer : parseInt(String(userAnswer), 10);
          const selectedOption = q.options[selectedIdx];
          answerText = selectedOption?.text ?? '';
          
          const correctOption = q.options.find(o => o.isCorrect);
          isCorrect = selectedOption?.isCorrect === true;
          points = isCorrect ? (q.points || 1) : 0;
        } else if (q.question_type === 'true_false') {
          // userAnswer é 'true' ou 'false'
          answerText = String(userAnswer ?? '');
          isCorrect = answerText.toLowerCase() === String(q.correct_answer).toLowerCase();
          points = isCorrect ? (q.points || 1) : 0;
        } else {
          // Essay ou outro tipo
          answerText = String(userAnswer ?? '');
        }

        return {
          questionId: q.id,
          answer: answerText,
          isCorrect,
          points
        };
      });

      // Submeter
      const result = await submitExerciseAttempt(
        activeExercise.submission!.id,
        answersArray,
        activeExercise.exercise.id
      );

      if (result) {
        // Verificar bônus
        const studentId = await getStudentId();
        let bonusGranted: number | undefined;
        
        if (studentId) {
          const bonus = await checkAndGrantBonus(
            studentId,
            activeExercise.exercise.id
          );
          bonusGranted = bonus?.bonus_value;
        }

        setResult({
          exercise: activeExercise.exercise,
          submission: result,
          bonusGranted,
          questions: activeExercise.questions
        });
        setActiveExercise(null);
        loadData(); // Recarregar lista
      } else {
        alert('Erro ao submeter exercício.');
        setActiveExercise({ ...activeExercise, submitting: false });
      }
    } catch (error) {
      console.error('Erro ao submeter:', error);
      alert('Erro ao submeter exercício.');
      setActiveExercise({ ...activeExercise, submitting: false });
    }
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Visualizar tentativas anteriores
  const handleViewAttempts = async (exercise: ExerciseDisplay) => {
    const studentId = await getStudentId();
    if (!studentId) return;

    try {
      const [attempts, fullExercise] = await Promise.all([
        getCompletedAttempts(exercise.id, studentId),
        getExerciseWithQuestions(exercise.id)
      ]);

      if (attempts.length === 0) {
        alert('Você ainda não completou nenhuma tentativa neste exercício.');
        return;
      }

      setViewingAttempts({
        exercise,
        attempts,
        questions: fullExercise?.questions || [],
        selectedAttempt: attempts[attempts.length - 1] // Última tentativa por padrão
      });
    } catch (error) {
      console.error('Erro ao carregar tentativas:', error);
    }
  };

  // Filtrar exercícios
  const filteredExercises = exercises.filter(ex => {
    if (filterDisciplina && ex.disciplina_id !== filterDisciplina) return false;
    
    const isCompleted = ex.bestScore && ex.bestScore >= 60;
    if (filter === 'pendentes' && isCompleted) return false;
    if (filter === 'concluidos' && !isCompleted) return false;
    
    return true;
  });

  // Disciplinas únicas para filtro
  const uniqueDisciplinas = Array.from(new Set(exercises.map(e => e.disciplina_id).filter(Boolean)));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  // Tela de resultado
  if (result) {
    const { exercise, submission, bonusGranted, questions } = result;
    const answers = submission.answers || [];

    return (
      <div className={`min-h-screen p-6 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
        <div className={`max-w-3xl mx-auto rounded-xl shadow-lg p-6 ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="text-center mb-6">
            {submission.score_percent >= 60 ? (
              <CheckCircleIcon className="w-16 h-16 text-green-500 mx-auto mb-3" />
            ) : (
              <XCircleIcon className="w-16 h-16 text-red-500 mx-auto mb-3" />
            )}
            <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-800'}`}>
              {submission.score_percent >= 60 ? 'Parabéns!' : 'Continue tentando!'}
            </h2>
            <p className={`text-lg mt-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
              {exercise.title}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className={`p-4 rounded-lg text-center ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Acertos</p>
              <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-800'}`}>
                {answers.filter(a => a.isCorrect).length}/{questions.length}
              </p>
            </div>
            <div className={`p-4 rounded-lg text-center ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Pontuação</p>
              <p className={`text-2xl font-bold ${submission.score_percent >= 60 ? 'text-green-500' : 'text-red-500'}`}>
                {submission.score_percent?.toFixed(0)}%
              </p>
            </div>
            <div className={`p-4 rounded-lg text-center ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Pontos</p>
              <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-800'}`}>
                {submission.total_points?.toFixed(1)}/{submission.max_points?.toFixed(1)}
              </p>
            </div>
          </div>

          {bonusGranted && bonusGranted > 0 && (
            <div className="bg-green-100 border border-green-300 rounded-lg p-4 mb-6 flex items-center gap-3">
              <GiftIcon className="w-8 h-8 text-green-600" />
              <div>
                <p className="font-semibold text-green-800">Bônus Conquistado!</p>
                <p className="text-green-700">+{bonusGranted} ponto(s) serão adicionados à sua nota</p>
              </div>
            </div>
          )}

          {/* Mostrar respostas */}
          {exercise.show_correct_answers && (
            <div className="space-y-4 mb-6">
              <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-800'}`}>Suas respostas:</h3>
              {questions.map((q, idx) => {
                const userAnswer = answers.find(a => a.questionId === q.id);
                return (
                  <div key={q.id} className={`p-4 rounded-lg border ${
                    userAnswer?.isCorrect 
                      ? 'border-green-300 bg-green-50' 
                      : 'border-red-300 bg-red-50'
                  }`}>
                    <p className="font-medium text-gray-800 mb-2">
                      {idx + 1}. {q.question_text}
                    </p>
                    <div className="flex items-center gap-2 text-sm">
                      {userAnswer?.isCorrect ? (
                        <CheckCircleIcon className="w-5 h-5 text-green-600" />
                      ) : (
                        <XCircleIcon className="w-5 h-5 text-red-600" />
                      )}
                      <span className={userAnswer?.isCorrect ? 'text-green-700' : 'text-red-700'}>
                        {userAnswer?.isCorrect ? 'Correto' : 'Incorreto'}
                      </span>
                    </div>
                    {exercise.show_explanation && q.explanation && !userAnswer?.isCorrect && (
                      <p className="mt-2 text-sm text-gray-600 italic">
                        💡 {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <button
            onClick={() => setResult(null)}
            className="w-full py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 font-medium"
          >
            Voltar para Exercícios
          </button>
        </div>
      </div>
    );
  }

  // Tela de exercício ativo
  if (activeExercise) {
    const { exercise, questions, answers, timeRemaining, submitting } = activeExercise;
    const answeredCount = answers.size;

    return (
      <div className={`min-h-screen p-4 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
        {/* Header fixo */}
        <div className={`sticky top-0 z-10 rounded-xl shadow-lg p-4 mb-6 ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  if (confirm('Tem certeza que deseja sair? Seu progresso será perdido.')) {
                    setActiveExercise(null);
                  }
                }}
                className={`p-2 rounded-lg ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
              >
                <ArrowLeftIcon className="w-5 h-5" />
              </button>
              <div>
                <h2 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-800'}`}>
                  {exercise.title}
                </h2>
                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                  {answeredCount}/{questions.length} respondidas
                </p>
              </div>
            </div>
            {timeRemaining !== undefined && (
              <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${
                timeRemaining < 60 ? 'bg-red-100 text-red-700' : isDark ? 'bg-gray-700 text-white' : 'bg-gray-100 text-gray-700'
              }`}>
                <ClockIcon className="w-5 h-5" />
                <span className="font-mono font-bold">{formatTime(timeRemaining)}</span>
              </div>
            )}
          </div>
          {/* Progress bar */}
          <div className="mt-3 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-orange-500 transition-all duration-300"
              style={{ width: `${(answeredCount / questions.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Questões */}
        <div className="max-w-3xl mx-auto space-y-6">
          {questions.map((q, idx) => (
            <div key={q.id} className={`rounded-xl shadow-lg p-6 ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
              <p className={`font-medium mb-4 ${isDark ? 'text-white' : 'text-gray-800'}`}>
                <span className="text-orange-500 mr-2">{idx + 1}.</span>
                {q.question_text}
              </p>

              {q.question_type === 'multiple_choice' && q.options && (
                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => (
                    <label
                      key={optIdx}
                      className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                        answers.get(q.id) === optIdx
                          ? 'bg-orange-100 border-2 border-orange-500'
                          : isDark ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-100 hover:bg-gray-200'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        checked={answers.get(q.id) === optIdx}
                        onChange={() => handleAnswer(q.id, optIdx)}
                        className="w-4 h-4 text-orange-500"
                      />
                      <span className={isDark ? 'text-gray-200' : 'text-gray-700'}>{opt.text}</span>
                    </label>
                  ))}
                </div>
              )}

              {q.question_type === 'true_false' && (
                <div className="flex gap-4">
                  {['true', 'false'].map(val => (
                    <label
                      key={val}
                      className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg cursor-pointer transition-colors ${
                        answers.get(q.id) === val
                          ? 'bg-orange-100 border-2 border-orange-500'
                          : isDark ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-100 hover:bg-gray-200'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        checked={answers.get(q.id) === val}
                        onChange={() => handleAnswer(q.id, val)}
                        className="w-4 h-4 text-orange-500"
                      />
                      <span className={isDark ? 'text-gray-200' : 'text-gray-700'}>
                        {val === 'true' ? 'Verdadeiro' : 'Falso'}
                      </span>
                    </label>
                  ))}
                </div>
              )}

              {q.question_type === 'essay' && (
                <textarea
                  rows={4}
                  value={(answers.get(q.id) as string) || ''}
                  onChange={e => handleAnswer(q.id, e.target.value)}
                  placeholder="Digite sua resposta..."
                  className={`w-full p-3 rounded-lg border ${
                    isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'
                  }`}
                />
              )}
            </div>
          ))}

          {/* Botão de submissão */}
          <button
            onClick={handleSubmit}
            disabled={submitting || answeredCount < questions.length}
            className={`w-full py-4 rounded-xl font-semibold text-lg transition-colors ${
              submitting || answeredCount < questions.length
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-orange-500 text-white hover:bg-orange-600'
            }`}
          >
            {submitting ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Enviando...
              </span>
            ) : answeredCount < questions.length ? (
              `Responda todas as questões (${answeredCount}/${questions.length})`
            ) : (
              'Enviar Respostas'
            )}
          </button>
        </div>
      </div>
    );
  }

  // Lista de exercícios
  return (
    <div className={`min-h-screen p-6 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className={`text-2xl font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-800'}`}>
              <AcademicCapIcon className="w-7 h-7 text-orange-500" />
              Exercícios
            </h1>
            <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              Complete exercícios e ganhe bônus na sua nota
            </p>
          </div>
        </div>

        {/* Filtros */}
        <div className={`rounded-xl shadow-lg p-4 mb-6 ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="flex flex-wrap gap-4">
            <div className="flex gap-2">
              {(['todos', 'pendentes', 'concluidos'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filter === f
                      ? 'bg-orange-500 text-white'
                      : isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {f === 'todos' ? 'Todos' : f === 'pendentes' ? 'Pendentes' : 'Concluídos'}
                </button>
              ))}
            </div>
            <select
              value={filterDisciplina}
              onChange={e => setFilterDisciplina(e.target.value)}
              className={`px-3 py-2 rounded-lg border ${
                isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'
              }`}
            >
              <option value="">Todas disciplinas</option>
              {uniqueDisciplinas.map(dId => (
                <option key={dId} value={dId}>
                  {disciplinas.find(d => d.id === dId)?.name || dId}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Lista */}
        {filteredExercises.length === 0 ? (
          <div className={`rounded-xl shadow-lg p-12 text-center ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
            <AcademicCapIcon className={`w-16 h-16 mx-auto mb-4 ${isDark ? 'text-gray-600' : 'text-gray-300'}`} />
            <p className={isDark ? 'text-gray-400' : 'text-gray-500'}>
              {filter === 'todos' ? 'Nenhum exercício disponível' : `Nenhum exercício ${filter}`}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredExercises.map(ex => {
              const canAttempt = !ex.attemptsUsed || ex.attemptsUsed < ex.max_attempts;
              const bestScorePercent = ex.bestScore || 0;
              const isCompleted = bestScorePercent >= 60;
              const inProgressAttempt = inProgressAttempts[ex.id];
              const hasInProgress = !!inProgressAttempt;
              
              // Calcular tempo restante se tiver tentativa em andamento com limite
              let inProgressTimeRemaining: number | undefined;
              if (hasInProgress && ex.time_limit_minutes) {
                inProgressTimeRemaining = calculateTimeRemaining(inProgressAttempt, ex.time_limit_minutes);
              }

              return (
                <div
                  key={ex.id}
                  className={`rounded-xl shadow-lg p-5 ${isDark ? 'bg-gray-800' : 'bg-white'} ${hasInProgress ? 'ring-2 ring-orange-400' : ''}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-800'}`}>
                          {ex.title}
                        </h3>
                        {isCompleted && (
                          <CheckCircleIcon className="w-5 h-5 text-green-500" />
                        )}
                        {hasInProgress && (
                          <span className="flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-orange-100 text-orange-700 animate-pulse">
                            <ClockIcon className="w-3 h-3" />
                            Em andamento
                            {inProgressTimeRemaining !== undefined && inProgressTimeRemaining > 0 && (
                              <span className="ml-1 font-medium">
                                ({Math.floor(inProgressTimeRemaining / 60)}:{String(inProgressTimeRemaining % 60).padStart(2, '0')})
                              </span>
                            )}
                          </span>
                        )}
                        {ex.standalone_bonus_value > 0 && (
                          <span className="flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-green-100 text-green-700">
                            <GiftIcon className="w-3 h-3" />
                            +{ex.standalone_bonus_value}
                          </span>
                        )}
                      </div>
                      <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        {ex.disciplinaName}
                      </p>
                      {ex.description && (
                        <p className={`text-sm mt-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                          {ex.description}
                        </p>
                      )}
                      <div className={`flex flex-wrap gap-3 mt-3 text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        {ex.question_count !== undefined && (
                          <span>{ex.question_count} questões</span>
                        )}
                        {ex.time_limit_minutes && (
                          <span className="flex items-center gap-1">
                            <ClockIcon className="w-3 h-3" />
                            {ex.time_limit_minutes} min
                          </span>
                        )}
                        <span>
                          {ex.attemptsUsed || 0}/{ex.max_attempts} tentativas
                        </span>
                        {bestScorePercent > 0 && (
                          <span className={bestScorePercent >= 60 ? 'text-green-500' : 'text-orange-500'}>
                            Melhor: {bestScorePercent.toFixed(0)}%
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {(ex.attemptsUsed || 0) > 0 && (
                        <button
                          onClick={() => handleViewAttempts(ex)}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg font-medium transition-colors bg-blue-100 text-blue-700 hover:bg-blue-200"
                        >
                          <EyeIcon className="w-5 h-5" />
                          Ver Respostas
                        </button>
                      )}
                      <button
                        onClick={() => handleStartExercise(ex)}
                        disabled={!canAttempt && !hasInProgress}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                          canAttempt || hasInProgress
                            ? hasInProgress
                              ? 'bg-orange-600 text-white hover:bg-orange-700'
                              : 'bg-orange-500 text-white hover:bg-orange-600'
                            : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                        }`}
                      >
                        {hasInProgress ? (
                          <>
                            <PlayIcon className="w-5 h-5" />
                            Continuar
                          </>
                        ) : canAttempt ? (
                          <>
                            <PlayIcon className="w-5 h-5" />
                            Iniciar
                          </>
                        ) : (
                          'Sem tentativas'
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      
      {/* Modal para visualizar tentativas anteriores */}
      {viewingAttempts && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b flex justify-between items-center">
              <h2 className="text-xl font-semibold text-blue-900">
                Tentativas - {viewingAttempts.exercise.title}
              </h2>
              <button
                onClick={() => setViewingAttempts(null)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>
            
            <div className="flex-1 overflow-auto p-6">
              {!viewingAttempts.selectedAttempt ? (
                // Lista de tentativas
                <div className="space-y-3">
                  {viewingAttempts.attempts.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">
                      Nenhuma tentativa concluída ainda.
                    </p>
                  ) : (
                    viewingAttempts.attempts.map((attempt, index) => {
                      const scorePercent = attempt.score_percent || 0;
                      return (
                        <div
                          key={attempt.id}
                          className="p-4 border rounded-lg hover:bg-gray-50 cursor-pointer flex justify-between items-center"
                          onClick={() => setViewingAttempts({
                            ...viewingAttempts,
                            selectedAttempt: attempt
                          })}
                        >
                          <div>
                            <span className="font-medium">Tentativa {index + 1}</span>
                            <span className="text-gray-500 ml-4 text-sm">
                              {new Date(attempt.submitted_at || attempt.started_at).toLocaleDateString('pt-BR', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className={`font-semibold ${scorePercent >= 60 ? 'text-green-600' : 'text-red-600'}`}>
                              {attempt.total_points}/{attempt.max_points} ({scorePercent.toFixed(0)}%)
                            </span>
                            <ChevronRightIcon className="w-5 h-5 text-gray-400" />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              ) : (
                // Detalhes da tentativa selecionada
                <div className="space-y-6">
                  <button
                    onClick={() => setViewingAttempts({
                      ...viewingAttempts,
                      selectedAttempt: null
                    })}
                    className="flex items-center gap-2 text-blue-600 hover:underline"
                  >
                    <ChevronLeftIcon className="w-5 h-5" />
                    Voltar às tentativas
                  </button>
                  
                  <div className="text-sm text-gray-500">
                    Tentativa realizada em {new Date(viewingAttempts.selectedAttempt.submitted_at || viewingAttempts.selectedAttempt.started_at).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                    {' - '}
                    <span className={(viewingAttempts.selectedAttempt.score_percent || 0) >= 60 ? 'text-green-600' : 'text-red-600'}>
                      Nota: {viewingAttempts.selectedAttempt.total_points}/{viewingAttempts.selectedAttempt.max_points}
                    </span>
                  </div>
                  
                  <div className="space-y-4">
                    {(() => {
                      const answersArray = viewingAttempts.selectedAttempt.answers || [];
                      // Converter array para map de questionId -> answer
                      const answersMap = new Map(
                        answersArray.map(a => [a.questionId, { answer: a.answer, isCorrect: a.isCorrect }])
                      );
                      
                      return answersArray.map(({ questionId }, qIndex) => {
                        const question = viewingAttempts.questions.find(q => q.id === questionId);
                        if (!question) return null;
                        
                        const answerData = answersMap.get(questionId);
                        const userAnswer = answerData?.answer;
                        const isCorrect = answerData?.isCorrect ?? false;
                        
                        // Questões verdadeiro/falso
                        if (question.question_type === 'true_false') {
                          const userAnswerStr = String(userAnswer).toLowerCase();
                          const correctAnswerStr = String(question.correct_answer).toLowerCase();
                          // Aceita: 'true', 'verdadeiro', '0' (índice 0 = verdadeiro)
                          const userChoseTrue = userAnswerStr === 'true' || userAnswerStr === 'verdadeiro' || userAnswerStr === '0';
                          const correctIsTrue = correctAnswerStr === 'true' || correctAnswerStr === 'verdadeiro';
                          
                          return (
                            <div
                              key={questionId}
                              className={`p-4 rounded-lg border-2 ${
                                isCorrect ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <span className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${
                                  isCorrect ? 'bg-green-500' : 'bg-red-500'
                                }`}>
                                  {qIndex + 1}
                                </span>
                                <div className="flex-1">
                                  <p className="font-medium text-gray-900 mb-3">{question.question_text}</p>
                                  
                                  <div className="space-y-2">
                                    {/* Opção Verdadeiro */}
                                    <div className={`p-2 rounded border flex items-center gap-2 ${
                                      correctIsTrue 
                                        ? 'bg-green-100 border-green-400 text-green-800'
                                        : userChoseTrue && !isCorrect
                                          ? 'bg-red-100 border-red-400 text-red-800'
                                          : 'bg-white border-gray-200 text-gray-700'
                                    }`}>
                                      <span className="font-semibold">V)</span>
                                      <span className="flex-1">Verdadeiro</span>
                                      <div className="flex items-center gap-1 ml-auto">
                                        {userChoseTrue && (
                                          <span className={`text-xs px-2 py-0.5 rounded ${isCorrect ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'}`}>
                                            Sua resposta
                                          </span>
                                        )}
                                        {correctIsTrue && <CheckCircleIcon className="w-5 h-5 text-green-600" />}
                                        {userChoseTrue && !correctIsTrue && <XCircleIcon className="w-5 h-5 text-red-600" />}
                                      </div>
                                    </div>
                                    
                                    {/* Opção Falso */}
                                    <div className={`p-2 rounded border flex items-center gap-2 ${
                                      !correctIsTrue 
                                        ? 'bg-green-100 border-green-400 text-green-800'
                                        : !userChoseTrue && !isCorrect
                                          ? 'bg-red-100 border-red-400 text-red-800'
                                          : 'bg-white border-gray-200 text-gray-700'
                                    }`}>
                                      <span className="font-semibold">F)</span>
                                      <span className="flex-1">Falso</span>
                                      <div className="flex items-center gap-1 ml-auto">
                                        {!userChoseTrue && (
                                          <span className={`text-xs px-2 py-0.5 rounded ${isCorrect ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'}`}>
                                            Sua resposta
                                          </span>
                                        )}
                                        {!correctIsTrue && <CheckCircleIcon className="w-5 h-5 text-green-600" />}
                                        {!userChoseTrue && correctIsTrue && <XCircleIcon className="w-5 h-5 text-red-600" />}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        }
                        
                        // Questões de múltipla escolha
                        const questionOptions = question.options || [];
                        
                        return (
                          <div
                            key={questionId}
                            className={`p-4 rounded-lg border-2 ${
                              isCorrect ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <span className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${
                                isCorrect ? 'bg-green-500' : 'bg-red-500'
                              }`}>
                                {qIndex + 1}
                              </span>
                              <div className="flex-1">
                                <p className="font-medium text-gray-900 mb-3">{question.question_text}</p>
                                
                                <div className="space-y-2">
                                  {questionOptions.map((opt, optIndex) => {
                                    const optionLetter = String.fromCharCode(65 + optIndex); // A, B, C, D, E
                                    // Verificar se é a resposta do usuário (pode ser letra, índice ou texto)
                                    const userAnswerStr = String(userAnswer);
                                    const isUserAnswer = 
                                      userAnswerStr === optionLetter || 
                                      userAnswerStr === opt.text ||
                                      userAnswerStr === String(optIndex) ||
                                      userAnswerStr.toLowerCase() === opt.text.toLowerCase();
                                    const isCorrectAnswer = opt.isCorrect;
                                    
                                    let bgColor = 'bg-white';
                                    let borderColor = 'border-gray-200';
                                    let textColor = 'text-gray-700';
                                    
                                    // Se é a resposta correta, sempre verde
                                    if (isCorrectAnswer) {
                                      bgColor = 'bg-green-100';
                                      borderColor = 'border-green-400';
                                      textColor = 'text-green-800';
                                    }
                                    
                                    // Se é a resposta do usuário e está errada, vermelho
                                    if (isUserAnswer && !isCorrectAnswer) {
                                      bgColor = 'bg-red-100';
                                      borderColor = 'border-red-400';
                                      textColor = 'text-red-800';
                                    }
                                    
                                    return (
                                      <div
                                        key={optIndex}
                                        className={`p-2 rounded border ${bgColor} ${borderColor} ${textColor} flex items-center gap-2`}
                                      >
                                        <span className="font-semibold">{optionLetter})</span>
                                        <span className="flex-1">{opt.text}</span>
                                        <div className="flex items-center gap-1 ml-auto">
                                          {isUserAnswer && (
                                            <span className={`text-xs px-2 py-0.5 rounded ${isCorrectAnswer ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'}`}>
                                              Sua resposta
                                            </span>
                                          )}
                                          {isCorrectAnswer && (
                                            <CheckCircleIcon className="w-5 h-5 text-green-600" />
                                          )}
                                          {isUserAnswer && !isCorrectAnswer && (
                                            <XCircleIcon className="w-5 h-5 text-red-600" />
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
