import crypto from 'crypto';
import type { UserRecord } from 'firebase-admin/auth';
import { adminAuth } from '../../../infrastructure/firebase/adminClient';
import { SignInError } from '../errors/signInError';
import type { SignInIdentityPort } from '../ports/signInPorts';
import type { SignedInAccount } from '../types/signInCode';

const codeOf = (error: unknown) => (error as { code?: unknown } | null)?.code;

export class FirebaseSignInIdentity implements SignInIdentityPort {
  async enter(email: string): Promise<SignedInAccount> {
    const found = await this.find(email);
    const { user, created } = found ? { user: found, created: false } : await this.create(email);
    // A equipe entra pelo console, com a segunda etapa (§7.10).
    if (user.customClaims?.admin === true) throw new SignInError('SIGN_IN_NOT_ALLOWED');
    if (user.disabled) throw new SignInError('ACCOUNT_DISABLED');
    const passwordRemoved = user.emailVerified ? false : await this.takeOver(user);
    return { token: await adminAuth.createCustomToken(user.uid), created, passwordRemoved };
  }

  private async find(email: string): Promise<UserRecord | null> {
    return adminAuth.getUserByEmail(email).catch((error: unknown) => {
      if (codeOf(error) === 'auth/user-not-found') return null;
      throw error;
    });
  }

  private async create(email: string): Promise<{ user: UserRecord; created: boolean }> {
    try {
      return { user: await adminAuth.createUser({ email, emailVerified: true }), created: true };
    } catch (error) {
      if (codeOf(error) !== 'auth/email-already-exists') throw error;
      return { user: await adminAuth.getUserByEmail(email), created: false };
    }
  }

  /**
   * O e-mail nunca tinha sido confirmado: quem criou a conta pode não ser o dono dele. Desligar o login
   * por senha apagaria também o e-mail da conta no Firebase Auth; por isso a senha vira uma sorteada,
   * que ninguém conhece.
   */
  private async takeOver(user: UserRecord): Promise<boolean> {
    const hasPassword = user.providerData.some(({ providerId }) => providerId === 'password');
    await adminAuth.updateUser(user.uid, {
      emailVerified: true,
      ...(hasPassword ? { password: crypto.randomBytes(32).toString('base64url') } : {}),
    });
    await adminAuth.revokeRefreshTokens(user.uid);
    return hasPassword;
  }
}
