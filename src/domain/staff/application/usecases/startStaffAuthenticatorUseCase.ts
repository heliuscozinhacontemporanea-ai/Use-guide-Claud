import { getStaffSession } from '../../factory';
import type { AuthenticatorSetup } from '../../types/staffSession';

/** EN3: segredo e QR do app autenticador (no emulador, cadastro por SMS). */
export function startStaffAuthenticatorUseCase(): Promise<AuthenticatorSetup> {
  return getStaffSession().startAuthenticator();
}
