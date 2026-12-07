import { adminAuth } from '../../firebase/adminClient';
import { AuthTokenVerifier, AuthTokenVerifierOptions } from '../ports/authTokenVerifier';
import { AuthenticatedUser } from '../types/authenticatedUser';

export class FirebaseAuthTokenVerifier implements AuthTokenVerifier {
  async verifyToken(token: string, options?: AuthTokenVerifierOptions): Promise<AuthenticatedUser> {
    const checkRevoked = options?.checkRevoked ?? false;
    const decodedToken = await adminAuth.verifyIdToken(token, checkRevoked);
    // A conta da equipe vive num locatário próprio e nunca usa a API do app (AGENTS.md §7.10, contas da
    // equipe). O `verifyIdToken` do projeto não recusa token de locatário sozinho.
    if (decodedToken.firebase?.tenant) {
      throw new Error('Token de locatário não é aceito pela API do app.');
    }

    return {
      uid: decodedToken.uid,
      ...(decodedToken.email && { email: decodedToken.email }),
      emailVerified: decodedToken.email_verified ?? false,
      admin: decodedToken.admin === true,
      authTime: decodedToken.auth_time,
    };
  }
}

export const defaultAuthTokenVerifier = new FirebaseAuthTokenVerifier();
