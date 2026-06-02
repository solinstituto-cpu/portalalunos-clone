/**
 * Página do aluno: Minhas parcelas (financeiro).
 * Renderizada dentro do StudentLayout, como as demais páginas do portal do aluno.
 * Agora busca dados financeiros de cada enrollment (matrícula), não do student.
 */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { isVercelPortal } from '../lib/vercelFinance';
import { getCurrentUser } from '../lib/storage';
import { useStudentPreviewStore } from '../stores/studentPreviewStore';
import { useStudentPreview } from '../contexts/StudentPreviewContext';
import { getStudents, getCourses, getStudent, getEnrollmentsFromTable, type StudentEnrollment } from '../lib/supabaseService';
import {
  getParcelasWithStatusByEnrollment,
  formatParcelaLabel,
  type ParcelasSummary,
  type ParcelaItem,
} from '../features/financeiro-alunos/financeService';
import type { StudentItem, CourseItem } from '../lib/supabaseService';

const statusConfig = {
  pago: { label: 'Pago', color: 'bg-green-100 text-green-800 border-green-200', icon: '✅' },
  pendente: { label: 'Pendente', color: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: '⏳' },
  em_atraso: { label: 'Em atraso', color: 'bg-red-100 text-red-800 border-red-200', icon: '❌' },
};

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}
function formatDate(s: string): string {
  if (!s) return '—';
  return new Date(s + 'T12:00:00').toLocaleDateString('pt-BR');
}

