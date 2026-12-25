import { emailSender } from '../factory';

/** Se este ambiente envia e-mail; sem isso, a entrada com código não é oferecida. */
export function isEmailConfiguredUseCase(): boolean {
  return emailSender.isConfigured();
}
