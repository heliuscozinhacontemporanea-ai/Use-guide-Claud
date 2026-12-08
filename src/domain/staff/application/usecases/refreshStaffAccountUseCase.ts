import { getStaffSession } from '../../factory';

/** Relê a conta (CV3 "Já confirmei"): e-mail confirmado, senha e segunda etapa. */
export function refreshStaffAccountUseCase(): Promise<void> {
  return getStaffSession().refresh();
}
