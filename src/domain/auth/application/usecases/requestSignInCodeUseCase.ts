import type { SignInCodePort } from '../../ports/signInCodePort';
import type { SignInCodeRequest } from '../../types/auth';

export function createRequestSignInCodeUseCase(codes: SignInCodePort) {
  return (email: string, locale: string): Promise<SignInCodeRequest> =>
    codes.request(email.toLowerCase().trim(), locale);
}
