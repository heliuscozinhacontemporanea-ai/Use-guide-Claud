/** Foto enviada pelo app: endereço de download do Firebase Storage, nunca um link de fora (§7.9). */
export function isAppStorageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      url.hostname === 'firebasestorage.googleapis.com' &&
      url.pathname.startsWith('/v0/b/')
    );
  } catch {
    return false;
  }
}
