import { stableErrorCode } from '../../utils/stableErrorCode';

/**
 * Erro de uma rota `/api` com o `code` estável do backend (AGENTS.md §10.2). A tela traduz pelo código;
 * `serverMessage` é a frase em pt-BR do servidor, que só serve de reserva em pt-BR (§12.5).
 */
export class ApiRequestError extends Error {
  constructor(
    public readonly code: string,
    public readonly serverMessage?: string
  ) {
    super(code);
    this.name = 'ApiRequestError';
  }
}

/** Corpo de uma resposta da API; resposta de erro vira `ApiRequestError`, sem frase montada aqui. */
export async function readApiBody(response: Response): Promise<Record<string, unknown>> {
  const body: unknown = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const error = (body as { error?: unknown } | null)?.error;
    const message =
      typeof error === 'string' ? error : (error as { message?: unknown } | undefined)?.message;
    throw new ApiRequestError(
      stableErrorCode(error),
      typeof message === 'string' && message ? message : undefined
    );
  }
  return body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
}

/** O `data` do envelope da resposta, ou o corpo inteiro nas rotas que respondem sem envelope. */
export function apiData<T>(body: Record<string, unknown>): T {
  return ('data' in body ? body.data : body) as T;
}

/** `readApiBody` seguido de `apiData`. */
export async function readApiData<T>(response: Response): Promise<T> {
  return apiData<T>(await readApiBody(response));
}
