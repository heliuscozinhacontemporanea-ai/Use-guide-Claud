import { type FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';

// Cada variável é lida pelo nome escrito por extenso. Lida por um nome guardado em variável, o Vite
// põe no bundle o objeto com todas as variáveis VITE_, inclusive as que este código não usa.
function requiredEnv(name: string, value: string | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed) {
    throw new Error(`[Firebase Client] Variável obrigatória ausente: ${name}`);
  }
  return trimmed;
}

const configuredAuthDomain = requiredEnv(
  'VITE_FIREBASE_AUTH_DOMAIN',
  import.meta.env.VITE_FIREBASE_AUTH_DOMAIN
);

const isUseGuideHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'useguide.com.br' ||
    window.location.hostname.endsWith('.useguide.com.br'));

const firebaseConfig = {
  apiKey: requiredEnv('VITE_FIREBASE_API_KEY', import.meta.env.VITE_FIREBASE_API_KEY),
  authDomain: isUseGuideHost ? 'useguide.com.br' : configuredAuthDomain,
  projectId: requiredEnv('VITE_FIREBASE_PROJECT_ID', import.meta.env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: requiredEnv(
    'VITE_FIREBASE_STORAGE_BUCKET',
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET
  ),
  messagingSenderId: requiredEnv(
    'VITE_FIREBASE_MESSAGING_SENDER_ID',
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID
  ),
  appId: requiredEnv('VITE_FIREBASE_APP_ID', import.meta.env.VITE_FIREBASE_APP_ID),
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID?.trim() || undefined,
};

export const firebaseApp: FirebaseApp =
  getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
