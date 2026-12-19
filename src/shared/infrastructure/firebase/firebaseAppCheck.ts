import { getToken } from 'firebase/app-check';
import { getFirebaseAppCheck } from './firebaseApp';

export async function getFirebaseAppCheckToken(): Promise<string> {
  const appCheck = getFirebaseAppCheck();
  if (!appCheck) {
    if (import.meta.env.MODE === 'test') {
      return 'test-app-check-token';
    }
    throw new Error('Firebase App Check não inicializado');
  }
  const result = await getToken(appCheck, false);
  return result.token;
}
