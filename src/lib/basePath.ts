/**
 * Base path do app (Vercel usa /, HostGator/Sol usa /portalsolalunos).
 * Use para redirects e links absolutos para que funcionem em ambos os deploys.
 */
function getBasePath(): string {
  const base = (import.meta.env.VITE_BASE_PATH ?? '/portalsolalunos/').replace(/\/+$/, '') || '/';
  return base === '/' ? '' : base;
}

/** Caminho absoluto para a página de login (respeita VITE_BASE_PATH). */
export function getLoginPath(): string {
  const base = getBasePath();
  return base ? `${base}/login` : '/login';
}

export { getBasePath };
