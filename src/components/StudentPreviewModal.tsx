import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getCourses, getTurmas, getStudents } from '../lib/supabaseService';
import type { CourseItem as ApiCourse, TurmaItem as ApiTurma, StudentItem } from '../lib/supabaseService';
import { useStudentPreviewStore, type PreviewStudentData } from '../stores/studentPreviewStore';
import { useTheme } from '../hooks/useTheme';
import Modal from './Modal';

/** Tipos normalizados para o fluxo do modal (camelCase) */
interface CourseOption {
  id: string;
  name: string;
  description?: string;
  status?: string;
}
interface TurmaOption {
  id: string;
  name: string;
  courseId: string;
  description?: string;
  studentIds?: string[];
  /** Quantidade alinhada a students.turma_id / turma_ids / turmas.student_ids */
  enrolledCount?: number;
}
interface StudentOption {
  id: string;
  name: string;
  email: string;
  courseId?: string;
  turmaId?: string;
  status: string;
}

interface StudentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function mapCourse(c: ApiCourse): CourseOption {
  return {
    id: c.id,
    name: c.name,
    description: c.description,
    status: c.status,
  };
}

function mapTurma(t: ApiTurma): TurmaOption {
  return {
    id: t.id,
    name: t.name,
    courseId: t.course_id ?? '',
    description: (t as { description?: string }).description,
    studentIds: t.student_ids ?? [],
  };
}

/** Mesma regra da tela Turmas: turma_id, turma_ids ou lista na turma */
function studentBelongsToTurma(
  s: StudentItem,
  turmaId: string,
  turmaStudentIds: string[] | undefined
): boolean {
  if (s.turma_id === turmaId) return true;
  if (Array.isArray(s.turma_ids) && s.turma_ids.includes(turmaId)) return true;
  if (turmaStudentIds?.includes(s.id)) return true;
  return false;
}

function mapStudentRowToOption(s: StudentItem): StudentOption {
  const u = s as StudentItem & { user_id?: string };
  return {
    id: u.user_id || s.id,
    name: s.name,
    email: s.email,
    courseId: s.course_id ?? undefined,
    turmaId: s.turma_id ?? undefined,
    status: s.status === 'ativo' || (s.status as string) === 'active' ? 'ativo' : (s.status ?? 'ativo'),
  };
}

