import { getStaffSession } from '../../factory';
import type { StaffActionLink } from '../../types/staffSession';

/** CA2: confere o link da senha nova antes do formulário e devolve o e-mail da conta. */
export function checkStaffPasswordResetUseCase(link: StaffActionLink): Promise<string> {
  return getStaffSession().checkPasswordReset(link);
}
