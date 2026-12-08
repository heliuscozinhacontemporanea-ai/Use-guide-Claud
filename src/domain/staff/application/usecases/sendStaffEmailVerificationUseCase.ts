import { getStaffSession } from '../../factory';

/** CV3: link de confirmação do e-mail de trabalho. */
export function sendStaffEmailVerificationUseCase(): Promise<void> {
  return getStaffSession().sendEmailVerification();
}
