const STABLE_CODE = /^[A-Z][A-Z0-9_]*$/;

/** Código estável de um erro da entrada ou da API (§10.2); o resto vira `INTERNAL_ERROR`. */
export function staffErrorCode(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' && STABLE_CODE.test(code) ? code : 'INTERNAL_ERROR';
}
