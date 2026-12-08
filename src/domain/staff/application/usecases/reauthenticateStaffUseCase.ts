import { getStaffSession } from '../../factory';
import type { StaffSignInResult } from '../../types/staffSession';

/** Confirma a senha de novo antes de aprovar sozinho (§7.11); o código vem em seguida. */
export function reauthenticateStaffUseCase(password: string): Promise<StaffSignInResult> {
  return getStaffSession().reauthenticate(password);
}
