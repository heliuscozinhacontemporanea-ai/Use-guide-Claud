const LOCAL_HOSTS = ['localhost', '127.0.0.1'];

/**
 * Endereço público do site, sem barra no fim, para links que saem do servidor. Só `https`; no
 * desenvolvimento local, também o `http://localhost`. `null` quando não configurado ou inválido.
 */
export function publicAppUrl(env: Record<string, string | undefined> = process.env): string | null {
  const value = env.APP_URL?.trim();
  if (!value || !URL.canParse(value)) return null;
  const url = new URL(value);
  const isLocal = env.NODE_ENV !== 'production' && LOCAL_HOSTS.includes(url.hostname);
  if (url.protocol !== 'https:' && !(isLocal && url.protocol === 'http:')) return null;
  return value.replace(/\/+$/, '');
}
