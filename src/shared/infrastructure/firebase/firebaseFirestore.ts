import {
  connectFirestoreEmulator,
  type Firestore,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { EMULATOR_HOST, EMULATOR_PORTS, useEmulators } from './emulators';
import { getFirebaseApp } from './firebaseApp';

// Nome escrito por extenso: lida por um nome guardado em variável, o Vite põe no bundle todas as
// variáveis VITE_ (ver firebaseApp.ts).
function requiredEnv(name: string, value: string | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed) {
    throw new Error(`[Firebase Firestore] Variável obrigatória ausente: ${name}`);
  }
  return trimmed;
}

let firestore: Firestore | null = null;

/** Firestore do navegador (só leitura, §6.2), criado na primeira chamada (AGENTS.md §2.2 item 4). */
export function getFirestoreDb(): Firestore {
  if (firestore) return firestore;
  const localCache =
    typeof indexedDB !== 'undefined'
      ? persistentLocalCache({ tabManager: persistentMultipleTabManager() })
      : memoryLocalCache();
  const instance = initializeFirestore(
    getFirebaseApp(),
    { localCache },
    requiredEnv(
      'VITE_FIREBASE_FIRESTORE_DATABASE_ID',
      import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID
    )
  );
  if (useEmulators) connectFirestoreEmulator(instance, EMULATOR_HOST, EMULATOR_PORTS.firestore);
  firestore = instance;
  return instance;
}
