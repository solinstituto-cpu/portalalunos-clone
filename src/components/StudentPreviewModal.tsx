import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getCourses, getTurmas, getStudentUsersByTurma, getAllStudentUsers } from '../lib/supabaseService';
import type { CourseItem as ApiCourse, TurmaItem as ApiTurma } from '../lib/supabaseService';
import { useStudentPreviewStore, type PreviewStudentData } from '../stores/studentPreviewStore';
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

function mapUserToStudentOption(u: { id: string; name: string; email: string; course_id?: string | null; turma_id?: string | null; status?: string }): StudentOption {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    courseId: u.course_id ?? undefined,
    turmaId: u.turma_id ?? undefined,
    status: u.status === 'active' ? 'ativo' : (u.status ?? 'ativo'),
  };
}

export default function StudentPreviewModal({ isOpen, onClose }: StudentPreviewModalProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { enterStudentMode } = useStudentPreviewStore();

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

  // Ao selecionar curso, carregar turmas do Supabase
  useEffect(() => {
    if (!selectedCourse) {
      setTurmas([]);
      return;
    }
    setLoading(true);
    getTurmas()
      .then((data) => {
        const filtradas = data.filter(
          (t) => t.course_id === selectedCourse.id && t.status !== 'inativa' && t.status !== 'concluida'
        );
        setTurmas(filtradas.map(mapTurma));
      })
      .catch((err) => {
        console.error('Erro ao carregar turmas:', err);
        setTurmas([]);
      })
      .finally(() => setLoading(false));
  }, [selectedCourse]);

  // Ao selecionar turma: alunos com users.turma_id = turma OU id em turma.student_ids (coluna na tabela turmas)
  useEffect(() => {
    if (!selectedTurma) {
      setStudents([]);
      return;
    }
    setLoading(true);
    const turmaStudentIds = selectedTurma.studentIds ?? [];
    getStudentUsersByTurma(selectedTurma.id)
      .then((usersByTurma) => {
        const fromTurma = usersByTurma.map(mapUserToStudentOption);
        const idsSeen = new Set(fromTurma.map((s) => s.id));
        const missingIds = turmaStudentIds.filter((id) => !idsSeen.has(id));
        if (missingIds.length === 0) {
          setStudents(fromTurma);
          return;
        }
        return getAllStudentUsers().then((all) => {
          const extra = all.filter((u) => missingIds.includes(u.id));
          setStudents([...fromTurma, ...extra.map(mapUserToStudentOption)]);
        });
      })
      .catch((err) => {
        console.error('Erro ao carregar alunos:', err);
        if (turmaStudentIds.length > 0) {
          return getAllStudentUsers().then((all) => {
            const byId = all.filter((u) => turmaStudentIds.includes(u.id));
            setStudents(byId.map(mapUserToStudentOption));
          }).catch(() => setStudents([]));
        }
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
        <div className="py-8 text-center text-gray-500">
          Carregando cursos...
        </div>
      );
    }

    if (error) {
      return (
        <div className="py-4">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200"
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
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Visualizar como Aluno</h2>
            <p className="text-gray-600">Primeiro, selecione o curso para filtrar os alunos</p>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Buscar curso</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Digite o nome do curso..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              autoFocus
            />
          </div>
          <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg">
            {filteredItems.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                {searchTerm ? 'Nenhum curso encontrado' : 'Nenhum curso ativo disponível'}
              </div>
            ) : (
              (filteredItems as CourseOption[]).map((course) => (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => handleCourseSelect(course)}
                  className="w-full text-left p-4 border-b border-gray-100 hover:bg-orange-50 transition-colors duration-200"
                >
                  <div className="font-medium text-gray-900">{course.name}</div>
                  {course.description && (
                    <div className="text-sm text-gray-500 mt-1">{course.description}</div>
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
              className="text-orange-600 hover:text-orange-700 text-sm font-medium mb-2 flex items-center"
            >
              ← Voltar para seleção de curso
            </button>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Selecionar Turma</h2>
            <p className="text-gray-600">
              Curso: <span className="font-medium text-orange-600">{selectedCourse?.name}</span>
            </p>
            <p className="text-gray-500 text-sm mt-1">Agora escolha uma turma para filtrar os alunos</p>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Buscar turma</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Digite o nome da turma..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              autoFocus
            />
          </div>
          <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg">
            {loading && turmas.length === 0 ? (
              <div className="p-4 text-center text-gray-500">Carregando turmas...</div>
            ) : filteredItems.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                {searchTerm ? 'Nenhuma turma encontrada' : 'Nenhuma turma ativa para este curso'}
              </div>
            ) : (
              (filteredItems as TurmaOption[]).map((turma) => (
                <button
                  key={turma.id}
                  type="button"
                  onClick={() => handleTurmaSelect(turma)}
                  className="w-full text-left p-4 border-b border-gray-100 hover:bg-orange-50 transition-colors duration-200"
                >
                  <div className="font-medium text-gray-900">{turma.name}</div>
                  {turma.description && (
                    <div className="text-sm text-gray-500 mt-1">{turma.description}</div>
                  )}
                  <div className="text-xs text-orange-600 mt-1">
                    {turma.studentIds?.length ?? 0} aluno(s) matriculado(s)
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
            className="text-orange-600 hover:text-orange-700 text-sm font-medium mb-2 flex items-center"
          >
            ← Voltar para seleção de turma
          </button>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Selecionar Aluno</h2>
          <p className="text-gray-600">
            Turma: <span className="font-medium text-orange-600">{selectedTurma?.name}</span>
          </p>
          <p className="text-gray-500 text-sm mt-1">
            Escolha o aluno para visualizar o portal exatamente como ele vê
          </p>
        </div>
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Buscar aluno</label>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Digite o nome ou email do aluno..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
            autoFocus
          />
        </div>
        <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg mb-6">
          {loading && students.length === 0 ? (
            <div className="p-4 text-center text-gray-500">Carregando alunos...</div>
          ) : filteredItems.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              {searchTerm ? 'Nenhum aluno encontrado' : 'Nenhum aluno ativo nesta turma'}
            </div>
          ) : (
            (filteredItems as StudentOption[]).map((student) => (
              <button
                key={student.id}
                type="button"
                onClick={() => handleStudentSelect(student)}
                className={`w-full text-left p-4 border-b border-gray-100 transition-colors duration-200 ${
                  selectedStudent?.id === student.id ? 'bg-orange-100 border-orange-200' : 'hover:bg-orange-50'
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
                    <div className="font-medium text-gray-900">{student.name}</div>
                    <div className="text-sm text-gray-500">{student.email}</div>
                    <div className="flex items-center mt-1">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          student.status === 'ativo' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {student.status}
                      </span>
                    </div>
                  </div>
                </div>
                {selectedStudent?.id === student.id && (
                  <div className="mt-2 text-sm text-orange-700 font-medium">✓ Aluno selecionado</div>
                )}
              </button>
            ))
          )}
        </div>
        {selectedStudent && selectedCourse && selectedTurma && (
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors duration-200"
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
