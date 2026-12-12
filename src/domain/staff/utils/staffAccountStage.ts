import type { StaffAccount } from '../types/staffSession';

/**
 * Onde a conta aberta está: entrou com a segunda etapa (`signedIn`); ainda sem a segunda etapa
 * cadastrada (`firstAccess`, CV2 a EN3); ou cadastrou agora e o token ainda não a tem (`reenter`):
 * entra de novo com a senha e o código.
 */
export type StaffAccountStage = 'signedIn' | 'firstAccess' | 'reenter';

export function staffAccountStage(account: StaffAccount): StaffAccountStage {
  if (account.signedInWithSecondFactor) return 'signedIn';
  return account.secondFactorEnrolled ? 'reenter' : 'firstAccess';
}

/** Passo do primeiro acesso: 1 senha (CV2), 2 e-mail (CV3), 3 app autenticador (EN3). */
export function firstAccessStep(account: StaffAccount): 1 | 2 | 3 {
  if (!account.hasPassword) return 1;
  return account.emailVerified ? 3 : 2;
}
