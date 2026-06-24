import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  getDefaultPermissions, type SystemUserItem, type UserRole, type UserPermission,
  sanitizeUserForStorage, safeSetItem, currentUserHasPermission, logGestaoAuditoria,
  getCurrentUser,
} from '../lib/storage';
import { supabase } from '../lib/supabase';
import { getAuthToken } from '../lib/authToken';
import { isVercelPortal } from '../lib/vercelFinance';
import { setPasswordViaApi } from '../lib/setPasswordApi';
import { getCourses, getTurmas, getDisciplinas, getStudent, getStudents, upsertStudent, deleteStudent, 
  getStudentEnrollments, upsertTurma, upsertTeacher, getEnrollmentsFromTable, upsertStudentEnrollment,
  uploadProfilePhoto, MAX_PHOTO_SIZE_MB, getEnrollmentStatuses, getUsers as getUsersFromSupabase, getAllEnrollments,
  parseEnrollmentProgramType,
  type CourseItem, type TurmaItem, type DisciplinaItem, type EnrollmentStatus, type StudentEnrollment, type StudentItem,
} from '../lib/supabaseService';
import { getSchoolSettings, resolveEnrollmentAttendanceTypes, resolveEnrollmentProgramTypes } from '../features/documentos/services/documentService';
import { toCanonicalUserRole } from '../lib/roleNormalization';
import {
  ALL_MODULES,
  getDefaultModulesByRole,
  normalizeModulesAccess,
  type ModuleKey,
} from '../lib/modulePermissions';
import type { EnrollmentProgramTypeConfig } from '../features/documentos/types';
import { disciplinaIdsOverlap, enrollmentDisciplinaConflictMessage } from '../lib/enrollmentDisciplinaUtils';
import { buildEnrollmentStatusNameMap, isEnrollmentStatusCanceled } from '../lib/enrollmentLaunchFilter';
import EnrollmentStatusHistory from '../components/EnrollmentStatusHistory';
import StudentFinanceHistory from '../components/StudentFinanceHistory';
import DeactivateEnrollmentModal from '../components/DeactivateEnrollmentModal';
import EnrollmentLifecycleHistoryModal from '../components/EnrollmentLifecycleHistoryModal';
import AdjustEnrollmentFinanceModal from '../components/AdjustEnrollmentFinanceModal';
import {
  assessEnrollmentsBatch,
  deactivateEnrollment,
  removeEnrollmentCompletely,
  type EnrollmentLifecycleAssessment,
} from '../lib/enrollmentLifecycleService';
import { sendMatriculaCongratulationsEmail } from '../lib/matriculaEmailService';

// Mapeamento de roles: Frontend (português) <-> Supabase (inglês)
const ROLE_TO_SUPABASE: Record<string, string> = {
  'admin': 'admin',
  'coordenador': 'coordinator',
  'funcionario': 'staff',
  'secretaria': 'secretary',
  'professor': 'teacher',
  'aluno': 'student'
};

const ROLE_FROM_SUPABASE: Record<string, UserRole> = {
  'admin': 'admin',
  'coordinator': 'coordenador',
  'staff': 'funcionario',
  'secretary': 'secretaria',
  'teacher': 'professor',
  'student': 'aluno'
};

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrador',
  coordenador: 'Coordenador',
  funcionario: 'Funcionário',
  secretaria: 'Secretária',
  professor: 'Professor',
  aluno: 'Aluno'
};

const PERMISSION_LABELS: Record<UserPermission, string> = {
  users_manage: 'Gerenciar Usuários',
  courses_manage: 'Gerenciar Cursos',
  students_manage: 'Gerenciar Alunos',
  teachers_manage: 'Gerenciar Professores',
  schedule_manage: 'Gerenciar Agenda',
  materials_manage: 'Gerenciar Materiais',
  exams_manage: 'Gerenciar Provas',
  exams_view: 'Visualizar Provas',
  rooms_manage: 'Gerenciar Salas',
  reports_view: 'Ver Relatórios',
  financial_manage: 'Gerenciar Financeiro',
  students_view: 'Visualizar Alunos',
  schedule_view: 'Visualizar Agenda',
  materials_view: 'Visualizar Materiais',
  courses_view: 'Visualizar Cursos',
  sales_refund: 'Estornar Vendas',
  delete_professionals: 'Excluir Profissionais',
  delete_patients: 'Excluir Pacientes',
  delete_appointments: 'Excluir Consultas',
  delete_movements: 'Excluir Movimentações',
  delete_categories: 'Excluir Categorias',
  delete_students: 'Excluir Alunos',
  delete_courses: 'Excluir Cursos',
  delete_disciplines: 'Excluir Disciplinas',
  delete_classes: 'Excluir Turmas',
  delete_rooms: 'Excluir Salas',
  delete_materials: 'Excluir Materiais',
  delete_exams: 'Excluir Provas',
  student_preview: 'Visualizar como Aluno',
  secretaria_manage: 'Gerenciar Secretaria',
  holidays_manage: 'Gerenciar Férias e Feriados',
  delete_holidays: 'Excluir Férias e Feriados',
  products_edit: 'Editar Produtos',
  products_delete: 'Excluir Produtos',
  professionals_edit: 'Editar Profissionais',
  professionals_delete: 'Excluir Profissionais',
  config_escola: 'Configurações da Escola'
};

type LocalEnrollmentType = 'complete' | 'by_disciplina';

/** Restaura o rádio "completa / por disciplina" a partir de `students.enrollments_extra` (compatível com dados antigos). */
function enrollmentTypeFromStudentRow(
  turmaId: string,
  disciplinaIds: string[],
  student: StudentItem | null | undefined
): LocalEnrollmentType {
  const tids = Array.isArray(student?.turma_ids) ? student.turma_ids : [];
  const extra = Array.isArray(student?.enrollments_extra) ? student.enrollments_extra : [];
  const idx = tids.indexOf(turmaId);
  const kind = idx >= 0 ? extra[idx]?.enrollment_type : undefined;
  if (kind === 'complete' || kind === 'by_disciplina') return kind;
  return disciplinaIds.length > 0 ? 'by_disciplina' : 'complete';
}

function programTypeFromRow(
  turmaId: string,
  enrollment: Pick<StudentEnrollment, 'enrollment_program_type'>,
  student: StudentItem | null | undefined
): string {
  const fromTable = enrollment.enrollment_program_type;
  if (fromTable != null && String(fromTable).trim()) return parseEnrollmentProgramType(fromTable);
  const tids = Array.isArray(student?.turma_ids) ? student.turma_ids : [];
  const extra = Array.isArray(student?.enrollments_extra) ? student.enrollments_extra : [];
  const idx = tids.indexOf(turmaId);
  if (idx >= 0) return parseEnrollmentProgramType(extra[idx]?.enrollment_program_type);
  return 'curso_livre';
}

