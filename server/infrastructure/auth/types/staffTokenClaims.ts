/** O que interessa do token de uma conta da equipe, sem tipo do SDK. */
export interface StaffTokenClaims {
  uid: string;
  ownerClaim: boolean;
  secondFactor: boolean;
  authTime: number;
}