export default function StudentPreviewModal({ isOpen, onClose }: StudentPreviewModalProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { enterStudentMode } = useStudentPreviewStore();
  const { isDark } = useTheme();

  const [step, setStep] = useState<'course' | 'turma' | 'student'>('course');
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [turmas, setTurmas] = useState<TurmaOption[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<CourseOption | null>(null);
  const [selectedTurma, setSelectedTurma] = useState<TurmaOption | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<StudentOption | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Carregar cursos do Supabase ao abrir o modal
  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setLoading(true);
    getCourses()
      .then((data) => {
        const ativos = data.filter((c) => (c as { status?: string }).status !== 'inactive');
        setCourses(ativos.map(mapCourse));
        resetModal();
      })
      .catch((err) => {
        console.error('Erro ao carregar cursos:', err);
        setError('Não foi possível carregar os cursos.');
        setCourses([]);
      })
      .finally(() => setLoading(false));
  }, [isOpen]);

  // Ao selecionar curso: turmas + contagem de alunos (students.turma_id / turma_ids / turmas.student_ids)
  useEffect(() => {
    if (!selectedCourse) {
      setTurmas([]);
      return;
    }
    setLoading(true);
    Promise.all([getTurmas(), getStudents()])
      .then(([data, studentsRows]) => {
        const filtradas = data.filter(
          (t) => t.course_id === selectedCourse.id && t.status !== 'inativa' && t.status !== 'concluida'
        );
        setTurmas(
          filtradas.map((t) => {
            const opt = mapTurma(t);
            const ids = new Set<string>();
            for (const s of studentsRows) {
              if (studentBelongsToTurma(s, t.id, t.student_ids)) ids.add(s.id);
            }
            return { ...opt, enrolledCount: ids.size };
          })
        );
      })
      .catch((err) => {
        console.error('Erro ao carregar turmas/alunos:', err);
        setTurmas([]);
      })
      .finally(() => setLoading(false));
  }, [selectedCourse]);

  // Ao selecionar turma: mesma regra da contagem (evita “0 matriculados” com lista cheia)
  useEffect(() => {
    if (!selectedTurma) {
      setStudents([]);
      return;
    }
    setLoading(true);
    getStudents()
      .then((rows) => {
        const inTurma = rows.filter((s) =>
          studentBelongsToTurma(s, selectedTurma.id, selectedTurma.studentIds)
        );
        setStudents(inTurma.map(mapStudentRowToOption));
      })
      .catch((err) => {
        console.error('Erro ao carregar alunos:', err);
        setStudents([]);
      })
      .finally(() => setLoading(false));
  }, [selectedTurma]);

  const resetModal = () => {
    setStep('course');
    setSelectedCourse(null);
    setSelectedTurma(null);
    setSelectedStudent(null);
    setSearchTerm('');
    setTurmas([]);
    setStudents([]);
  };

  const handleClose = () => {
    resetModal();
    setError(null);
    onClose();
  };

  const handleCourseSelect = (course: CourseOption) => {
    setSelectedCourse(course);
    setSearchTerm('');
    setStep('turma');
  };

  const handleTurmaSelect = (turma: TurmaOption) => {
    setSelectedTurma(turma);
    setSearchTerm('');
    setStep('student');
  };

  const handleStudentSelect = (student: StudentOption) => {
    setSelectedStudent(student);
  };

  const handleEnterStudentMode = () => {
    if (!selectedStudent || !selectedCourse || !selectedTurma) return;

    const previewStudentData: PreviewStudentData = {
      student: {
        id: selectedStudent.id,
        name: selectedStudent.name,
        email: selectedStudent.email,
        courseId: selectedStudent.courseId ?? selectedCourse.id,
        turmaId: selectedStudent.turmaId ?? selectedTurma.id,
        status: selectedStudent.status,
      },
      course: { id: selectedCourse.id, name: selectedCourse.name },
      turma: { id: selectedTurma.id, name: selectedTurma.name },
    };

    enterStudentMode({
      studentId: selectedStudent.id,
      studentName: selectedStudent.name,
      currentRoute: location.pathname,
      previewStudentData,
    });

    navigate('/dashboard');
    handleClose();
  };

  const getFilteredItems = () => {
    if (step === 'course') {
      return courses.filter((c) => c.name.toLowerCase().includes(searchTerm.toLowerCase()));
    }
    if (step === 'turma') {
      return turmas.filter((t) => t.name.toLowerCase().includes(searchTerm.toLowerCase()));
    }
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.email.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  const filteredItems = getFilteredItems();

  const renderStepContent = () => {
    if (loading && step === 'course' && courses.length === 0) {
      return (
        <div className={`py-8 text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          Carregando cursos...
        </div>
      );
    }

    if (error) {
      return (
        <div className="py-4">
          <p className={`mb-4 ${isDark ? 'text-red-400' : 'text-red-600'}`}>{error}</p>
          <button
            type="button"
            onClick={handleClose}
            className={`px-4 py-2 rounded-lg ${isDark ? 'bg-gray-700 text-gray-200 hover:bg-gray-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
          >
            Fechar
          </button>
        </div>
      );
    }

    if (step === 'course') {
      return (
        <>
          <div className="mb-6">
            <h2 className={`text-2xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>Visualizar como Aluno</h2>
            <p className={isDark ? 'text-gray-300' : 'text-gray-600'}>Primeiro, selecione o curso para filtrar os alunos</p>
          </div>
          <div className="mb-4">
            <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Buscar curso</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Digite o nome do curso..."
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 ${
                isDark ? 'border-gray-600 bg-gray-700 text-white placeholder-gray-400' : 'border-gray-300 bg-white text-gray-900 placeholder-gray-500'
              }`}
              autoFocus
            />
          </div>
          <div className={`max-h-64 overflow-y-auto border rounded-lg ${isDark ? 'border-gray-600 bg-gray-800' : 'border-gray-200 bg-gray-50'}`}>
            {filteredItems.length === 0 ? (
              <div className={`p-4 text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {searchTerm ? 'Nenhum curso encontrado' : 'Nenhum curso ativo disponível'}
              </div>
            ) : (
              (filteredItems as CourseOption[]).map((course) => (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => handleCourseSelect(course)}
                  className={`w-full text-left p-4 border-b transition-colors duration-200 ${
                    isDark
                      ? 'border-gray-600 bg-gray-700 hover:bg-gray-600 text-white'
                      : 'border-gray-200 bg-white hover:bg-orange-50 text-gray-900'
                  }`}
                >
                  <div className="font-medium">{course.name}</div>
                  {course.description && (
                    <div className={`text-sm mt-1 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>{course.description}</div>
                  )}
                </button>
              ))
            )}
          </div>
        </>
      );
    }

    if (step === 'turma') {
      return (
        <>
          <div className="mb-6">
            <button
              type="button"
              onClick={() => setStep('course')}
              className={`text-sm font-medium mb-2 flex items-center ${isDark ? 'text-orange-400 hover:text-orange-300' : 'text-orange-600 hover:text-orange-700'}`}
            >
              ← Voltar para seleção de curso
            </button>
            <h2 className={`text-2xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>Selecionar Turma</h2>
            <p className={isDark ? 'text-gray-300' : 'text-gray-600'}>
              Curso: <span className={`font-medium ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>{selectedCourse?.name}</span>
            </p>
            <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Agora escolha uma turma para filtrar os alunos</p>
          </div>
          <div className="mb-4">
            <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Buscar turma</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Digite o nome da turma..."
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 ${
                isDark ? 'border-gray-600 bg-gray-700 text-white placeholder-gray-400' : 'border-gray-300 bg-white text-gray-900 placeholder-gray-500'
              }`}
              autoFocus
            />
          </div>
          <div className={`max-h-64 overflow-y-auto border rounded-lg ${isDark ? 'border-gray-600 bg-gray-800' : 'border-gray-200 bg-gray-50'}`}>
            {loading && turmas.length === 0 ? (
              <div className={`p-4 text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Carregando turmas...</div>
            ) : filteredItems.length === 0 ? (
              <div className={`p-4 text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                {searchTerm ? 'Nenhuma turma encontrada' : 'Nenhuma turma ativa para este curso'}
              </div>
            ) : (
              (filteredItems as TurmaOption[]).map((turma) => (
                <button
                  key={turma.id}
                  type="button"
                  onClick={() => handleTurmaSelect(turma)}
                  className={`w-full text-left p-4 border-b transition-colors duration-200 ${
                    isDark
                      ? 'border-gray-600 bg-gray-700 hover:bg-gray-600 text-white'
                      : 'border-gray-200 bg-white hover:bg-orange-50 text-gray-900'
                  }`}
                >
                  <div className="font-medium">{turma.name}</div>
                  {turma.description && (
                    <div className={`text-sm mt-1 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>{turma.description}</div>
                  )}
                  <div className={`text-xs mt-1 ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>
                    {turma.enrolledCount ?? turma.studentIds?.length ?? 0} aluno(s) matriculado(s)
                  </div>
                </button>
              ))
            )}
          </div>
        </>
      );
    }

    // step === 'student'
    return (
      <>
        <div className="mb-6">
          <button
            type="button"
            onClick={() => setStep('turma')}
            className={`text-sm font-medium mb-2 flex items-center ${isDark ? 'text-orange-400 hover:text-orange-300' : 'text-orange-600 hover:text-orange-700'}`}
          >
            ← Voltar para seleção de turma
          </button>
          <h2 className={`text-2xl font-bold mb-2 ${isDark ? 'text-white' : 'text-gray-900'}`}>Selecionar Aluno</h2>
          <p className={isDark ? 'text-gray-300' : 'text-gray-600'}>
            Turma: <span className={`font-medium ${isDark ? 'text-orange-400' : 'text-orange-600'}`}>{selectedTurma?.name}</span>
          </p>
          <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Escolha o aluno para visualizar o portal exatamente como ele vê
          </p>
        </div>
        <div className="mb-4">
          <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Buscar aluno</label>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Digite o nome ou email do aluno..."
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 ${
              isDark ? 'border-gray-600 bg-gray-700 text-white placeholder-gray-400' : 'border-gray-300 bg-white text-gray-900 placeholder-gray-500'
            }`}
            autoFocus
          />
        </div>
        <div className={`max-h-64 overflow-y-auto border rounded-lg mb-6 ${isDark ? 'border-gray-600 bg-gray-800' : 'border-gray-200 bg-gray-50'}`}>
          {loading && students.length === 0 ? (
            <div className={`p-4 text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Carregando alunos...</div>
          ) : filteredItems.length === 0 ? (
            <div className={`p-4 text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              {searchTerm ? 'Nenhum aluno encontrado' : 'Nenhum aluno ativo nesta turma'}
            </div>
          ) : (
            (filteredItems as StudentOption[]).map((student) => {
              const isSelected = selectedStudent?.id === student.id;
              return (
                <button
                  key={student.id}
                  type="button"
                  onClick={() => handleStudentSelect(student)}
                  className={`w-full text-left p-4 border-b transition-colors duration-200 ${
                    isSelected
                      ? isDark
                        ? 'border-orange-700 bg-orange-900/40 text-white'
                        : 'border-orange-200 bg-orange-100 text-gray-900'
                      : isDark
                        ? 'border-gray-600 bg-gray-700 hover:bg-gray-600 text-white'
                        : 'border-gray-200 bg-white hover:bg-orange-50 text-gray-900'
                  }`}
                >
                  <div className="flex items-center">
                    <div className="flex-shrink-0 h-10 w-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold">
                      {student.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .toUpperCase()
                        .slice(0, 2)}
                    </div>
                    <div className="ml-3">
                      <div className="font-medium">{student.name}</div>
                      <div className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>{student.email}</div>
                      <div className="flex items-center mt-1">
                        <span
                          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            student.status === 'ativo'
                              ? isDark
                                ? 'bg-green-900/40 text-green-300'
                                : 'bg-green-100 text-green-800'
                              : isDark
                                ? 'bg-gray-600 text-gray-300'
                                : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {student.status}
                        </span>
                      </div>
                    </div>
                  </div>
                  {isSelected && (
                    <div className={`mt-2 text-sm font-medium ${isDark ? 'text-orange-400' : 'text-orange-700'}`}>
                      ✓ Aluno selecionado
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>
        {selectedStudent && selectedCourse && selectedTurma && (
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleClose}
              className={`flex-1 px-4 py-2 rounded-lg transition-colors duration-200 ${
                isDark ? 'text-gray-200 bg-gray-700 hover:bg-gray-600' : 'text-gray-700 bg-gray-100 hover:bg-gray-200'
              }`}
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleEnterStudentMode}
              className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-[1.02]"
            >
              Ver como {selectedStudent.name.split(' ')[0]}
            </button>
          </div>
        )}
      </>
    );
  };

  return (
    <Modal open={isOpen} onClose={handleClose}>
      <div className="max-w-2xl">{renderStepContent()}</div>
    </Modal>
  );
}
