/**
 * URLs das rotas `/api/*` (Vercel serverless na raiz do projeto).
 * O SPA pode estar em `/portalsolalunos` (HostGator) enquanto a API está em outro host (ex.: portalalunos.vercel.app).
 */
import { getBasePath } from './basePath';
import { logApiError, logApiInfo, logApiWarn } from './apiDebug';

const SOL_VERCEL_API = 'https://portalalunos.vercel.app';

function joinApiBaseWithEndpoint(apiBase: string, endpoint: string): string {
  const base = apiBase.replace(/\/+$/, '');
  const ep = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  if (base.endsWith('/api') && ep.startsWith('/api/')) {
    return `${base}${ep.slice(4)}`;
  }
  return `${base}${ep}`;
}

function normalizeApiEndpoint(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  return p.startsWith('/api') ? p : `/api${p}`;
}

/** Candidatos em ordem de prioridade para chamar a API. */
export function getApiUrlCandidates(path: string): string[] {
  const endpoint = normalizeApiEndpoint(path);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const basePath = getBasePath();
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  const runtimeApiBase =
    typeof window !== 'undefined' && typeof (window as { __API_BASE_URL__?: unknown }).__API_BASE_URL__ === 'string'
      ? String((window as { __API_BASE_URL__?: string }).__API_BASE_URL__ || '').trim()
      : '';
  const envApiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  const envApiUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim().replace(/\/+$/, '');
  const candidates: string[] = [];
  const seen = new Set<string>();

  const add = (url: string) => {
    const u = url.trim();
    if (!u || seen.has(u)) return;
    seen.add(u);
    candidates.push(u);
  };

  if (runtimeApiBase) add(joinApiBaseWithEndpoint(runtimeApiBase, endpoint));
  if (envApiBase) add(joinApiBaseWithEndpoint(envApiBase, endpoint));
  if (envApiUrl) add(joinApiBaseWithEndpoint(envApiUrl, endpoint));

  const isSolHost =
    hostname === 'solinstituto.com.br' || hostname === 'www.solinstituto.com.br';

  if (isSolHost && !runtimeApiBase && !envApiBase && !envApiUrl) {
    add(joinApiBaseWithEndpoint(SOL_VERCEL_API, endpoint));
  }

  if (origin) {
    add(`${origin}${endpoint}`);
    if (basePath) add(`${origin}${basePath}${endpoint}`);
  }

  return candidates;
}

/** Primeira URL candidata (compatibilidade). */
export function getApiUrl(path: string): string {
  const list = getApiUrlCandidates(path);
  return list[0] || normalizeApiEndpoint(path);
}

export type ApiJsonResult<T> = {
  ok: boolean;
  status: number;
  data: T;
  url: string;
  attempts?: ApiAttemptLog[];
};

export type ApiAttemptLog = {
  url: string;
  status: number;
  contentType: string;
  ok: boolean;
  error?: string;
  preview?: string;
};

/** GET JSON tentando cada candidato até resposta JSON. */
export async function getApiJson<T extends Record<string, unknown>>(
  path: string,
  headers: Record<string, string> = {}
): Promise<ApiJsonResult<T>> {
  const urls = getApiUrlCandidates(path);
  logApiInfo(`GET ${path} — tentando URLs`, urls);

  let lastStatus = 0;
  let lastData = {} as T;
  let lastUrl = urls[0] || getApiUrl(path);
  let lastHint = '';
  const attempts: ApiAttemptLog[] = [];

  for (const url of urls) {
    lastUrl = url;
    try {
      const res = await fetch(url, { method: 'GET', headers });
      lastStatus = res.status;
      const rawText = await res.text().catch(() => '');
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      const preview = rawText.slice(0, 120).replace(/\s+/g, ' ');

      if (!contentType.includes('application/json')) {
        const hint =
          res.status === 200
            ? 'Resposta HTML (página do site), não JSON da API.'
            : `Resposta não-JSON (HTTP ${res.status}).`;
        lastHint = hint;
        attempts.push({ url, status: res.status, contentType, ok: false, error: hint, preview });
        continue;
      }
      const data = (rawText ? JSON.parse(rawText) : {}) as T;
      lastData = data;
      attempts.push({ url, status: res.status, contentType, ok: res.ok });
      return { ok: res.ok, status: res.status, data, url, attempts };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      lastHint = /failed to fetch|cors|network/i.test(msg) ? 'Bloqueio de rede/CORS.' : msg;
      attempts.push({ url, status: 0, contentType: '', ok: false, error: lastHint });
    }
  }

  const errBody = { ...lastData, error: lastHint || (lastData as { error?: string }).error } as T;
  logApiError(`Todas as URLs falharam para GET ${path}`, { lastUrl, lastStatus, lastHint, attempts });
  return { ok: false, status: lastStatus, data: errBody, url: lastUrl, attempts };
}

/** POST JSON tentando cada candidato até resposta JSON (evita HTML do SPA em 404). */
export async function postApiJson<T extends Record<string, unknown>>(
  path: string,
  body: unknown,
  headers: Record<string, string> = {}
): Promise<ApiJsonResult<T>> {
  const urls = getApiUrlCandidates(path);
  logApiInfo(`POST ${path} — tentando URLs`, urls);

  let lastStatus = 0;
  let lastData = {} as T;
  let lastUrl = urls[0] || getApiUrl(path);
  let lastHint = '';
  const attempts: ApiAttemptLog[] = [];

  for (const url of urls) {
    lastUrl = url;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(body),
      });
      lastStatus = res.status;
      const rawText = await res.text().catch(() => '');
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      const preview = rawText.slice(0, 120).replace(/\s+/g, ' ');

      if (!contentType.includes('application/json')) {
        const hint =
          res.status === 200
            ? 'Resposta HTML (página do site), não JSON da API.'
            : `Resposta não-JSON (HTTP ${res.status}).`;
        lastHint = hint;
        const attempt: ApiAttemptLog = { url, status: res.status, contentType, ok: false, error: hint, preview };
        attempts.push(attempt);
        logApiWarn('Resposta ignorada (não é JSON)', attempt);
        continue;
      }
      const data = (rawText ? JSON.parse(rawText) : {}) as T;
      lastData = data;
      const attempt: ApiAttemptLog = { url, status: res.status, contentType, ok: res.ok };
      attempts.push(attempt);
      logApiInfo(res.ok ? 'Resposta JSON OK' : 'Resposta JSON com erro HTTP', { ...attempt, body: data });
      return { ok: res.ok, status: res.status, data, url, attempts };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      const hint = /failed to fetch|cors|network/i.test(msg)
        ? 'Bloqueio de rede/CORS (confira deploy Vercel + middleware.ts).'
        : msg;
      lastHint = hint;
      const attempt: ApiAttemptLog = { url, status: 0, contentType: '', ok: false, error: hint };
      attempts.push(attempt);
      logApiError('Falha de rede ao chamar API', attempt);
    }
  }

  const errBody = { ...lastData, error: lastHint || (lastData as { error?: string }).error } as T;
  logApiError(`Todas as URLs falharam para ${path}`, { lastUrl, lastStatus, lastHint, attempts });
  return { ok: false, status: lastStatus, data: errBody, url: lastUrl, attempts };
}
