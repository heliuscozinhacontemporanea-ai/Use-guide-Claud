import type { Locale } from '../../../../shared/i18n/locale';
import { getStaffSession } from '../../factory';

/** EN1b: link para criar a senha nova; a resposta é a mesma para e-mail que não é da equipe. */
export function sendStaffPasswordResetUseCase(email: string, locale: Locale): Promise<void> {
  return getStaffSession().sendPasswordReset(email, locale);
}
