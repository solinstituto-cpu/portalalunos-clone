/** Logs do cliente para rotas `/api/*` (login JWT, e-mail de teste, etc.). */
export const API_LOG_PREFIX = '[Portal API]';

export function logApiInfo(message: string, detail?: unknown): void {
  if (detail !== undefined) console.info(API_LOG_PREFIX, message, detail);
  else console.info(API_LOG_PREFIX, message);
}

export function logApiWarn(message: string, detail?: unknown): void {
  if (detail !== undefined) console.warn(API_LOG_PREFIX, message, detail);
  else console.warn(API_LOG_PREFIX, message);
}

export function logApiError(message: string, detail?: unknown): void {
  if (detail !== undefined) console.error(API_LOG_PREFIX, message, detail);
  else console.error(API_LOG_PREFIX, message);
}

/** Estado da sessão API (útil no F12). */
export function logApiSessionContext(extra?: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  const token = localStorage.getItem('authToken');
  logApiInfo('Sessão API', {
    temAuthToken: Boolean(token),
    authTokenPreview: token ? `${token.slice(0, 12)}…` : null,
    temCurrentUser: Boolean(localStorage.getItem('currentUser')),
    apiBaseRuntime: (window as { __API_BASE_URL__?: string }).__API_BASE_URL__ ?? null,
    hostname: window.location.hostname,
    basePath: (import.meta.env.VITE_BASE_PATH as string | undefined) ?? '(build)',
    viteApiBase: (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? null,
    ...extra,
  });
}
