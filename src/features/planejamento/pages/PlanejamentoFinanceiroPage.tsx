import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { planningService } from '../services/planningService';
import {
  getTeachers,
  getPlanningLessonFinanceOverrides,
  setPlanningLessonFinanceOverride,
  clearPlanningLessonFinanceOverride,
  type TeacherItem,
} from '../../../lib/supabaseService';
import type { PlanningLesson } from '../types';
import jsPDF from 'jspdf';

const fmt = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type ModalityKey = 'presencial' | 'online' | 'hibrido';

function getTeacherValorByModality(teacher: TeacherItem | undefined, modality: string): number | null {
  if (!teacher) return null;
  const m = (modality || 'presencial').toLowerCase().replace(/[íi]/g, 'i');
  if (m === 'presencial') return teacher.valor_aula_presencial ?? null;
  if (m === 'online') return teacher.valor_aula_online ?? null;
  if (m === 'hibrido' || m === 'híbrido') return teacher.valor_aula_hibrido ?? null;
  return teacher.valor_aula_presencial ?? null;
}

function modalityLabel(mod: string): string {
  const m = (mod || 'presencial').toLowerCase();
  if (m === 'online') return 'Online';
  if (m === 'hibrido' || m === 'híbrido') return 'Híbrido';
  return 'Presencial';
}

