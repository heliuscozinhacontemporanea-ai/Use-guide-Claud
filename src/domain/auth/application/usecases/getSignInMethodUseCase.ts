import type { SignInMethod } from '../../types/auth';
import type { AuthPort } from '../../types/authPort';

export function createGetSignInMethodUseCase(authPort: AuthPort) {
  return (): SignInMethod => authPort.signInMethod();
}
