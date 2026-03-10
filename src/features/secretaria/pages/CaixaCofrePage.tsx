import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { CashTransfer, CashTransferType } from '../types';
import { cashCofreService, cashTransferService } from '../services/secretariaService';
import { useTheme } from '../../../contexts/ThemeContext';
import { getCurrentUser, logAccess } from '../../../lib/storage';

const transferTypeLabel: Record<CashTransferType, string> = {
  caixa_to_cofre: 'Caixa → Cofre',
  cofre_to_caixa: 'Cofre → Caixa',
  caixa_to_caixa: 'Caixa → Caixa',
};

export default function CaixaCofrePage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [balance, setBalance] = useState(0);
  const [transfers, setTransfers] = useState<CashTransfer[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [b, t] = await Promise.all([
        cashCofreService.getBalance(),
        cashTransferService.listTransfers(),
      ]);
      setBalance(b);
      setTransfers(t);
    } catch (e) {
      console.error('[Caixa Cofre]', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const user = getCurrentUser();
    logAccess(user?.id ?? 'secretaria', user?.name ?? 'Secretária', user?.role ?? 'secretaria', 'Visualização', 'Caixa Cofre');
    loadData();
  }, []);

  if (loading) {
    return (
      <div className={`p-4 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
        Carregando Caixa Cofre...
      </div>
    );
  }

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
          🏦 Caixa Cofre
        </h1>
        <Link
          to="/secretaria/caixa"
          className={`px-4 py-2 rounded-lg text-sm font-medium ${isDark ? 'bg-orange-500/80 text-white hover:bg-orange-500' : 'bg-orange-500 text-white hover:bg-orange-600'}`}
        >
          Ir para Caixa
        </Link>
      </div>

      <div className={`rounded-xl p-6 mb-6 ${isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200 shadow-sm'}`}>
        <p className={`text-sm font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          Saldo atual do cofre
        </p>
        <p className={`text-3xl font-bold ${isDark ? 'text-green-400' : 'text-green-600'}`}>
          R$ {balance.toFixed(2)}
        </p>
      </div>

      <div className={`rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200 shadow-sm'}`}>
        <div className={`px-4 py-3 border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <h2 className={`text-lg font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
            Histórico de transferências (Caixa ↔ Cofre e Caixa ↔ Caixa)
          </h2>
        </div>
        <div className="overflow-x-auto">
          {transfers.length === 0 ? (
            <p className={`p-4 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Nenhuma transferência registrada.
            </p>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className={isDark ? 'bg-gray-700/50 text-gray-300' : 'bg-gray-50 text-gray-700'}>
                  <th className="px-4 py-2 text-xs font-medium uppercase">Data</th>
                  <th className="px-4 py-2 text-xs font-medium uppercase">Tipo</th>
                  <th className="px-4 py-2 text-xs font-medium uppercase">Valor</th>
                  <th className="px-4 py-2 text-xs font-medium uppercase">Origem / Destino</th>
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
                      {t.transferType === 'cofre_to_caixa' && (t.targetSession ? `Caixa ${new Date(t.targetSession.openedAt).toLocaleDateString('pt-BR')}` : 'Caixa')}
                      {t.transferType === 'caixa_to_caixa' && (
                        <>
                          {t.sourceSession ? `Caixa ${new Date(t.sourceSession.openedAt).toLocaleDateString('pt-BR')}` : '—'} → {t.targetSession ? `Caixa ${new Date(t.targetSession.openedAt).toLocaleDateString('pt-BR')}` : '—'}
                        </>
                      )}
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
    </div>
  );
}
