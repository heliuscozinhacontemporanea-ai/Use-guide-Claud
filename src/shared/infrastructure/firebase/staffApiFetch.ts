import { getFirebaseAppCheckToken } from './firebaseAppCheck';
import { getStaffAuth } from './staffFirebaseAuth';

/** Erro da API do console com o `code` estável do backend (§10.2); a tela traduz pelo código. */
export class ConsoleApiError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = 'ConsoleApiError';
  }
}

async function idToken(): Promise<string | null> {
  const user = getStaffAuth().currentUser;
  if (!user) return null;
  try {
    return await user.getIdToken();
  } catch (error) {
    // Renovar o token sem internet é falta de conexão; qualquer outra falha é a entrada que não vale mais.
    const code = (error as { code?: unknown } | null)?.code;
    throw new ConsoleApiError(
      code === 'auth/network-request-failed' ? 'NETWORK' : 'UNAUTHENTICATED'
    );
  }
}

async function appCheckToken(): Promise<string | null> {
  try {
    return await getFirebaseAppCheckToken();
  } catch {
    // Só no desenvolvimento local o App Check pode faltar (APP_CHECK_REQUIRED=false, AGENTS.md §2.1).
    if (import.meta.env.DEV) return null;
    throw new ConsoleApiError('APP_CHECK_REQUIRED');
  }
}

/**
 * `/api/console{path}` com o token da conta da equipe e o App Check → o `data` da resposta; erro vira
 * `ConsoleApiError` com o código. Sem conta aberta, vai sem token: a rota responde 401 e o console volta
 * para a entrada.
 */
export async function staffApiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const [token, appCheck] = await Promise.all([idToken(), appCheckToken()]);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (appCheck) headers.set('X-Firebase-AppCheck', appCheck);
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
