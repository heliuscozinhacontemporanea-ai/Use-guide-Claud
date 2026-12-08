import { getStaffSession } from '../../factory';

/** EN2: o código do app autenticador (ou do SMS, no emulador) termina a entrada. */
export function confirmStaffSecondFactorUseCase(code: string): Promise<void> {
  return getStaffSession().confirmSecondFactor(code);
}
