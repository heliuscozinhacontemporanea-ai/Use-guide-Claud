import { getStaffSession } from '../../factory';
import type { StaffAccount } from '../../types/staffSession';

/** Relê a conta (CV3 "Já confirmei"): e-mail confirmado, senha e segunda etapa. */
export function refreshStaffAccountUseCase(): Promise<StaffAccount | null> {
  return getStaffSession().refresh();
}
