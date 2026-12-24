import { signInCodeService } from '../factory';

/** O código não chegou a sair por e-mail: apaga e não conta no limite de pedidos. */
export function withdrawSignInCodeUseCase(email: string, requestId: string): Promise<void> {
  return signInCodeService.withdraw(email, requestId);
}
