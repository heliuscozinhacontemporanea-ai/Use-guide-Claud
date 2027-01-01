import type { SignInCodePort } from '../../ports/signInCodePort';
import type { SignInCodeRequest, SignInCodeResult, UserSession } from '../../types/auth';
import type { AuthPort } from '../../types/authPort';

/** Confere o código e, se valer, abre a sessão. */
export function createEnterWithSignInCodeUseCase(codes: SignInCodePort, authPort: AuthPort) {
  return async (
    request: SignInCodeRequest,
    code: string
  ): Promise<{ result: SignInCodeResult; session: UserSession | null }> => {
    const answer = await codes.confirm(request, code);
    if (answer.status !== 'ok') return { result: answer, session: null };
    const session = await authPort.loginWithToken(answer.token);
    return { result: { status: 'ok', passwordRemoved: answer.passwordRemoved }, session };
  };
}
