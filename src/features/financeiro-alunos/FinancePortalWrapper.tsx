/**
 * Define o que mostrar em /financeiro: aluno vê a página de Minhas Parcelas (Financeiro);
 * staff (admin, funcionario, coordenador) vê o layout do Portal Pagamentos com menu lateral.
 */
import { Outlet } from 'react-router-dom';
import Financeiro from '../../pages/Financeiro';
import FinanceLayout from './FinanceLayout';

const STAFF_ROLES = ['admin', 'funcionario', 'coordenador', 'Admin', 'Funcionario', 'Coordenador'];

export default function FinancePortalWrapper() {
  const role = typeof window !== 'undefined' ? (localStorage.getItem('role') || localStorage.getItem('userRole') || '') : '';
  const isAluno = ['aluno', 'student', 'Student'].includes(role);
  const isStaff = STAFF_ROLES.includes(role);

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
