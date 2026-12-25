import { staffTenantAuth } from '../../../infrastructure/firebase/staffTenant';
import { StaffAccountExistsError, type StaffIdentityPort } from '../ports/staffIdentityPort';

function errorCode(error: unknown): string | undefined {
  return typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code: unknown }).code)
    : undefined;
}

function ignoreMissingUser(error: unknown): void {
  if (errorCode(error) !== 'auth/user-not-found') throw error;
}

/** Contas do locatário da equipe no Identity Platform. */
export class FirebaseStaffIdentity implements StaffIdentityPort {
  async createAccount(input: { workEmail: string; displayName: string }): Promise<string> {
    try {
      const user = await staffTenantAuth().createUser({
        email: input.workEmail,
        displayName: input.displayName,
        emailVerified: false,
        disabled: false,
      });
      return user.uid;
    } catch (error) {
      if (errorCode(error) === 'auth/email-already-exists') throw new StaffAccountExistsError();
      throw error;
    }
  }

  createSignInToken(uid: string): Promise<string> {
    return staffTenantAuth().createCustomToken(uid);
  }

  async revokeSessions(uid: string): Promise<void> {
    await staffTenantAuth().revokeRefreshTokens(uid).catch(ignoreMissingUser);
  }

  async deleteAccount(uid: string): Promise<void> {
    await staffTenantAuth().deleteUser(uid).catch(ignoreMissingUser);
  }

  async ensureOwnerAccount(input: { workEmail: string; displayName: string }): Promise<string> {
    const auth = staffTenantAuth();
    const user = await auth.getUserByEmail(input.workEmail).catch((error: unknown) => {
      if (errorCode(error) !== 'auth/user-not-found') throw error;
      return auth.createUser({
        email: input.workEmail,
        displayName: input.displayName,
        emailVerified: false,
        disabled: false,
      });
    });
    await auth.setCustomUserClaims(user.uid, { ...(user.customClaims ?? {}), admin: true });
    return user.uid;
  }

  async removeOwnerClaim(uid: string): Promise<void> {
    const auth = staffTenantAuth();
    const user = await auth.getUser(uid).catch((error: unknown) => {
      ignoreMissingUser(error);
      return null;
    });
    if (!user) return;
    const { admin: _owner, ...claims } = user.customClaims ?? {};
    await auth.setCustomUserClaims(uid, claims);
  }
}
