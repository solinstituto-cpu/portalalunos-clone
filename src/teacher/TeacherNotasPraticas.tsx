import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  AcademicCapIcon,
  MagnifyingGlassIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  CalculatorIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import { getCurrentUser } from '../lib/storage';
import { getDisciplinas, getTurmas, getStudents, getTeacherByCurrentUser, getAllEnrollments, getEnrollmentStatuses, getGrades } from '../lib/supabaseService';
import type { DisciplinaItem, TurmaItem, StudentItem, StudentEnrollment } from '../lib/supabaseService';
import {
  buildEnrollmentStatusNameMap,
  filterNotasPraticasStudentsList,
  getStudentTurmaLabelForNotasFilter,
  resolveNotasLaunchAllowedStatusIds,
  type NotasPraticasStudentFilterCtx,
} from '../lib/enrollmentLaunchFilter';
import {
  getPracticalGrades,
  upsertPracticalGrade,
  deletePracticalGrade,
  calculateStudentGrade,
  filterManualProvaGradesForDisciplina,
  pickManualProvaScoreFromLoadedGrades,
  mergeStudentGradeSummaryWithManualProva,
  type PracticalGrade,
  type StudentGradeSummary,
} from '../features/exercicios';

export default function TeacherNotasPraticas() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [teacherDisciplinaIds, setTeacherDisciplinaIds] = useState<string[]>([]);

  const [disciplinas, setDisciplinas] = useState<DisciplinaItem[]>([]);
  const [turmas, setTurmas] = useState<TurmaItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [practicalGrades, setPracticalGrades] = useState<PracticalGrade[]>([]);
  const [calculatedGrades, setCalculatedGrades] = useState<Map<string, StudentGradeSummary>>(new Map());
  const [allEnrollments, setAllEnrollments] = useState<StudentEnrollment[]>([]);
  const [launchAllowedStatusIds, setLaunchAllowedStatusIds] = useState<Set<string>>(new Set());
  const [enrollmentStatusIdToName, setEnrollmentStatusIdToName] = useState<Map<string, string>>(new Map());
  const [refreshGradesTrigger, setRefreshGradesTrigger] = useState(0);

  const [selectedDisciplina, setSelectedDisciplina] = useState('');
  const [selectedTurma, setSelectedTurma] = useState('');
  const [filterText, setFilterText] = useState('');

  const [editingStudent, setEditingStudent] = useState<string | null>(null);
  const [editGrade, setEditGrade] = useState('');
  const [editObservations, setEditObservations] = useState('');

  const getGradeStudentId = useCallback((student: StudentItem): string => {
    return student.user_id || student.id;
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const currentUser = getCurrentUser();
      if (!currentUser?.id) {
        setDisciplinas([]);
        setLoading(false);
        return;
      }

      const teacher = await getTeacherByCurrentUser(currentUser.id, currentUser.email);
      const discIds = Array.isArray(teacher?.specialties) ? teacher.specialties : [];
      setTeacherDisciplinaIds(discIds);

      const [disciplinasData, turmasData, studentsData, enrollmentsData, enrollmentStatuses] = await Promise.all([
        getDisciplinas(),
        getTurmas(),
        getStudents(),
        getAllEnrollments(),
        getEnrollmentStatuses(),
      ]);

      const { ids: allowedIds } = resolveNotasLaunchAllowedStatusIds(enrollmentStatuses);
      setLaunchAllowedStatusIds(allowedIds);
      setEnrollmentStatusIdToName(buildEnrollmentStatusNameMap(enrollmentStatuses));
      setAllEnrollments(enrollmentsData);

      const withPractical = disciplinasData.filter(
        (d: DisciplinaItem) => d.has_practical_grade && (discIds.length === 0 || discIds.includes(d.id))
      );
      setDisciplinas(withPractical);
      setTurmas(turmasData);
      setStudents(studentsData);

      if (withPractical.length > 0 && !selectedDisciplina) {
        setSelectedDisciplina(withPractical[0].id);
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedDisciplina]);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const loadGrades = async () => {
      if (!selectedDisciplina) {
        setPracticalGrades([]);
        return;
      }

      const grades = await getPracticalGrades({
        disciplina_id: selectedDisciplina,
        turma_id: selectedTurma || undefined,
      });
      setPracticalGrades(grades);
      const allGrades = await getGrades();
      const turmaCourseId = turmas.find((t) => t.id === selectedTurma)?.course_id;
      const manualGradesForDisc = filterManualProvaGradesForDisciplina(allGrades, selectedDisciplina);

      const filteredStudents = getFilteredStudents();
      const gradesMap = new Map<string, StudentGradeSummary>();

      for (const student of filteredStudents) {
        try {
          const calculated = await calculateStudentGrade(getGradeStudentId(student), selectedDisciplina);
          if (calculated) {
            const manualProva = pickManualProvaScoreFromLoadedGrades(manualGradesForDisc, student, {
              turmaCourseId: turmaCourseId || null,
            });
            gradesMap.set(student.id, mergeStudentGradeSummaryWithManualProva(calculated, manualProva));
          }
        } catch (e) {
          console.error(`Error calculating grade for student ${student.id}:`, e);
        }
      }
      setCalculatedGrades(gradesMap);
    };

    loadGrades();
  }, [selectedDisciplina, selectedTurma, students, allEnrollments, launchAllowedStatusIds, filterText, turmas, refreshGradesTrigger, getGradeStudentId]);

  const getTurmaName = (id?: string) => turmas.find((t) => t.id === id)?.name || '-';

  const studentFilterCtx: NotasPraticasStudentFilterCtx = useMemo(
    () => ({
      selectedDisciplina,
      selectedCurso: turmas.find((t) => t.id === selectedTurma)?.course_id || '',
      selectedTurma,
      allEnrollments,
      turmas,
      launchAllowedStatusIds,
      statusIdToName: enrollmentStatusIdToName,
      filterText,
    }),
    [
      selectedDisciplina,
      selectedTurma,
      turmas,
      allEnrollments,
      launchAllowedStatusIds,
      enrollmentStatusIdToName,
      filterText,
    ]
  );

  const handleTurmaChange = (turmaId: string) => {
    setSelectedTurma(turmaId);
  };

  const getFilteredStudents = useCallback(
    () => filterNotasPraticasStudentsList(students, practicalGrades, studentFilterCtx),
    [students, practicalGrades, studentFilterCtx]
  );

  // Se houver turma selecionada, restringe disciplinas ao curso da turma.
  const availableDisciplinas = useMemo(() => {
    if (!selectedTurma) return disciplinas;
    const turma = turmas.find((t) => t.id === selectedTurma);
    const turmaCourseId = turma?.course_id;
    if (!turmaCourseId) return disciplinas;
    return disciplinas.filter((d) => d.course_id === turmaCourseId);
  }, [disciplinas, turmas, selectedTurma]);

  useEffect(() => {
    if (availableDisciplinas.length === 0) return;
    const selectedStillAvailable = availableDisciplinas.some((d) => d.id === selectedDisciplina);
    if (!selectedStillAvailable) setSelectedDisciplina(availableDisciplinas[0].id);
  }, [availableDisciplinas, selectedDisciplina]);

  const getStudentPracticalGrade = useCallback((student: StudentItem): PracticalGrade | undefined => {
    const gradeStudentId = getGradeStudentId(student);
    return practicalGrades.find((g) => g.student_id === gradeStudentId && g.disciplina_id === selectedDisciplina);
  }, [getGradeStudentId, practicalGrades, selectedDisciplina]);

  const handleStartEdit = (studentId: string) => {
    const student = students.find((s) => s.id === studentId);
    if (!student) return;
    const existing = getStudentPracticalGrade(student);
    setEditGrade(existing?.grade?.toString() || '');
    setEditObservations(existing?.observations || '');
    setEditingStudent(studentId);
  };

  const handleSaveGrade = async (studentId: string) => {
    if (!selectedDisciplina) return;
    const student = students.find((s) => s.id === studentId);
    if (!student) return;
    const gradeStudentId = getGradeStudentId(student);

    setSaving(studentId);
    try {
      const trimmed = editGrade.trim();
      let ok = false;
      if (!trimmed) {
        // Permite salvar sem valor removendo a nota prática atual.
        const existing = getStudentPracticalGrade(student);
        ok = existing ? await deletePracticalGrade(existing.id) : true;
      } else {
        const gradeValue = parseFloat(trimmed);
        if (Number.isNaN(gradeValue) || gradeValue < 0 || gradeValue > 10) {
          alert('Digite uma nota válida entre 0 e 10, ou deixe em branco para remover.');
          return;
        }
        const result = await upsertPracticalGrade({
          student_id: gradeStudentId,
          disciplina_id: selectedDisciplina,
          turma_id: selectedTurma || undefined,
          grade: gradeValue,
          observations: editObservations || undefined,
        });
        ok = !!result;
      }

      if (ok) {
        const grades = await getPracticalGrades({
          disciplina_id: selectedDisciplina,
          turma_id: selectedTurma || undefined,
        });
        setPracticalGrades(grades);
        setRefreshGradesTrigger((t) => t + 1);
        setEditingStudent(null);
      } else {
        alert('Erro ao salvar nota');
      }
    } finally {
      setSaving(null);
    }
  };

  const handleCancelEdit = () => {
    setEditingStudent(null);
    setEditGrade('');
    setEditObservations('');
  };

  const handleRemoveGrade = async (studentId: string) => {
    if (!selectedDisciplina) return;
    const student = students.find((s) => s.id === studentId);
    if (!student) return;
    const existing = getStudentPracticalGrade(student);
    if (!existing?.id) {
      setEditGrade('');
      setEditingStudent(null);
      return;
    }

    setSaving(studentId);
    try {
      const ok = await deletePracticalGrade(existing.id);
      if (!ok) {
        alert('Erro ao remover nota');
        return;
      }

      const grades = await getPracticalGrades({
        disciplina_id: selectedDisciplina,
        turma_id: selectedTurma || undefined,
      });
      setPracticalGrades(grades);
      setRefreshGradesTrigger((t) => t + 1);
      setEditGrade('');
      setEditObservations('');
      setEditingStudent(null);
    } finally {
      setSaving(null);
    }
  };

  const getGradeColor = (grade: number | null | undefined): string => {
    if (grade == null) return 'text-gray-400';
    if (grade >= 7) return 'text-green-600';
    if (grade >= 5) return 'text-yellow-600';
    return 'text-red-600';
  };

  const filteredStudents = getFilteredStudents();
  const currentDisciplina = disciplinas.find((d) => d.id === selectedDisciplina);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <CalculatorIcon className="w-7 h-7 text-orange-500" />
            Notas Práticas
          </h1>
          <p className="text-gray-600 text-sm mt-1">
            Lançamento de notas práticas para as suas disciplinas
          </p>
        </div>
      </div>

      {disciplinas.length === 0 ? (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6 text-center">
          <ExclamationCircleIcon className="w-12 h-12 text-yellow-500 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-yellow-800">Nenhuma disciplina com nota prática</h3>
          <p className="text-yellow-700 text-sm mt-1">
            {teacherDisciplinaIds.length === 0
              ? 'Você não está vinculado a disciplinas ou nenhuma das suas disciplinas possui nota prática. Peça à coordenação para configurar nas Disciplinas.'
              : 'Nenhuma das suas disciplinas possui nota prática habilitada. Peça à coordenação para ativar em Disciplinas.'}
          </p>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Turma</label>
                <select
                  value={selectedTurma}
                  onChange={(e) => handleTurmaChange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                >
                  <option value="">Todas as turmas</option>
                  {turmas.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Disciplina</label>
                <select
                  value={selectedDisciplina}
                  onChange={(e) => setSelectedDisciplina(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                >
                  {availableDisciplinas.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Buscar aluno</label>
                <div className="relative">
                  <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Nome, CPF ou email..."
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {currentDisciplina && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 text-sm text-blue-800 flex items-center gap-2">
              <AcademicCapIcon className="w-5 h-5 shrink-0" />
              <span>
                <strong>{currentDisciplina.name}</strong> - Composição:{' '}
                {currentDisciplina.grade_composition === 'prova_only' && ' Apenas Prova'}
                {currentDisciplina.grade_composition === 'pratica_only' && ' Apenas Prática'}
                {currentDisciplina.grade_composition === 'mixed' &&
                  ' Prova (50%) + Prática (50%) — média entre as duas'}
              </span>
            </div>
          )}

          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">Aluno</th>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">Turma</th>
                  <th className="text-center px-4 py-3 text-sm font-semibold text-gray-700">Nota Prática</th>
                  <th className="text-center px-4 py-3 text-sm font-semibold text-gray-700">Nota Prova</th>
                  <th className="text-center px-4 py-3 text-sm font-semibold text-gray-700">Bônus</th>
                  <th className="text-center px-4 py-3 text-sm font-semibold text-gray-700">Nota Final</th>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">Observações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                      Nenhum aluno encontrado
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student) => {
                    const practicalGrade = getStudentPracticalGrade(student);
                    const calculated = calculatedGrades.get(student.id);
                    const isEditing = editingStudent === student.id;
                    return (
                      <tr key={student.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-800">{student.name}</div>
                          <div className="text-xs text-gray-500">{student.email}</div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {getStudentTurmaLabelForNotasFilter(student, turmas, studentFilterCtx)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {isEditing ? (
                            <input
                              type="number"
                              min="0"
                              max="10"
                              step="0.1"
                              value={editGrade}
                              onChange={(e) => setEditGrade(e.target.value)}
                              className="w-20 px-2 py-1 border border-orange-300 rounded text-center focus:ring-2 focus:ring-orange-500"
                              autoFocus
                            />
                          ) : (
                            (() => {
                              const hasGrade = practicalGrade?.grade != null;
                              return (
                            <button
                              onClick={() => handleStartEdit(student.id)}
                              title={hasGrade ? 'Clique para editar a nota prática' : 'Clique para lançar a nota prática'}
                              className={`inline-flex items-center justify-center min-w-20 px-3 py-1.5 rounded-md border transition-colors ${
                                hasGrade
                                  ? `border-transparent ${getGradeColor(practicalGrade?.grade)} hover:underline`
                                  : 'border-orange-300 bg-orange-50 text-orange-700 font-semibold hover:bg-orange-100'
                              }`}
                            >
                              {practicalGrade?.grade?.toFixed(1) ?? 'Lançar'}
                            </button>
                              );
                            })()
                          )}
                        </td>
                        <td className={`px-4 py-3 text-center font-semibold ${getGradeColor(calculated?.nota_prova)}`}>
                          {calculated?.nota_prova?.toFixed(1) ?? '-'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {(calculated?.total_bonus ?? 0) > 0 ? (
                            <span className="text-green-600 font-medium">+{calculated!.total_bonus.toFixed(1)}</span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className={`px-4 py-3 text-center font-bold text-lg ${getGradeColor(calculated?.media_final)}`}>
                          {calculated?.media_final?.toFixed(1) ?? '-'}
                        </td>
                        <td className="px-4 py-3">
                          {isEditing ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={editObservations}
                                onChange={(e) => setEditObservations(e.target.value)}
                                placeholder="Observações..."
                                className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm min-w-0"
                              />
                              <button
                                onClick={() => handleSaveGrade(student.id)}
                                disabled={saving === student.id}
                                className="p-1.5 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50 shrink-0"
                              >
                                {saving === student.id ? (
                                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  <CheckCircleIcon className="w-4 h-4" />
                                )}
                              </button>
                              {practicalGrade?.id && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveGrade(student.id)}
                                  disabled={saving === student.id}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-red-500 text-white rounded hover:bg-red-600 disabled:opacity-50 text-xs font-medium shrink-0"
                                >
                                  <TrashIcon className="w-3.5 h-3.5" />
                                  Remover nota
                                </button>
                              )}
                              <button onClick={handleCancelEdit} className="p-1.5 bg-gray-400 text-white rounded hover:bg-gray-500 shrink-0">
                                ✕
                              </button>
                            </div>
                          ) : (
                            <span className="text-sm text-gray-500">{practicalGrade?.observations ?? '-'}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
