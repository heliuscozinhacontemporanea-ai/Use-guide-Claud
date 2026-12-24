import { signInCodeService } from '../factory';
import type { SignInCodeService } from '../services/signInCodeService';

/** Confere o código e devolve o token da sessão, ou o que deu errado na conferência. */
export function enterWithSignInCodeUseCase(input: {
  email: string;
  code: string;
  deviceToken: string;
}): ReturnType<SignInCodeService['enter']> {
  return signInCodeService.enter(input);
}
