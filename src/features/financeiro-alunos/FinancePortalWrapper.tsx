/**
 * Define o que mostrar em /financeiro: aluno vê a página de Minhas Parcelas (Financeiro);
 * staff (admin, funcionario, coordenador) vê o layout do Portal Pagamentos com menu lateral.
 */
import { Outlet } from 'react-router-dom';
import Financeiro from '../../pages/Financeiro';
import FinanceLayout from './FinanceLayout';
import { toCanonicalUserRole } from '../../lib/roleNormalization';

export default function FinancePortalWrapper() {
  const raw = typeof window !== 'undefined' ? (localStorage.getItem('role') || localStorage.getItem('userRole') || '') : '';
  const role = toCanonicalUserRole(raw);
  const isAluno = role === 'aluno';
  const isStaff = ['admin', 'funcionario', 'coordenador', 'secretaria'].includes(role);

  if (isAluno) {
    return <Financeiro />;
  }
  if (isStaff) {
    return (
      <FinanceLayout>
        <Outlet />
      </FinanceLayout>
    );
  }
  return <Financeiro />;
}
