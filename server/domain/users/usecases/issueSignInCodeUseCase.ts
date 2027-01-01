import { signInCodeService } from '../factory';
import type { IssuedSignInCode } from '../types/signInCode';

/** Novo código para o e-mail; o anterior deixa de valer. Quem chama envia o código. */
export function issueSignInCodeUseCase(email: string): Promise<IssuedSignInCode> {
  return signInCodeService.issue(email);
}
