/** Contas do locatário da equipe no Identity Platform (regra 7). */
export interface StaffIdentityPort {
  /** Cria a conta sem senha; a pessoa define a senha no primeiro acesso. Erro se o e-mail já existe. */
  createAccount(input: { workEmail: string; displayName: string }): Promise<string>;
  /** Token de uso único para a pessoa entrar pela primeira vez, vindo do convite. */
  createSignInToken(uid: string): Promise<string>;
  /** Sai de todos os aparelhos (`revokeRefreshTokens`). */
  revokeSessions(uid: string): Promise<void>;
  deleteAccount(uid: string): Promise<void>;
  /**
   * Conta do Responsável (regra 1 da D44): acha pelo e-mail ou cria sem senha, e dá a claim `admin`.
   * Só o script operacional chama; nunca uma rota da API.
   */
  ensureOwnerAccount(input: { workEmail: string; displayName: string }): Promise<string>;
  /** Tira a claim `admin`; as outras claims e a conta ficam. Só o script operacional chama. */
  removeOwnerClaim(uid: string): Promise<void>;
}

export class StaffAccountExistsError extends Error {
  constructor() {
    super('Já existe uma conta da equipe com este e-mail.');
    this.name = 'StaffAccountExistsError';
  }
}
