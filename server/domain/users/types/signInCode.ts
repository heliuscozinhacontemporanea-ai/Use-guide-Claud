/** Código pedido e ainda não usado. Só há HMAC: nem o código nem o aparelho ficam em texto (§7.7). */
export interface PendingSignInCode {
  requestId: string;
  codeMac: string;
  deviceMac: string;
  expiresAt: number;
  errors: number;
}

/** Um documento por e-mail, com o HMAC dele no lugar do endereço. */
export interface SignInCodeRecord {
  /** Quando cada código foi pedido nas últimas 24 h. */
  requests: number[];
  pending: PendingSignInCode | null;
}

export interface IssuedSignInCode {
  requestId: string;
  code: string;
  /** Fica só no aparelho que pediu; sem ele, o código não vale. */
  deviceToken: string;
  expiresAt: string;
}

export type SignInCodeCheck =
  | { status: 'ok' }
  | { status: 'wrong'; attemptsLeft: number }
  | { status: 'expired' }
  | { status: 'exhausted' };

export interface SignedInAccount {
  /** Troca pela sessão no Firebase Auth do navegador. */
  token: string;
  created: boolean;
  /** A senha de um e-mail nunca confirmado pode ser de outra pessoa: deixou de valer. */
  passwordRemoved: boolean;
}
