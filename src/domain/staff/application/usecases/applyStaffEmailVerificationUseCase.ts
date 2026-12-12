import { getStaffSession } from '../../factory';
import type { StaffActionLink } from '../../types/staffSession';

/** CA1: confirma o e-mail pelo link; a conta aberta neste navegador passa ao app autenticador. */
export function applyStaffEmailVerificationUseCase(link: StaffActionLink): Promise<void> {
  return getStaffSession().applyEmailVerification(link);
}
