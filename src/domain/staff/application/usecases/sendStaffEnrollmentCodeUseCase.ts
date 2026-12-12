import { getStaffSession } from '../../factory';

/** EN3 no emulador: manda o código por SMS para o celular informado. */
export function sendStaffEnrollmentCodeUseCase(phoneNumber: string): Promise<void> {
  return getStaffSession().sendEnrollmentCode(phoneNumber);
}
