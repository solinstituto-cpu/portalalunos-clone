/**
 * URLs das rotas `/api/*` (Vercel serverless na raiz do projeto).
 * O SPA pode estar em `/portalsolalunos` (HostGator) enquanto a API está em outro host (ex.: portalalunos.vercel.app).
 */
import { getBasePath } from './basePath';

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
    return candidates;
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
};

/** POST JSON tentando cada candidato até resposta JSON (evita HTML do SPA em 404). */
export async function postApiJson<T extends Record<string, unknown>>(
  path: string,
  body: unknown,
  headers: Record<string, string> = {}
): Promise<ApiJsonResult<T>> {
  const urls = getApiUrlCandidates(path);
  let lastStatus = 0;
  let lastData = {} as T;
  let lastUrl = urls[0] || getApiUrl(path);
  let lastHint = '';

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
      if (!contentType.includes('application/json')) {
        lastHint =
          res.status === 200
            ? 'Resposta HTML (página do site), não JSON da API.'
            : `Resposta não-JSON (HTTP ${res.status}).`;
        continue;
      }
      const data = (rawText ? JSON.parse(rawText) : {}) as T;
      lastData = data;
      return { ok: res.ok, status: res.status, data, url };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (/failed to fetch|cors|network/i.test(msg)) {
        lastHint = 'Bloqueio de rede/CORS — faça redeploy no Vercel com middleware.ts.';
      }
      continue;
    }
  }

  const errBody = { ...lastData, error: lastHint || (lastData as { error?: string }).error } as T;
  return { ok: false, status: lastStatus, data: errBody, url: lastUrl };
}
