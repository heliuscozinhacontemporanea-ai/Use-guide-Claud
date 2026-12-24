type SignInErrorCode =
  | 'SIGN_IN_CODE_LIMIT'
  | 'SIGN_IN_CODE_UNAVAILABLE'
  | 'SIGN_IN_EMAIL_REJECTED'
  | 'SIGN_IN_NOT_ALLOWED'
  | 'ACCOUNT_DISABLED';

const DETAILS: Record<SignInErrorCode, { status: number; message: string }> = {
  SIGN_IN_CODE_LIMIT: {
    status: 429,
    message: 'Muitos códigos pedidos para este e-mail. Tente de novo mais tarde.',
  },
  SIGN_IN_CODE_UNAVAILABLE: {
    status: 503,
    message: 'Não foi possível enviar o código agora. Entre com Google ou com senha.',
  },
  SIGN_IN_EMAIL_REJECTED: { status: 422, message: 'Confira o e-mail e tente de novo.' },
  SIGN_IN_NOT_ALLOWED: { status: 403, message: 'Esta conta não entra com código.' },
  ACCOUNT_DISABLED: { status: 403, message: 'Esta conta está desativada.' },
};

export class SignInError extends Error {
  readonly status: number;
  constructor(readonly code: SignInErrorCode) {
    super(DETAILS[code].message);
    this.name = 'SignInError';
    this.status = DETAILS[code].status;
  }
}
