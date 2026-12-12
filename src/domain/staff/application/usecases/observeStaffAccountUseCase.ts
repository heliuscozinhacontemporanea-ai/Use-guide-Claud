import { getStaffSession } from '../../factory';
import type { StaffAccount } from '../../types/staffSession';

/** Acompanha a conta da equipe aberta neste navegador; devolve como parar. */
export function observeStaffAccountUseCase(
  listener: (account: StaffAccount | null) => void
): () => void {
  return getStaffSession().observe(listener);
}
