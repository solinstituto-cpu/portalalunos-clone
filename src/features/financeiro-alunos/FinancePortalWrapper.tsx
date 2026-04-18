/**
 * Define o que mostrar em /financeiro: aluno vê a página de Minhas Parcelas (Financeiro);
 * staff vê o layout do Portal Pagamentos com menu lateral — exige permissão `financial_manage`
 * (admin sempre entra).
 */
import { Link, Outlet } from 'react-router-dom';
import Financeiro from '../../pages/Financeiro';
import FinanceLayout from './FinanceLayout';
import { toCanonicalUserRole } from '../../lib/roleNormalization';
import { currentUserHasPermission } from '../../lib/storage';

export default function FinancePortalWrapper() {
  const raw = typeof window !== 'undefined' ? (localStorage.getItem('role') || localStorage.getItem('userRole') || '') : '';
  const role = toCanonicalUserRole(raw);
  const isAluno = role === 'aluno';
  const isAdmin = role === 'admin';
  const isStaff = ['admin', 'funcionario', 'coordenador', 'secretaria'].includes(role);

  if (isAluno) {
    return <Financeiro />;
  }
  if (isStaff) {
    const financeAlwaysAllowed = isAdmin || role === 'secretaria';
    if (!financeAlwaysAllowed && !currentUserHasPermission('financial_manage')) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-gray-50 dark:bg-gray-900">
          <div className="max-w-md w-full text-center rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 p-6 shadow-sm">
            <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Portal Pagamentos</h1>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              Você não tem a permissão <strong className="text-gray-800 dark:text-gray-200">Gerenciar Financeiro</strong>.
              Um administrador pode liberar em <strong>Usuários</strong> → edição do seu perfil → permissões.
            </p>
            <Link
              to="/dashboard"
              className="mt-5 inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-medium bg-orange-600 text-white hover:bg-orange-700"
            >
              Voltar ao menu
            </Link>
          </div>
        </div>
      );
    }
    return (
      <FinanceLayout>
        <Outlet />
      </FinanceLayout>
    );
  }
  return <Financeiro />;
}