function attendanceTypeFromRow(
  turmaId: string,
  enrollment: Pick<StudentEnrollment, 'enrollment_attendance_type'>,
  student: StudentItem | null | undefined
): string {
  const fromTable = enrollment.enrollment_attendance_type;
  if (fromTable != null && String(fromTable).trim()) return String(fromTable).trim();
  const tids = Array.isArray(student?.turma_ids) ? student.turma_ids : [];
  const extra = Array.isArray(student?.enrollments_extra) ? student.enrollments_extra : [];
  const idx = tids.indexOf(turmaId);
  if (idx >= 0) {
    const v = (extra[idx] as { enrollment_attendance_type?: unknown } | undefined)?.enrollment_attendance_type;
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return 'presencial';
}

function disciplinaIdsPersistedForDb(e: {
  enrollmentType: LocalEnrollmentType;
  disciplinaIds: string[];
}): string[] {
  if (e.enrollmentType === 'complete' && (!e.disciplinaIds || e.disciplinaIds.length === 0)) return [];
  return [...(e.disciplinaIds || [])];
}

function buildEnrollmentsExtraPayload(
  enrollments: Array<{ enrollmentType: LocalEnrollmentType; disciplinaIds: string[]; programType: string; attendanceType: string }>
) {
  return enrollments.map((e) => ({
    disciplina_ids: disciplinaIdsPersistedForDb(e),
    enrollment_type: e.enrollmentType,
    enrollment_program_type: e.programType ?? 'curso_livre',
    enrollment_attendance_type: e.attendanceType ?? 'presencial',
  }));
}

/** Excluir linha na lista de usuários: admin, ou permissão explícita. */
function canExcluirUsuarioNoPainel(): boolean {
  const r = typeof window !== 'undefined' ? toCanonicalUserRole(localStorage.getItem('role') || '') : '';
  return r === 'admin' || currentUserHasPermission('users_manage') || currentUserHasPermission('delete_students');
}

export default function Usuarios() {
  const [users, setUsers] = useState<SystemUserItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<SystemUserItem | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('');
  const [enrollmentModeFilter, setEnrollmentModeFilter] = useState<'' | 'complete' | 'by_disciplina'>('');
  const [activeTab, setActiveTab] = useState<UserRole | 'todos'>('todos');
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const location = useLocation();
  const navigate = useNavigate();
  const [turmas, setTurmas] = useState<TurmaItem[]>([]);
  const [disciplinas, setDisciplinas] = useState<DisciplinaItem[]>([]);
  const [enrollments, setEnrollments] = useState<Array<{ 
    id?: string;
    courseId: string; 
    turmaId: string; 
    enrollmentType: 'complete' | 'by_disciplina';
    disciplinaIds: string[];
    programType: string;
    attendanceType: string;
    statusId?: string; // Status da matrícula
    // Campos financeiros por matrícula
    numParcelas: number | '';
    dataInicioPrevista: string;
    dataVencimento: string;
    diaVencimentoParcelas: number | '';
    valorSemDesconto: number | '';
    valorComDesconto: number | '';
    valorMatricula: number | '';
    duracaoMeses: string;
    numeroSemestres: number | '';
    quantidadeAulas: number | '';
    vendidoPor: string;
    /** Texto para contratos ({{MATRICULA_CURSO}}); vazio = usa nome do curso selecionado. */
    matriculaCurso: string;
  }>>([]);
  const [enrollmentStatuses, setEnrollmentStatuses] = useState<EnrollmentStatus[]>([]);
  const [enrollmentProgramTypes, setEnrollmentProgramTypes] = useState<EnrollmentProgramTypeConfig[]>(() =>
    resolveEnrollmentProgramTypes(null)
  );
  const [enrollmentAttendanceTypes, setEnrollmentAttendanceTypes] = useState<EnrollmentProgramTypeConfig[]>(() =>
    resolveEnrollmentAttendanceTypes(null)
  );
  const [enrollmentModeByUser, setEnrollmentModeByUser] = useState<Record<string, { complete: number; byDisciplina: number }>>({});
  const [matriculaEmailSendingKey, setMatriculaEmailSendingKey] = useState<string | null>(null);
  const [enrollmentLifecycleChecks, setEnrollmentLifecycleChecks] = useState<
    Record<string, EnrollmentLifecycleAssessment>
  >({});
  const [enrollmentLifecycleLoading, setEnrollmentLifecycleLoading] = useState(false);
  const [deactivateModal, setDeactivateModal] = useState<{
    idx: number;
    enrollmentId: string;
    turmaId: string;
  } | null>(null);
  const [deactivateSaving, setDeactivateSaving] = useState(false);
  const [historyModal, setHistoryModal] = useState<{
    enrollmentId?: string;
    turmaName?: string;
  } | null>(null);
  const [removingEnrollmentKey, setRemovingEnrollmentKey] = useState<string | null>(null);
  const [financialAdjustModal, setFinancialAdjustModal] = useState<{
    idx: number;
    enrollmentId: string;
    turmaName?: string;
    planNumParcelas: number;
    planValorParcela: number;
  } | null>(null);

  // Form state
  const [formData, setFormData] = useState<{
    username: string;
    email: string;
    password: string;
    name: string;
    role: UserRole;
    permissions: UserPermission[];
    phone: string;
    cpf: string;
    rg: string;
    address: string;
    streetNumber: string;
    complement: string;
    neighborhood: string;
    city: string;
    state: string;
    zipCode: string;
    department: string;
    isActive: boolean;
    courseId: string; // Curso principal (compatibilidade)
    courseIds: string[]; // Múltiplos cursos
    turmaId: string;
    enrolledDisciplinas: string[];
    materialsAccess: boolean;
    materialsBlockMessage: string;
    photoUrl: string; // Foto do perfil (base64 ou URL)
    birthDate: string; // Data de nascimento (aluno) — usada pelo Notificador de aniversário
    // Observações internas (qualquer usuário)
    notes: string;
    // Responsável financeiro (aluno: quem paga o curso)
    hasRespFinanceiro: boolean;
    respFinanceiroNome: string;
    respFinanceiroCpf: string;
    respFinanceiroPhone: string;
    respFinanceiroEmail: string;
    respFinanceiroParentesco: string;
    /** Whitelist de módulos staff acessíveis. null = padrão por role. */
    modulesAccess: ModuleKey[] | null;
  }>({
    username: '',
    email: '',
    password: '',
    name: '',
    role: 'funcionario',
    permissions: [],
    phone: '',
    cpf: '',
    rg: '',
    address: '',
    streetNumber: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: '',
    zipCode: '',
    department: '',
    isActive: true,
    courseId: '',
    courseIds: [],
    turmaId: '',
    enrolledDisciplinas: [],
    materialsAccess: true,
    materialsBlockMessage: '',
    photoUrl: '',
    birthDate: '',
    notes: '',
    hasRespFinanceiro: false,
    respFinanceiroNome: '',
    respFinanceiroCpf: '',
    respFinanceiroPhone: '',
    respFinanceiroEmail: '',
    respFinanceiroParentesco: '',
    modulesAccess: null,
  });

  const photoInputRef = useRef<HTMLInputElement>(null);
  const [pendingPhotoFile, setPendingPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');

  useEffect(() => {
    loadData();
    loadAuxData();
  }, []);

  const loadAuxData = async () => {
    try {
      const [coursesData, turmasData, disciplinasData, statusesData, schoolSettings] = await Promise.all([
        getCourses(),
        getTurmas(),
        getDisciplinas(),
        getEnrollmentStatuses(),
        getSchoolSettings(),
      ]);
      setCourses(coursesData);
      setTurmas(turmasData);
      setDisciplinas(disciplinasData);
      setEnrollmentStatuses(statusesData);
      setEnrollmentProgramTypes(resolveEnrollmentProgramTypes(schoolSettings));
      setEnrollmentAttendanceTypes(resolveEnrollmentAttendanceTypes(schoolSettings));
    } catch (error) {
      console.error('Erro ao carregar dados auxiliares:', error);
    }
  };

  // Abrir formulário quando vier de Alunos (Novo Aluno ou Editar)
  useEffect(() => {
    const state = location.state as { openNewFormWithRole?: UserRole; editUserId?: string } | null;
    if (!state) return;
    if (state.openNewFormWithRole) {
      resetForm();
      setFormData(prev => ({ ...prev, role: state.openNewFormWithRole! }));
      setShowForm(true);
      setActiveTab(state.openNewFormWithRole);
      setRoleFilter(state.openNewFormWithRole);
      navigate(location.pathname, { replace: true, state: {} });
    } else if (state.editUserId) {
      const user = users.find((u: SystemUserItem) => u.id === state.editUserId!);
      if (user) {
        setFormData({
          username: user.username,
          email: user.email,
          password: '',
          name: user.name,
          role: user.role,
          permissions: [...user.permissions],
          phone: user.phone || '',
          cpf: user.cpf || '',
          rg: user.rg || '',
          address: user.address || '',
          streetNumber: (user as any).street_number || (user as any).streetNumber || '',
          complement: (user as any).complement || '',
          neighborhood: (user as any).neighborhood || '',
          city: user.city || '',
          state: user.state || '',
          zipCode: user.zipCode || '',
          department: user.department || '',
          isActive: user.isActive,
          courseId: user.courseId || '',
          courseIds: user.courseIds || (user.courseId ? [user.courseId] : []),
          turmaId: user.turmaId || '',
          enrolledDisciplinas: user.enrolledDisciplinas || [],
          materialsAccess: user.materialsAccess !== false,
          materialsBlockMessage: user.materialsBlockMessage || '',
          photoUrl: user.photoUrl || '',
          birthDate: user.birthDate ?? '',
          notes: user.notes || '',
          hasRespFinanceiro: false,
          respFinanceiroNome: '',
          respFinanceiroCpf: '',
          respFinanceiroPhone: '',
          respFinanceiroEmail: '',
          respFinanceiroParentesco: '',
          modulesAccess: normalizeModulesAccess((user as { modulesAccess?: unknown }).modulesAccess),
        });
        setEditingUser(user);
        setShowForm(true);
        setActiveTab(user.role);
        setRoleFilter(user.role);
        
        // Carregar enrollments + linha students (tipo de matrícula em enrollments_extra)
        if (user.role === 'aluno') {
          Promise.all([getEnrollmentsFromTable(user.id), getStudent(user.id)]).then(([studentEnrollments, student]) => {
            setEnrollments(studentEnrollments.map(e => ({
              id: e.id,
              courseId: e.course_id,
              turmaId: e.turma_id || '',
              enrollmentType: enrollmentTypeFromStudentRow(e.turma_id || '', e.disciplina_ids || [], student),
              disciplinaIds: e.disciplina_ids || [],
              programType: programTypeFromRow(e.turma_id || '', e, student),
              attendanceType: attendanceTypeFromRow(e.turma_id || '', e, student),
              statusId: e.status_id || undefined,
              numParcelas: e.num_parcelas ?? '',
              dataInicioPrevista: e.data_inicio_prevista ? e.data_inicio_prevista.slice(0, 10) : '',
              dataVencimento: e.data_vencimento ? e.data_vencimento.slice(0, 10) : '',
              diaVencimentoParcelas: e.dia_vencimento_parcelas ?? '',
              valorSemDesconto: e.valor_sem_desconto ?? '',
              valorComDesconto: e.valor_com_desconto ?? '',
              valorMatricula: e.valor_matricula ?? '',
              duracaoMeses: e.duracao_meses != null && e.duracao_meses !== '' ? String(e.duracao_meses) : '',
              numeroSemestres: e.numero_semestres ?? '',
              quantidadeAulas: e.quantidade_aulas ?? '',
              vendidoPor: e.vendido_por ?? '',
              matriculaCurso: (e as { matricula_curso?: string | null }).matricula_curso?.trim() ?? '',
            })));
            if (student) {
              const bd = student.birth_date ? String(student.birth_date).slice(0, 10) : '';
              const st = student as { resp_financeiro_nome?: string | null; resp_financeiro_cpf?: string | null; resp_financeiro_phone?: string | null; resp_financeiro_email?: string | null; resp_financeiro_parentesco?: string | null };
              const hasResp = !!(st.resp_financeiro_nome || st.resp_financeiro_cpf || st.resp_financeiro_phone || st.resp_financeiro_email);
              setFormData(prev => ({
                ...prev,
                birthDate: bd,
                hasRespFinanceiro: hasResp,
                respFinanceiroNome: st.resp_financeiro_nome ?? '',
                respFinanceiroCpf: st.resp_financeiro_cpf ?? '',
                respFinanceiroPhone: st.resp_financeiro_phone ?? '',
                respFinanceiroEmail: st.resp_financeiro_email ?? '',
                respFinanceiroParentesco: st.resp_financeiro_parentesco ?? '',
              }));
            }
          });
        }
      }
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state]);

  const loadData = async () => {
    try {
      // Carregar todos os usuários do Supabase (com paginação para + de 1000)
      const data = await getUsersFromSupabase();
      
      // Mapear para o formato esperado (convertendo role do Supabase para português)
      const mappedUsers: SystemUserItem[] = (data || []).map((u: any) => {
        const role = ROLE_FROM_SUPABASE[u.role] || 'aluno';
        const rawPerm = u.permissions;
        const savedPermissions = rawPerm != null
          ? (Array.isArray(rawPerm) ? rawPerm : (typeof rawPerm === 'string' ? (() => { try { return JSON.parse(rawPerm); } catch { return []; } })() : []))
          : [];
        return {
        id: u.id,
        username: u.email?.split('@')[0] || '',
        email: u.email || '',
        password: u.password || '',
        name: u.name || '',
        role,
        permissions: (savedPermissions && savedPermissions.length > 0) ? savedPermissions : getDefaultPermissions(role),
        isActive: u.status === 'active',
        phone: u.phone || '',
        cpf: u.cpf || '',
        rg: u.rg || '',
        address: u.address || '',
        streetNumber: (u as any).street_number || '',
        complement: (u as any).complement || '',
        neighborhood: (u as any).neighborhood || '',
        city: u.city || '',
        state: u.state || '',
        zipCode: u.zip_code || '',
        courseId: u.course_id || '',
        courseIds: u.course_id ? [u.course_id] : [],
        turmaId: u.turma_id || '',
        enrolledDisciplinas: u.enrolled_disciplinas || [],
        materialsAccess: u.materials_access ?? true,
        materialsBlockMessage: u.materials_block_message || '',
        lastLogin: u.last_login ? new Date(u.last_login).getTime() : undefined,
        createdAt: u.created_at ? new Date(u.created_at).getTime() : Date.now(),
        photoUrl: u.photo_url || '',
        birthDate: u.birth_date ? String(u.birth_date).slice(0, 10) : '',
        notes: u.observacoes || '',
        modulesAccess: normalizeModulesAccess(u.modules_access),
      };
      });

      // Garantir ordenação alfabética por nome no frontend
      mappedUsers.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base' }));
      
      console.log('✅ Usuários carregados do Supabase:', mappedUsers.length);
      setUsers(mappedUsers);

      // Resumo completa vs por disciplina (listagem): mesma regra do cadastro — lê
      // `students.enrollments_extra[].enrollment_type` antes de olhar só disciplina_ids.
      const [allEnrollments, studentsRows] = await Promise.all([getAllEnrollments(), getStudents()]);
      const studentByKey = new Map<string, StudentItem>();
      for (const st of studentsRows || []) {
        studentByKey.set(st.id, st);
        if (st.user_id) studentByKey.set(st.user_id, st);
      }
      const summary: Record<string, { complete: number; byDisciplina: number }> = {};
      (allEnrollments || []).forEach((e: StudentEnrollment) => {
        const key = e.student_id || e.user_id;
        if (!key) return;
        const stu =
          (e.student_id ? studentByKey.get(e.student_id) : undefined) ??
          (e.user_id ? studentByKey.get(e.user_id) : undefined);
        const discIds = Array.isArray(e.disciplina_ids) ? e.disciplina_ids.filter(Boolean) : [];
        const kind = enrollmentTypeFromStudentRow(e.turma_id || '', discIds, stu);
        if (!summary[key]) summary[key] = { complete: 0, byDisciplina: 0 };
        if (kind === 'by_disciplina') summary[key].byDisciplina += 1;
        else summary[key].complete += 1;
      });
      setEnrollmentModeByUser(summary);
    } catch (err) {
      console.error('Erro ao carregar usuários:', err);
    }
  };

  const lifecycleDepsKey = enrollments
    .map((e, idx) => `${e.id || `new-${idx}`}|${e.turmaId}|${(e.disciplinaIds || []).join(',')}`)
    .join(';');

  useEffect(() => {
    if (!editingUser || formData.role !== 'aluno' || enrollments.length === 0) {
      setEnrollmentLifecycleChecks({});
      return;
    }
    let cancelled = false;
    void (async () => {
      setEnrollmentLifecycleLoading(true);
      try {
        const items = enrollments.map((e, idx) => ({
          key: e.id || `idx-${idx}`,
          enrollmentId: e.id,
          turmaId: e.turmaId,
          disciplinaIds: e.disciplinaIds || [],
        }));
        const checks = await assessEnrollmentsBatch(editingUser.id, items);
        if (!cancelled) setEnrollmentLifecycleChecks(checks);
      } finally {
        if (!cancelled) setEnrollmentLifecycleLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [editingUser?.id, formData.role, lifecycleDepsKey]);

  const enrollmentStatusNameMap = buildEnrollmentStatusNameMap(enrollmentStatuses);

  const refreshEnrollmentLifecycleChecks = async () => {
    if (!editingUser || formData.role !== 'aluno' || enrollments.length === 0) return;
    const items = enrollments.map((e, idx) => ({
      key: e.id || `idx-${idx}`,
      enrollmentId: e.id,
      turmaId: e.turmaId,
      disciplinaIds: e.disciplinaIds || [],
    }));
    const checks = await assessEnrollmentsBatch(editingUser.id, items);
    setEnrollmentLifecycleChecks(checks);
  };

  const handleRemoveEnrollment = async (idx: number) => {
    const enrollment = enrollments[idx];
    if (!enrollment) return;

    if (!enrollment.id) {
      setEnrollments(enrollments.filter((_, i) => i !== idx));
      return;
    }

    if (!editingUser) return;

    const key = enrollment.id;
    const check = enrollmentLifecycleChecks[key];
    if (check && !check.canRemove) {
      alert(
        check.blockingReasons.join('\n') ||
          'Não é possível remover esta matrícula. Use "Desativar matrícula" se houver parcelas pagas ou notas.'
      );
      return;
    }

    if (
      !window.confirm(
        check?.hasGrades
          ? 'Remover esta matrícula? As notas já lançadas permanecem no histórico acadêmico. Parcelas pendentes serão canceladas e removidas do financeiro.'
          : 'Remover esta matrícula? Parcelas pendentes serão canceladas e o vínculo será excluído do cadastro. O histórico registrará quem removeu e qual curso/turma.'
      )
    ) {
      return;
    }

    setRemovingEnrollmentKey(key);
    try {
      const actor = getCurrentUser();
      const course = courses.find((c) => c.id === enrollment.courseId);
      const turma = turmas.find((t) => t.id === enrollment.turmaId);
      const res = await removeEnrollmentCompletely({
        enrollmentId: enrollment.id,
        studentId: editingUser.id,
        userId: editingUser.id,
        turmaId: enrollment.turmaId,
        disciplinaIds: enrollment.disciplinaIds || [],
        courseId: enrollment.courseId,
        courseName: course?.name || enrollment.courseName,
        turmaName: turma?.name || enrollment.turmaName,
        actorName: actor?.name || actor?.username,
      });
      if (!res.ok) {
        alert(res.message || 'Não foi possível remover a matrícula.');
        return;
      }
      setEnrollments(enrollments.filter((_, i) => i !== idx));
      await refreshEnrollmentLifecycleChecks();
      alert(res.message || 'Matrícula removida com sucesso. Consulte o histórico do aluno para ver o registro.');
    } finally {
      setRemovingEnrollmentKey(null);
    }
  };

  const handleConfirmDeactivate = async (reason: string) => {
    if (!deactivateModal || !editingUser) return;
    const enrollment = enrollments[deactivateModal.idx];
    if (!enrollment?.id) return;

    setDeactivateSaving(true);
    try {
      const actor = getCurrentUser();
      const res = await deactivateEnrollment({
        enrollmentId: enrollment.id,
        studentId: editingUser.id,
        userId: editingUser.id,
        turmaId: enrollment.turmaId,
        reason,
        actorName: actor?.name || actor?.username,
      });
      if (!res.ok) {
        alert(res.message || 'Não foi possível desativar a matrícula.');
        return;
      }

      const canceledStatus = enrollmentStatuses.find(
        (s) => s.name.trim().toLowerCase() === 'cancelado'
      );
      const updated = [...enrollments];
      updated[deactivateModal.idx] = {
        ...enrollment,
        statusId: canceledStatus?.id || enrollment.statusId,
      };
      setEnrollments(updated);
      setDeactivateModal(null);
      await refreshEnrollmentLifecycleChecks();
      alert('Matrícula desativada com sucesso.');
    } finally {
      setDeactivateSaving(false);
    }
  };

  const openFinancialAdjustModal = (idx: number) => {
    const enrollment = enrollments[idx];
    if (!enrollment?.id) return;
    const turmaName = turmas.find((t) => t.id === enrollment.turmaId)?.name;
    const planNumParcelas =
      enrollment.numParcelas === '' ? 0 : Number(enrollment.numParcelas) || 0;
    const planValorParcela = Number(
      enrollment.valorComDesconto !== '' && enrollment.valorComDesconto != null
        ? enrollment.valorComDesconto
        : enrollment.valorSemDesconto !== '' && enrollment.valorSemDesconto != null
          ? enrollment.valorSemDesconto
          : 0
    );
    setFinancialAdjustModal({
      idx,
      enrollmentId: enrollment.id,
      turmaName,
      planNumParcelas,
      planValorParcela,
    });
  };

  const handleSendMatriculaEmail = async (idx: number) => {
    const enrollment = enrollments[idx];
    if (!enrollment?.courseId || !enrollment?.turmaId) {
      alert('Selecione curso e turma nesta matrícula antes de enviar o e-mail.');
      return;
    }
    const toEmail = formData.email.trim();
    if (!toEmail.includes('@')) {
      alert('Informe um e-mail válido do aluno no cadastro antes de enviar.');
      return;
    }
    const key = enrollment.id || `idx-${idx}`;
    setMatriculaEmailSendingKey(key);
    try {
      const nomeCurso =
        enrollment.matriculaCurso.trim() ||
        courses.find((c) => c.id === enrollment.courseId)?.name ||
        undefined;
      const nomeTurma = turmas.find((t) => t.id === enrollment.turmaId)?.name;
      const out = await sendMatriculaCongratulationsEmail({
        toEmail,
        nomeAluno: formData.name.trim() || 'Aluno',
        nomeCurso,
        nomeTurma,
        enrollmentId: enrollment.id || undefined,
        dataInicio: enrollment.dataInicioPrevista || undefined,
      });
      if (out.skipped) {
        alert(
          'E-mail não enviado: o aviso de matrícula está inativo. Ative em Gestão → Notificadores (tipo Matrícula).'
        );
      } else if (out.ok) {
        alert('E-mail de matrícula enviado com sucesso.');
        logGestaoAuditoria(
          'Edição',
          'Usuários',
          `Enviou e-mail de matrícula para "${formData.name.trim()}" — ${nomeCurso || 'curso'} / ${nomeTurma || 'turma'}`
        );
      } else {
        alert(out.error || 'Não foi possível enviar o e-mail de matrícula.');
      }
    } finally {
      setMatriculaEmailSendingKey(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.email.trim() || !formData.name.trim()) {
      alert('Email e nome são obrigatórios!');
      return;
    }

    // CPF é obrigatório
    const cpfClean = formData.cpf.replace(/\D/g, '');
    if (!cpfClean || cpfClean.length !== 11) {
      alert('CPF é obrigatório e deve ter 11 dígitos!');
      return;
    }

    if (!editingUser && !formData.password.trim()) {
      alert('Senha é obrigatória para novos usuários!');
      return;
    }

    if (formData.role === 'aluno') {
      const invalidByDisc = enrollments.some(
        (e) => e.courseId && e.turmaId && e.enrollmentType === 'by_disciplina' && e.disciplinaIds.length === 0
      );
      if (invalidByDisc) {
        alert('Para matrículas por disciplina, selecione pelo menos uma disciplina na turma.');
        return;
      }

      const validForConflict = enrollments.filter((e) => e.courseId && e.turmaId);
      for (let i = 0; i < validForConflict.length; i++) {
        for (let j = i + 1; j < validForConflict.length; j++) {
          const a = validForConflict[i];
          const b = validForConflict[j];
          if (a.turmaId !== b.turmaId) continue;
          const discA =
            a.enrollmentType === 'complete' ? [] : disciplinaIdsPersistedForDb(a);
          const discB =
            b.enrollmentType === 'complete' ? [] : disciplinaIdsPersistedForDb(b);
          if (disciplinaIdsOverlap(discA, discB)) {
            alert(enrollmentDisciplinaConflictMessage());
            return;
          }
        }
      }
    }

    // Verificar se CPF já existe no Supabase (apenas para novos usuários ou se mudou o CPF)
    if (!editingUser || editingUser.cpf !== formData.cpf.trim()) {
      const { data: existingCpf } = await supabase
        .from('users')
        .select('id')
        .eq('cpf', formData.cpf.trim())
        .maybeSingle();
      if (existingCpf) {
        alert('Já existe um usuário com este CPF!');
        return;
      }
    }

    // Verificar se email já existe no Supabase (apenas para novos usuários ou se mudou o email)
    if (!editingUser || editingUser.email !== formData.email.trim()) {
      const { data: existingUser } = await supabase
        .from('users')
        .select('id')
        .eq('email', formData.email.trim())
        .neq('id', editingUser?.id || '')
        .maybeSingle();
      
      if (existingUser) {
        alert('Este email já está cadastrado no sistema!');
        return;
      }
    }

    try {
      // Converter role do frontend para Supabase
      const supabaseRole = ROLE_TO_SUPABASE[formData.role] || 'staff';
      
      // Se há arquivo de foto pendente, fazer upload para Supabase Storage
      let photoUrl = formData.photoUrl.trim();
      if (pendingPhotoFile) {
        try {
          const userId = editingUser?.id || `temp-${Date.now()}`;
          photoUrl = await uploadProfilePhoto(pendingPhotoFile, userId);
        } catch (uploadError: any) {
          alert(uploadError.message || 'Erro ao fazer upload da foto.');
          return;
        }
      }
      
      if (editingUser) {
        // ATUALIZAR usuário diretamente no Supabase
        const updates: Record<string, unknown> = {
          email: formData.email.trim(),
          name: formData.name.trim(),
          role: supabaseRole,
          phone: formData.phone.trim() || null,
          cpf: formData.cpf.trim() || null,
          rg: formData.rg.trim() || null,
          address: formData.address.trim() || null,
          street_number: formData.streetNumber.trim() || null,
          complement: formData.complement.trim() || null,
          neighborhood: formData.neighborhood.trim() || null,
          city: formData.city.trim() || null,
          state: formData.state.trim() || null,
          zip_code: formData.zipCode.trim() || null,
          status: formData.isActive ? 'active' : 'inactive',
          photo_url: photoUrl || null,
          birth_date: formData.birthDate?.trim() || null,
          observacoes: formData.notes.trim() || null,
          permissions: formData.permissions,
          modules_access: formData.modulesAccess,
        };
        
        // Senha: no Vercel com token, usar API (hash); senão enviar em texto para Supabase
        const shouldSetPasswordViaApi = formData.password.trim() && isVercelPortal() && getAuthToken();
        if (formData.password.trim() && !shouldSetPasswordViaApi) {
          updates.password = formData.password.trim();
        }

        // Para alunos: course_id, turma_id e enrolled_disciplinas vêm da primeira matrícula (tudo em users)
        if (formData.role === 'aluno') {
          const firstEnrollment = enrollments.find(e => e.courseId && e.turmaId);
          updates.course_id = firstEnrollment?.courseId ?? null;
          updates.turma_id = firstEnrollment?.turmaId ?? null;
          updates.materials_access = formData.materialsAccess;
          updates.materials_block_message = formData.materialsBlockMessage || null;
          updates.enrolled_disciplinas = (
            firstEnrollment
              ? (firstEnrollment.disciplinaIds && firstEnrollment.disciplinaIds.length > 0
                ? firstEnrollment.disciplinaIds
                : firstEnrollment.enrollmentType === 'complete'
                  ? []
                  : [])
              : (formData.enrolledDisciplinas?.length ? formData.enrolledDisciplinas : [])
          ) as string[];
        } else {
          updates.course_id = null;
          updates.turma_id = null;
          updates.enrolled_disciplinas = [];
        }
        
        const { error } = await supabase.from('users').update(updates).eq('id', editingUser.id);

        if (error) {
          console.error('Erro ao atualizar usuário:', error);
          alert('❌ Erro ao atualizar usuário no banco de dados.');
          return;
        }

        if (shouldSetPasswordViaApi) {
          const ok = await setPasswordViaApi(editingUser.id, formData.password.trim());
          if (!ok) alert('Usuário atualizado, mas não foi possível atualizar a senha. Faça login novamente e tente alterar a senha.');
        }

        // Sincronizar tabela students (fonte única: course_ids, turma_ids, enrollments_extra)
        if (formData.role === 'aluno') {
          const valid = enrollments.filter(e => e.courseId && e.turmaId);
          const courseIds = valid.map(e => e.courseId);
          const turmaIds = valid.map(e => e.turmaId);
          const enrollmentsExtra = buildEnrollmentsExtraPayload(enrollments);
          const firstEnrollment = valid[0];
          await upsertStudent({
            id: editingUser.id,
            user_id: editingUser.id,
            name: formData.name.trim(),
            email: formData.email.trim(),
            phone: formData.phone.trim() || undefined,
            course_id: firstEnrollment?.courseId ?? null,
            turma_id: firstEnrollment?.turmaId ?? null,
            course_ids: courseIds.length > 0 ? courseIds : null,
            turma_ids: turmaIds.length > 0 ? turmaIds : null,
            enrollments_extra: enrollmentsExtra,
            birth_date: formData.birthDate?.trim() || undefined,
            status: formData.isActive ? 'ativo' : 'inativo',
            materials_access: formData.materialsAccess,
            materials_block_message: formData.materialsBlockMessage || undefined,
            photo_url: photoUrl || undefined,
            resp_financeiro_nome: formData.hasRespFinanceiro ? (formData.respFinanceiroNome.trim() || null) : null,
            resp_financeiro_cpf: formData.hasRespFinanceiro ? (formData.respFinanceiroCpf.trim() || null) : null,
            resp_financeiro_phone: formData.hasRespFinanceiro ? (formData.respFinanceiroPhone.trim() || null) : null,
            resp_financeiro_email: formData.hasRespFinanceiro ? (formData.respFinanceiroEmail.trim() || null) : null,
            resp_financeiro_parentesco: formData.hasRespFinanceiro ? (formData.respFinanceiroParentesco.trim() || null) : null,
          });
          
          // Remover do banco as matrículas que saíram do formulário.
          // Sem isso, o botão "Remover esta matrícula" só some da UI e volta ao recarregar.
          const persistedIds = valid
            .map((e) => (typeof e.id === 'string' ? e.id.trim() : ''))
            .filter((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id));

          if (persistedIds.length > 0) {
            const idsList = `(${persistedIds.join(',')})`;
            const { error: deleteRemovedErr } = await supabase
              .from('student_enrollments')
              .delete()
              .eq('student_id', editingUser.id)
              .not('id', 'in', idsList);
            if (deleteRemovedErr) {
              console.error('Erro ao remover matrículas excluídas do formulário:', deleteRemovedErr);
            }
          } else {
            const { error: deleteAllErr } = await supabase
              .from('student_enrollments')
              .delete()
              .eq('student_id', editingUser.id);
            if (deleteAllErr) {
              console.error('Erro ao remover todas as matrículas do aluno:', deleteAllErr);
            }
          }

          // Salvar dados financeiros de cada enrollment na tabela student_enrollments
          for (const enrollment of valid) {
            const saved = await upsertStudentEnrollment({
              id: enrollment.id,
              student_id: editingUser.id,
              user_id: editingUser.id,
              course_id: enrollment.courseId,
              turma_id: enrollment.turmaId || null,
              disciplina_ids: disciplinaIdsPersistedForDb(enrollment),
              enrollment_program_type: enrollment.programType,
              enrollment_attendance_type: enrollment.attendanceType,
              status_id: enrollment.statusId || null,
              num_parcelas: enrollment.numParcelas === '' ? null : Number(enrollment.numParcelas),
              data_inicio_prevista: enrollment.dataInicioPrevista || null,
              data_vencimento: enrollment.dataVencimento || null,
              dia_vencimento_parcelas: enrollment.diaVencimentoParcelas === '' ? null : Number(enrollment.diaVencimentoParcelas),
              valor_sem_desconto: enrollment.valorSemDesconto === '' ? null : Number(enrollment.valorSemDesconto),
              valor_com_desconto: enrollment.valorComDesconto === '' ? null : Number(enrollment.valorComDesconto),
              valor_matricula: enrollment.valorMatricula === '' ? null : Number(enrollment.valorMatricula),
              duracao_meses:
                enrollment.duracaoMeses.trim() === '' ? null : enrollment.duracaoMeses.trim(),
              numero_semestres: enrollment.numeroSemestres === '' ? null : Number(enrollment.numeroSemestres),
              quantidade_aulas: enrollment.quantidadeAulas === '' ? null : Number(enrollment.quantidadeAulas),
              vendido_por: enrollment.vendidoPor || null,
              matricula_curso:
                enrollment.matriculaCurso.trim() === '' ? null : enrollment.matriculaCurso.trim(),
            });
            if (!saved) {
              alert('Não foi possível salvar uma das matrículas. Verifique se já existe matrícula duplicada na mesma turma e disciplina.');
              return;
            }
            enrollment.id = saved.id;
          }
          
          const turmasList = await getTurmas();
          const newTurmaIds = valid.map(e => e.turmaId);
          for (const t of turmasList) {
            const ids = t.student_ids ?? [];
            const hasUser = ids.includes(editingUser.id);
            const shouldHave = newTurmaIds.includes(t.id);
            if (shouldHave && !hasUser) {
              await upsertTurma({ ...t, student_ids: [...ids, editingUser.id] });
            } else if (!shouldHave && hasUser) {
              await upsertTurma({ ...t, student_ids: ids.filter(id => id !== editingUser.id) });
            }
          }
        }
        
        console.log('✅ Usuário atualizado no Supabase');
        logGestaoAuditoria(
          'Edição',
          'Usuários',
          `Alterou cadastro "${formData.name.trim()}" (${ROLE_LABELS[formData.role]})`
        );
        alert('✅ Usuário atualizado com sucesso!');
        setShowForm(false);
        setEditingUser(null);
        loadData();
        
        // Forçar atualização se for o próprio usuário logado
        const currentUserId = JSON.parse(localStorage.getItem('currentUser') || '{}')?.id;
        if (currentUserId === editingUser.id) {
          // Re-buscar dados atualizados
          const { data: updatedUser } = await supabase.from('users').select('*').eq('id', editingUser.id).single();
          if (updatedUser) {
            const rawP = (updatedUser as { permissions?: unknown }).permissions;
            const perms = rawP != null ? (Array.isArray(rawP) ? rawP : (typeof rawP === 'string' ? (() => { try { return JSON.parse(rawP); } catch { return []; } })() : [])) : getDefaultPermissions(ROLE_FROM_SUPABASE[updatedUser.role] || 'aluno');
        const normalizedUser = {
              ...updatedUser,
              courseId: updatedUser.course_id,
              courseIds: updatedUser.course_id ? [updatedUser.course_id] : [],
              turmaId: updatedUser.turma_id,
              role: ROLE_FROM_SUPABASE[updatedUser.role] || 'aluno',
              permissions: perms,
          photoUrl: (updatedUser as { photo_url?: string }).photo_url || undefined,
          notes: (updatedUser as { observacoes?: string | null }).observacoes || ''
            };
            const sanitized = sanitizeUserForStorage(normalizedUser as unknown as Record<string, unknown>);
            safeSetItem('currentUser', JSON.stringify(sanitized));
            safeSetItem('role', normalizedUser.role);
            window.dispatchEvent(new Event('currentUserUpdated'));
          }
        }
      } else {
        // CRIAR novo usuário diretamente no Supabase
        const newUser: Record<string, unknown> = {
          email: formData.email.trim(),
          name: formData.name.trim(),
          password: formData.password.trim(),
          role: supabaseRole,
          status: formData.isActive ? 'active' : 'inactive',
          phone: formData.phone.trim() || null,
          cpf: formData.cpf.trim() || null,
          rg: formData.rg.trim() || null,
          address: formData.address.trim() || null,
          street_number: formData.streetNumber.trim() || null,
          complement: formData.complement.trim() || null,
          neighborhood: formData.neighborhood.trim() || null,
          city: formData.city.trim() || null,
          state: formData.state.trim() || null,
          zip_code: formData.zipCode.trim() || null,
          photo_url: photoUrl || null,
          birth_date: formData.birthDate?.trim() || null,
          observacoes: formData.notes.trim() || null,
          permissions: formData.permissions,
          modules_access: formData.modulesAccess,
        };
        
        // Para alunos: course_id, turma_id e enrolled_disciplinas vêm da primeira matrícula (tudo em users)
        if (formData.role === 'aluno') {
          const firstEnrollment = enrollments.find(e => e.courseId && e.turmaId);
          newUser.course_id = firstEnrollment?.courseId ?? null;
          newUser.turma_id = firstEnrollment?.turmaId ?? null;
          newUser.materials_access = formData.materialsAccess;
          newUser.materials_block_message = formData.materialsBlockMessage || null;
          newUser.enrolled_disciplinas = (
            firstEnrollment
              ? (firstEnrollment.disciplinaIds && firstEnrollment.disciplinaIds.length > 0
                ? firstEnrollment.disciplinaIds
                : firstEnrollment.enrollmentType === 'complete'
                  ? []
                  : [])
              : (formData.enrolledDisciplinas?.length ? formData.enrolledDisciplinas : [])
          ) as string[];
        }
        
        const { data: createdUser, error } = await supabase.from('users').insert(newUser).select().single();

        if (error) {
          console.error('Erro ao criar usuário:', error);
          alert('❌ Erro ao criar usuário no banco de dados: ' + error.message);
          return;
        }

        if (createdUser && isVercelPortal() && getAuthToken() && formData.password.trim()) {
          const ok = await setPasswordViaApi((createdUser as { id: string }).id, formData.password.trim());
          if (!ok) alert('Usuário criado, mas a senha não foi gravada com hash. Altere a senha depois fazendo login novamente.');
        }

        // Sincronizar tabela students (fonte única: course_ids, turma_ids, enrollments_extra)
        if (formData.role === 'aluno' && createdUser) {
          const uid = (createdUser as { id: string }).id;
          const valid = enrollments.filter(e => e.courseId && e.turmaId);
          const courseIds = valid.map(e => e.courseId);
          const turmaIds = valid.map(e => e.turmaId);
          const enrollmentsExtra = buildEnrollmentsExtraPayload(enrollments);
          const firstEnrollment = valid[0];
          await upsertStudent({
            id: uid,
            user_id: uid,
            name: formData.name.trim(),
            email: formData.email.trim(),
            phone: formData.phone.trim() || undefined,
            course_id: firstEnrollment?.courseId ?? null,
            turma_id: firstEnrollment?.turmaId ?? null,
            course_ids: courseIds.length > 0 ? courseIds : null,
            turma_ids: turmaIds.length > 0 ? turmaIds : null,
            enrollments_extra: enrollmentsExtra,
            birth_date: formData.birthDate?.trim() || undefined,
            status: formData.isActive ? 'ativo' : 'inativo',
            materials_access: formData.materialsAccess,
            materials_block_message: formData.materialsBlockMessage || undefined,
            photo_url: photoUrl || undefined,
            resp_financeiro_nome: formData.hasRespFinanceiro ? (formData.respFinanceiroNome.trim() || null) : null,
            resp_financeiro_cpf: formData.hasRespFinanceiro ? (formData.respFinanceiroCpf.trim() || null) : null,
            resp_financeiro_phone: formData.hasRespFinanceiro ? (formData.respFinanceiroPhone.trim() || null) : null,
            resp_financeiro_email: formData.hasRespFinanceiro ? (formData.respFinanceiroEmail.trim() || null) : null,
            resp_financeiro_parentesco: formData.hasRespFinanceiro ? (formData.respFinanceiroParentesco.trim() || null) : null,
          });
          
          // Salvar dados financeiros de cada enrollment na tabela student_enrollments
          for (const enrollment of valid) {
            const saved = await upsertStudentEnrollment({
              id: enrollment.id,
              student_id: uid,
              user_id: uid,
              course_id: enrollment.courseId,
              turma_id: enrollment.turmaId || null,
              disciplina_ids: disciplinaIdsPersistedForDb(enrollment),
              enrollment_program_type: enrollment.programType,
              enrollment_attendance_type: enrollment.attendanceType,
              status_id: enrollment.statusId || null,
              num_parcelas: enrollment.numParcelas === '' ? null : Number(enrollment.numParcelas),
              data_inicio_prevista: enrollment.dataInicioPrevista || null,
              data_vencimento: enrollment.dataVencimento || null,
              dia_vencimento_parcelas: enrollment.diaVencimentoParcelas === '' ? null : Number(enrollment.diaVencimentoParcelas),
              valor_sem_desconto: enrollment.valorSemDesconto === '' ? null : Number(enrollment.valorSemDesconto),
              valor_com_desconto: enrollment.valorComDesconto === '' ? null : Number(enrollment.valorComDesconto),
              valor_matricula: enrollment.valorMatricula === '' ? null : Number(enrollment.valorMatricula),
              duracao_meses:
                enrollment.duracaoMeses.trim() === '' ? null : enrollment.duracaoMeses.trim(),
              numero_semestres: enrollment.numeroSemestres === '' ? null : Number(enrollment.numeroSemestres),
              quantidade_aulas: enrollment.quantidadeAulas === '' ? null : Number(enrollment.quantidadeAulas),
              vendido_por: enrollment.vendidoPor || null,
              matricula_curso:
                enrollment.matriculaCurso.trim() === '' ? null : enrollment.matriculaCurso.trim(),
            });
            if (!saved) {
              alert('Não foi possível salvar uma das matrículas. Verifique se já existe matrícula duplicada na mesma turma e disciplina.');
              return;
            }
          }
          
          if (valid.length > 0) {
            const turmasList = await getTurmas();
            for (const enrollment of valid) {
              const turma = turmasList.find((t) => t.id === enrollment.turmaId);
              if (turma) {
                const ids = turma.student_ids ?? [];
                if (!ids.includes(uid)) {
                  await upsertTurma({ ...turma, student_ids: [...ids, uid] });
                }
              }
            }
          }
        }
        
        // Sincronizar tabela teachers (professor aparece na aba Professores)
        const createdRole = (createdUser as { role?: string })?.role;
        const isProfessor = formData.role === 'professor' || createdRole === 'teacher';
        if (isProfessor && createdUser) {
          const uid = (createdUser as { id: string }).id;
          const teacherResult = await upsertTeacher({
            id: uid,
            user_id: uid,
            name: formData.name.trim(),
            email: formData.email.trim(),
            phone: formData.phone.trim() || undefined,
            status: formData.isActive ? 'ativo' : 'inativo',
          });
          if (teacherResult.error) {
            console.error('Erro ao registrar professor na tabela teachers:', teacherResult.error);
            alert('⚠️ Usuário criado, mas não foi possível registrar na aba Professores.\n\nErro: ' + teacherResult.error.message);
          }
        }
        
        console.log('✅ Novo usuário criado no Supabase');
        logGestaoAuditoria(
          'Criação',
          'Usuários',
          `Criou usuário "${formData.name.trim()}" (${ROLE_LABELS[formData.role]})`
        );
        alert(`✅ Usuário "${formData.name.trim()}" criado com sucesso!`);
      }
      
      loadData();
      resetForm();
      
    } catch (error) {
      console.error('Erro ao salvar usuário:', error);
      alert('❌ Erro ao salvar usuário. Verifique os dados e tente novamente.');
    }
  };

  const resetForm = () => {
    setEnrollments([]);
    setFormData({
      username: '',
      email: '',
      password: '',
      name: '',
      role: 'funcionario',
      permissions: [],
      phone: '',
      cpf: '',
      rg: '',
      address: '',
      streetNumber: '',
      complement: '',
      neighborhood: '',
      city: '',
      state: '',
      zipCode: '',
      department: '',
      isActive: true,
      courseId: '',
      courseIds: [],
      turmaId: '',
      enrolledDisciplinas: [],
      materialsAccess: true,
    materialsBlockMessage: '',
    photoUrl: '',
    birthDate: '',
    notes: '',
    hasRespFinanceiro: false,
    respFinanceiroNome: '',
    respFinanceiroCpf: '',
    respFinanceiroPhone: '',
    respFinanceiroEmail: '',
    respFinanceiroParentesco: '',
    modulesAccess: null,
  });
  setEditingUser(null);
    setShowForm(false);
    setPendingPhotoFile(null);
    setPhotoPreview('');
    setEnrollmentLifecycleChecks({});
    setDeactivateModal(null);
    setHistoryModal(null);
    setFinancialAdjustModal(null);
  };

  const handleEdit = async (user: SystemUserItem) => {
    setFormData({
      username: user.username,
      email: user.email,
      password: '',
      name: user.name,
      role: user.role,
      permissions: [...user.permissions],
      phone: user.phone || '',
      cpf: user.cpf || '',
      rg: user.rg || '',
      address: user.address || '',
      streetNumber: (user as any).street_number || (user as any).streetNumber || '',
      complement: (user as any).complement || '',
      neighborhood: (user as any).neighborhood || '',
      city: user.city || '',
      state: user.state || '',
      zipCode: user.zipCode || '',
      department: user.department || '',
      isActive: user.isActive,
      courseId: user.courseId || '',
      courseIds: user.courseIds || (user.courseId ? [user.courseId] : []),
      turmaId: user.turmaId || '',
      enrolledDisciplinas: user.enrolledDisciplinas || [],
      materialsAccess: user.materialsAccess !== false,
      materialsBlockMessage: user.materialsBlockMessage || '',
      photoUrl: user.photoUrl || '',
      birthDate: user.birthDate ?? '',
      notes: user.notes || '',
      hasRespFinanceiro: false,
      respFinanceiroNome: '',
      respFinanceiroCpf: '',
      respFinanceiroPhone: '',
      respFinanceiroEmail: '',
      respFinanceiroParentesco: '',
      modulesAccess: normalizeModulesAccess((user as { modulesAccess?: unknown }).modulesAccess),
    });
    setEditingUser(user);

    if (user.role === 'aluno') {
      const [studentEnrollments, student] = await Promise.all([getEnrollmentsFromTable(user.id), getStudent(user.id)]);
      setEnrollments(studentEnrollments.map(e => ({
        id: e.id,
        courseId: e.course_id,
        turmaId: e.turma_id || '',
        enrollmentType: enrollmentTypeFromStudentRow(e.turma_id || '', e.disciplina_ids || [], student),
        disciplinaIds: e.disciplina_ids || [],
        programType: programTypeFromRow(e.turma_id || '', e, student),
        attendanceType: attendanceTypeFromRow(e.turma_id || '', e, student),
        statusId: e.status_id || undefined,
        numParcelas: e.num_parcelas ?? '',
        dataInicioPrevista: e.data_inicio_prevista ? e.data_inicio_prevista.slice(0, 10) : '',
        dataVencimento: e.data_vencimento ? e.data_vencimento.slice(0, 10) : '',
        diaVencimentoParcelas: e.dia_vencimento_parcelas ?? '',
        valorSemDesconto: e.valor_sem_desconto ?? '',
        valorComDesconto: e.valor_com_desconto ?? '',
        valorMatricula: e.valor_matricula ?? '',
        duracaoMeses: e.duracao_meses != null && e.duracao_meses !== '' ? String(e.duracao_meses) : '',
        numeroSemestres: e.numero_semestres ?? '',
        quantidadeAulas: e.quantidade_aulas ?? '',
        vendidoPor: e.vendido_por ?? '',
        matriculaCurso: (e as { matricula_curso?: string | null }).matricula_curso?.trim() ?? '',
      })));
      setFormData(prev => ({
        ...prev,
        birthDate: student?.birth_date ? String(student.birth_date).slice(0, 10) : (prev.birthDate ?? ''),
        hasRespFinanceiro: !!(student && ((student as any).resp_financeiro_nome || (student as any).resp_financeiro_cpf || (student as any).resp_financeiro_phone || (student as any).resp_financeiro_email)),
        respFinanceiroNome: (student as any)?.resp_financeiro_nome ?? '',
        respFinanceiroCpf: (student as any)?.resp_financeiro_cpf ?? '',
        respFinanceiroPhone: (student as any)?.resp_financeiro_phone ?? '',
        respFinanceiroEmail: (student as any)?.resp_financeiro_email ?? '',
        respFinanceiroParentesco: (student as any)?.resp_financeiro_parentesco ?? '',
      }));
    } else {
      setEnrollments([]);
    }
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!canExcluirUsuarioNoPainel()) {
      alert('Você não tem permissão para excluir usuários.');
      return;
    }
    const user = users.find(u => u.id === id);
    if (!user) return;

    if (user.role === 'admin' && users.filter(u => u.role === 'admin' && u.isActive).length === 1) {
      alert('Não é possível excluir o último administrador ativo do sistema!');
      return;
    }

    if (confirm(`Tem certeza que deseja excluir o usuário "${user.name}"?`)) {
      if (user.role === 'aluno') {
        await deleteStudent(id);
      }
      const { error } = await supabase.from('users').delete().eq('id', id);
      if (error) {
        console.error('Erro ao excluir usuário:', error);
        alert('❌ Erro ao excluir usuário');
        return;
      }
      logGestaoAuditoria('Exclusão', 'Usuários', `Excluiu "${user.name}" (${ROLE_LABELS[user.role]})`);
      loadData();
    }
  };

  const toggleUserStatus = async (user: SystemUserItem) => {
    if (user.role === 'admin' && user.isActive && users.filter(u => u.role === 'admin' && u.isActive).length === 1) {
      alert('Não é possível desativar o último administrador ativo do sistema!');
      return;
    }

    try {
      const newStatus = user.isActive ? 'inactive' : 'active';
      const { error } = await supabase
        .from('users')
        .update({ status: newStatus })
        .eq('id', user.id);
      
      if (error) {
        console.error('Erro ao atualizar status:', error);
        alert('Erro ao atualizar status do usuário');
        return;
      }

      logGestaoAuditoria(
        'Edição',
        'Usuários',
        `${user.isActive ? 'Desativou' : 'Ativou'} o usuário "${user.name}" (${ROLE_LABELS[user.role]})`
      );
      loadData();
    } catch (err) {
      console.error('Erro ao atualizar status:', err);
      alert('Erro ao atualizar status do usuário');
    }
  };

  // Atualizar permissões quando o role muda
  const handleRoleChange = (newRole: UserRole) => {
    setFormData({
      ...formData,
      role: newRole,
      permissions: getDefaultPermissions(newRole)
    });
    // Limpar enrollments se não for mais aluno
    if (newRole !== 'aluno') {
      setEnrollments([]);
    }
  };

  // Filtrar usuários (por aba e busca)
  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const roleForFilter = activeTab === 'todos' ? roleFilter : activeTab;
    const matchesRole = !roleForFilter || user.role === roleForFilter;
    const mode = enrollmentModeByUser[user.id];
    const matchesEnrollmentMode =
      user.role !== 'aluno' ||
      !enrollmentModeFilter ||
      (enrollmentModeFilter === 'complete'
        ? !!(mode && mode.complete > 0)
        : !!(mode && mode.byDisciplina > 0));
    return matchesSearch && matchesRole && matchesEnrollmentMode;
  });

  const handleTabChange = (tab: UserRole | 'todos') => {
    setActiveTab(tab);
    setRoleFilter(tab === 'todos' ? '' : tab);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gerenciar Usuários</h1>
          <p className="text-gray-600">Controle de acesso e permissões do sistema — cadastre aqui alunos, professores e funcionários</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => { resetForm(); setShowForm(true); }}
            className="bg-gradient-to-r from-orange-500 to-orange-600 text-white px-6 py-2 rounded-lg hover:from-orange-600 hover:to-orange-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            + Novo Usuário
          </button>
        </div>
      </div>

      {/* Abas por perfil */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-1 flex-wrap">
          {(['todos', 'aluno', 'professor', 'funcionario', 'secretaria', 'coordenador', 'admin'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => handleTabChange(tab === 'todos' ? 'todos' : tab)}
              className={`px-4 py-2 rounded-t-lg text-sm font-medium transition-colors ${
                activeTab === tab
                  ? 'btn-primary-dynamic'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {tab === 'todos' ? 'Todos' : ROLE_LABELS[tab]}
            </button>
          ))}
        </nav>
      </div>

      {/* Busca */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Buscar usuários</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Nome, username ou email..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de matrícula (alunos)</label>
            <select
              value={enrollmentModeFilter}
              onChange={(e) => setEnrollmentModeFilter(e.target.value as '' | 'complete' | 'by_disciplina')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            >
              <option value="">Todos</option>
              <option value="complete">Com matrícula completa</option>
              <option value="by_disciplina">Com matrícula por disciplina</option>
            </select>
          </div>
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-gray-900 mb-6">
              {editingUser ? 'Editar Usuário' : 'Novo Usuário'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* NOME COMPLETO - Primeiro campo, auto-preenche username */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nome Completo <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      // Gerar username automaticamente: primeiro.segundo nome
                      const parts = name.trim().toLowerCase()
                        .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // Remove acentos
                        .split(/\s+/).filter(Boolean);
                      const autoUsername = parts.length >= 2 
                        ? `${parts[0]}.${parts[1]}` 
                        : parts[0] || '';
                      setFormData({ 
                        ...formData, 
                        name,
                        username: autoUsername
                      });
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                    placeholder="Nome completo do usuário"
                  />
                  {!editingUser && (
                    <p className="text-xs text-gray-500 mt-0.5">O username será gerado automaticamente</p>
                  )}
                </div>

                {/* CPF - Segundo campo, auto-preenche senha */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    CPF <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.cpf}
                    onChange={(e) => {
                      // Máscara de CPF: 000.000.000-00
                      let value = e.target.value.replace(/\D/g, '');
                      if (value.length > 11) value = value.slice(0, 11);
                      if (value.length > 9) {
                        value = value.replace(/(\d{3})(\d{3})(\d{3})(\d{1,2})/, '$1.$2.$3-$4');
                      } else if (value.length > 6) {
                        value = value.replace(/(\d{3})(\d{3})(\d{1,3})/, '$1.$2.$3');
                      } else if (value.length > 3) {
                        value = value.replace(/(\d{3})(\d{1,3})/, '$1.$2');
                      }
                      // Auto-preencher senha com CPF (apenas dígitos) se for novo usuário
                      const cpfDigits = e.target.value.replace(/\D/g, '');
                      const shouldAutoPassword = !editingUser && cpfDigits.length === 11;
                      setFormData({ 
                        ...formData, 
                        cpf: value,
                        ...(shouldAutoPassword ? { password: cpfDigits } : {})
                      });
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                    placeholder="000.000.000-00"
                    maxLength={14}
                  />
                  {!editingUser && (
                    <p className="text-xs text-gray-500 mt-0.5">A senha será preenchida automaticamente com o CPF</p>
                  )}
                </div>

                {/* USERNAME - Gerado automaticamente, mas editável */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                    placeholder="usuario.nome"
                  />
                  <p className="text-xs text-gray-500 mt-0.5">Gerado a partir do nome (editável)</p>
                </div>

                {/* SENHA - Preenchida automaticamente com CPF */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {editingUser ? 'Nova Senha (deixe vazio para manter)' : 'Senha'}
                  </label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                    placeholder="••••••••"
                  />
                  {!editingUser && (
                    <p className="text-xs text-gray-500 mt-0.5">Preenchida com o CPF (editável)</p>
                  )}
                </div>

                {/* EMAIL */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                    placeholder="usuario@escola.com"
                  />
                </div>

                {/* Foto do perfil — mesma lógica do Meu Perfil (professor/aluno) */}
                <div className="md:col-span-2 flex flex-wrap items-center gap-4">
                  <label className="block text-sm font-medium text-gray-700">Foto do perfil</label>
                  <div className="flex items-center gap-3">
                    <div className="w-20 h-20 rounded-full border-2 border-gray-200 overflow-hidden bg-gray-100 flex items-center justify-center text-2xl font-semibold text-gray-500">
                      {(photoPreview || formData.photoUrl) ? (
                        <img src={photoPreview || formData.photoUrl} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        (formData.name || '?').charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (file.size > MAX_PHOTO_SIZE_MB * 1024 * 1024) {
                            alert(`A foto deve ter no máximo ${MAX_PHOTO_SIZE_MB}MB. Tamanho atual: ${(file.size / 1024 / 1024).toFixed(1)}MB.`);
                            return;
                          }
                          // Guardar arquivo para upload ao salvar
                          setPendingPhotoFile(file);
                          // Mostrar preview local
                          setPhotoPreview(URL.createObjectURL(file));
                          e.target.value = '';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className="px-3 py-1.5 text-sm btn-primary-dynamic rounded-lg"
                      >
                        Alterar foto
                      </button>
                      {(formData.photoUrl || photoPreview) && (
                        <button
                          type="button"
                          onClick={() => {
                            setFormData(f => ({ ...f, photoUrl: '' }));
                            setPendingPhotoFile(null);
                            setPhotoPreview('');
                          }}
                          className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          Remover foto
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 w-full">Máx. {MAX_PHOTO_SIZE_MB}MB. Usada na sidebar, carteirinha e documentos.</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Perfil/Cargo *
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                  >
                    {Object.entries(ROLE_LABELS).map(([role, label]) => (
                      <option key={role} value={role}>{label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Telefone
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                    placeholder="(11) 99999-9999"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    RG
                  </label>
                  <input
                    type="text"
                    value={formData.rg}
                    onChange={(e) => setFormData({ ...formData, rg: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                    placeholder="00.000.000-0"
                    maxLength={20}
                  />
                </div>

                {/* CAMPOS DE ENDEREÇO - CEP primeiro para busca automática */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">CEP</label>
                  <input
                    type="text"
                    value={formData.zipCode}
                    onChange={async (e) => {
                      let value = e.target.value.replace(/\D/g, '');
                      if (value.length > 8) value = value.slice(0, 8);
                      if (value.length > 5) value = value.replace(/(\d{5})(\d{1,3})/, '$1-$2');
                      setFormData(prev => ({ ...prev, zipCode: value }));
                      const cepClean = value.replace(/\D/g, '');
                      if (cepClean.length === 8) {
                        try {
                          const response = await fetch(`https://viacep.com.br/ws/${cepClean}/json/`);
                          const data = await response.json();
                          if (!data.erro) {
                            setFormData(prev => ({
                              ...prev,
                              zipCode: value,
                              address: data.logradouro || prev.address,
                              neighborhood: data.bairro || prev.neighborhood,
                              city: data.localidade || prev.city,
                              state: data.uf || prev.state,
                              complement: data.complemento || prev.complement,
                            }));
                          }
                        } catch (err) {
                          console.log('Erro ao buscar CEP:', err);
                        }
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                    placeholder="00000-000"
                    maxLength={9}
                  />
                  <p className="text-xs text-gray-500 mt-0.5">Digite o CEP para preencher automaticamente</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Rua / Logradouro</label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                    placeholder="Rua, Avenida, etc."
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Número</label>
                    <input
                      type="text"
                      value={formData.streetNumber}
                      onChange={(e) => setFormData({ ...formData, streetNumber: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                      placeholder="123"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Complemento</label>
                    <input
                      type="text"
                      value={formData.complement}
                      onChange={(e) => setFormData({ ...formData, complement: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                      placeholder="Apto, Bloco, Sala..."
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Bairro</label>
                  <input
                    type="text"
                    value={formData.neighborhood}
                    onChange={(e) => setFormData({ ...formData, neighborhood: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                    placeholder="Bairro"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cidade
                  </label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                    placeholder="São Paulo"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    UF
                  </label>
                  <select
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                  >
                    <option value="">Selecione</option>
                    <option value="AC">AC</option>
                    <option value="AL">AL</option>
                    <option value="AP">AP</option>
                    <option value="AM">AM</option>
                    <option value="BA">BA</option>
                    <option value="CE">CE</option>
                    <option value="DF">DF</option>
                    <option value="ES">ES</option>
                    <option value="GO">GO</option>
                    <option value="MA">MA</option>
                    <option value="MT">MT</option>
                    <option value="MS">MS</option>
                    <option value="MG">MG</option>
                    <option value="PA">PA</option>
                    <option value="PB">PB</option>
                    <option value="PR">PR</option>
                    <option value="PE">PE</option>
                    <option value="PI">PI</option>
                    <option value="RJ">RJ</option>
                    <option value="RN">RN</option>
                    <option value="RS">RS</option>
                    <option value="RO">RO</option>
                    <option value="RR">RR</option>
                    <option value="SC">SC</option>
                    <option value="SP">SP</option>
                    <option value="SE">SE</option>
                    <option value="TO">TO</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Data de nascimento
                  </label>
                  <input
                    type="date"
                    value={formData.birthDate}
                    onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
                    title="Formato: dia/mês/ano"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                  />
                  <p className="text-xs text-gray-500 mt-0.5">Usada pelo Notificador de aniversário (e-mail no dia do aniversário). Formato: dia/mês/ano.</p>
                </div>

                {/* Responsável financeiro (aluno: quem paga o curso — pais, terceiros, etc.) */}
                {formData.role === 'aluno' && (
                  <div className="md:col-span-2 border-t pt-4 mt-2">
                    <div className="flex items-center gap-3 mb-3">
                      <input
                        type="checkbox"
                        id="hasRespFinanceiro"
                        checked={formData.hasRespFinanceiro}
                        onChange={(e) => setFormData({ ...formData, hasRespFinanceiro: e.target.checked })}
                        className="w-4 h-4 text-orange-600 border-gray-300 rounded focus:ring-orange-500"
                      />
                      <label htmlFor="hasRespFinanceiro" className="text-sm font-medium text-gray-700 cursor-pointer">
                        Possui responsável financeiro (quem paga o curso: pais, terceiros, menor de idade)
                      </label>
                    </div>
                    {formData.hasRespFinanceiro && (
                      <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 space-y-3">
                        <p className="text-xs text-amber-800 font-medium">Cadastro do responsável financeiro</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Nome do responsável *</label>
                            <input
                              type="text"
                              value={formData.respFinanceiroNome}
                              onChange={(e) => setFormData({ ...formData, respFinanceiroNome: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 bg-white text-gray-900"
                              placeholder="Nome completo"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">CPF do responsável</label>
                            <input
                              type="text"
                              value={formData.respFinanceiroCpf}
                              onChange={(e) => {
                                let value = e.target.value.replace(/\D/g, '');
                                if (value.length > 11) value = value.slice(0, 11);
                                if (value.length > 9) value = value.replace(/(\d{3})(\d{3})(\d{3})(\d{1,2})/, '$1.$2.$3-$4');
                                else if (value.length > 6) value = value.replace(/(\d{3})(\d{3})(\d{1,3})/, '$1.$2.$3');
                                else if (value.length > 3) value = value.replace(/(\d{3})(\d{1,3})/, '$1.$2');
                                setFormData({ ...formData, respFinanceiroCpf: value });
                              }}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 bg-white text-gray-900"
                              placeholder="000.000.000-00"
                              maxLength={14}
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Telefone do responsável</label>
                            <input
                              type="tel"
                              value={formData.respFinanceiroPhone}
                              onChange={(e) => setFormData({ ...formData, respFinanceiroPhone: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 bg-white text-gray-900"
                              placeholder="(11) 99999-9999"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">E-mail do responsável</label>
                            <input
                              type="email"
                              value={formData.respFinanceiroEmail}
                              onChange={(e) => setFormData({ ...formData, respFinanceiroEmail: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 bg-white text-gray-900"
                              placeholder="email@exemplo.com"
                            />
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-xs font-medium text-gray-700 mb-1">Parentesco / Relacionamento</label>
                            <select
                              value={formData.respFinanceiroParentesco}
                              onChange={(e) => setFormData({ ...formData, respFinanceiroParentesco: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 bg-white text-gray-900"
                            >
                              <option value="">Selecione (opcional)</option>
                              <option value="Pai">Pai</option>
                              <option value="Mãe">Mãe</option>
                              <option value="Pai e Mãe">Pai e Mãe</option>
                              <option value="Responsável legal">Responsável legal</option>
                              <option value="Cônjuge">Cônjuge</option>
                              <option value="Outro">Outro</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Campos específicos para alunos: única forma de matrícula é "+ Adicionar Matrícula" */}
                {formData.role === 'aluno' && (
                  <>
                    {/* Seção de Matrículas (Curso + Turma + Disciplinas) — única forma de matricular */}
                    <div className="md:col-span-2">
                      <div className="flex justify-between items-center mb-3">
                        <label className="block text-sm font-medium text-gray-700">
                          Matrículas (Curso + Turma + Disciplinas)
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            // Pegar o status padrão (Pré-Matrícula)
                            const defaultStatus = enrollmentStatuses.find(s => s.name === 'Pré-Matrícula');
                            const defaultProgramType =
                              enrollmentProgramTypes.find((t) => t.id === 'curso_livre')?.id
                              || enrollmentProgramTypes[0]?.id
                              || 'curso_livre';
                            const defaultAttendanceType =
                              enrollmentAttendanceTypes.find((t) => t.id === 'presencial')?.id
                              || enrollmentAttendanceTypes[0]?.id
                              || 'presencial';
                            setEnrollments([...enrollments, { 
                              courseId: '', 
                              turmaId: '', 
                              enrollmentType: 'complete',
                              disciplinaIds: [],
                              programType: defaultProgramType,
                              attendanceType: defaultAttendanceType,
                              statusId: defaultStatus?.id || '',
                              numParcelas: '',
                              dataInicioPrevista: '',
                              dataVencimento: '',
                              diaVencimentoParcelas: '',
                              valorSemDesconto: '',
                              valorComDesconto: '',
                              valorMatricula: '',
                              duracaoMeses: '',
                              numeroSemestres: '',
                              quantidadeAulas: '',
                              vendidoPor: '',
                              matriculaCurso: '',
                            }]);
                          }}
                          className="px-3 py-1 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700"
                        >
                          + Adicionar Matrícula
                        </button>
                      </div>
                      
                      <div className="space-y-4">
                        {enrollments.map((enrollment, idx) => (
                          <div key={idx} className="p-4 border border-gray-300 rounded-lg bg-gray-50">
                            <div className="flex items-center justify-between mb-3">
                              <span className="text-xs font-semibold text-gray-700">
                                Matrícula #{idx + 1}
                              </span>
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                                  enrollment.enrollmentType === 'complete'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-orange-50 text-orange-700 border-orange-200'
                                }`}
                                title={
                                  enrollment.enrollmentType === 'complete'
                                    ? 'Matrícula no curso/turma completa; lista de disciplinas vazia = acesso a todas, ou marque só as liberadas.'
                                    : 'Matrícula restrita às disciplinas selecionadas (contrato por disciplina).'
                                }
                              >
                                {enrollment.enrollmentType === 'complete' ? 'Completa' : 'Por disciplina'}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                              <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Curso *</label>
                                <select
                                  value={enrollment.courseId}
                                  onChange={(e) => {
                                    const updated = [...enrollments];
                                    updated[idx].courseId = e.target.value;
                                    updated[idx].turmaId = ''; // Reset turma ao mudar curso
                                    updated[idx].enrollmentType = 'complete';
                                    updated[idx].disciplinaIds = [];
                                    setEnrollments(updated);
                                  }}
                                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-orange-500"
                                >
                                  <option value="">Selecione um curso</option>
                                  {courses.map(c => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">Turma *</label>
                                <select
                                  value={enrollment.turmaId}
                                  onChange={(e) => {
                                    const updated = [...enrollments];
                                    updated[idx].turmaId = e.target.value;
                                    // Matrícula completa por padrão ao escolher turma.
                                    updated[idx].enrollmentType = 'complete';
                                    updated[idx].disciplinaIds = [];
                                    setEnrollments(updated);
                                  }}
                                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-orange-500"
                                  disabled={!enrollment.courseId}
                                >
                                  <option value="">Selecione uma turma</option>
                                  {turmas.filter(t => t.course_id === enrollment.courseId).map(t => (
                                    <option key={t.id} value={t.id}>{t.name}</option>
                                  ))}
                                </select>
                              </div>
                            </div>
                            
                            {/* Status da Matrícula */}
                            <div className="mb-3">
                              <label className="block text-xs font-medium text-gray-700 mb-1">Status da Matrícula</label>
                              <div className="flex flex-wrap gap-1">
                                {enrollmentStatuses.map(status => (
                                  <button
                                    key={status.id}
                                    type="button"
                                    onClick={() => {
                                      const updated = [...enrollments];
                                      updated[idx].statusId = status.id;
                                      setEnrollments(updated);
                                    }}
                                    className={`px-2 py-1 text-xs rounded-full border-2 transition-all ${
                                      enrollment.statusId === status.id
                                        ? 'ring-2 ring-offset-1 ring-blue-500 font-medium'
                                        : 'hover:opacity-80'
                                    }`}
                                    style={{
                                      backgroundColor: enrollment.statusId === status.id ? status.color : status.color + '20',
                                      borderColor: status.color,
                                      color: enrollment.statusId === status.id ? '#fff' : status.color
                                    }}
                                  >
                                    {status.name}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="mb-3">
                              <label className="block text-xs font-medium text-gray-700 mb-1">Tipo de curso contratado</label>
                              <select
                                value={enrollment.programType}
                                onChange={(e) => {
                                  const updated = [...enrollments];
                                  updated[idx].programType = e.target.value;
                                  setEnrollments(updated);
                                }}
                                className="w-full max-w-xs px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-orange-500 bg-white text-gray-900"
                              >
                                {!enrollmentProgramTypes.some((p) => p.id === enrollment.programType) &&
                                enrollment.programType ? (
                                  <option value={enrollment.programType}>
                                    {enrollment.programType} (não listado na config.)
                                  </option>
                                ) : null}
                                {enrollmentProgramTypes.map((pt) => (
                                  <option key={pt.id} value={pt.id}>
                                    {pt.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="mb-3">
                              <label className="block text-xs font-medium text-gray-700 mb-1">Formato de realização</label>
                              <select
                                value={enrollment.attendanceType}
                                onChange={(e) => {
                                  const updated = [...enrollments];
                                  updated[idx].attendanceType = e.target.value;
                                  setEnrollments(updated);
                                }}
                                className="w-full max-w-xs px-2 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-orange-500 bg-white text-gray-900"
                              >
                                {!enrollmentAttendanceTypes.some((p) => p.id === enrollment.attendanceType) &&
                                enrollment.attendanceType ? (
                                  <option value={enrollment.attendanceType}>
                                    {enrollment.attendanceType} (não listado na config.)
                                  </option>
                                ) : null}
                                {enrollmentAttendanceTypes.map((pt) => (
                                  <option key={pt.id} value={pt.id}>
                                    {pt.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {enrollment.turmaId && (
                              <div className="mb-3">
                                <label className="block text-xs font-medium text-gray-700 mb-1">Tipo de matrícula nesta turma</label>
                                <div className="flex flex-wrap gap-3">
                                  <label className="inline-flex items-center gap-1.5 text-xs text-gray-700">
                                    <input
                                      type="radio"
                                      checked={enrollment.enrollmentType === 'complete'}
                                      onChange={() => {
                                        const updated = [...enrollments];
                                        updated[idx].enrollmentType = 'complete';
                                        setEnrollments(updated);
                                      }}
                                      className="text-orange-600 focus:ring-orange-500"
                                    />
                                    Matrícula completa (todas as disciplinas da turma)
                                  </label>
                                  <label className="inline-flex items-center gap-1.5 text-xs text-gray-700">
                                    <input
                                      type="radio"
                                      checked={enrollment.enrollmentType === 'by_disciplina'}
                                      onChange={() => {
                                        const updated = [...enrollments];
                                        updated[idx].enrollmentType = 'by_disciplina';
                                        setEnrollments(updated);
                                      }}
                                      className="text-orange-600 focus:ring-orange-500"
                                    />
                                    Matrícula por disciplina
                                  </label>
                                </div>
                                <p className="text-[11px] text-gray-500 mt-1">
                                  {enrollment.enrollmentType === 'complete'
                                    ? enrollment.disciplinaIds.length === 0
                                      ? 'Sem disciplinas marcadas abaixo: o aluno acessa todas as disciplinas da turma.'
                                      : `Matrícula completa, com liberação progressiva: acesso só a ${enrollment.disciplinaIds.length} disciplina(s) marcada(s).`
                                    : `Acesso liberado somente para ${enrollment.disciplinaIds.length} disciplina(s) selecionada(s).`}
                                </p>
                              </div>
                            )}
                            
                            {enrollment.turmaId && (
                              <div className="mb-2">
                                <label className="block text-xs font-medium text-gray-700 mb-1">
                                  {enrollment.enrollmentType === 'complete'
                                    ? 'Disciplinas com acesso (opcional)'
                                    : 'Disciplinas desta turma *'}
                                </label>
                                {enrollment.enrollmentType === 'complete' && (
                                  <p className="text-[11px] text-gray-500 mb-1">
                                    Deixe todas desmarcadas para liberar a turma inteira; marque as que o aluno pode acessar agora (ex.: curso longo, disciplina a disciplina).
                                  </p>
                                )}
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-32 overflow-y-auto border border-gray-200 rounded p-2 bg-white">
                                  {(turmas.find(t => t.id === enrollment.turmaId)?.disciplina_ids && turmas.find(t => t.id === enrollment.turmaId)!.disciplina_ids!.length > 0
                                    ? turmas.find(t => t.id === enrollment.turmaId)!.disciplina_ids!
                                    : (turmas.find(t => t.id === enrollment.turmaId)?.disciplina_id ? [turmas.find(t => t.id === enrollment.turmaId)!.disciplina_id!] : [])
                                  ).map(disciplinaId => {
                                    const disciplina = disciplinas.find(d => d.id === disciplinaId);
                                    return disciplina ? (
                                      <label key={disciplinaId} className="flex items-center space-x-1 cursor-pointer hover:bg-gray-100 p-1 rounded text-xs">
                                        <input
                                          type="checkbox"
                                          checked={enrollment.disciplinaIds.includes(disciplinaId)}
                                          onChange={(e) => {
                                            const updated = [...enrollments];
                                            if (e.target.checked) {
                                              updated[idx].disciplinaIds = [...updated[idx].disciplinaIds, disciplinaId];
                                            } else {
                                              updated[idx].disciplinaIds = updated[idx].disciplinaIds.filter(id => id !== disciplinaId);
                                            }
                                            setEnrollments(updated);
                                          }}
                                          className="w-3 h-3 text-orange-600 border-gray-300 rounded focus:ring-orange-500"
                                        />
                                        <span className="text-xs text-gray-700">{disciplina.name}</span>
                                      </label>
                                    ) : null;
                                  })}
                                </div>
                                {enrollment.enrollmentType === 'by_disciplina' && enrollment.disciplinaIds.length === 0 && (
                                  <p className="text-red-500 text-xs mt-1">Selecione pelo menos uma disciplina</p>
                                )}
                              </div>
                            )}

                            {/* Dados Financeiros do Contrato desta matrícula */}
                            <div className="mt-3 p-3 border border-green-300 rounded bg-green-50">
                              <h4 className="text-xs font-semibold text-green-800 mb-2 border-b border-green-300 pb-1">
                                💰 Dados do Contrato (para esta matrícula)
                              </h4>
                              <p className="text-[11px] text-green-900 bg-green-100 border border-green-300 rounded px-2 py-1 mb-2 leading-snug">
                                Para que as parcelas apareçam em <strong>Financeiro &gt; Financeiro Alunos</strong>, preencha os campos marcados com <span className="text-red-600 font-bold">*</span>:
                                <strong> N° Parcelas</strong>, <strong>Vencimento 1ª parcela</strong> e <strong>Valor s/ desconto</strong> (ou <strong>Valor c/ desconto</strong>).
                                O valor digitado é o <strong>valor de cada parcela</strong>. A <em>Taxa de matrícula</em>, quando preenchida, gera a <strong>parcela 0</strong> no Financeiro (vencimento na data prevista de início ou na 1ª parcela).
                              </p>
                              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                <div>
                                  <label className="block text-xs font-medium text-gray-700 mb-0.5">N° Parcelas <span className="text-red-600">*</span></label>
                                  <input
                                    type="number"
                                    min={0}
                                    value={enrollment.numParcelas === '' ? '' : enrollment.numParcelas}
                                    onChange={(e) => {
                                      const updated = [...enrollments];
                                      updated[idx].numParcelas = e.target.value === '' ? '' : parseInt(e.target.value, 10);
                                      setEnrollments(updated);
                                    }}
                                    className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-orange-500 bg-white"
                                    placeholder="Ex: 12"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-gray-700 mb-0.5">Data prevista de início</label>
                                  <input
                                    type="date"
                                    value={enrollment.dataInicioPrevista}
                                    onChange={(e) => {
                                      const updated = [...enrollments];
                                      updated[idx].dataInicioPrevista = e.target.value;
                                      setEnrollments(updated);
                                    }}
                                    className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-orange-500 bg-white"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-gray-700 mb-0.5">Vencimento 1ª parcela <span className="text-red-600">*</span></label>
                                  <input
                                    type="date"
                                    value={enrollment.dataVencimento}
                                    onChange={(e) => {
                                      const updated = [...enrollments];
                                      updated[idx].dataVencimento = e.target.value;
                                      setEnrollments(updated);
                                    }}
                                    className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-orange-500 bg-white"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-gray-700 mb-0.5">Dia vencimento parcelas</label>
                                  <input
                                    type="number"
                                    min={1}
                                    max={31}
                                    value={enrollment.diaVencimentoParcelas === '' ? '' : enrollment.diaVencimentoParcelas}
                                    onChange={(e) => {
                                      const updated = [...enrollments];
                                      updated[idx].diaVencimentoParcelas =
                                        e.target.value === '' ? '' : Math.min(31, Math.max(1, parseInt(e.target.value, 10)));
                                      setEnrollments(updated);
                                    }}
                                    className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-orange-500 bg-white"
                                    placeholder="Ex: 10"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-gray-700 mb-0.5">Duração (meses)</label>
                                  <input
                                    type="text"
                                    inputMode="text"
                                    value={enrollment.duracaoMeses}
                                    onChange={(e) => {
                                      const updated = [...enrollments];
                                      updated[idx].duracaoMeses = e.target.value;
                                      setEnrollments(updated);
                                    }}
                                    className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-orange-500 bg-white"
                                    placeholder="Ex: 18, 18 meses, Exc 4"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-gray-700 mb-0.5">Nº semestres</label>
                                  <input
                                    type="number"
                                    min={0}
                                    value={enrollment.numeroSemestres === '' ? '' : enrollment.numeroSemestres}
                                    onChange={(e) => {
                                      const updated = [...enrollments];
                                      updated[idx].numeroSemestres = e.target.value === '' ? '' : parseInt(e.target.value, 10);
                                      setEnrollments(updated);
                                    }}
                                    className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-orange-500 bg-white"
                                    placeholder="Ex: 4"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-gray-700 mb-0.5">Qtd. aulas</label>
                                  <input
                                    type="number"
                                    min={0}
                                    value={enrollment.quantidadeAulas === '' ? '' : enrollment.quantidadeAulas}
                                    onChange={(e) => {
                                      const updated = [...enrollments];
                                      updated[idx].quantidadeAulas = e.target.value === '' ? '' : parseInt(e.target.value, 10);
                                      setEnrollments(updated);
                                    }}
                                    className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-orange-500 bg-white"
                                    placeholder="Ex: 48"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-gray-700 mb-0.5">Vendido por</label>
                                  <input
                                    type="text"
                                    value={enrollment.vendidoPor}
                                    onChange={(e) => {
                                      const updated = [...enrollments];
                                      updated[idx].vendidoPor = e.target.value;
                                      setEnrollments(updated);
                                    }}
                                    className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-orange-500 bg-white"
                                    placeholder="Nome vendedor"
                                  />
                                </div>
                                <div>
                                  <label
                                    className="block text-xs font-medium text-gray-700 mb-0.5"
                                    title="Valor de cada parcela cobrado do aluno (sem desconto). Usado pelo Financeiro para gerar as parcelas."
                                  >
                                    Valor s/ desconto (R$) <span className="text-red-600">*</span>
                                  </label>
                                  <input
                                    type="number"
                                    step="0.01"
                                    min={0}
                                    value={enrollment.valorSemDesconto === '' ? '' : enrollment.valorSemDesconto}
                                    onChange={(e) => {
                                      const updated = [...enrollments];
                                      updated[idx].valorSemDesconto = e.target.value === '' ? '' : parseFloat(e.target.value);
                                      setEnrollments(updated);
                                    }}
                                    className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-orange-500 bg-white"
                                    placeholder="Valor de cada parcela"
                                  />
                                </div>
                                <div>
                                  <label
                                    className="block text-xs font-medium text-gray-700 mb-0.5"
                                    title="Valor de cada parcela com desconto aplicado. Se preenchido, sobrepõe o Valor s/ desconto no cálculo das parcelas."
                                  >
                                    Valor c/ desconto (R$) <span className="text-red-600">*</span>
                                  </label>
                                  <input
                                    type="number"
                                    step="0.01"
                                    min={0}
                                    value={enrollment.valorComDesconto === '' ? '' : enrollment.valorComDesconto}
                                    onChange={(e) => {
                                      const updated = [...enrollments];
                                      updated[idx].valorComDesconto = e.target.value === '' ? '' : parseFloat(e.target.value);
                                      setEnrollments(updated);
                                    }}
                                    className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-orange-500 bg-white"
                                    placeholder="Valor de cada parcela"
                                  />
                                </div>
                                <div>
                                  <label
                                    className="block text-xs font-medium text-gray-700 mb-0.5"
                                    title="Taxa única de matrícula. Gera parcela 0 no Financeiro quando preenchida."
                                  >
                                    Taxa de matrícula (R$)
                                  </label>
                                  <input
                                    type="number"
                                    step="0.01"
                                    min={0}
                                    value={enrollment.valorMatricula === '' ? '' : enrollment.valorMatricula}
                                    onChange={(e) => {
                                      const updated = [...enrollments];
                                      updated[idx].valorMatricula = e.target.value === '' ? '' : parseFloat(e.target.value);
                                      setEnrollments(updated);
                                    }}
                                    className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-orange-500 bg-white"
                                    placeholder="Taxa única (opcional)"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-gray-700 mb-0.5">
                                    Curso (contrato)
                                  </label>
                                  <input
                                    type="text"
                                    value={enrollment.matriculaCurso}
                                    onChange={(e) => {
                                      const updated = [...enrollments];
                                      updated[idx].matriculaCurso = e.target.value;
                                      setEnrollments(updated);
                                    }}
                                    className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-orange-500 bg-white"
                                    placeholder="Ex.: nome no contrato ({{MATRICULA_CURSO}})"
                                    title="Texto usado no contrato. Se vazio, usa o nome do curso cadastrado. Placeholder: {{MATRICULA_CURSO}}"
                                  />
                                  <p className="text-[10px] text-gray-500 mt-0.5">Documentos: {'{{MATRICULA_CURSO}}'}</p>
                                </div>
                              </div>
                            </div>
                            
                            <div className="flex flex-wrap items-center gap-3 mt-3 pt-3 border-t border-gray-200">
                              <button
                                type="button"
                                onClick={() => void handleSendMatriculaEmail(idx)}
                                disabled={
                                  matriculaEmailSendingKey === (enrollment.id || `idx-${idx}`) ||
                                  !enrollment.courseId ||
                                  !enrollment.turmaId ||
                                  !formData.email.trim().includes('@')
                                }
                                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                title={
                                  !formData.email.trim().includes('@')
                                    ? 'Cadastre o e-mail do aluno'
                                    : !enrollment.courseId || !enrollment.turmaId
                                      ? 'Selecione curso e turma'
                                      : 'Envia o modelo de boas-vindas (Gestão → Notificadores → Matrícula)'
                                }
                              >
                                {matriculaEmailSendingKey === (enrollment.id || `idx-${idx}`)
                                  ? 'Enviando e-mail…'
                                  : 'Enviar e-mail de matrícula'}
                              </button>

                              {(() => {
                                const rowKey = enrollment.id || `idx-${idx}`;
                                const lifecycle = enrollment.id
                                  ? enrollmentLifecycleChecks[enrollment.id]
                                  : undefined;
                                const isCanceled = isEnrollmentStatusCanceled(
                                  enrollment.statusId,
                                  enrollmentStatusNameMap
                                );
                                const turmaLabel =
                                  turmas.find((t) => t.id === enrollment.turmaId)?.name || 'Turma';

                                if (isCanceled) {
                                  return (
                                    <>
                                      <span className="text-xs font-medium text-red-700 bg-red-50 px-2 py-1 rounded">
                                        Matrícula cancelada
                                      </span>
                                      {enrollment.id && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setHistoryModal({
                                              enrollmentId: enrollment.id,
                                              turmaName: turmaLabel,
                                            })
                                          }
                                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
                                        >
                                          Ver histórico
                                        </button>
                                      )}
                                    </>
                                  );
                                }

                                if (enrollment.id && enrollmentLifecycleLoading && !lifecycle) {
                                  return (
                                    <span className="text-xs text-gray-500">Verificando vínculos…</span>
                                  );
                                }

                                if (!enrollment.id) {
                                  return (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEnrollments(enrollments.filter((_, i) => i !== idx))
                                      }
                                      className="text-red-600 text-xs hover:underline"
                                    >
                                      Remover esta matrícula
                                    </button>
                                  );
                                }

                                return (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => openFinancialAdjustModal(idx)}
                                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-blue-300 text-blue-700 hover:bg-blue-50"
                                      title="Ver e ajustar parcelas individuais ou incluir parcelas extras sem alterar o plano da matrícula"
                                    >
                                      Ajustar financeiro
                                    </button>
                                    {lifecycle?.canRemove && (
                                      <button
                                        type="button"
                                        onClick={() => void handleRemoveEnrollment(idx)}
                                        disabled={removingEnrollmentKey === rowKey}
                                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-red-300 text-red-700 hover:bg-red-50 disabled:opacity-50"
                                        title={
                                          lifecycle.hasGrades
                                            ? 'Exclui a matrícula sem parcelas pagas (notas permanecem no histórico)'
                                            : 'Exclui a matrícula e remove parcelas pendentes do financeiro'
                                        }
                                      >
                                        {removingEnrollmentKey === rowKey
                                          ? 'Removendo…'
                                          : 'Remover matrícula'}
                                      </button>
                                    )}
                                    {lifecycle?.canDeactivate && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setDeactivateModal({
                                              idx,
                                              enrollmentId: enrollment.id!,
                                              turmaId: enrollment.turmaId,
                                            })
                                          }
                                          className="px-3 py-1.5 text-xs font-medium rounded-lg bg-red-600 text-white hover:bg-red-700"
                                          title="Cancela parcelas pendentes e desativa o aluno nesta turma"
                                        >
                                          Desativar matrícula
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setHistoryModal({
                                              enrollmentId: enrollment.id,
                                              turmaName: turmaLabel,
                                            })
                                          }
                                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
                                        >
                                          Ver histórico
                                        </button>
                                      </>
                                    )}
                                    {lifecycle &&
                                      !lifecycle.canRemove &&
                                      !lifecycle.canDeactivate && (
                                        <span
                                          className="text-xs text-gray-500"
                                          title={lifecycle.blockingReasons.join(' ')}
                                        >
                                          Ações indisponíveis para esta matrícula
                                        </span>
                                      )}
                                  </>
                                );
                              })()}
                            </div>
                          </div>
                        ))}
                        
                        {enrollments.length === 0 && (
                          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                            <p className="text-sm text-blue-800">
                              💡 Clique em "Adicionar Matrícula" para vincular o aluno a um curso e turma. Depois, escolha
                              matrícula completa (todas as disciplinas) ou matrícula por disciplina.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Controle de Acesso a Materiais */}
                    <div className="md:col-span-2 border-t pt-4 mt-2">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Acesso aos Materiais
                      </label>
                      <div className="bg-gray-50 border rounded-lg p-4 space-y-3">
                        <div className="flex items-center">
                          <input
                            type="checkbox"
                            id="materialsAccess"
                            checked={formData.materialsAccess}
                            onChange={(e) => setFormData({ ...formData, materialsAccess: e.target.checked })}
                            className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                          />
                          <label htmlFor="materialsAccess" className="ml-2 text-sm font-medium text-gray-700">
                            Aluno tem acesso aos materiais
                          </label>
                        </div>
                        
                        {!formData.materialsAccess && (
                          <div>
                            <label className="block text-sm text-gray-600 mb-1">
                              Mensagem de bloqueio (exibida ao aluno):
                            </label>
                            <textarea
                              value={formData.materialsBlockMessage}
                              onChange={(e) => setFormData({ ...formData, materialsBlockMessage: e.target.value })}
                              placeholder="Ex: Seu acesso aos materiais foi suspenso. Entre em contato com a secretaria para mais informações."
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 text-sm"
                              rows={2}
                            />
                          </div>
                        )}
                        
                        <p className="text-xs text-gray-500">
                          {formData.materialsAccess 
                            ? '✅ O aluno pode visualizar todos os materiais normalmente.'
                            : '🚫 O aluno verá uma mensagem de bloqueio ao tentar acessar os materiais.'
                          }
                        </p>
                      </div>
                    </div>

                    {/* Histórico de Status de Matrícula */}
                    {editingUser && (
                      <div className="md:col-span-2 border-t pt-4 mt-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Histórico de Status de Matrícula
                        </label>
                        <EnrollmentStatusHistory userId={editingUser.id} compact />
                      </div>
                    )}

                    {/* Histórico financeiro (extornos / exclusões) */}
                    {editingUser && (
                      <div className="md:col-span-2 border-t pt-4 mt-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Histórico financeiro (extornos e exclusões)
                        </label>
                        <StudentFinanceHistory studentId={editingUser.id} compact />
                      </div>
                    )}
                  </>
                )}

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Departamento/Setor
                  </label>
                  <input
                    type="text"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900"
                    placeholder="Ex: Secretaria, TI, Coordenação..."
                  />
                </div>

                {/* Observações internas (qualquer usuário) */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Observações
                  </label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-gray-900 text-sm"
                    rows={3}
                    placeholder="Anotações internas sobre este usuário (ex.: situação financeira, acordos, histórico de contato...)."
                  />
                  <p className="text-xs text-gray-500 mt-0.5">
                    Visível apenas para a equipe de gestão. Não aparece no portal do aluno.
                  </p>
                </div>

                <div className="md:col-span-2">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="isActive"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      className="w-4 h-4 text-orange-600 bg-gray-100 border-gray-300 rounded focus:ring-orange-500"
                    />
                    <label htmlFor="isActive" className="ml-2 text-sm font-medium text-gray-700">
                      Usuário ativo (pode fazer login)
                    </label>
                  </div>
                </div>

                {/* Acesso aos Módulos (Staff: admin/funcionario/coordenador/secretaria) */}
                {formData.role !== 'aluno' && formData.role !== 'professor' && (
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Acesso aos Módulos
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2 border border-emerald-200 rounded-lg p-4 bg-emerald-50">
                      {ALL_MODULES.map(({ key, label, description }) => {
                        // Lista efetiva: array salvo OU defaults por role
                        const effective = formData.modulesAccess ?? getDefaultModulesByRole(formData.role);
                        const checked = effective.includes(key);
                        return (
                          <label
                            key={key}
                            className="flex items-start gap-2 cursor-pointer bg-white border border-emerald-200 hover:border-emerald-400 rounded-lg p-2 transition-colors"
                            title={description}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                const current = formData.modulesAccess ?? getDefaultModulesByRole(formData.role);
                                const next = e.target.checked
                                  ? Array.from(new Set([...current, key]))
                                  : current.filter((m) => m !== key);
                                setFormData({ ...formData, modulesAccess: next });
                              }}
                              className="mt-0.5 w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
                            />
                            <span className="text-sm">
                              <span className="block font-semibold text-emerald-900 leading-tight">{label}</span>
                              <span className="block text-[11px] text-emerald-700 leading-snug">{description}</span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    <div className="flex items-center justify-between mt-2 gap-3">
                      <p className="text-xs text-gray-500">
                        💡 Define a quais cards/módulos o usuário tem acesso no Dashboard. Administradores sempre veem tudo.
                      </p>
                      {formData.modulesAccess !== null && (
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, modulesAccess: null })}
                          className="text-xs text-emerald-700 hover:text-emerald-900 underline whitespace-nowrap"
                          title="Voltar ao acesso padrão do perfil"
                        >
                          Restaurar padrão do perfil
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Permissões */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Permissões do usuário
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-4 bg-gray-50">
                    {Object.entries(PERMISSION_LABELS).map(([permission, label]) => (
                      <label key={permission} className="flex items-center space-x-2 cursor-pointer hover:bg-gray-100 p-1 rounded">
                        <input
                          type="checkbox"
                          checked={formData.permissions.includes(permission as UserPermission)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFormData({
                                ...formData,
                                permissions: [...formData.permissions, permission as UserPermission]
                              });
                            } else {
                              setFormData({
                                ...formData,
                                permissions: formData.permissions.filter(p => p !== permission)
                              });
                            }
                          }}
                          className="w-4 h-4 text-orange-600 border-gray-300 rounded focus:ring-orange-500"
                        />
                        <span className="text-sm text-gray-700">{label}</span>
                      </label>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    💡 As permissões são definidas automaticamente com base no perfil, mas podem ser personalizadas.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-lg hover:from-orange-600 hover:to-amber-600 transition-all"
                >
                  {editingUser ? 'Atualizar' : 'Criar'} Usuário
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-all"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DeactivateEnrollmentModal
        isOpen={!!deactivateModal}
        onClose={() => !deactivateSaving && setDeactivateModal(null)}
        onConfirm={handleConfirmDeactivate}
        studentName={formData.name.trim() || 'Aluno'}
        turmaLabel={
          deactivateModal
            ? turmas.find((t) => t.id === deactivateModal.turmaId)?.name
            : undefined
        }
        loading={deactivateSaving}
      />

      <AdjustEnrollmentFinanceModal
        isOpen={!!financialAdjustModal}
        onClose={() => setFinancialAdjustModal(null)}
        enrollmentId={financialAdjustModal?.enrollmentId || ''}
        studentId={editingUser?.id || ''}
        studentName={formData.name.trim() || 'Aluno'}
        turmaName={financialAdjustModal?.turmaName}
        planNumParcelas={financialAdjustModal?.planNumParcelas ?? 0}
        planValorParcela={financialAdjustModal?.planValorParcela ?? 0}
      />

      <EnrollmentLifecycleHistoryModal
        isOpen={!!historyModal}
        onClose={() => setHistoryModal(null)}
        userId={editingUser?.id}
        studentId={editingUser?.id}
        enrollmentId={historyModal?.enrollmentId}
        turmaName={historyModal?.turmaName}
      />

      {/* Lista de Usuários */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 h-[600px] flex flex-col">
        <div className="p-4 border-b border-gray-200 flex-shrink-0">
          <h3 className="text-lg font-medium text-gray-900">
            Usuários do Sistema ({filteredUsers.length})
          </h3>
        </div>
        
        <div className="flex-1 overflow-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Usuário
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Perfil
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Último Login
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10 rounded-full overflow-hidden bg-gray-200">
                        {user.photoUrl && user.photoUrl.trim() ? (
                          <img src={user.photoUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div
                            className={`h-full w-full flex items-center justify-center text-white font-bold text-sm ${!user.isActive ? 'bg-gray-400' : ''}`}
                            style={user.isActive ? { backgroundColor: 'var(--menu-primary)' } : undefined}
                          >
                            {user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                          </div>
                        )}
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{user.name}</div>
                        <div className="text-sm text-gray-500">@{user.username}</div>
                        <div className="text-sm text-gray-500">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      user.role === 'admin' ? 'bg-red-100 text-red-800' :
                      user.role === 'coordenador' ? 'bg-blue-100 text-blue-800' :
                      user.role === 'secretaria' ? 'bg-green-100 text-green-800' :
                      user.role === 'professor' ? 'bg-purple-100 text-purple-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {ROLE_LABELS[user.role]}
                    </span>
                    {user.department && (
                      <div className="text-xs text-gray-500 mt-1">{user.department}</div>
                    )}
                    {user.role === 'aluno' && (() => {
                      const mode = enrollmentModeByUser[user.id];
                      if (!mode || (mode.complete + mode.byDisciplina) === 0) return null;
                      return (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {mode.complete > 0 && (
                            <span className="inline-flex px-2 py-0.5 text-[10px] font-semibold rounded-full border bg-emerald-50 text-emerald-700 border-emerald-200">
                              Completa: {mode.complete}
                            </span>
                          )}
                          {mode.byDisciplina > 0 && (
                            <span className="inline-flex px-2 py-0.5 text-[10px] font-semibold rounded-full border bg-orange-50 text-orange-700 border-orange-200">
                              Por disciplina: {mode.byDisciplina}
                            </span>
                          )}
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      user.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {user.isActive ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {user.lastLogin ? new Date(user.lastLogin).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short', hour12: false }) : 'Nunca'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button
                      onClick={() => handleEdit(user)}
                      className="text-orange-600 hover:text-orange-900"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => toggleUserStatus(user)}
                      className={user.isActive ? 'text-yellow-600 hover:text-yellow-900' : 'text-green-600 hover:text-green-900'}
                    >
                      {user.isActive ? 'Desativar' : 'Ativar'}
                    </button>
                    {canExcluirUsuarioNoPainel() && (
                    <button
                      onClick={() => handleDelete(user.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      Excluir
                    </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {filteredUsers.length === 0 && (
            <div className="text-center py-12">
              <div className="text-gray-500 text-lg">Nenhum usuário encontrado</div>
              <p className="text-gray-400 mt-2">
                {searchTerm || roleFilter ? 'Tente ajustar os filtros de busca' : 'Clique em "Novo Usuário" para começar'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
