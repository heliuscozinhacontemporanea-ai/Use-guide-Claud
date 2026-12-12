import { getStaffSession } from '../../factory';
import type { StaffActionLink } from '../../types/staffSession';

/**
 * CA2b: grava a senha nova. As outras sessões da conta terminam no Firebase; a deste navegador também
 * sai, para a pessoa entrar com a senha nova (EN1).
 */
export async function confirmStaffPasswordResetUseCase(
  link: StaffActionLink,
  password: string
): Promise<void> {
  const session = getStaffSession();
  await session.confirmPasswordReset(link, password);
  await session.signOut();
}
