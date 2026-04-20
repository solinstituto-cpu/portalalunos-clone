import { useState, useEffect } from 'react';
import {
  getCourses,
  getTurmas,
  getAllStudentUsers,
  getAllEnrollments,
  type CourseItem,
  type TurmaItem,
  type StudentUserItem,
  type StudentEnrollment,
} from '../lib/supabaseService';
import {
  getSchoolSettings,
  enrollmentProgramDisplayForId,
  resolveEnrollmentProgramTypes,
  resolveEnrollmentAttendanceTypes,
} from '../features/documentos/services/documentService';
import type { EnrollmentProgramTypeConfig } from '../features/documentos/types';
import { getTemplateMessage } from '../lib/whatsappUtils';
import { WhatsAppButton } from '../components/WhatsAppButton';

/** Página apenas de listagem e filtros. Cadastro e edição somente em Usuários (perfil Aluno). Fonte única: users com role student/aluno. */
export default function Alunos() {
  const [alunos, setAlunos] = useState<StudentUserItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [turmas, setTurmas] = useState<TurmaItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCourseId, setFilterCourseId] = useState('');
  const [filterTurmaId, setFilterTurmaId] = useState('');
  const [filterPhone, setFilterPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [whatsappTemplates, setWhatsappTemplates] = useState<{ key: string; label: string; message: string }[] | undefined>(undefined);
  const [allEnrollments, setAllEnrollments] = useState<StudentEnrollment[]>([]);
  const [enrollmentProgramTypes, setEnrollmentProgramTypes] = useState<EnrollmentProgramTypeConfig[]>([]);
  const [enrollmentAttendanceTypes, setEnrollmentAttendanceTypes] = useState<EnrollmentProgramTypeConfig[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [alunosData, coursesData, turmasData] = await Promise.all([
      getAllStudentUsers(),
      getCourses(),
      getTurmas()
    ]);
    setAlunos(alunosData);
    setCourses(coursesData);
    setTurmas(turmasData);

    const [enrollmentsData, schoolSettings] = await Promise.all([
      getAllEnrollments(),
      getSchoolSettings(),
    ]);
    setAllEnrollments(enrollmentsData);
    setEnrollmentProgramTypes(resolveEnrollmentProgramTypes(schoolSettings));
    setEnrollmentAttendanceTypes(resolveEnrollmentAttendanceTypes(schoolSettings));
    setWhatsappTemplates(schoolSettings?.whatsapp_templates);
    setLoading(false);
  };

  const getCourseNameById = (courseId?: string | null) => {
    if (!courseId) return '-';
    return courses.find(c => c.id === courseId)?.name || '-';
  };

  const getTurmaNameById = (turmaId?: string | null) => {
    if (!turmaId) return '-';
    return turmas.find(t => t.id === turmaId)?.name || '-';
  };

  const getProgramTypeConfig = (typeId?: string | null) => {
    if (!typeId) return null;
    return enrollmentProgramTypes.find((t) => t.id === typeId) || null;
  };

  const getAttendanceTypeConfig = (typeId?: string | null) => {
    if (!typeId) return null;
    return enrollmentAttendanceTypes.find((t) => t.id === typeId) || null;
  };

  const getEnrollmentsForStudent = (userId: string) => {
    const aluno = alunos.find((a) => a.id === userId);
    return allEnrollments.filter((e) =>
      e.user_id === userId ||
      e.student_id === userId ||
      (aluno?.student_id != null && e.student_id === aluno.student_id)
    );
  };

  const extraEnrollmentTypeForTurma = (aluno: StudentUserItem, turmaId: string): 'complete' | 'by_disciplina' | undefined => {
    if (!Array.isArray(aluno.turma_ids) || !Array.isArray(aluno.enrollments_extra)) return undefined;
    const idx = aluno.turma_ids.indexOf(turmaId);
    if (idx < 0) return undefined;
    const t = aluno.enrollments_extra[idx]?.enrollment_type;
    if (t === 'complete' || t === 'by_disciplina') return t;
    return undefined;
  };

  const enrollmentCoversAllTurmaDisciplinas = (disciplinaIds: string[], turmaId?: string | null): boolean => {
    if (!turmaId) return false;
    const turma = turmas.find((t) => t.id === turmaId);
    if (!turma) return false;
    const turmaDisciplinaIds = (
      Array.isArray(turma.disciplina_ids) && turma.disciplina_ids.length > 0
        ? turma.disciplina_ids
        : (turma.disciplina_id ? [turma.disciplina_id] : [])
    ).filter(Boolean);
    if (turmaDisciplinaIds.length === 0 || disciplinaIds.length === 0) return false;
    const set = new Set(disciplinaIds);
    return turmaDisciplinaIds.every((id) => set.has(id));
  };

  const resolveEnrollmentMode = (aluno: StudentUserItem, enrollment: StudentEnrollment): 'complete' | 'by_disciplina' => {
    const disciplinaIds = Array.isArray(enrollment.disciplina_ids)
      ? enrollment.disciplina_ids.filter(Boolean)
      : [];
    const turmaId = enrollment.turma_id || aluno.turma_id || null;
    const fromExtra = extraEnrollmentTypeForTurma(aluno, turmaId || '');
    if (fromExtra === 'complete') return 'complete';
    if (fromExtra === 'by_disciplina') return 'by_disciplina';
    if (disciplinaIds.length === 0) return 'complete';
    if (enrollmentCoversAllTurmaDisciplinas(disciplinaIds, turmaId)) return 'complete';
    return 'by_disciplina';
  };

  const filteredAlunos = alunos
    .filter((a) => {
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase().trim();
        if (!a.name?.toLowerCase().includes(q) && !a.email?.toLowerCase().includes(q)) return false;
      }
      if (filterCourseId) {
        const match = a.course_id === filterCourseId || (Array.isArray(a.course_ids) && a.course_ids.includes(filterCourseId));
        if (!match) return false;
      }
      if (filterTurmaId) {
        const match = a.turma_id === filterTurmaId || (Array.isArray(a.turma_ids) && a.turma_ids.includes(filterTurmaId));
        if (!match) return false;
      }
      if (filterPhone.trim()) {
        const q = filterPhone.toLowerCase().trim();
        if (!a.phone?.toLowerCase().includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base' }));

  const exportCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Nome', 'Email', 'CPF', 'Telefone', 'Curso', 'Turma', 'Tipo de curso', 'Modalidade', 'Matrícula', 'Status'];
    const rows = filteredAlunos.map((a) => {
      const enrollments = getEnrollmentsForStudent(a.id);
      const first = enrollments[0];
      const program = enrollmentProgramDisplayForId(first?.enrollment_program_type, enrollmentProgramTypes).label || '-';
      const attendance = enrollmentProgramDisplayForId(first?.enrollment_attendance_type, enrollmentAttendanceTypes).label || '-';
      const enrollmentKind = first ? (resolveEnrollmentMode(a, first) === 'complete' ? 'Completa' : 'Por disciplina') : '-';

      return [
        a.name || '',
        a.email || '',
        a.cpf || '-',
        a.phone || '',
        getCourseNameById(a.course_id),
        getTurmaNameById(a.turma_id),
        program,
        attendance,
        enrollmentKind,
        (a.status === 'active' || a.status === 'ativo') ? 'Ativo' : 'Inativo'
      ];
    });
    const csv = BOM + [headers.join(';'), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `alunos_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const ativos = alunos.filter(a => a.status === 'active' || a.status === 'ativo').length;
  const inativos = alunos.filter(a => a.status !== 'active' && a.status !== 'ativo').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Gestão de Alunos</h1>
        <p className="text-gray-600 text-sm mt-1">
          Listagem e filtros. Cadastro e edição apenas em <strong>Usuários</strong> (perfil Aluno). Fonte única: usuários com perfil aluno.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-lg shadow-sm text-center">
          <div className="text-2xl font-bold text-green-600">{ativos}</div>
          <div className="text-sm text-gray-500">Ativos</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm text-center">
          <div className="text-2xl font-bold text-gray-600">{inativos}</div>
          <div className="text-sm text-gray-500">Inativos</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm text-center">
          <div className="text-2xl font-bold text-orange-600">{alunos.length}</div>
          <div className="text-sm text-gray-500">Total</div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="Buscar por nome ou email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          />
          <select
            value={filterCourseId}
            onChange={(e) => setFilterCourseId(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          >
            <option value="">Curso: Todos</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select
            value={filterTurmaId}
            onChange={(e) => setFilterTurmaId(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          >
            <option value="">Turma: Todas</option>
            {turmas.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Filtrar por telefone..."
            value={filterPhone}
            onChange={(e) => setFilterPhone(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          />
        </div>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-sm text-gray-500">{filteredAlunos.length} aluno(s) listado(s)</span>
          {filteredAlunos.length > 0 && (
            <button
              type="button"
              onClick={exportCSV}
              className="px-4 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 text-sm font-medium"
            >
              📥 Exportar CSV
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        {filteredAlunos.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <div className="text-4xl mb-4">👨‍🎓</div>
            <p>{searchTerm ? 'Nenhum aluno encontrado.' : 'Nenhum aluno cadastrado ainda.'}</p>
            <p className="text-sm mt-2">Cadastre em Usuários com perfil Aluno.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-orange-500 to-amber-500 text-white">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-medium">Nome</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Email</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">CPF</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Telefone</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Curso</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Turma</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Indicadores</th>
                  <th className="px-6 py-3 text-left text-sm font-medium">Status</th>
                  <th className="px-6 py-3 text-left text-sm font-medium" style={{ width: 100 }}>WhatsApp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredAlunos.map((aluno) => (
                  <tr key={aluno.id} className="hover:bg-orange-50">
                    {(() => {
                      const enrollments = getEnrollmentsForStudent(aluno.id);
                      const programIndicators = new Map<string, { name: string; color?: string }>();
                      const attendanceIndicators = new Map<string, { name: string; color?: string }>();
                      let hasComplete = false;
                      let hasByDisciplina = false;

                      for (const e of enrollments) {
                        const programConfig = getProgramTypeConfig(e.enrollment_program_type);
                        if (programConfig) {
                          programIndicators.set(programConfig.id, { name: programConfig.name, color: programConfig.color });
                        }
                        const attendanceConfig = getAttendanceTypeConfig(e.enrollment_attendance_type);
                        if (attendanceConfig) {
                          attendanceIndicators.set(attendanceConfig.id, { name: attendanceConfig.name, color: attendanceConfig.color });
                        }
                        if (resolveEnrollmentMode(aluno, e) === 'by_disciplina') hasByDisciplina = true;
                        else hasComplete = true;
                      }

                      return (
                        <>
                    <td className="px-6 py-4 font-medium text-gray-900">{aluno.name}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{aluno.email}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{aluno.cpf || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{aluno.phone || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{getCourseNameById(aluno.course_id)}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{getTurmaNameById(aluno.turma_id)}</td>
                    <td className="px-6 py-4 text-xs text-gray-700">
                      <div className="flex flex-wrap gap-1.5 max-w-[320px]">
                        {[...programIndicators.values()].map((item) => (
                          <span
                            key={`program-${item.name}`}
                            className="inline-flex px-2 py-0.5 rounded-full border text-[11px] font-medium"
                            style={{
                              backgroundColor: `${item.color || '#2563eb'}20`,
                              borderColor: item.color || '#2563eb',
                              color: item.color || '#2563eb',
                            }}
                          >
                            Tipo: {item.name}
                          </span>
                        ))}
                        {[...attendanceIndicators.values()].map((item) => (
                          <span
                            key={`attendance-${item.name}`}
                            className="inline-flex px-2 py-0.5 rounded-full border text-[11px] font-medium"
                            style={{
                              backgroundColor: `${item.color || '#7c3aed'}20`,
                              borderColor: item.color || '#7c3aed',
                              color: item.color || '#7c3aed',
                            }}
                          >
                            Modalidade: {item.name}
                          </span>
                        ))}
                        {hasComplete && (
                          <span className="inline-flex px-2 py-0.5 rounded-full border text-[11px] font-medium bg-emerald-50 text-emerald-700 border-emerald-300">
                            Matrícula: Completa
                          </span>
                        )}
                        {hasByDisciplina && (
                          <span className="inline-flex px-2 py-0.5 rounded-full border text-[11px] font-medium bg-orange-50 text-orange-700 border-orange-300">
                            Matrícula: Por disciplina
                          </span>
                        )}
                        {enrollments.length === 0 && <span className="text-gray-400">-</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        (aluno.status === 'active' || aluno.status === 'ativo') ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {(aluno.status === 'active' || aluno.status === 'ativo') ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <WhatsAppButton
                        phone={aluno.phone || ''}
                        message={getTemplateMessage(whatsappTemplates, 'aluno_recado', { nome: aluno.name || '' })}
                        title="Recado geral"
                      />
                    </td>
                        </>
                      );
                    })()}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