export default function StudentParcelas() {
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentItem | null>(null);
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState<string | null>(null);
  const [summary, setSummary] = useState<ParcelasSummary | null>(null);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isPreviewActive = useStudentPreviewStore((x) => x.isActive);
  const currentStudentPreview = useStudentPreview().currentStudent;

  const isVercel = isVercelPortal();

  useEffect(() => {
    if (!isVercel) navigate('/aluno', { replace: true });
  }, [isVercel, navigate]);

  if (!isVercel) return null;

  // Filtrar apenas enrollments com dados financeiros
  const enrollmentsWithFinance = enrollments.filter(e => 
    (e.num_parcelas != null && e.num_parcelas > 0) &&
    e.data_vencimento &&
    ((e.valor_com_desconto != null && e.valor_com_desconto > 0) || (e.valor_sem_desconto != null && e.valor_sem_desconto > 0))
  );

  const selectedEnrollment = enrollmentsWithFinance.find(e => e.id === selectedEnrollmentId) || enrollmentsWithFinance[0];
  const selectedCourse = selectedEnrollment ? courses.find(c => c.id === selectedEnrollment.course_id) : null;

  useEffect(() => {
    if (!isVercel) return;
    (async () => {
      setLoading(true);
      setError(null);
      let s: StudentItem | null = null;
      if (isPreviewActive && currentStudentPreview) {
        s = await getStudent(currentStudentPreview.id);
      } else {
        const user = getCurrentUser();
        if (!user) {
          setError('Sessão não encontrada.');
          setLoading(false);
          return;
        }
        const list = await getStudents();
        s = list.find((x) => x.user_id === user.id || x.id === user.id) ?? null;
      }
      if (!s) {
        setError('Dados do aluno não encontrados.');
        setLoading(false);
        return;
      }
      setStudent(s);
      const [courseList, enrollmentList] = await Promise.all([
        getCourses(),
        getEnrollmentsFromTable(s.id)
      ]);
      setCourses(courseList);
      setEnrollments(enrollmentList);
      
      // Selecionar primeiro enrollment com dados financeiros
      const withFinance = enrollmentList.filter(e => 
        (e.num_parcelas != null && e.num_parcelas > 0) &&
        e.data_vencimento &&
        ((e.valor_com_desconto != null && e.valor_com_desconto > 0) || (e.valor_sem_desconto != null && e.valor_sem_desconto > 0))
      );
      if (withFinance.length > 0) {
        setSelectedEnrollmentId(withFinance[0].id);
      }
      setLoading(false);
    })();
  }, [isVercel, isPreviewActive, currentStudentPreview?.id]);

  // Carregar parcelas quando enrollment selecionado mudar
  useEffect(() => {
    if (!selectedEnrollment || !student) {
      setSummary(null);
      return;
    }
    let cancelled = false;
    getParcelasWithStatusByEnrollment(selectedEnrollment.id, student.id).then(({ summary: s }) => {
      if (!cancelled) setSummary(s);
    }).catch(() => {
      if (!cancelled) setError('Erro ao carregar parcelas.');
    });
    return () => { cancelled = true; };
  }, [selectedEnrollment?.id, student?.id]);

  const handleChangeEnrollment = (enrollmentId: string) => {
    setSelectedEnrollmentId(enrollmentId);
  };

  if (!isVercel) {
    return (
      <div className="p-8 text-center text-gray-500">
        Módulo disponível apenas no portal Vercel.
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center">
        <p className="text-gray-700 mb-4">{error}</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Minhas Parcelas</h1>
        <p className="text-gray-500 text-sm">Acompanhe seus pagamentos e vencimentos</p>
      </div>

      {loading ? (
        <p className="text-gray-500">Carregando…</p>
      ) : student && summary && selectedEnrollment ? (
        <>
          {/* Informações do aluno */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
            <h2 className="text-lg font-bold text-gray-800 mb-4">Informações do aluno</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <span className="text-sm text-gray-500">Nome</span>
                <p className="font-semibold text-gray-800">{student.name}</p>
              </div>
              <div>
                <span className="text-sm text-gray-500">Matrícula</span>
                <p className="font-semibold text-gray-800">{student.id.slice(0, 8)}…</p>
              </div>
              <div>
                <span className="text-sm text-gray-500">Curso</span>
                <p className="font-semibold text-gray-800">
                  {enrollmentsWithFinance.length > 1 ? (
                    <select
                      value={selectedEnrollmentId ?? ''}
                      onChange={(e) => handleChangeEnrollment(e.target.value)}
                      className="rounded border border-gray-300 px-2 py-1 text-sm text-gray-800"
                    >
                      {enrollmentsWithFinance.map((e) => {
                        const course = courses.find(c => c.id === e.course_id);
                        return (
                          <option key={e.id} value={e.id}>{course?.name ?? 'Curso'}</option>
                        );
                      })}
                    </select>
                  ) : (
                    selectedCourse?.name ?? '—'
                  )}
                </p>
              </div>
              <div>
                <span className="text-sm text-gray-500">Total de parcelas</span>
                <p className="font-semibold text-gray-800">{summary.total_parcelas}</p>
              </div>
            </div>
          </div>

          {/* Cards de resumo */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {summary.tem_desconto && (
              <div className="bg-white rounded-xl shadow-lg border-2 border-purple-200 p-4">
                <p className="text-sm text-gray-500 mb-1">Valor cheio (sem desc.)</p>
                <p className="text-xl font-bold text-purple-600 line-through">{formatCurrency(summary.total_valor_cheio)}</p>
                <p className="text-xs text-gray-400 mt-1">{summary.total_parcelas}x {formatCurrency(summary.valor_parcela_cheio)}</p>
              </div>
            )}
            <div className="bg-white rounded-xl shadow-lg border-2 border-blue-200 p-4">
              <p className="text-sm text-gray-500 mb-1">{summary.tem_desconto ? 'Valor com desconto' : 'Total do curso'}</p>
              <p className="text-xl font-bold text-blue-600">{formatCurrency(summary.total_valor_curso)}</p>
              <p className="text-xs text-gray-400 mt-1">{summary.total_parcelas}x {formatCurrency(summary.valor_parcela_desconto)}</p>
            </div>
            <div className="bg-white rounded-xl shadow-lg border-2 border-green-200 p-4">
              <p className="text-sm text-gray-500 mb-1">Total pago</p>
              <p className="text-xl font-bold text-green-600">{formatCurrency(summary.total_pago)}</p>
            </div>
            <div className="bg-white rounded-xl shadow-lg border-2 border-yellow-200 p-4">
              <p className="text-sm text-gray-500 mb-1">Valor pendente</p>
              <p className="text-xl font-bold text-yellow-600">{formatCurrency(summary.total_pendente)}</p>
            </div>
            <div className="bg-white rounded-xl shadow-lg border-2 border-gray-200 p-4">
              <p className="text-sm text-gray-500 mb-1">Próximo vencimento</p>
              <p className="text-lg font-bold text-gray-700">{formatDate(summary.proximo_vencimento ?? '')}</p>
            </div>
          </div>

          {/* Lista de parcelas */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
            <h2 className="text-lg font-bold text-gray-800 mb-4">Histórico de parcelas</h2>
            <div className="space-y-3">
              {summary.parcelas.map((p: ParcelaItem) => (
                <div
                  key={p.numero}
                  className="border border-gray-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-gray-800">{formatParcelaLabel(p.numero)}</span>
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold border ${statusConfig[p.status].color}`}>
                      {statusConfig[p.status].icon} {statusConfig[p.status].label}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                    <span>Venc.: {formatDate(p.data_vencimento)}</span>
                    <span>
                      Valor:{' '}
                      {summary.tem_desconto ? (
                        <>
                          <span className="line-through text-gray-400">{formatCurrency(summary.valor_parcela_cheio)}</span>{' '}
                          <span className="font-bold text-green-600">{formatCurrency(p.valor_parcela)}</span>
                        </>
                      ) : (
                        <span className="font-bold text-gray-800">{formatCurrency(p.valor_parcela)}</span>
                      )}
                    </span>
                    {p.data_pagamento && (
                      <span>Pago em: {formatDate(p.data_pagamento)} ({formatCurrency(p.valor_pago ?? 0)})</span>
                    )}
                  </div>
                  {p.status === 'pago' && (
                    <span className="bg-green-100 text-green-700 px-3 py-1 rounded-lg font-semibold text-sm">
                      ✅ Pago
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 text-center">
          <p className="text-gray-500">Nenhum dado de contrato (parcelas) cadastrado. Entre em contato com a secretaria.</p>
        </div>
      )}
    </div>
  );
}
