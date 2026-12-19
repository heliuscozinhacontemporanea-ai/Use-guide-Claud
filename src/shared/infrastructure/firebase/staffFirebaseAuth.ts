import { initializeApp } from 'firebase/app';
import {
  type Auth,
  browserLocalPersistence,
  browserSessionPersistence,
  connectAuthEmulator,
  indexedDBLocalPersistence,
  initializeAuth,
} from 'firebase/auth';
import { EMULATOR_HOST, EMULATOR_PORTS, useEmulators } from './emulators';
import { getFirebaseApp } from './firebaseApp';

/** Build do console sem o locatário da equipe: o console não abre (fase 0c configura o site). */
export class StaffTenantMissingError extends Error {
  constructor() {
    super('[Console] VITE_STAFF_AUTH_TENANT_ID não configurado.');
    this.name = 'StaffTenantMissingError';
  }
}

let staffAuth: Auth | null = null;

/** O build traz o locatário da equipe; sem ele o console mostra "Console indisponível". */
export function isStaffAuthConfigured(): boolean {
  return Boolean(import.meta.env.VITE_STAFF_AUTH_TENANT_ID?.trim());
}

/**
 * Auth do locatário da equipe (D44, regra 7), num app Firebase separado (`staff`): a sessão da equipe
 * nunca se mistura com a conta de comprador ou de parceiro aberta no mesmo navegador. Criado na primeira
 * chamada (AGENTS.md §2.2.4).
 *
 * As mesmas formas de guardar a sessão do `getAuth`, mas sem login por janela ou redirecionamento, que a
 * equipe não usa: no celular e no Safari, o `getAuth` já abriria o iframe de login (apis.google.com e
 * `/__/auth/iframe`), e a CSP do console não precisa liberar essas origens.
 */
export function getStaffAuth(): Auth {
  if (staffAuth) return staffAuth;
  const tenantId = import.meta.env.VITE_STAFF_AUTH_TENANT_ID?.trim();
  if (!tenantId) throw new StaffTenantMissingError();
  const auth = initializeAuth(initializeApp(getFirebaseApp().options, 'staff'), {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence],
  });
  auth.tenantId = tenantId;
  if (useEmulators) {
    connectAuthEmulator(auth, `http://${EMULATOR_HOST}:${EMULATOR_PORTS.auth}`, {
      disableWarnings: true,
    });
    // O emulador aceita a segunda etapa por SMS sem reCAPTCHA; em produção é o app autenticador (TOTP).
    auth.settings.appVerificationDisabledForTesting = true;
  }
  staffAuth = auth;
  return auth;
}