function formatDateNum(ts: number | undefined): string {
  if (ts == null) return '—';
  const d = new Date(ts);
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

interface FinanceRow {
  lesson: PlanningLesson;
  repetitions: number;
  valorUnitDefault: number | null;
  valorOverride: number | null;
  valorUnitEffective: number;
  valorTotal: number;
}

export default function PlanejamentoFinanceiroPage() {
  const [lessons, setLessons] = useState<PlanningLesson[]>([]);
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [overrides, setOverrides] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [editingOverrideId, setEditingOverrideId] = useState<string | null>(null);
  const [editingOverrideValue, setEditingOverrideValue] = useState<string>('');
  const [savingId, setSavingId] = useState<string | null>(null);

  // Filtros
  const [filterDataInicial, setFilterDataInicial] = useState('');
  const [filterDataFinal, setFilterDataFinal] = useState('');
  const [filterCurso, setFilterCurso] = useState('');
  const [filterDisciplina, setFilterDisciplina] = useState('');
  const [filterProfessor, setFilterProfessor] = useState('');
  const [filterTurma, setFilterTurma] = useState('');
  const [filterModalidade, setFilterModalidade] = useState('');
  const [cardFilter, setCardFilter] = useState<'this_month' | 'next_month' | 'year' | 'custom' | null>(null);
  const [customMonth, setCustomMonth] = useState(''); // YYYY-MM

  const load = useCallback(async () => {
    setLoading(true);
    const [list, teachersList] = await Promise.all([
      planningService.listLessons(),
      getTeachers(),
    ]);
    const withProfessor = list.filter(
      (l) => l.professorSelecionadoId && (l.status === 'professor_selecionado' || l.status === 'concluido')
    );
    setLessons(withProfessor);
    setTeachers(teachersList);
    const ids = withProfessor.map((l) => l.id);
    const ov = await getPlanningLessonFinanceOverrides(ids);
    setOverrides(ov);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const teacherMap = Object.fromEntries(teachers.map((t) => [t.id, t]));

  const rows: FinanceRow[] = lessons.map((lesson) => {
    const rep = lesson.repetitions ?? 1;
    const teacher = lesson.professorSelecionadoId ? teacherMap[lesson.professorSelecionadoId] : undefined;
    const valorDefault = getTeacherValorByModality(teacher, lesson.modality || 'presencial');
    const override = overrides[lesson.id] ?? null;
    const valorUnit = override != null ? override : (valorDefault ?? 0);
    const valorTotal = valorUnit * rep;
    return {
      lesson,
      repetitions: rep,
      valorUnitDefault: valorDefault,
      valorOverride: override,
      valorUnitEffective: valorUnit,
      valorTotal,
    };
  });

  // Aplicar filtros
  const filteredRows = rows.filter((r) => {
    if (filterDataInicial) {
      const filterStart = new Date(filterDataInicial + 'T00:00:00').getTime();
      const lessonEnd = r.lesson.endDate || r.lesson.date;
      if (lessonEnd < filterStart) return false;
    }
    if (filterDataFinal) {
      const filterEnd = new Date(filterDataFinal + 'T23:59:59.999').getTime();
      if (r.lesson.date > filterEnd) return false;
    }
    if (filterCurso && r.lesson.courseId !== filterCurso) return false;
    if (filterDisciplina && r.lesson.disciplinaId !== filterDisciplina) return false;
    if (filterProfessor && r.lesson.professorSelecionadoId !== filterProfessor) return false;
    if (filterTurma && r.lesson.turmaId !== filterTurma) return false;
    if (filterModalidade) {
      const mod = (r.lesson.modality || 'presencial').toLowerCase().replace(/[íi]/g, 'i');
      if (filterModalidade === 'presencial' && mod !== 'presencial') return false;
      if (filterModalidade === 'online' && mod !== 'online') return false;
      if (filterModalidade === 'hibrido' && mod !== 'hibrido') return false;
    }
    return true;
  });

  const totalGeral = filteredRows.reduce((s, r) => s + r.valorTotal, 0);

  const now = new Date();
  const thisYear = now.getFullYear();
  const thisMonth = now.getMonth() + 1;
  const nextMonth = now.getMonth() === 11 ? { year: now.getFullYear() + 1, month: 1 } : { year: now.getFullYear(), month: now.getMonth() + 2 };

  const financeStats = useMemo(() => {
    const overlapsPeriod = (r: FinanceRow, startStr: string, endStr: string) => {
      const lessonEnd = r.lesson.endDate || r.lesson.date;
      const start = new Date(startStr + 'T00:00:00').getTime();
      const end = new Date(endStr + 'T23:59:59').getTime();
      return lessonEnd >= start && r.lesson.date <= end;
    };
    const thisMonthStart = `${thisYear}-${String(thisMonth).padStart(2, '0')}-01`;
    const thisMonthEnd = new Date(thisYear, thisMonth, 0).toISOString().slice(0, 10);
    const nextMonthStart = `${nextMonth.year}-${String(nextMonth.month).padStart(2, '0')}-01`;
    const nextMonthEnd = new Date(nextMonth.year, nextMonth.month, 0).toISOString().slice(0, 10);
    const thisMonthTotal = rows.filter((r) => overlapsPeriod(r, thisMonthStart, thisMonthEnd)).reduce((s, r) => s + r.valorTotal, 0);
    const nextMonthTotal = rows.filter((r) => overlapsPeriod(r, nextMonthStart, nextMonthEnd)).reduce((s, r) => s + r.valorTotal, 0);
    const yearTotal = rows.filter((r) => overlapsPeriod(r, `${thisYear}-01-01`, `${thisYear}-12-31`)).reduce((s, r) => s + r.valorTotal, 0);
    return { thisMonthTotal, nextMonthTotal, yearTotal };
  }, [rows, thisYear, thisMonth, nextMonth.year, nextMonth.month]);

  const applyCardFilter = (type: 'this_month' | 'next_month' | 'year') => {
    if (type === 'this_month') {
      const start = `${thisYear}-${String(thisMonth).padStart(2, '0')}-01`;
      const end = new Date(thisYear, thisMonth, 0).toISOString().slice(0, 10);
      setFilterDataInicial(start);
      setFilterDataFinal(end);
      setCardFilter('this_month');
      setCustomMonth('');
    } else if (type === 'next_month') {
      const start = `${nextMonth.year}-${String(nextMonth.month).padStart(2, '0')}-01`;
      const end = new Date(nextMonth.year, nextMonth.month, 0).toISOString().slice(0, 10);
      setFilterDataInicial(start);
      setFilterDataFinal(end);
      setCardFilter('next_month');
      setCustomMonth('');
    } else if (type === 'year') {
      setFilterDataInicial(`${thisYear}-01-01`);
      setFilterDataFinal(`${thisYear}-12-31`);
      setCardFilter('year');
      setCustomMonth('');
    }
  };

  const handleCustomMonthChange = (yyyyMm: string) => {
    setCustomMonth(yyyyMm);
    if (yyyyMm) {
      const [y, m] = yyyyMm.split('-').map(Number);
      const start = `${y}-${String(m).padStart(2, '0')}-01`;
      const end = new Date(y, m, 0).toISOString().slice(0, 10);
      setFilterDataInicial(start);
      setFilterDataFinal(end);
      setCardFilter('custom');
    } else {
      setCardFilter(null);
    }
  };

  // Opções únicas para os selects (a partir dos lessons carregados)
  const uniqueCourses = Array.from(
    new Map(lessons.map((l) => [l.courseId, { id: l.courseId, name: l.courseName || '—' }])).values()
  ).filter((c) => c.id);
  const uniqueDisciplinas = Array.from(
    new Map(lessons.map((l) => [l.disciplinaId, { id: l.disciplinaId, name: l.disciplinaName || '—' }])).values()
  ).filter((d) => d.id);
  const uniqueTurmas = Array.from(
    new Map(lessons.map((l) => [l.turmaId, { id: l.turmaId, name: l.turmaName || '—' }])).values()
  ).filter((t) => t.id);
  const uniqueProfessores = Array.from(
    new Map(
      lessons
        .filter((l) => l.professorSelecionadoId)
        .map((l) => [l.professorSelecionadoId!, { id: l.professorSelecionadoId!, name: l.professorSelecionadoName || '—' }])
    ).values()
  );

  const handleSetOverride = async (lessonId: string, value: number) => {
    if (value <= 0) return handleClearOverride(lessonId);
    setSavingId(lessonId);
    const res = await setPlanningLessonFinanceOverride(lessonId, value);
    setSavingId(null);
    if (res.ok) {
      setOverrides((prev) => ({ ...prev, [lessonId]: value }));
      setEditingOverrideId(null);
      setEditingOverrideValue('');
    } else {
      alert('Erro ao salvar valor: ' + (res.error || 'Erro desconhecido'));
    }
  };

  const handleClearOverride = async (lessonId: string) => {
    setSavingId(lessonId);
    const res = await clearPlanningLessonFinanceOverride(lessonId);
    setSavingId(null);
    if (res.ok) {
      setOverrides((prev) => {
        const next = { ...prev };
        delete next[lessonId];
        return next;
      });
      setEditingOverrideId(null);
      setEditingOverrideValue('');
    } else {
      alert('Erro ao remover valor: ' + (res.error || 'Erro desconhecido'));
    }
  };

  const startEditOverride = (row: FinanceRow) => {
    setEditingOverrideId(row.lesson.id);
    setEditingOverrideValue(row.valorOverride != null ? String(row.valorOverride) : String(row.valorUnitDefault ?? ''));
  };

  const exportCSV = () => {
    const BOM = '\uFEFF';
    const headers = [
      'Data inicial',
      'Data final',
      'Título',
      'Curso',
      'Disciplina',
      'Turma',
      'Professor',
      'Modalidade',
      'Nº aulas',
      'Valor unit.',
      'Valor total',
    ];
    const dataRows = filteredRows.map((r) => [
      formatDateNum(r.lesson.date),
      formatDateNum(r.lesson.endDate),
      r.lesson.title || '',
      r.lesson.courseName || '',
      r.lesson.disciplinaName || '',
      r.lesson.turmaName || '',
      r.lesson.professorSelecionadoName || '',
      modalityLabel(r.lesson.modality || 'presencial'),
      String(r.repetitions),
      fmt.format(r.valorUnitEffective),
      fmt.format(r.valorTotal),
    ]);
    const csv =
      BOM +
      [headers.join(';'), ...dataRows.map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))].join(
        '\r\n'
      );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `planejamento_financeiro_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    const pageW = doc.internal.pageSize.width;
    const margin = 14;
    let y = 20;

    doc.setFillColor(30, 64, 175);
    doc.rect(0, 0, pageW, 38, 'F');
    doc.setFillColor(59, 130, 246);
    doc.rect(0, 38, pageW, 4, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('Planejamento Financeiro', pageW / 2, 18, { align: 'center' });
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Relatório · ${filterDataInicial || '—'} a ${filterDataFinal || '—'} · Total: R$ ${fmt.format(totalGeral)}`,
      pageW / 2,
      28,
      { align: 'center' }
    );
    doc.setFontSize(8);
    doc.text(`Gerado em ${new Date().toLocaleString('pt-BR')}`, margin, 35);

    y = 52;
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Total geral (filtrado): R$ ' + fmt.format(totalGeral), margin, y);
    y += 10;

    const colWidths = [22, 22, 26, 20, 20, 20, 20, 16, 12, 16, 20];
    const headers = ['Data ini.', 'Data fim', 'Título', 'Curso', 'Disciplina', 'Turma', 'Professor', 'Mod.', 'Nº', 'Unit.', 'Total'];
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setFillColor(248, 250, 252);
    doc.rect(margin, y - 4, pageW - 2 * margin, 8, 'F');
    let x = margin;
    headers.forEach((h, i) => {
      doc.text(h.slice(0, 12), x + 2, y + 2);
      x += colWidths[i];
    });
    y += 10;
    doc.setFont('helvetica', 'normal');

    filteredRows.forEach((r) => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      const mod = modalityLabel(r.lesson.modality || 'presencial');
      const cells = [
        formatDateNum(r.lesson.date),
        formatDateNum(r.lesson.endDate),
        (r.lesson.title || '').slice(0, 18),
        (r.lesson.courseName || '—').slice(0, 12),
        (r.lesson.disciplinaName || '—').slice(0, 12),
        (r.lesson.turmaName || '—').slice(0, 12),
        (r.lesson.professorSelecionadoName || '—').slice(0, 12),
        mod.slice(0, 6),
        String(r.repetitions),
        fmt.format(r.valorUnitEffective),
        fmt.format(r.valorTotal),
      ];
      x = margin;
      cells.forEach((cell, i) => {
        doc.text(cell, x + 2, y + 2);
        x += colWidths[i];
      });
      y += 7;
    });

    doc.save(`planejamento_financeiro_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const clearFilters = () => {
    setFilterDataInicial('');
    setFilterDataFinal('');
    setFilterCurso('');
    setFilterDisciplina('');
    setFilterProfessor('');
    setFilterTurma('');
    setFilterModalidade('');
    setCardFilter(null);
    setCustomMonth('');
  };

  const monthOptions = useMemo(() => {
    const opts: { value: string; label: string }[] = [];
    const start = new Date(thisYear - 1, 0, 1);
    const end = new Date(thisYear + 1, 11, 1);
    for (let d = new Date(start); d <= end; d.setMonth(d.getMonth() + 1)) {
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const val = `${y}-${String(m).padStart(2, '0')}`;
      const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
      opts.push({ value: val, label: `${monthNames[m - 1]}/${y}` });
    }
    return opts;
  }, [thisYear]);

  const hasActiveFilters =
    filterDataInicial ||
    filterDataFinal ||
    filterCurso ||
    filterDisciplina ||
    filterProfessor ||
    filterTurma ||
    filterModalidade;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-orange-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Planejamento Financeiro</h1>
        <p className="text-sm text-gray-600 max-w-xl">
          Valores calculados a partir dos planejamentos com professor selecionado. Use &quot;Valor diferenciado&quot;
          para definir um valor manual por item. O total acima considera os filtros aplicados.
        </p>
      </div>

      {/* Cards interativos */}
      {rows.length > 0 && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => applyCardFilter('this_month')}
              className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${cardFilter === 'this_month' ? 'ring-2 ring-amber-500 border-amber-300 bg-amber-50' : 'border-gray-200 bg-white hover:border-amber-200'}`}
            >
              <div className="text-xl font-bold text-amber-700">{fmt.format(financeStats.thisMonthTotal)}</div>
              <div className="text-xs text-gray-500">Total este mês</div>
            </button>
            <button
              type="button"
              onClick={() => applyCardFilter('next_month')}
              className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${cardFilter === 'next_month' ? 'ring-2 ring-amber-500 border-amber-300 bg-amber-50' : 'border-gray-200 bg-white hover:border-amber-200'}`}
            >
              <div className="text-xl font-bold text-amber-700">{fmt.format(financeStats.nextMonthTotal)}</div>
              <div className="text-xs text-gray-500">Total mês que vem</div>
            </button>
            <button
              type="button"
              onClick={() => applyCardFilter('year')}
              className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${cardFilter === 'year' ? 'ring-2 ring-amber-500 border-amber-300 bg-amber-50' : 'border-gray-200 bg-white hover:border-amber-200'}`}
            >
              <div className="text-xl font-bold text-amber-700">{fmt.format(financeStats.yearTotal)}</div>
              <div className="text-xs text-gray-500">Total previsto ano</div>
            </button>
            <div className="rounded-xl border border-gray-200 bg-white p-4">
              <label className="block text-xs text-gray-500 mb-1">Escolher mês</label>
              <select
                value={customMonth}
                onChange={(e) => handleCustomMonthChange(e.target.value)}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
              >
                <option value="">Selecionar...</option>
                {monthOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Data inicial</label>
            <input
              type="date"
              value={filterDataInicial}
              onChange={(e) => setFilterDataInicial(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Data final</label>
            <input
              type="date"
              value={filterDataFinal}
              onChange={(e) => setFilterDataFinal(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Curso</label>
            <select
              value={filterCurso}
              onChange={(e) => setFilterCurso(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[140px]"
            >
              <option value="">Todos</option>
              {uniqueCourses.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Disciplina</label>
            <select
              value={filterDisciplina}
              onChange={(e) => setFilterDisciplina(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[140px]"
            >
              <option value="">Todas</option>
              {uniqueDisciplinas.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Professor</label>
            <select
              value={filterProfessor}
              onChange={(e) => setFilterProfessor(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[140px]"
            >
              <option value="">Todos</option>
              {uniqueProfessores.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Turma</label>
            <select
              value={filterTurma}
              onChange={(e) => setFilterTurma(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[120px]"
            >
              <option value="">Todas</option>
              {uniqueTurmas.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Modalidade</label>
            <select
              value={filterModalidade}
              onChange={(e) => setFilterModalidade(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm min-w-[100px]"
            >
              <option value="">Todas</option>
              <option value="presencial">Presencial</option>
              <option value="online">Online</option>
              <option value="hibrido">Híbrido</option>
            </select>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="px-3 py-1.5 border border-gray-300 rounded text-sm hover:bg-gray-50"
            >
              Limpar filtros
            </button>
          )}
          {filteredRows.length > 0 && (
            <>
              <button
                type="button"
                onClick={exportCSV}
                className="px-4 py-2 bg-green-100 text-green-800 rounded-lg hover:bg-green-200 text-sm font-medium"
              >
                📥 Exportar CSV
              </button>
              <button
                type="button"
                onClick={exportPDF}
                className="px-4 py-2 bg-blue-100 text-blue-800 rounded-lg hover:bg-blue-200 text-sm font-medium"
              >
                📄 Exportar PDF
              </button>
            </>
          )}
        </div>
        {hasActiveFilters && (
          <p className="text-xs text-gray-500 mt-2">
            Exibindo {filteredRows.length} de {rows.length} item(ns)
          </p>
        )}
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
        <p className="text-sm text-gray-700">
          <strong>Total geral{hasActiveFilters ? ' (filtrado)' : ''}:</strong>{' '}
          <span className="text-lg font-semibold text-gray-900">{fmt.format(totalGeral)}</span> (R$)
        </p>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 uppercase">Data inicial</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 uppercase">Data final</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 uppercase">Título</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 uppercase">Curso</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 uppercase">Disciplina</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 uppercase">Turma</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 uppercase">Professor</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 uppercase">Modalidade</th>
                <th className="px-4 py-2 text-right text-xs font-medium text-gray-700 uppercase">Nº aulas</th>
                <th className="px-4 py-2 text-right text-xs font-medium text-gray-700 uppercase">Valor unit.</th>
                <th className="px-4 py-2 text-right text-xs font-medium text-gray-700 uppercase">Valor total</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-700 uppercase">Valor diferenciado</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-4 py-8 text-center text-gray-500">
                    {rows.length === 0
                      ? 'Nenhum planejamento com professor selecionado. Vá em Planejamento e selecione o professor nos itens.'
                      : 'Nenhum item corresponde aos filtros. Tente alterar ou limpar os filtros.'}
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.lesson.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 text-sm text-gray-700 whitespace-nowrap">{formatDateNum(row.lesson.date)}</td>
                    <td className="px-4 py-2 text-sm text-gray-700 whitespace-nowrap">{formatDateNum(row.lesson.endDate)}</td>
                    <td className="px-4 py-2 text-sm text-gray-900">{row.lesson.title}</td>
                    <td className="px-4 py-2 text-sm text-gray-700">{row.lesson.courseName || '—'}</td>
                    <td className="px-4 py-2 text-sm text-gray-700">{row.lesson.disciplinaName || '—'}</td>
                    <td className="px-4 py-2 text-sm text-gray-700">{row.lesson.turmaName || '—'}</td>
                    <td className="px-4 py-2 text-sm text-gray-700">{row.lesson.professorSelecionadoName || '—'}</td>
                    <td className="px-4 py-2 text-sm text-gray-700 capitalize">
                      {modalityLabel(row.lesson.modality || 'presencial')}
                    </td>
                    <td className="px-4 py-2 text-sm text-right text-gray-700">{row.repetitions}</td>
                    <td className="px-4 py-2 text-sm text-right text-gray-700">
                      {row.valorOverride != null ? (
                        <span className="text-amber-700" title="Valor customizado">
                          {fmt.format(row.valorUnitEffective)}
                        </span>
                      ) : (
                        fmt.format(row.valorUnitEffective)
                      )}
                    </td>
                    <td className="px-4 py-2 text-sm text-right font-medium text-gray-900">
                      {fmt.format(row.valorTotal)}
                    </td>
                    <td className="px-4 py-2 text-sm">
                      {editingOverrideId === row.lesson.id ? (
                        <div className="flex items-center gap-2 flex-wrap">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={editingOverrideValue}
                            onChange={(e) => setEditingOverrideValue(e.target.value)}
                            className="w-24 px-2 py-1 border border-gray-300 rounded text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const v = parseFloat(editingOverrideValue.replace(',', '.'));
                              if (!Number.isNaN(v) && v > 0) handleSetOverride(row.lesson.id, v);
                            }}
                            disabled={savingId === row.lesson.id}
                            className="px-2 py-1 bg-green-600 text-white rounded text-xs hover:bg-green-700 disabled:opacity-50"
                          >
                            {savingId === row.lesson.id ? '...' : 'Salvar'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleClearOverride(row.lesson.id)}
                            disabled={savingId === row.lesson.id}
                            className="px-2 py-1 bg-gray-500 text-white rounded text-xs hover:bg-gray-600"
                          >
                            Remover
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingOverrideId(null);
                              setEditingOverrideValue('');
                            }}
                            className="px-2 py-1 border border-gray-300 rounded text-xs hover:bg-gray-100"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startEditOverride(row)}
                          className="text-orange-600 hover:text-orange-800 text-sm font-medium"
                        >
                          {row.valorOverride != null
                            ? `Editar (${fmt.format(row.valorOverride)})`
                            : 'Usar valor diferenciado'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
