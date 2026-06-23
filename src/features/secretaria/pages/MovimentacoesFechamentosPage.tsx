import { useState, useEffect } from 'react';
import type { CashSession, CashTransfer, CashTransferType, CashMovement } from '../types';
import { cashSessionService, cashTransferService, cashService, salesService } from '../services/secretariaService';
import {
  buildProductSalesLookup,
  resolveCashMovementDescription,
} from '../utils/cashMovementDescription';
import type { Sale } from '../types';
import { useTheme } from '../../../contexts/ThemeContext';
import { getCurrentUser, logAccess } from '../../../lib/storage';
import jsPDF from 'jspdf';

const transferTypeLabel: Record<CashTransferType, string> = {
  caixa_to_cofre: 'Caixa → Cofre',
  cofre_to_caixa: 'Cofre → Caixa',
  caixa_to_caixa: 'Caixa → Caixa',
};

export default function MovimentacoesFechamentosPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [closedSessions, setClosedSessions] = useState<CashSession[]>([]);
  const [transfers, setTransfers] = useState<CashTransfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStart, setFilterStart] = useState<string>('');
  const [filterEnd, setFilterEnd] = useState<string>('');
  const [filterType, setFilterType] = useState<CashTransferType | ''>('');
  const [selectedSession, setSelectedSession] = useState<CashSession | null>(null);
  const [detailMovements, setDetailMovements] = useState<CashMovement[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [productSalesLookup, setProductSalesLookup] = useState<Map<string, Sale>>(new Map());

  const loadData = async () => {
    setLoading(true);
    try {
      const start = filterStart ? new Date(filterStart + 'T00:00:00').getTime() : undefined;
      const end = filterEnd ? new Date(filterEnd + 'T23:59:59').getTime() : undefined;
      const [sessions, trans] = await Promise.all([
        cashSessionService.listClosedSessions({ startDate: start, endDate: end }),
        cashTransferService.listTransfers({
          startDate: start,
          endDate: end,
          transferType: filterType || undefined,
        }),
      ]);
      setClosedSessions(sessions);
      setTransfers(trans);
    } catch (e) {
      console.error('[Movimentações e Fechamentos]', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const user = getCurrentUser();
    logAccess(user?.id ?? 'secretaria', user?.name ?? 'Secretária', user?.role ?? 'secretaria', 'Visualização', 'Movimentações e Fechamentos');
    loadData();
  }, [filterStart, filterEnd, filterType]);

  const openSessionDetail = async (s: CashSession) => {
    setSelectedSession(s);
    setLoadingDetail(true);
    try {
      const [movs, sales] = await Promise.all([
        cashService.listMovements({ sessionId: s.id }),
        salesService.listProductSales(),
      ]);
      setProductSalesLookup(buildProductSalesLookup(sales));
      setDetailMovements(movs);
    } catch (e) {
      console.error('[Detalhe fechamento]', e);
      setDetailMovements([]);
    } finally {
      setLoadingDetail(false);
    }
  };

  const transfersForSelectedSession = selectedSession
    ? transfers.filter(
        (t) => t.sourceSessionId === selectedSession.id || t.targetSessionId === selectedSession.id
      )
    : [];

  const movementDescription = (movement: CashMovement) =>
    resolveCashMovementDescription(movement, productSalesLookup);

  const exportCSV = () => {
    const rows: string[][] = [
      ['Fechamentos'],
      ['Data abertura', 'Data fechamento', 'Entradas', 'Saídas', 'Saldo final', 'Aberto por', 'Fechado por'],
      ...closedSessions.map((s) => [
        new Date(s.openedAt).toLocaleString('pt-BR'),
        s.closedAt ? new Date(s.closedAt).toLocaleString('pt-BR') : '',
        s.totalEntries.toFixed(2),
        s.totalExits.toFixed(2),
        (s.closingBalance ?? 0).toFixed(2),
        s.openedBy,
        s.closedBy ?? '',
      ]),
      [],
      ['Transferências'],
      ['Data', 'Tipo', 'Valor', 'Origem', 'Destino', 'Responsável'],
      ...transfers.map((t) => [
        new Date(t.createdAt).toLocaleString('pt-BR'),
        transferTypeLabel[t.transferType],
        t.amount.toFixed(2),
        t.transferType === 'caixa_to_cofre' ? (t.sourceSession ? `Caixa ${new Date(t.sourceSession.openedAt).toLocaleDateString('pt-BR')}` : '') : t.transferType === 'cofre_to_caixa' ? 'Cofre' : t.sourceSession ? `Caixa ${new Date(t.sourceSession.openedAt).toLocaleDateString('pt-BR')}` : '',
        t.transferType === 'cofre_to_caixa' ? (t.targetSession ? `Caixa ${new Date(t.targetSession.openedAt).toLocaleDateString('pt-BR')}` : '') : t.transferType === 'caixa_to_cofre' ? 'Cofre' : t.targetSession ? `Caixa ${new Date(t.targetSession.openedAt).toLocaleDateString('pt-BR')}` : '',
        t.createdBy,
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `movimentacoes-fechamentos-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text('Movimentações e Fechamentos', 14, 15);
    doc.setFontSize(10);
    let y = 25;
    doc.text('Fechamentos', 14, y);
    y += 6;
    closedSessions.slice(0, 20).forEach((s) => {
      doc.text(
        `${new Date(s.openedAt).toLocaleDateString('pt-BR')} | Entradas: R$ ${s.totalEntries.toFixed(2)} | Saídas: R$ ${s.totalExits.toFixed(2)} | Saldo: R$ ${(s.closingBalance ?? 0).toFixed(2)} | ${s.closedBy ?? ''}`,
        14,
        y
      );
      y += 5;
    });
    y += 5;
    doc.text('Transferências', 14, y);
    y += 6;
    transfers.slice(0, 30).forEach((t) => {
      doc.text(
        `${new Date(t.createdAt).toLocaleString('pt-BR')} | ${transferTypeLabel[t.transferType]} | R$ ${t.amount.toFixed(2)} | ${t.createdBy}`,
        14,
        y
      );
      y += 5;
    });
    doc.save(`movimentacoes-fechamentos-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  return (
    <div className="p-4 max-w-6xl mx-auto">
      <h1 className={`text-2xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>
        📋 Movimentações e Fechamentos
      </h1>

      {/* Filtros */}
      <div className={`flex flex-wrap gap-4 p-4 rounded-lg mb-4 ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200'}`}>
        <div>
          <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>De</label>
          <input
            type="date"
            value={filterStart}
            onChange={(e) => setFilterStart(e.target.value)}
            className={`border rounded px-2 py-1.5 text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
          />
        </div>
        <div>
          <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Até</label>
          <input
            type="date"
            value={filterEnd}
            onChange={(e) => setFilterEnd(e.target.value)}
            className={`border rounded px-2 py-1.5 text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
          />
        </div>
        <div>
          <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Tipo transferência</label>
          <select
            value={filterType}
            onChange={(e) => setFilterType((e.target.value || '') as CashTransferType | '')}
            className={`border rounded px-2 py-1.5 text-sm ${isDark ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
          >
            <option value="">Todos</option>
            <option value="caixa_to_cofre">Caixa → Cofre</option>
            <option value="cofre_to_caixa">Cofre → Caixa</option>
            <option value="caixa_to_caixa">Caixa → Caixa</option>
          </select>
        </div>
        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={exportCSV}
            className={`px-3 py-1.5 rounded text-sm font-medium ${isDark ? 'bg-gray-600 text-white hover:bg-gray-500' : 'bg-gray-200 text-gray-800 hover:bg-gray-300'}`}
          >
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={exportPDF}
            className={`px-3 py-1.5 rounded text-sm font-medium ${isDark ? 'bg-gray-600 text-white hover:bg-gray-500' : 'bg-gray-200 text-gray-800 hover:bg-gray-300'}`}
          >
            Exportar PDF
          </button>
        </div>
      </div>

      {loading ? (
        <p className={isDark ? 'text-gray-400' : 'text-gray-600'}>Carregando...</p>
      ) : (
        <>
          {/* Fechamentos */}
          <div className={`rounded-xl border mb-6 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200 shadow-sm'}`}>
            <div className={`px-4 py-3 border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
              <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Fechamentos</h2>
              <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Clique em uma linha para ver todas as entradas e saídas daquele fechamento.</p>
            </div>
            <div className="overflow-x-auto">
              {closedSessions.length === 0 ? (
                <p className={`p-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Nenhum fechamento no período.</p>
              ) : (
                <table className="w-full text-left">
                  <thead>
                    <tr className={isDark ? 'bg-gray-700/50 text-gray-300' : 'bg-gray-50 text-gray-700'}>
                      <th className="px-4 py-2 text-xs font-medium uppercase">Data abertura</th>
                      <th className="px-4 py-2 text-xs font-medium uppercase">Data fechamento</th>
                      <th className="px-4 py-2 text-xs font-medium uppercase">Entradas</th>
                      <th className="px-4 py-2 text-xs font-medium uppercase">Saídas</th>
                      <th className="px-4 py-2 text-xs font-medium uppercase">Saldo final</th>
                      <th className="px-4 py-2 text-xs font-medium uppercase">Fechado por</th>
                    </tr>
                  </thead>
                  <tbody>
                    {closedSessions.map((s) => (
                      <tr
                        key={s.id}
                        onClick={() => openSessionDetail(s)}
                        className={`border-t cursor-pointer ${isDark ? 'border-gray-700 hover:bg-gray-700/30' : 'border-gray-100 hover:bg-gray-50'}`}
                      >
                        <td className={`px-4 py-2 text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                          {new Date(s.openedAt).toLocaleString('pt-BR')}
                        </td>
                        <td className={`px-4 py-2 text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                          {s.closedAt ? new Date(s.closedAt).toLocaleString('pt-BR') : '—'}
                        </td>
                        <td className={`px-4 py-2 text-sm ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                          R$ {s.totalEntries.toFixed(2)}
                        </td>
                        <td className={`px-4 py-2 text-sm ${isDark ? 'text-red-400' : 'text-red-600'}`}>
                          R$ {s.totalExits.toFixed(2)}
                        </td>
                        <td className={`px-4 py-2 font-medium ${isDark ? 'text-gray-300' : 'text-gray-800'}`}>
                          R$ {(s.closingBalance ?? 0).toFixed(2)}
                        </td>
                        <td className={`px-4 py-2 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          {s.closedBy ?? '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Detalhe do fechamento (ao clicar na linha) */}
          {selectedSession && (
            <div className={`rounded-xl border mb-6 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200 shadow-sm'}`}>
              <div className={`px-4 py-3 border-b flex items-center justify-between ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Detalhe do fechamento — Caixa {new Date(selectedSession.openedAt).toLocaleDateString('pt-BR')} {selectedSession.closedAt ? `(fechado em ${new Date(selectedSession.closedAt).toLocaleString('pt-BR')})` : ''}
                </h2>
                <button
                  type="button"
                  onClick={() => { setSelectedSession(null); setDetailMovements([]); }}
                  className={`px-3 py-1.5 rounded text-sm ${isDark ? 'bg-gray-600 text-white hover:bg-gray-500' : 'bg-gray-200 text-gray-800 hover:bg-gray-300'}`}
                >
                  Fechar
                </button>
              </div>
              <div className="p-4 space-y-6">
                {loadingDetail ? (
                  <p className={isDark ? 'text-gray-400' : 'text-gray-500'}>Carregando detalhes...</p>
                ) : (
                  <>
                    {/* Resumo */}
                    <div className={`grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-lg ${isDark ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
                      <div>
                        <span className={`text-xs font-medium uppercase ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Saldo abertura</span>
                        <p className={`font-semibold ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>R$ {selectedSession.openingBalance.toFixed(2)}</p>
                      </div>
                      <div>
                        <span className={`text-xs font-medium uppercase ${isDark ? 'text-green-400/80' : 'text-green-600'}`}>Entradas</span>
                        <p className={`font-semibold ${isDark ? 'text-green-400' : 'text-green-600'}`}>R$ {selectedSession.totalEntries.toFixed(2)}</p>
                      </div>
                      <div>
                        <span className={`text-xs font-medium uppercase ${isDark ? 'text-red-400/80' : 'text-red-600'}`}>Saídas</span>
                        <p className={`font-semibold ${isDark ? 'text-red-400' : 'text-red-600'}`}>R$ {selectedSession.totalExits.toFixed(2)}</p>
                      </div>
                      <div>
                        <span className={`text-xs font-medium uppercase ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Saldo final</span>
                        <p className={`font-semibold ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>R$ {(selectedSession.closingBalance ?? 0).toFixed(2)}</p>
                      </div>
                    </div>

                    {/* Entradas */}
                    <div>
                      <h3 className={`text-sm font-semibold mb-2 ${isDark ? 'text-green-400' : 'text-green-700'}`}>
                        Entradas ({detailMovements.filter((m) => m.type === 'entrada').length}) — total listado: R$ {detailMovements.filter((m) => m.type === 'entrada').reduce((s, m) => s + m.amount, 0).toFixed(2)}
                      </h3>
                      <div className="overflow-x-auto rounded-lg border border-gray-200 max-h-48 overflow-y-auto">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className={isDark ? 'bg-gray-700/50 text-gray-300' : 'bg-gray-100 text-gray-700'}>
                              <th className="px-3 py-2">Data</th>
                              <th className="px-3 py-2">Descrição</th>
                              <th className="px-3 py-2">Categoria</th>
                              <th className="px-3 py-2">Forma pag.</th>
                              <th className="px-3 py-2 text-right">Valor</th>
                              <th className="px-3 py-2">Responsável</th>
                            </tr>
                          </thead>
                          <tbody>
                            {detailMovements
                              .filter((m) => m.type === 'entrada')
                              .sort((a, b) => b.date - a.date)
                              .map((m) => (
                                <tr key={m.id} className={`border-t ${isDark ? 'border-gray-700' : 'border-gray-100'}`}>
                                  <td className={`px-3 py-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{new Date(m.date).toLocaleString('pt-BR')}</td>
                                  <td className={`px-3 py-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{movementDescription(m)}</td>
                                  <td className={`px-3 py-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{m.category}</td>
                                  <td className={`px-3 py-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{m.paymentMethod}</td>
                                  <td className={`px-3 py-2 text-right font-medium ${isDark ? 'text-green-400' : 'text-green-600'}`}>R$ {m.amount.toFixed(2)}</td>
                                  <td className={`px-3 py-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{m.userName}</td>
                                </tr>
                              ))}
                            {detailMovements.filter((m) => m.type === 'entrada').length === 0 && (
                              <tr>
                                <td colSpan={6} className={`px-3 py-4 text-center ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Nenhuma entrada neste fechamento.</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Saídas */}
                    <div>
                      <h3 className={`text-sm font-semibold mb-2 ${isDark ? 'text-red-400' : 'text-red-700'}`}>
                        Saídas ({detailMovements.filter((m) => m.type === 'saida').length}) — total listado: R$ {detailMovements.filter((m) => m.type === 'saida').reduce((s, m) => s + m.amount, 0).toFixed(2)}
                      </h3>
                      <div className="overflow-x-auto rounded-lg border border-gray-200 max-h-48 overflow-y-auto">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className={isDark ? 'bg-gray-700/50 text-gray-300' : 'bg-gray-100 text-gray-700'}>
                              <th className="px-3 py-2">Data</th>
                              <th className="px-3 py-2">Descrição</th>
                              <th className="px-3 py-2">Categoria</th>
                              <th className="px-3 py-2">Forma pag.</th>
                              <th className="px-3 py-2 text-right">Valor</th>
                              <th className="px-3 py-2">Responsável</th>
                            </tr>
                          </thead>
                          <tbody>
                            {detailMovements
                              .filter((m) => m.type === 'saida')
                              .sort((a, b) => b.date - a.date)
                              .map((m) => (
                                <tr key={m.id} className={`border-t ${isDark ? 'border-gray-700' : 'border-gray-100'}`}>
                                  <td className={`px-3 py-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{new Date(m.date).toLocaleString('pt-BR')}</td>
                                  <td className={`px-3 py-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{movementDescription(m)}</td>
                                  <td className={`px-3 py-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{m.category}</td>
                                  <td className={`px-3 py-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{m.paymentMethod}</td>
                                  <td className={`px-3 py-2 text-right font-medium ${isDark ? 'text-red-400' : 'text-red-600'}`}>R$ {m.amount.toFixed(2)}</td>
                                  <td className={`px-3 py-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{m.userName}</td>
                                </tr>
                              ))}
                            {detailMovements.filter((m) => m.type === 'saida').length === 0 && (
                              <tr>
                                <td colSpan={6} className={`px-3 py-4 text-center ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Nenhuma saída neste fechamento.</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Transferências deste caixa */}
                    <div>
                      <h3 className={`text-sm font-semibold mb-2 ${isDark ? 'text-white' : 'text-gray-800'}`}>Transferências deste caixa ({transfersForSelectedSession.length})</h3>
                      <div className="overflow-x-auto rounded-lg border border-gray-200 max-h-48 overflow-y-auto">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className={isDark ? 'bg-gray-700/50 text-gray-300' : 'bg-gray-100 text-gray-700'}>
                              <th className="px-3 py-2">Data</th>
                              <th className="px-3 py-2">Tipo</th>
                              <th className="px-3 py-2 text-right">Valor</th>
                              <th className="px-3 py-2">Origem</th>
                              <th className="px-3 py-2">Destino</th>
                              <th className="px-3 py-2">Responsável</th>
                            </tr>
                          </thead>
                          <tbody>
                            {transfersForSelectedSession.map((t) => (
                              <tr key={t.id} className={`border-t ${isDark ? 'border-gray-700' : 'border-gray-100'}`}>
                                <td className={`px-3 py-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{new Date(t.createdAt).toLocaleString('pt-BR')}</td>
                                <td className={`px-3 py-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>{transferTypeLabel[t.transferType]}</td>
                                <td className={`px-3 py-2 text-right font-medium ${isDark ? 'text-green-400' : 'text-green-600'}`}>R$ {t.amount.toFixed(2)}</td>
                                <td className={`px-3 py-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                  {t.transferType === 'caixa_to_cofre' && (t.sourceSession ? `Caixa ${new Date(t.sourceSession.openedAt).toLocaleDateString('pt-BR')}` : 'Caixa')}
                                  {t.transferType === 'cofre_to_caixa' && 'Cofre'}
                                  {t.transferType === 'caixa_to_caixa' && (t.sourceSession ? `Caixa ${new Date(t.sourceSession.openedAt).toLocaleDateString('pt-BR')}` : '—')}
                                </td>
                                <td className={`px-3 py-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                  {t.transferType === 'caixa_to_cofre' && 'Cofre'}
                                  {t.transferType === 'cofre_to_caixa' && (t.targetSession ? `Caixa ${new Date(t.targetSession.openedAt).toLocaleDateString('pt-BR')}` : 'Caixa')}
                                  {t.transferType === 'caixa_to_caixa' && (t.targetSession ? `Caixa ${new Date(t.targetSession.openedAt).toLocaleDateString('pt-BR')}` : '—')}
                                </td>
                                <td className={`px-3 py-2 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{t.createdBy}</td>
                              </tr>
                            ))}
                            {transfersForSelectedSession.length === 0 && (
                              <tr>
                                <td colSpan={6} className={`px-3 py-4 text-center ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Nenhuma transferência envolvendo este caixa.</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Transferências */}
          <div className={`rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200 shadow-sm'}`}>
            <div className={`px-4 py-3 border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
              <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>Transferências</h2>
            </div>
            <div className="overflow-x-auto">
              {transfers.length === 0 ? (
                <p className={`p-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Nenhuma transferência no período.</p>
              ) : (
                <table className="w-full text-left">
                  <thead>
                    <tr className={isDark ? 'bg-gray-700/50 text-gray-300' : 'bg-gray-50 text-gray-700'}>
                      <th className="px-4 py-2 text-xs font-medium uppercase">Data</th>
                      <th className="px-4 py-2 text-xs font-medium uppercase">Tipo</th>
                      <th className="px-4 py-2 text-xs font-medium uppercase">Valor</th>
                      <th className="px-4 py-2 text-xs font-medium uppercase">Origem</th>
                      <th className="px-4 py-2 text-xs font-medium uppercase">Destino</th>
                      <th className="px-4 py-2 text-xs font-medium uppercase">Responsável</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transfers.map((t) => (
                      <tr
                        key={t.id}
                        className={`border-t ${isDark ? 'border-gray-700 hover:bg-gray-700/30' : 'border-gray-100 hover:bg-gray-50'}`}
                      >
                        <td className={`px-4 py-2 text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                          {new Date(t.createdAt).toLocaleString('pt-BR')}
                        </td>
                        <td className={`px-4 py-2 text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                          {transferTypeLabel[t.transferType]}
                        </td>
                        <td className={`px-4 py-2 font-medium ${isDark ? 'text-green-400' : 'text-green-600'}`}>
                          R$ {t.amount.toFixed(2)}
                        </td>
                        <td className={`px-4 py-2 text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                          {t.transferType === 'caixa_to_cofre' && (t.sourceSession ? `Caixa ${new Date(t.sourceSession.openedAt).toLocaleDateString('pt-BR')}` : 'Caixa')}
                          {t.transferType === 'cofre_to_caixa' && 'Cofre'}
                          {t.transferType === 'caixa_to_caixa' && (t.sourceSession ? `Caixa ${new Date(t.sourceSession.openedAt).toLocaleDateString('pt-BR')}` : '—')}
                        </td>
                        <td className={`px-4 py-2 text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                          {t.transferType === 'caixa_to_cofre' && 'Cofre'}
                          {t.transferType === 'cofre_to_caixa' && (t.targetSession ? `Caixa ${new Date(t.targetSession.openedAt).toLocaleDateString('pt-BR')}` : 'Caixa')}
                          {t.transferType === 'caixa_to_caixa' && (t.targetSession ? `Caixa ${new Date(t.targetSession.openedAt).toLocaleDateString('pt-BR')}` : '—')}
                        </td>
                        <td className={`px-4 py-2 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          {t.createdBy}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
