import type { StaffTokenClaims } from '../types/staffTokenClaims';

/** Confere o token do locatário da equipe, sempre com a checagem de sessão revogada. */
export interface StaffTokenVerifier {
  verify(token: string): Promise<StaffTokenClaims>;
}
