import { staffTenantAuth, staffTenantId } from '../../firebase/staffTenant';
import type { StaffTokenVerifier } from '../ports/staffTokenVerifier';
import type { StaffTokenClaims } from '../types/staffTokenClaims';

/**
 * Token do console da equipe: só do locatário da equipe e sempre com `checkRevoked`, para o
 * desligamento valer na hora (EQ3b).
 */
export class FirebaseStaffTokenVerifier implements StaffTokenVerifier {
  async verify(token: string): Promise<StaffTokenClaims> {
    const decoded = await staffTenantAuth().verifyIdToken(token, true);
    if (decoded.firebase?.tenant !== staffTenantId()) {
      throw new Error('Token de outro locatário.');
    }
    return {
      uid: decoded.uid,
      ownerClaim: decoded.admin === true,
      secondFactor: typeof decoded.firebase.sign_in_second_factor === 'string',
      authTime: decoded.auth_time,
    };
  }
}
