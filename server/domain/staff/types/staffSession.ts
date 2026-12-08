/** O que o `requireStaff` lê do token do locatário da equipe, sem tipo do SDK. */
export interface StaffSessionClaims {
  uid: string;
  /** Claim `admin`, dada só por script (regra 1). */
  ownerClaim: boolean;
  /** Entrou com a segunda etapa (TOTP em produção; SMS no emulador). */
  secondFactor: boolean;
  /** Segundos desde 1970, como no token. */
  authTime: number;
}

/** Até que fase do acesso a rota aceita a pessoa. */
export type StaffStage =
  /** Só a conta: ver em que passo do primeiro acesso está (EN3). */
  | 'session'
  /** Com a segunda etapa, ainda no primeiro acesso (EN4). */
  | 'firstAccess'
  /** Pronta: segunda etapa e primeiro acesso em dia. */
  | 'ready';
