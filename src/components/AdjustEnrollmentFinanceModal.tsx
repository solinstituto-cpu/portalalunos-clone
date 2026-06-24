import { useCallback, useEffect, useMemo, useState } from 'react';
import Modal from './Modal';
import {
  computeParcelaDatesBatch,
  excluirParcelasEnrollmentComHistorico,
  formatParcelaLabel,
  getParcelasWithStatusByEnrollment,
  isExtraParcelaNumero,
  saveParcelaOverride,
  saveParcelaOverridesBatch,
  suggestNextParcelaDate,
  type ParcelaItem,
} from '../features/financeiro-alunos/financeService';
import { logGestaoAuditoria } from '../lib/storage';
import { upsertStudentEnrollment, type StudentEnrollment } from '../lib/supabaseService';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  enrollmentId: string;
  studentId: string;
  studentName: string;
  turmaName?: string;
  planNumParcelas: number;
  planValorParcela: number;
}

function formatCurrency(v: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);
}

function formatDate(s: string): string {
  if (!s) return '—';
  return new Date(s.slice(0, 10) + 'T12:00:00').toLocaleDateString('pt-BR');
}

function statusLabel(status: ParcelaItem['status']): string {
  if (status === 'pago') return 'Paga';
  if (status === 'em_atraso') return 'Em atraso';
  return 'Pendente';
}

function statusClass(status: ParcelaItem['status']): string {
  if (status === 'pago') return 'bg-green-100 text-green-800';
  if (status === 'em_atraso') return 'bg-red-100 text-red-800';
  return 'bg-gray-100 text-gray-700';
}

function parseNumInput(v: string): number | '' {
  if (v.trim() === '') return '';
  const n = Number(v.replace(',', '.'));
  return Number.isFinite(n) ? n : '';
}

