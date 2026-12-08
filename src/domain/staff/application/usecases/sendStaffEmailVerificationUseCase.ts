import type { Locale } from '../../../../shared/i18n/locale';
import { getStaffSession } from '../../factory';

/** CV3: link de confirmação do e-mail de trabalho, no idioma ativo do console. */
export function sendStaffEmailVerificationUseCase(locale: Locale): Promise<void> {
  return getStaffSession().sendEmailVerification(locale);
}
