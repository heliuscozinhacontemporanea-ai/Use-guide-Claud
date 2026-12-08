import { getFirebaseAppCheckToken } from './firebaseAppCheck';
import { getStaffAuth } from './staffFirebaseAuth';

/**
 * Chamada à API do console (`/api/console/*`) com o token da conta da equipe e o App Check. Sem conta
 * aberta, vai sem token: a rota responde 401 e o console volta para a entrada.
 */
export async function staffApiFetch(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  const headers = new Headers(init.headers);
  const user = getStaffAuth().currentUser;
  if (user) headers.set('Authorization', `Bearer ${await user.getIdToken()}`);
  try {
    headers.set('X-Firebase-AppCheck', await getFirebaseAppCheckToken());
  } catch (error) {
    // Só no desenvolvimento local o App Check pode faltar (APP_CHECK_REQUIRED=false, AGENTS.md §2.1).
    if (!import.meta.env.DEV) throw error;
  }
  return fetch(input, { ...init, headers });
}