export default function AdjustEnrollmentFinanceModal({
  isOpen,
  onClose,
  enrollmentId,
  studentId,
  studentName,
  turmaName,
  planNumParcelas,
  planValorParcela,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [parcelas, setParcelas] = useState<ParcelaItem[]>([]);
  const [enrollmentData, setEnrollmentData] = useState<StudentEnrollment | null>(null);
  const [editing, setEditing] = useState<ParcelaItem | null>(null);
  const [editData, setEditData] = useState('');
  const [editValor, setEditValor] = useState('');
  const [editValorCheio, setEditValorCheio] = useState('');
  const [editMotivo, setEditMotivo] = useState('');
  const [adding, setAdding] = useState(false);
  const [newNumParcelas, setNewNumParcelas] = useState<number | ''>(1);
  const [newDataVencimento, setNewDataVencimento] = useState('');
  const [newDiaVencimento, setNewDiaVencimento] = useState<number | ''>('');
  const [newValorSemDesconto, setNewValorSemDesconto] = useState<number | ''>('');
  const [newValorComDesconto, setNewValorComDesconto] = useState<number | ''>('');
  const [newMatriculaCurso, setNewMatriculaCurso] = useState('');
  const [newMotivo, setNewMotivo] = useState('');
  const [selectedNumeros, setSelectedNumeros] = useState<Set<number>>(new Set());

  const loadParcelas = useCallback(async () => {
    if (!enrollmentId || !studentId) return;
    setLoading(true);
    try {
      const { summary, enrollment } = await getParcelasWithStatusByEnrollment(enrollmentId, studentId);
      setParcelas(summary.parcelas);
      setEnrollmentData(enrollment);
    } finally {
      setLoading(false);
    }
  }, [enrollmentId, studentId]);

  useEffect(() => {
    if (!isOpen) return;
    setEditing(null);
    setAdding(false);
    setSelectedNumeros(new Set());
    void loadParcelas();
  }, [isOpen, loadParcelas]);

  const paidParcelas = parcelas.filter((p) => p.status === 'pago').map((p) => p.numero);
  const deletableParcelas = parcelas.filter((p) => p.status !== 'pago');
  const maxNumero = parcelas.reduce((m, p) => Math.max(m, p.numero), 0);
  const nextNumero = Math.max(maxNumero, planNumParcelas) + 1;

  const openAddParcela = () => {
    const suggestedDate = suggestNextParcelaDate(parcelas);
    const diaFromEnrollment = enrollmentData?.dia_vencimento_parcelas ?? null;
    const diaFromDate = suggestedDate ? new Date(suggestedDate + 'T12:00:00').getDate() : '';
    setAdding(true);
    setEditing(null);
    setNewNumParcelas(1);
    setNewDataVencimento(suggestedDate);
    setNewDiaVencimento(
      diaFromEnrollment != null && diaFromEnrollment !== ''
        ? Number(diaFromEnrollment)
        : diaFromDate
    );
    setNewValorSemDesconto('');
    setNewValorComDesconto('');
    setNewMatriculaCurso(enrollmentData?.matricula_curso?.trim() || '');
    setNewMotivo('');
  };

  /** Valor de cada nova parcela: usa o que o usuário digitou no modal (não o da matrícula automaticamente). */
  const effectiveParcelaValor = useMemo(() => {
    const sem = newValorSemDesconto === '' ? NaN : Number(newValorSemDesconto);
    const com = newValorComDesconto === '' ? NaN : Number(newValorComDesconto);
    const semOk = Number.isFinite(sem) && sem > 0;
    const comOk = Number.isFinite(com) && com > 0;
    // Se os dois estão preenchidos, com desconto tem prioridade (desconto explícito nas extras)
    if (comOk && semOk) return com;
    if (comOk) return com;
    if (semOk) return sem;
    return 0;
  }, [newValorComDesconto, newValorSemDesconto]);

  const previewBatch = useMemo(() => {
    const count = newNumParcelas === '' ? 0 : Math.max(0, Math.trunc(Number(newNumParcelas)));
    if (!adding || count <= 0 || !newDataVencimento) return [];
    const dia = newDiaVencimento === '' ? null : Number(newDiaVencimento);
    const dates = computeParcelaDatesBatch(newDataVencimento, count, dia);
    return dates.map((data, i) => ({
      numero: nextNumero + i,
      data,
      valor: effectiveParcelaValor,
    }));
  }, [adding, newNumParcelas, newDataVencimento, newDiaVencimento, nextNumero, effectiveParcelaValor]);

  const openEditParcela = (p: ParcelaItem) => {
    if (p.status === 'pago') return;
    setEditing(p);
    setAdding(false);
    setEditData(p.data_vencimento);
    setEditValor(String(p.valor_parcela));
    setEditValorCheio(
      p.valor_parcela_cheio != null && p.valor_parcela_cheio > p.valor_parcela
        ? String(p.valor_parcela_cheio)
        : ''
    );
    setEditMotivo('');
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    const valor = Number(editValor.replace(',', '.'));
    const cheio = editValorCheio.trim() === '' ? null : Number(editValorCheio.replace(',', '.'));
    if (!editData || !Number.isFinite(valor) || valor <= 0) {
      alert('Informe data e valor válidos.');
      return;
    }
    if (cheio != null && (!Number.isFinite(cheio) || cheio < valor)) {
      alert('Valor s/ desconto deve ser maior ou igual ao valor cobrado.');
      return;
    }
    setSaving(true);
    try {
      const res = await saveParcelaOverride(
        enrollmentId,
        editing.numero,
        editData,
        valor,
        editMotivo.trim() || undefined,
        cheio != null && Number.isFinite(cheio) && cheio > 0 ? cheio : null
      );
      if (!res.ok) {
        alert(res.error || 'Erro ao salvar parcela.');
        return;
      }
      logGestaoAuditoria(
        'Edição',
        'Financeiro alunos',
        `Ajustou ${formatParcelaLabel(editing.numero)} de ${studentName} (${turmaName || 'turma'}): venc. ${editData}, valor ${valor}`
      );
      setEditing(null);
      await loadParcelas();
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNew = async () => {
    const count = newNumParcelas === '' ? 0 : Math.trunc(Number(newNumParcelas));
    if (!newDataVencimento || count < 1) {
      alert('Informe a data da 1ª parcela extra e a quantidade (mínimo 1).');
      return;
    }
    if (effectiveParcelaValor <= 0) {
      alert('Informe o valor s/ desconto ou c/ desconto (valor de cada parcela).');
      return;
    }
    const dia = newDiaVencimento === '' ? null : Number(newDiaVencimento);
    const dates = computeParcelaDatesBatch(newDataVencimento, count, dia);
    const motivo = newMotivo.trim() || 'Parcelas adicionais';
    const semN = newValorSemDesconto === '' ? NaN : Number(newValorSemDesconto);
    const valorSemOverride = Number.isFinite(semN) && semN > 0 ? semN : null;
    const items = dates.map((data, i) => ({
      parcelaNumero: nextNumero + i,
      novaData: data,
      novoValor: Math.round(effectiveParcelaValor * 100) / 100,
      motivo,
      valorSemDescontoOverride: valorSemOverride,
    }));

    setSaving(true);
    try {
      const res = await saveParcelaOverridesBatch(enrollmentId, items);
      if (!res.ok) {
        alert(res.error || 'Erro ao adicionar parcelas.');
        return;
      }

      const cursoAtual = enrollmentData?.matricula_curso?.trim() || '';
      if (newMatriculaCurso.trim() !== cursoAtual) {
        await upsertStudentEnrollment({
          id: enrollmentId,
          matricula_curso: newMatriculaCurso.trim() || null,
        });
      }

      const rangeLabel =
        count === 1
          ? formatParcelaLabel(nextNumero)
          : `${formatParcelaLabel(nextNumero)} a ${formatParcelaLabel(nextNumero + count - 1)}`;
      logGestaoAuditoria(
        'Edição',
        'Financeiro alunos',
        `Adicionou ${count} parcela(s) extra (${rangeLabel}) para ${studentName} (${turmaName || 'turma'}): ${formatCurrency(effectiveParcelaValor)} cada`
      );
      setAdding(false);
      await loadParcelas();
    } finally {
      setSaving(false);
    }
  };

  const toggleSelectNumero = (numero: number, checked: boolean) => {
    setSelectedNumeros((prev) => {
      const next = new Set(prev);
      if (checked) next.add(numero);
      else next.delete(numero);
      return next;
    });
  };

  const toggleSelectAllDeletable = (checked: boolean) => {
    if (!checked) {
      setSelectedNumeros(new Set());
      return;
    }
    setSelectedNumeros(new Set(deletableParcelas.map((p) => p.numero)));
  };

  const handleDeleteParcelas = async (numeros: number[]) => {
    if (numeros.length === 0) return;
    const labels = numeros.map((n) => formatParcelaLabel(n)).join(', ');
    const msg =
      numeros.length === 1
        ? `Excluir ${labels}? A parcela sumirá desta matrícula e do Financeiro > Alunos.`
        : `Excluir ${numeros.length} parcelas (${labels})? Elas sumirão desta matrícula e do Financeiro > Alunos.`;
    if (!window.confirm(msg)) return;

    setSaving(true);
    try {
      const res = await excluirParcelasEnrollmentComHistorico({
        enrollmentId,
        studentId,
        parcelaNumeros: numeros,
        planNumParcelas,
        paidNumeros: paidParcelas,
        studentName,
        enrollmentLabel: turmaName ? `${studentName} · ${turmaName}` : studentName,
        motivo: 'Excluída no ajuste financeiro (Gestão)',
      });
      if (!res.ok) {
        alert(res.error || 'Erro ao excluir parcela(s).');
        return;
      }
      if (res.blocked.length > 0) {
        alert(
          `${res.removed.length} parcela(s) excluída(s). ${res.blocked.length} parcela(s) paga(s) não foram alteradas.`
        );
      }
      logGestaoAuditoria(
        'Exclusão',
        'Financeiro alunos',
        `Excluiu parcela(s) ${res.removed.map((n) => formatParcelaLabel(n)).join(', ')} de ${studentName} (${turmaName || 'turma'})`
      );
      setSelectedNumeros((prev) => {
        const next = new Set(prev);
        res.removed.forEach((n) => next.delete(n));
        return next;
      });
      await loadParcelas();
      window.dispatchEvent(new CustomEvent('enrollment-finance-changed'));
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveExtra = async (p: ParcelaItem) => {
    await handleDeleteParcelas([p.numero]);
  };

  const handleDeleteSelected = async () => {
    await handleDeleteParcelas([...selectedNumeros]);
  };

  const handleClose = () => {
    if (saving) return;
    onClose();
  };

  return (
    <Modal
      open={isOpen}
      onClose={handleClose}
      title="Ajustar financeiro da matrícula"
      maxWidth="xl"
    >
      <p className="text-sm text-gray-600 mb-3">
        Plano cadastrado na matrícula: <strong>{planNumParcelas} parcela(s)</strong> de{' '}
        <strong>{formatCurrency(planValorParcela)}</strong>. Aqui você pode ajustar parcelas individuais ou
        incluir parcelas extras sem alterar esse plano.
      </p>

      {paidParcelas.length > 0 && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Parcelas pagas (bloqueadas):{' '}
          {paidParcelas.map((n) => (
            <span
              key={n}
              className="inline-flex items-center rounded-full bg-amber-200/80 px-2 py-0.5 text-[11px] font-medium text-amber-900 mr-1 mb-1"
            >
              {formatParcelaLabel(n)}
            </span>
          ))}
        </div>
      )}

      {deletableParcelas.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
          <label className="inline-flex items-center gap-1.5 text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={
                deletableParcelas.length > 0 &&
                deletableParcelas.every((p) => selectedNumeros.has(p.numero))
              }
              onChange={(e) => toggleSelectAllDeletable(e.target.checked)}
              className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
            />
            Selecionar todas pendentes/em atraso
          </label>
          {selectedNumeros.size > 0 && (
            <button
              type="button"
              onClick={() => void handleDeleteSelected()}
              disabled={saving}
              className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 disabled:opacity-50"
            >
              Excluir selecionadas ({selectedNumeros.size})
            </button>
          )}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-500 py-6 text-center">Carregando parcelas...</p>
      ) : (
        <div className="border border-gray-200 rounded-lg overflow-hidden mb-4 max-h-72 overflow-y-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="px-2 py-2 w-8" aria-label="Selecionar" />
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Parcela</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Vencimento</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Valor</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Status</th>
                <th className="px-3 py-2 text-right text-xs font-medium text-gray-500">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {parcelas.map((p) => {
                const isExtra = isExtraParcelaNumero(p.numero, planNumParcelas);
                const canDelete = p.status !== 'pago';
                return (
                  <tr key={p.numero} className={p.status === 'pago' ? 'bg-green-50/40' : ''}>
                    <td className="px-2 py-2 text-center">
                      {canDelete ? (
                        <input
                          type="checkbox"
                          checked={selectedNumeros.has(p.numero)}
                          onChange={(e) => toggleSelectNumero(p.numero, e.target.checked)}
                          className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                          aria-label={`Selecionar ${formatParcelaLabel(p.numero)}`}
                        />
                      ) : null}
                    </td>
                    <td className="px-3 py-2 font-medium text-gray-800">
                      {formatParcelaLabel(p.numero)}
                      {isExtra && (
                        <span className="ml-1 text-[10px] text-blue-600 font-normal">(extra)</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-gray-700">{formatDate(p.data_vencimento)}</td>
                    <td className="px-3 py-2 text-gray-700">
                      {p.valor_parcela_cheio != null && p.valor_parcela_cheio > p.valor_parcela ? (
                        <>
                          <span className="line-through text-gray-400 mr-1">
                            {formatCurrency(p.valor_parcela_cheio)}
                          </span>
                          <span className="text-green-700 font-medium">
                            {formatCurrency(p.valor_parcela)}
                          </span>
                        </>
                      ) : (
                        formatCurrency(p.valor_parcela)
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${statusClass(p.status)}`}>
                        {statusLabel(p.status)}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right whitespace-nowrap">
                      {p.status !== 'pago' && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditParcela(p)}
                            className="text-blue-600 hover:underline text-xs mr-2"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRemoveExtra(p)}
                            className="text-red-600 hover:underline text-xs"
                          >
                            Excluir
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
              {parcelas.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-gray-500">
                    Nenhuma parcela encontrada para esta matrícula.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <div className="mb-4 p-3 rounded-lg border border-blue-200 bg-blue-50 space-y-2">
          <p className="text-sm font-medium text-blue-900">
            Editar {formatParcelaLabel(editing.numero)}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <input
              type="date"
              value={editData}
              onChange={(e) => setEditData(e.target.value)}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={editValorCheio}
              onChange={(e) => setEditValorCheio(e.target.value)}
              placeholder="Valor s/ desconto (R$)"
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={editValor}
              onChange={(e) => setEditValor(e.target.value)}
              placeholder="Valor cobrado (R$)"
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <input
            type="text"
            value={editMotivo}
            onChange={(e) => setEditMotivo(e.target.value)}
            placeholder="Motivo (opcional)"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-3 py-1.5 text-xs rounded-lg border border-gray-300"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => void handleSaveEdit()}
              disabled={saving}
              className="px-3 py-1.5 text-xs rounded-lg bg-blue-600 text-white disabled:opacity-50"
            >
              {saving ? 'Salvando…' : 'Salvar alteração'}
            </button>
          </div>
        </div>
      )}

      {adding && (
        <div className="mb-4 p-3 rounded-lg border border-emerald-200 bg-emerald-50 space-y-3">
          <div>
            <p className="text-sm font-medium text-emerald-900">
              Parcelas extras (não alteram o plano da matrícula)
            </p>
            <p className="text-[11px] text-emerald-800 mt-0.5">
              A partir de <strong>{formatParcelaLabel(nextNumero)}</strong>. O valor informado é o de{' '}
              <strong>cada parcela</strong>.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">
                Nº parcelas a incluir <span className="text-red-600">*</span>
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={newNumParcelas === '' ? '' : newNumParcelas}
                onChange={(e) => setNewNumParcelas(parseNumInput(e.target.value))}
                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg bg-white"
                placeholder="Ex: 3"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">
                Vencimento 1ª parcela <span className="text-red-600">*</span>
              </label>
              <input
                type="date"
                value={newDataVencimento}
                onChange={(e) => setNewDataVencimento(e.target.value)}
                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">Dia vencimento parcelas</label>
              <input
                type="number"
                min={1}
                max={31}
                value={newDiaVencimento === '' ? '' : newDiaVencimento}
                onChange={(e) => {
                  const v = parseNumInput(e.target.value);
                  if (v === '') setNewDiaVencimento('');
                  else setNewDiaVencimento(Math.min(31, Math.max(1, v)));
                }}
                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg bg-white"
                placeholder="Ex: 15"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">
                Valor s/ desconto (R$) <span className="text-red-600">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={newValorSemDesconto === '' ? '' : newValorSemDesconto}
                onChange={(e) => setNewValorSemDesconto(parseNumInput(e.target.value))}
                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg bg-white"
                placeholder="Valor de cada parcela extra"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">
                Valor c/ desconto (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={newValorComDesconto === '' ? '' : newValorComDesconto}
                onChange={(e) => setNewValorComDesconto(parseNumInput(e.target.value))}
                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg bg-white"
                placeholder="Opcional — sobrepõe o s/ desconto"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">Curso (contrato)</label>
              <input
                type="text"
                value={newMatriculaCurso}
                onChange={(e) => setNewMatriculaCurso(e.target.value)}
                className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg bg-white"
                placeholder="Ex.: nome no contrato"
              />
              <p className="text-[10px] text-gray-500 mt-0.5">Documentos: {'{{MATRICULA_CURSO}}'}</p>
            </div>
          </div>

          <input
            type="text"
            value={newMotivo}
            onChange={(e) => setNewMotivo(e.target.value)}
            placeholder="Motivo (opcional)"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
          />

          {previewBatch.length > 0 && (
            <div className="rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs text-gray-700">
              <p className="font-medium text-emerald-900 mb-1">
                Prévia — {previewBatch.length} parcela(s) · {formatCurrency(effectiveParcelaValor)} cada
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                {previewBatch.map((p) => (
                  <span
                    key={p.numero}
                    className="inline-flex items-center rounded bg-emerald-100 px-2 py-0.5 text-[11px] text-emerald-900"
                  >
                    {formatParcelaLabel(p.numero)}: {formatDate(p.data)}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="px-3 py-1.5 text-xs rounded-lg border border-gray-300"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => void handleSaveNew()}
              disabled={saving || previewBatch.length === 0}
              className="px-3 py-1.5 text-xs rounded-lg bg-emerald-600 text-white disabled:opacity-50"
            >
              {saving
                ? 'Adicionando…'
                : previewBatch.length <= 1
                  ? 'Adicionar parcela'
                  : `Adicionar ${previewBatch.length} parcelas`}
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 justify-between items-center pt-2 border-t border-gray-200">
        <button
          type="button"
          onClick={openAddParcela}
          disabled={saving || loading}
          className="px-3 py-2 text-sm rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          + Adicionar parcela(s) extra
        </button>
        <button
          type="button"
          onClick={handleClose}
          className="px-4 py-2 text-sm rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
        >
          Fechar
        </button>
      </div>
    </Modal>
  );
}
