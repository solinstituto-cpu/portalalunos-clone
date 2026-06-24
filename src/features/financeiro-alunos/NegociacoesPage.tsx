import { useEffect, useMemo, useState } from 'react';
import {
  coerceFinanceNumber,
  computeParcelasFromEnrollment,
  getParcelaOverrideEntry,
  getParcelaOverridesBatch,
  getParcelaExclusionsBatch,
  buildEnrollmentParcelasList,
  removeParcelaOverride,
  saveParcelaOverride,
  type ParcelaItem,
} from './financeService';
import {
  getAllEnrollments,
  getCourses,
  getFinancePaymentsForEnrollments,
  getStudents,
  type CourseItem,
  type StudentEnrollment,
  type StudentFinancePaymentRow,
  type StudentItem,
} from '../../lib/supabaseService';

type NegotiationRow = {
  enrollmentId: string;
  studentId: string;
  studentName: string;
  courseId: string;
  courseName: string;
  parcelaNumero: number;
  originalValor: number;
  valorNegociado: number | null;
  /** Diferença original − negociado em centavos (inteiro); 0 = sem desconto na linha. */
  descontoCentavos: number;
  dataVencOriginal: string;
  dataVencNegociada: string;
  status: 'pago' | 'pendente' | 'em_atraso';
  hasOverride: boolean;
  valorPago: number | null;
  dataPagamento: string | null;
};

function money(v: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);
}

/** Garante número para somas (aceita pt-BR; evita NaN→0 que inflava desconto como “original − 0”). */
function num(v: unknown): number {
  const n = coerceFinanceNumber(v);
  return Number.isFinite(n) ? n : 0;
}

function descontoReais(r: NegotiationRow): number {
  return r.descontoCentavos / 100;
}

