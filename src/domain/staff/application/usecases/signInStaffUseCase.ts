import { getStaffSession } from '../../factory';
import type { StaffSignInResult } from '../../types/staffSession';

/** EN1: e-mail e senha; com a segunda etapa cadastrada, pede o código (EN2). */
export function signInStaffUseCase(email: string, password: string): Promise<StaffSignInResult> {
  return getStaffSession().signIn(email, password);
}
