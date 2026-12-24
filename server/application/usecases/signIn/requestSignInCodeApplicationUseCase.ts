import {
  EmailRejectedError,
  isEmailConfiguredUseCase,
  sendSignInCodeEmailUseCase,
} from '../../../domain/notifications';
import {
  issueSignInCodeUseCase,
  SignInError,
  withdrawSignInCodeUseCase,
} from '../../../domain/users';
import type { Locale } from '../../../shared/kernel/locale';

export interface SignInCodeRequested {
  /** Prende o código ao aparelho que pediu; o app o devolve ao confirmar. */
  deviceToken: string;
  expiresAt: string;
}

/** Envia o código de entrada (D56). A resposta não diz se já existe conta com o e-mail. */
export async function requestSignInCodeApplicationUseCase(input: {
  email: string;
  locale: Locale;
}): Promise<SignInCodeRequested> {
  if (!isEmailConfiguredUseCase()) throw new SignInError('SIGN_IN_CODE_UNAVAILABLE');
  const { requestId, code, deviceToken, expiresAt } = await issueSignInCodeUseCase(input.email);
  try {
    await sendSignInCodeEmailUseCase({ to: input.email, code, locale: input.locale, requestId });
  } catch (error) {
    await withdrawSignInCodeUseCase(input.email, requestId);
    throw new SignInError(
      error instanceof EmailRejectedError ? 'SIGN_IN_EMAIL_REJECTED' : 'SIGN_IN_CODE_UNAVAILABLE'
    );
  }
  return { deviceToken, expiresAt };
}
