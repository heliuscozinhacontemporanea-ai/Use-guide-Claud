import { type FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { type AppCheck, initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';

// Cada variável é lida pelo nome escrito por extenso. Lida por um nome guardado em variável, o Vite
// põe no bundle o objeto com todas as variáveis VITE_, inclusive as que este código não usa.
function requiredEnv(name: string, value: string | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed) {
    throw new Error(`[Firebase Client] Variável obrigatória ausente: ${name}`);
  }
  return trimmed;
}

function firebaseConfig() {
  const isUseGuideHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'useguide.com.br' ||
      window.location.hostname.endsWith('.useguide.com.br'));
  const configuredAuthDomain = requiredEnv(
    'VITE_FIREBASE_AUTH_DOMAIN',
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN
  );

  return {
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
}

function startAppCheck(app: FirebaseApp): AppCheck | null {
  const siteKey = import.meta.env.VITE_FIREBASE_RECAPTCHA_SITE_KEY?.trim();
  if (!siteKey) return null;
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    (
      globalThis as typeof globalThis & {
        FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean;
      }
    ).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
  return initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(siteKey),
    isTokenAutoRefreshEnabled: true,
  });
}

let firebaseApp: FirebaseApp | null = null;
let appCheck: AppCheck | null = null;

/**
 * App Firebase do navegador, criado na primeira chamada (AGENTS.md §2.2 item 4): faltando uma
 * variável, falha a chamada, não a importação. O App Check nasce junto, antes de qualquer leitura do
 * Firestore ou chamada de login, que o exigem em produção.
 */
export function getFirebaseApp(): FirebaseApp {
  if (firebaseApp) return firebaseApp;
  // No desenvolvimento, o HMR reavalia este módulo com o app já criado.
  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig());
  appCheck = startAppCheck(app);
  firebaseApp = app;
  return app;
}

/** App Check do app Firebase do navegador; `null` quando o build não traz a chave do reCAPTCHA. */
export function getFirebaseAppCheck(): AppCheck | null {
  getFirebaseApp();
  return appCheck;
}
