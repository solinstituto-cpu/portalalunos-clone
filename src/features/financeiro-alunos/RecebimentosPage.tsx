import { useState, useEffect, useMemo } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { supabase } from '../../lib/supabase';
import { getStudents, getCourses, getAllEnrollments, type StudentItem, type CourseItem } from '../../lib/supabaseService';
import {
  enrollmentProgramDisplayForId,
  getSchoolSettings,
  resolveEnrollmentProgramTypes,
} from '../documentos/services/documentService';
import type { EnrollmentProgramTypeConfig } from '../documentos/types';

function formatCurrency(v: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
}
function formatDate(s: string) {
  if (!s) return '-';
  return new Date(s + 'T12:00:00').toLocaleDateString('pt-BR');
}

interface Recebimento {
  id: string;
  studentId: string;
  studentName: string;
  courseName: string;
  programTypeId: string;
  programTypeLabel: string;
  programTypeColor: string;
  parcela: number;
  valorParcela: number;
  valorPago: number;
  dataPagamento: string;
  forma: string;
}

export default function RecebimentosPage() {
  const { isDark } = useTheme();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<Recebimento[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [programTypes, setProgramTypes] = useState<EnrollmentProgramTypeConfig[]>([]);
  const [dateStart, setDateStart] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [dateEnd, setDateEnd] = useState(() => new Date().toISOString().slice(0, 10));
  const [filterCourse, setFilterCourse] = useState('');
  const [filterProgramType, setFilterProgramType] = useState('');
  const [filterForma, setFilterForma] = useState('');

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [students, coursesData, enrollments, schoolSettings] = await Promise.all([
        getStudents(),
        getCourses(),
        getAllEnrollments(),
        getSchoolSettings(),
      ]);
      const types = resolveEnrollmentProgramTypes(schoolSettings);
      setProgramTypes(types);
      setCourses(coursesData);
      const studentMap = new Map(students.map(s => [s.id, s]));
      const courseMap = new Map(coursesData.map(c => [c.id, c.name]));
      const enrollmentToCourse = new Map(enrollments.map(e => [e.id, e.course_id || '']));
      const enrollmentToProgram = new Map(
        enrollments.map((e) => [e.id, e.enrollment_program_type || 'curso_livre'])
      );

      const resolveProgramType = (payment: { enrollment_id?: string | null; student_id: string }, courseId?: string) => {
        if (payment.enrollment_id) {
          return enrollmentToProgram.get(payment.enrollment_id) || 'curso_livre';
        }
        const match = enrollments.find(
          (e) =>
            (e.student_id === payment.student_id || e.user_id === payment.student_id) &&
            (!courseId || e.course_id === courseId)
        );
        return match?.enrollment_program_type || 'curso_livre';
      };

      const { data: payments } = await supabase
        .from('student_finance_payments')
        .select('*')
        .order('data_pagamento', { ascending: false });

      const { data: pixPaid } = await supabase.from('pix_charges').select('student_id, parcela_numero, paid_at').eq('status', 'paid');
      const { data: boletoPaid } = await supabase.from('boleto_charges').select('student_id, parcela_numero, paid_at').eq('status', 'paid');

      const pixMap = new Map((pixPaid || []).map(p => [`${p.student_id}-${p.parcela_numero}`, 'PIX']));
      const boletoMap = new Map((boletoPaid || []).map(p => [`${p.student_id}-${p.parcela_numero}`, 'Boleto']));

      const recebimentos: Recebimento[] = (payments || []).map((p: any) => {
        const student = studentMap.get(p.student_id);
        const key = `${p.student_id}-${p.parcela_numero}`;
        const forma = pixMap.get(key) || boletoMap.get(key) || 'Manual';
        const courseId = p.enrollment_id ? enrollmentToCourse.get(p.enrollment_id) : (student as StudentItem | undefined)?.course_id;
        const courseName = courseId ? (courseMap.get(courseId) || '-') : '-';
        const programTypeId = resolveProgramType(p, courseId || undefined);
        const programDisplay = enrollmentProgramDisplayForId(programTypeId, types);
        return {
          id: p.id,
          studentId: p.student_id,
          studentName: student?.name || 'Aluno',
          courseName,
          programTypeId,
          programTypeLabel: programDisplay.label,
          programTypeColor: programDisplay.color,
          parcela: p.parcela_numero,
          valorParcela: Number(p.valor_parcela),
          valorPago: Number(p.valor_pago),
          dataPagamento: p.data_pagamento?.slice(0, 10) || '',
          forma,
        };
      });

      setData(recebimentos);
    } catch (err) {
      console.error('Erro ao carregar recebimentos:', err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    return data.filter(r => {
      if (r.dataPagamento < dateStart || r.dataPagamento > dateEnd) return false;
      if (filterCourse && r.courseName !== filterCourse) return false;
      if (filterProgramType && r.programTypeId !== filterProgramType) return false;
      if (filterForma && r.forma !== filterForma) return false;
      return true;
    });
  }, [data, dateStart, dateEnd, filterCourse, filterProgramType, filterForma]);

  const totalRecebido = filtered.reduce((s, r) => s + r.valorPago, 0);

  const exportCSV = () => {
    const BOM = '\uFEFF';
    const headers = ['Data pagamento', 'Aluno', 'Curso', 'Tipo de curso', 'Parcela', 'Valor parcela', 'Valor pago', 'Forma'];
    const rows = filtered.map(r => [
      formatDate(r.dataPagamento), r.studentName, r.courseName, r.programTypeLabel,
      `#${r.parcela}`, r.valorParcela.toFixed(2).replace('.', ','),
      r.valorPago.toFixed(2).replace('.', ','), r.forma,
    ]);
    const csv = BOM + [headers.join(';'), ...rows.map(r => r.map(c => `"${c}"`).join(';'))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `recebimentos_${dateStart}_${dateEnd}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className={`text-2xl font-bold ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>Relatório de Recebimentos</h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            {filtered.length} recebimentos · Total: {formatCurrency(totalRecebido)}
          </p>
        </div>
        {filtered.length > 0 && (
          <button onClick={exportCSV} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium">
            Exportar CSV
          </button>
        )}
      </div>

      <div className={`rounded-xl p-4 border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div>
            <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Data início</label>
            <input type="date" value={dateStart} onChange={e => setDateStart(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-gray-200' : 'border-gray-300'}`} />
          </div>
          <div>
            <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Data fim</label>
            <input type="date" value={dateEnd} onChange={e => setDateEnd(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-gray-200' : 'border-gray-300'}`} />
          </div>
          <select value={filterCourse} onChange={e => setFilterCourse(e.target.value)}
            className={`px-3 py-2 border rounded-lg text-sm self-end ${isDark ? 'bg-gray-700 border-gray-600 text-gray-200' : 'border-gray-300'}`}>
            <option value="">Todos os cursos</option>
            {courses.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
          <select value={filterProgramType} onChange={e => setFilterProgramType(e.target.value)}
            className={`px-3 py-2 border rounded-lg text-sm self-end ${isDark ? 'bg-gray-700 border-gray-600 text-gray-200' : 'border-gray-300'}`}>
            <option value="">Todos os tipos</option>
            {programTypes.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          <select value={filterForma} onChange={e => setFilterForma(e.target.value)}
            className={`px-3 py-2 border rounded-lg text-sm self-end ${isDark ? 'bg-gray-700 border-gray-600 text-gray-200' : 'border-gray-300'}`}>
            <option value="">Todas as formas</option>
            <option value="PIX">PIX</option>
            <option value="Boleto">Boleto</option>
            <option value="Manual">Manual</option>
          </select>
        </div>
      </div>

      <div className={`rounded-xl shadow-sm border overflow-hidden ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-gray-400">Nenhum recebimento no período</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className={isDark ? 'bg-gray-700/50' : 'bg-gray-50'}>
                  <th className={`px-4 py-3 text-left text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Data</th>
                  <th className={`px-4 py-3 text-left text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Aluno</th>
                  <th className={`px-4 py-3 text-left text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Curso</th>
                  <th className={`px-4 py-3 text-left text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Tipo de curso</th>
                  <th className={`px-4 py-3 text-center text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Parcela</th>
                  <th className={`px-4 py-3 text-center text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Forma</th>
                  <th className={`px-4 py-3 text-right text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Valor pago</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-gray-700' : 'divide-gray-100'}`}>
                {filtered.map(r => (
                  <tr key={r.id} className={isDark ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}>
                    <td className={`px-4 py-3 text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{formatDate(r.dataPagamento)}</td>
                    <td className={`px-4 py-3 text-sm font-medium ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>{r.studentName}</td>
                    <td className={`px-4 py-3 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{r.courseName}</td>
                    <td className="px-4 py-3 text-sm">
                      <span
                        className="inline-flex px-2 py-1 text-xs font-medium rounded-full"
                        style={{
                          backgroundColor: `${r.programTypeColor}22`,
                          color: r.programTypeColor,
                          border: `1px solid ${r.programTypeColor}55`,
                        }}
                      >
                        {r.programTypeLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-sm">#{r.parcela}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        r.forma === 'PIX' ? 'bg-cyan-100 text-cyan-800' :
                        r.forma === 'Boleto' ? 'bg-indigo-100 text-indigo-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>{r.forma}</span>
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-bold text-green-600">{formatCurrency(r.valorPago)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className={isDark ? 'bg-gray-700/30' : 'bg-gray-50'}>
                  <td colSpan={6} className={`px-4 py-3 text-right text-sm font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Total:</td>
                  <td className="px-4 py-3 text-right text-sm font-bold text-green-600">{formatCurrency(totalRecebido)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
