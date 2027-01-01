import type { SignedInAccount, SignInCodeRecord } from '../types/signInCode';

export interface SignInCodeStorePort {
  /** Lê e grava numa transação: dois erros ao mesmo tempo contam como dois. */
  update<T>(
    id: string,
    change: (current: SignInCodeRecord | null) => { next: SignInCodeRecord; result: T }
  ): Promise<T>;
}

export interface SignInIdentityPort {
  /** Entra na conta do e-mail já provado; quem nunca entrou ganha a conta aqui. */
  enter(email: string): Promise<SignedInAccount>;
}
