import type { Locale } from '../../../shared/kernel/locale';
import { userService } from '../factory';

/** Para onde mandar o e-mail da conta; `null` sem conta ativa ou sem e-mail confirmado. */
export function getEmailRecipientUseCase(
  uid: string
): Promise<{ email: string; preferredLocale: Locale | null } | null> {
  return userService.getEmailRecipient(uid);
}
