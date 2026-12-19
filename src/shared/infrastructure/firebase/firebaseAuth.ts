import { type Auth, connectAuthEmulator, GoogleAuthProvider, getAuth } from 'firebase/auth';
import { EMULATOR_HOST, EMULATOR_PORTS, useEmulators } from './emulators';
import { getFirebaseApp } from './firebaseApp';

let auth: Auth | null = null;

/** Auth do app (comprador e parceiro), criado na primeira chamada (AGENTS.md §2.2 item 4). */
export function getFirebaseAuth(): Auth {
  if (auth) return auth;
  const instance = getAuth(getFirebaseApp());
  if (useEmulators) {
    connectAuthEmulator(instance, `http://${EMULATOR_HOST}:${EMULATOR_PORTS.auth}`, {
      disableWarnings: true,
    });
  }
  auth = instance;
  return instance;
}

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
