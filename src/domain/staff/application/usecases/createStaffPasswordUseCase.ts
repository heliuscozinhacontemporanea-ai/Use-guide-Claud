import { getStaffSession } from '../../factory';

/** CV2: a senha da conta da equipe (mínimo de 12 caracteres, conferido também no servidor). */
export function createStaffPasswordUseCase(password: string): Promise<void> {
  return getStaffSession().createPassword(password);
}
