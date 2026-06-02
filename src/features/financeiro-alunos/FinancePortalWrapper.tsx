/**
 * Define o que mostrar em /financeiro:
 *   - Aluno → página de Minhas Parcelas.
 *   - Staff (admin/funcionario/coordenador/secretaria) → layout do Portal Pagamentos.
 *
 * O bloqueio por módulo (whitelist em users.modules_access) é feito pelo `ModuleRoute`
 * em `App.tsx`, então aqui só decidimos qual interface mostrar com base no role.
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
