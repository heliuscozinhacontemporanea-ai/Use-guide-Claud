import type { Locale } from '../../../shared/kernel/locale';
import { emailSender } from '../factory';
import { renderSignInEmail } from '../utils/signInEmail';

/** Envia o código na hora: quem pediu está com a tela aberta, esperando. */
export async function sendSignInCodeEmailUseCase(input: {
  to: string;
  code: string;
  locale: Locale;
  /** ID do pedido do código, para a repetição não entregar dois e-mails. */
  requestId: string;
}): Promise<void> {
  await emailSender.send({
    sender: 'signIn',
    to: input.to,
    ...renderSignInEmail(input.code, input.locale),
    idempotencyKey: `sign_in_${input.requestId}`,
  });
}
