import {
  connectFirestoreEmulator,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { EMULATOR_HOST, EMULATOR_PORTS, useEmulators } from './emulators';
import { firebaseApp } from './firebaseApp';

// Nome escrito por extenso: lida por um nome guardado em variável, o Vite põe no bundle todas as
// variáveis VITE_ (ver firebaseApp.ts).
function requiredEnv(name: string, value: string | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed) {
    throw new Error(`[Firebase Firestore] Variável obrigatória ausente: ${name}`);
  }
  return trimmed;
}

const localCache =
  typeof indexedDB !== 'undefined'
    ? persistentLocalCache({ tabManager: persistentMultipleTabManager() })
    : memoryLocalCache();

export const db = initializeFirestore(
  firebaseApp,
  {
    localCache,
  },
  requiredEnv(
    'VITE_FIREBASE_FIRESTORE_DATABASE_ID',
    import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID
  )
);
if (useEmulators) connectFirestoreEmulator(db, EMULATOR_HOST, EMULATOR_PORTS.firestore);
