import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { canAccessGestaoPath } from '../lib/gestaoPermissions';

/** Redireciona para /gestao se o usuário não tiver permissão para o path informado. */
export default function GestaoPathGuard({ path, children }: { path: string; children: ReactNode }) {
  if (!canAccessGestaoPath(path)) return <Navigate to="/gestao" replace />;
  return <>{children}</>;
}
