/**
 * O que a tela do catálogo mostra: os cartões (`ready`), o erro ou o "sem internet" no lugar deles,
 * ou os cartões com o aviso de que podem estar desatualizados (`stale`).
 */
export type CatalogAvailability = 'ready' | 'error' | 'offline' | 'stale';

export function catalogAvailability({
  loading,
  error,
  online,
}: {
  /** Nada chegou ainda (nem do cache do aparelho). */
  loading: boolean;
  error: string | null;
  online: boolean;
}): CatalogAvailability {
  if (error) return 'error';
  if (online) return 'ready';
  return loading ? 'offline' : 'stale';
}
