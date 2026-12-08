import { initializeApp } from 'firebase/app';
import { type Auth, connectAuthEmulator, getAuth } from 'firebase/auth';
import { EMULATOR_HOST, EMULATOR_PORTS, useEmulators } from './emulators';
import { firebaseApp } from './firebaseApp';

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
 */
export function getStaffAuth(): Auth {
  if (staffAuth) return staffAuth;
  const tenantId = import.meta.env.VITE_STAFF_AUTH_TENANT_ID?.trim();
  if (!tenantId) throw new StaffTenantMissingError();
  const auth = getAuth(initializeApp(firebaseApp.options, 'staff'));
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
