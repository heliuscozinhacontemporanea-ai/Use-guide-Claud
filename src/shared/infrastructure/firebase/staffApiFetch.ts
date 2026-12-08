import { getFirebaseAppCheckToken } from './firebaseAppCheck';
import { getStaffAuth } from './staffFirebaseAuth';

/** Erro da API do console com o `code` estável do backend (§10.2); a tela traduz pelo código. */
export class ConsoleApiError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = 'ConsoleApiError';
  }
}

async function staffHeaders(init: RequestInit): Promise<Headers> {
  const headers = new Headers(init.headers);
  const user = getStaffAuth().currentUser;
  if (user) headers.set('Authorization', `Bearer ${await user.getIdToken()}`);
  try {
    headers.set('X-Firebase-AppCheck', await getFirebaseAppCheckToken());
  } catch (error) {
    // Só no desenvolvimento local o App Check pode faltar (APP_CHECK_REQUIRED=false, AGENTS.md §2.1).
    if (!import.meta.env.DEV) throw error;
  }
  return headers;
}

/**
 * Chamada à API do console (`/api/console/*`) com o token da conta da equipe e o App Check. Sem conta
 * aberta, vai sem token: a rota responde 401 e o console volta para a entrada.
 */
export async function staffApiFetch(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  return fetch(input, { ...init, headers: await staffHeaders(init) });
}

/** `/api/console{path}` → o `data` da resposta; erro vira `ConsoleApiError` com o código. */
export async function staffApiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  let headers: Headers;
  try {
    headers = await staffHeaders(init);
  } catch {
    throw new ConsoleApiError('APP_CHECK_REQUIRED');
  }
  let response: Response;
  try {
    response = await fetch(`/api/console${path}`, { ...init, headers });
  } catch {
    throw new ConsoleApiError('NETWORK');
  }
  if (response.status === 204) return undefined as T;
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const code = (body as { error?: { code?: unknown } } | null)?.error?.code;
    throw new ConsoleApiError(typeof code === 'string' ? code : 'INTERNAL_ERROR');
  }
  return (body as { data: T }).data;
}

/** Corpo JSON para `staffApiRequest`. */
export function jsonBody(method: 'POST' | 'PATCH' | 'PUT', body: unknown): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
}