function dateBr(s?: string | null): string {
  if (!s) return '—';
  const iso = s.slice(0, 10);
  if (!iso) return '—';
  return new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR');
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function enrollmentHasContract(e: StudentEnrollment): boolean {
  return (
    (e.num_parcelas != null && e.num_parcelas > 0) &&
    !!e.data_vencimento &&
    ((e.valor_com_desconto != null && e.valor_com_desconto > 0) || (e.valor_sem_desconto != null && e.valor_sem_desconto > 0))
  );
}

function getParcelaStatus(parcela: ParcelaItem, payment?: StudentFinancePaymentRow): 'pago' | 'pendente' | 'em_atraso' {
  if (payment) return 'pago';
  return parcela.data_vencimento < todayIso() ? 'em_atraso' : 'pendente';
}

export default function NegociacoesPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rows, setRows] = useState<NegotiationRow[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);

  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pago' | 'pendente' | 'em_atraso'>('all');
  const [onlyNegotiated, setOnlyNegotiated] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [editTarget, setEditTarget] = useState<NegotiationRow | null>(null);
  const [newValor, setNewValor] = useState('');
  const [newVencimento, setNewVencimento] = useState('');
  const [newMotivo, setNewMotivo] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [students, courseList, enrollments] = await Promise.all([getStudents(), getCourses(), getAllEnrollments()]);
      const studentsById = new Map<string, StudentItem>();
      students.forEach((s) => studentsById.set(s.id, s));
      const coursesById = new Map<string, CourseItem>();
      courseList.forEach((c) => coursesById.set(c.id, c));
      setCourses(courseList);

      const financialEnrollments = enrollments.filter(enrollmentHasContract);
      const enrollmentIds = financialEnrollments.map((e) => e.id);

      const [overridesByEnrollment, exclusionsByEnrollment, payments] = await Promise.all([
        getParcelaOverridesBatch(enrollmentIds),
        getParcelaExclusionsBatch(enrollmentIds),
        getFinancePaymentsForEnrollments(enrollmentIds),
      ]);

      const paymentByEnrollmentParcela = new Map<string, StudentFinancePaymentRow>();
      for (const p of payments) {
        if (!p.enrollment_id) continue;
        paymentByEnrollmentParcela.set(`${p.enrollment_id}#${p.parcela_numero}`, p);
      }

      const builtRows: NegotiationRow[] = [];
      for (const e of financialEnrollments) {
        const student = studentsById.get(e.student_id || '') || null;
        const base = computeParcelasFromEnrollment(e);
        const ov = overridesByEnrollment.get(e.id) || new Map();
        const exclusions = exclusionsByEnrollment.get(e.id) ?? new Set();
        const adjusted = buildEnrollmentParcelasList(e, ov, exclusions);

        for (const pAdj of adjusted) {
          const pBase = base.find((b) => b.numero === pAdj.numero) ?? pAdj;
          const key = `${e.id}#${pAdj.numero}`;
          const payment = paymentByEnrollmentParcela.get(key);
          const status = getParcelaStatus(pAdj, payment);

          const origV = num(pBase.valor_parcela);
          const origC = Math.round(origV * 100);
          const ovEntry = getParcelaOverrideEntry(ov, pAdj.numero);
          const hasOv = !!ovEntry;

          let valorNegociado: number | null = null;
          if (hasOv) {
            const nv = coerceFinanceNumber(pAdj.valor_parcela);
            if (Number.isFinite(nv) && nv >= 0) valorNegociado = nv;
          }

          let descontoCentavos = 0;
          if (valorNegociado != null && valorNegociado > 0) {
            const negC = Math.round(valorNegociado * 100);
            if (negC < origC) descontoCentavos = origC - negC;
          }

          builtRows.push({
            enrollmentId: e.id,
            studentId: e.student_id || '',
            studentName: student?.name || 'Aluno sem nome',
            courseId: e.course_id,
            courseName: coursesById.get(e.course_id)?.name || 'Curso',
            parcelaNumero: pAdj.numero,
            originalValor: origV,
            valorNegociado,
            descontoCentavos,
            dataVencOriginal: pBase.data_vencimento,
            dataVencNegociada: pAdj.data_vencimento,
            status,
            hasOverride: hasOv,
            valorPago: payment ? num(payment.valor_pago) : null,
            dataPagamento: payment?.data_pagamento || null,
          });
        }
      }
      setRows(builtRows);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (courseFilter && r.courseId !== courseFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (onlyNegotiated && !r.hasOverride) return false;
      if (startDate && r.dataVencNegociada < startDate) return false;
      if (endDate && r.dataVencNegociada > endDate) return false;
      if (search.trim()) {
        const s = search.toLowerCase();
        const hit =
          r.studentName.toLowerCase().includes(s) ||
          r.courseName.toLowerCase().includes(s) ||
          String(r.parcelaNumero).includes(s);
        if (!hit) return false;
      }
      return true;
    });
  }, [rows, search, courseFilter, statusFilter, onlyNegotiated, startDate, endDate]);

  const negotiatedRows = useMemo(() => filteredRows.filter((r) => r.hasOverride), [filteredRows]);

  const kpis = useMemo(() => {
    const totalOriginalNegociado = negotiatedRows.reduce((s, r) => s + num(r.originalValor), 0);
    const totalComDesconto = negotiatedRows.reduce((s, r) => s + num(r.valorNegociado), 0);
    /** Soma da coluna Desconto (centavos inteiros → reais, evita flutuação e divergência do card). */
    const totalDescontoCentavos = filteredRows.reduce((s, r) => s + r.descontoCentavos, 0);
    const totalDesconto = totalDescontoCentavos / 100;
    const totalConvertido = negotiatedRows
      .filter((r) => r.status === 'pago')
      .reduce((s, r) => s + num(r.valorPago ?? r.valorNegociado ?? 0), 0);
    const conversaoValorPct = totalComDesconto > 0 ? (totalConvertido / totalComDesconto) * 100 : 0;
    const convQtd = negotiatedRows.length > 0 ? (negotiatedRows.filter((r) => r.status === 'pago').length / negotiatedRows.length) * 100 : 0;
    return {
      totalOriginalNegociado,
      totalComDesconto,
      totalDesconto,
      totalConvertido,
      conversaoValorPct,
      convQtd,
      totalLinhas: filteredRows.length,
      totalNegociadas: negotiatedRows.length,
    };
  }, [filteredRows, negotiatedRows]);

  const exportCsv = () => {
    const headers = [
      'Aluno',
      'Curso',
      'Parcela',
      'Valor original',
      'Valor negociado',
      'Desconto',
      'Vencimento original',
      'Vencimento negociado',
      'Status',
      'Valor pago',
      'Data pagamento',
      'Negociada',
    ];
    const lines = filteredRows.map((r) =>
      [
        r.studentName,
        r.courseName,
        r.parcelaNumero,
        r.originalValor.toFixed(2),
        r.valorNegociado != null ? r.valorNegociado.toFixed(2) : '',
        r.descontoCentavos > 0 ? (r.descontoCentavos / 100).toFixed(2) : '',
        r.dataVencOriginal,
        r.dataVencNegociada,
        r.status,
        (r.valorPago ?? 0).toFixed(2),
        r.dataPagamento ? r.dataPagamento.slice(0, 10) : '',
        r.hasOverride ? 'sim' : 'nao',
      ]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(';')
    );

    const csv = '\uFEFF' + [headers.join(';'), ...lines].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `relatorio_negociacoes_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const openEdit = (row: NegotiationRow) => {
    setEditTarget(row);
    setNewValor(row.hasOverride ? String(row.valorNegociado ?? '') : '');
    setNewVencimento(row.dataVencNegociada?.slice(0, 10) || todayIso());
    setNewMotivo('');
  };

  const saveNegotiation = async () => {
    if (!editTarget) return;
    const valor = Number(String(newValor).replace(',', '.'));
    if (!Number.isFinite(valor) || valor <= 0) {
      alert('Informe um valor válido.');
      return;
    }
    if (!newVencimento) {
      alert('Informe a data de vencimento.');
      return;
    }
    setSaving(true);
    const res = await saveParcelaOverride(
      editTarget.enrollmentId,
      editTarget.parcelaNumero,
      newVencimento,
      valor,
      newMotivo || undefined
    );
    setSaving(false);
    if (!res.ok) {
      alert(res.error || 'Erro ao salvar negociação.');
      return;
    }
    setEditTarget(null);
    await loadData();
  };

  const removeNegotiation = async () => {
    if (!editTarget) return;
    if (!window.confirm('Remover negociação desta parcela?')) return;
    setSaving(true);
    const res = await removeParcelaOverride(editTarget.enrollmentId, editTarget.parcelaNumero);
    setSaving(false);
    if (!res.ok) {
      alert(res.error || 'Erro ao remover negociação.');
      return;
    }
    setEditTarget(null);
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-800">Negociação de Parcelas</h1>
        <button
          type="button"
          onClick={exportCsv}
          className="px-4 py-2 rounded-lg bg-green-600 text-white font-medium hover:bg-green-700"
        >
          Exportar relatório (filtros atuais)
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Aluno, curso, parcela..."
          className="md:col-span-2 px-3 py-2 border border-gray-300 rounded-lg"
        />
        <select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg">
          <option value="">Todos os cursos</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'pago' | 'pendente' | 'em_atraso')}
          className="px-3 py-2 border border-gray-300 rounded-lg"
        >
          <option value="all">Todos status</option>
          <option value="pago">Pago</option>
          <option value="pendente">Pendente</option>
          <option value="em_atraso">Em atraso</option>
        </select>
        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg" />
        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg" />
        <label className="md:col-span-6 inline-flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={onlyNegotiated} onChange={(e) => setOnlyNegotiated(e.target.checked)} />
          Mostrar somente parcelas negociadas (com override)
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-sm text-gray-500">Base original negociada</div>
          <div className="text-xl font-bold text-gray-800">{money(kpis.totalOriginalNegociado)}</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-sm text-gray-500">Descontos concedidos</div>
          <div className="text-xl font-bold text-red-600">{money(kpis.totalDesconto)}</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-sm text-gray-500">Retorno convertido</div>
          <div className="text-xl font-bold text-green-600">{money(kpis.totalConvertido)}</div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <div className="text-sm text-gray-500">Conversão (valor / qtd)</div>
          <div className="text-xl font-bold text-blue-600">
            {kpis.conversaoValorPct.toFixed(1)}% / {kpis.convQtd.toFixed(1)}%
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-2">
        <h2 className="font-semibold text-gray-700">Indicadores visuais</h2>
        <div>
          <div className="text-xs text-gray-500 mb-1">Valor negociado convertido</div>
          <div className="h-4 rounded bg-gray-100 overflow-hidden">
            <div className="h-full bg-green-500" style={{ width: `${Math.min(100, Math.max(0, kpis.conversaoValorPct))}%` }} />
          </div>
        </div>
        <div>
          <div className="text-xs text-gray-500 mb-1">Parcelas negociadas convertidas</div>
          <div className="h-4 rounded bg-gray-100 overflow-hidden">
            <div className="h-full bg-blue-500" style={{ width: `${Math.min(100, Math.max(0, kpis.convQtd))}%` }} />
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 text-gray-500">Carregando negociações...</div>
        ) : (
          <div className="max-h-[60vh] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-3 py-2">Aluno</th>
                  <th className="text-left px-3 py-2">Curso</th>
                  <th className="text-left px-3 py-2">Parcela</th>
                  <th className="text-left px-3 py-2">Original</th>
                  <th className="text-left px-3 py-2">Negociado</th>
                  <th className="text-left px-3 py-2">Desconto</th>
                  <th className="text-left px-3 py-2">Venc. Neg.</th>
                  <th className="text-left px-3 py-2">Status</th>
                  <th className="text-left px-3 py-2">Ação</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.length === 0 ? (
                  <tr><td className="px-3 py-6 text-gray-500 text-center" colSpan={9}>Nenhum registro com os filtros atuais.</td></tr>
                ) : (
                  filteredRows.map((r) => (
                    <tr key={`${r.enrollmentId}#${r.parcelaNumero}`} className="border-b border-gray-100">
                      <td className="px-3 py-2">{r.studentName}</td>
                      <td className="px-3 py-2">{r.courseName}</td>
                      <td className="px-3 py-2">{r.parcelaNumero}</td>
                      <td className="px-3 py-2">{money(r.originalValor)}</td>
                      <td className="px-3 py-2">
                        {r.hasOverride && r.valorNegociado != null ? money(r.valorNegociado) : '—'}
                      </td>
                      <td className="px-3 py-2">
                        {r.descontoCentavos > 0 ? money(descontoReais(r)) : '—'}
                      </td>
                      <td className="px-3 py-2">{dateBr(r.dataVencNegociada)}</td>
                      <td className="px-3 py-2">
                        <span className={`px-2 py-0.5 rounded-full text-xs ${
                          r.status === 'pago' ? 'bg-green-100 text-green-700' :
                          r.status === 'em_atraso' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {r.status}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          onClick={() => openEdit(r)}
                          className="px-3 py-1 rounded bg-amber-100 text-amber-900 hover:bg-amber-200"
                        >
                          Negociar
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editTarget && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl w-full max-w-md p-5 space-y-3">
            <h3 className="text-lg font-semibold text-gray-800">
              Negociar parcela {editTarget.parcelaNumero} — {editTarget.studentName}
            </h3>
            <label className="block text-sm">
              <span className="text-gray-700">Novo valor</span>
              <input
                value={newValor}
                onChange={(e) => setNewValor(e.target.value)}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </label>
            <label className="block text-sm">
              <span className="text-gray-700">Novo vencimento</span>
              <input
                type="date"
                value={newVencimento}
                onChange={(e) => setNewVencimento(e.target.value)}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </label>
            <label className="block text-sm">
              <span className="text-gray-700">Motivo</span>
              <input
                value={newMotivo}
                onChange={(e) => setNewMotivo(e.target.value)}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg"
                placeholder="Ex.: acordo de adimplência"
              />
            </label>
            <div className="flex gap-2 justify-end pt-2">
              {editTarget.hasOverride && (
                <button
                  type="button"
                  onClick={removeNegotiation}
                  disabled={saving}
                  className="px-3 py-2 rounded-lg bg-red-100 text-red-700 hover:bg-red-200 disabled:opacity-50"
                >
                  Remover negociação
                </button>
              )}
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="px-3 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={saveNegotiation}
                disabled={saving}
                className="px-3 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"
              >
                {saving ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
