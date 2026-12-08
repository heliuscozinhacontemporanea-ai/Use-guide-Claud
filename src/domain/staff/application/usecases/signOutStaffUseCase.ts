import { getStaffSession } from '../../factory';

/** Sai do console neste navegador. */
export function signOutStaffUseCase(): Promise<void> {
  return getStaffSession().signOut();
}
