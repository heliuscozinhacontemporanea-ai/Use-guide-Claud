import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StaffTenantNotConfiguredError } from '../../firebase/staffTenant';
import { FirebaseStaffTokenVerifier } from './firebaseStaffTokenVerifier';

const m = vi.hoisted(() => ({ verifyIdToken: vi.fn(), authForTenant: vi.fn() }));

vi.mock('../../firebase/adminClient', () => ({
  adminAuth: { tenantManager: () => ({ authForTenant: m.authForTenant }) },
}));

describe('FirebaseStaffTokenVerifier', () => {
  const previous = process.env.STAFF_AUTH_TENANT_ID;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.STAFF_AUTH_TENANT_ID = 'equipe-teste';
    m.authForTenant.mockReturnValue({ verifyIdToken: m.verifyIdToken });
  });

  afterEach(() => {
    if (previous === undefined) delete process.env.STAFF_AUTH_TENANT_ID;
    else process.env.STAFF_AUTH_TENANT_ID = previous;
  });

  it('confere no locatário da equipe, sempre com checkRevoked, e lê a segunda etapa', async () => {
    m.verifyIdToken.mockResolvedValueOnce({
      uid: 'staff-1',
      admin: true,
      auth_time: 1_800_000_000,
      firebase: { tenant: 'equipe-teste', sign_in_second_factor: 'totp' },
    });

    const claims = await new FirebaseStaffTokenVerifier().verify('t');

    expect(m.authForTenant).toHaveBeenCalledWith('equipe-teste');
    expect(m.verifyIdToken).toHaveBeenCalledWith('t', true);
    expect(claims).toEqual({
      uid: 'staff-1',
      ownerClaim: true,
      secondFactor: true,
      authTime: 1_800_000_000,
    });
  });

  it('sem segunda etapa e sem claim admin', async () => {
    m.verifyIdToken.mockResolvedValueOnce({
      uid: 'staff-2',
      admin: 'true',
      auth_time: 1_800_000_000,
      firebase: { tenant: 'equipe-teste' },
    });

    const claims = await new FirebaseStaffTokenVerifier().verify('t');

    expect(claims.secondFactor).toBe(false);
    expect(claims.ownerClaim).toBe(false);
  });

  it('recusa token de outro locatário ou do app', async () => {
    m.verifyIdToken.mockResolvedValueOnce({
      uid: 'u',
      auth_time: 1,
      firebase: { tenant: 'outro' },
    });
    await expect(new FirebaseStaffTokenVerifier().verify('t')).rejects.toThrow();
    m.verifyIdToken.mockResolvedValueOnce({ uid: 'u', auth_time: 1, firebase: {} });
    await expect(new FirebaseStaffTokenVerifier().verify('t')).rejects.toThrow();
  });

  it('sem STAFF_AUTH_TENANT_ID: erro próprio, para a rota responder 503', async () => {
    delete process.env.STAFF_AUTH_TENANT_ID;
    await expect(new FirebaseStaffTokenVerifier().verify('t')).rejects.toBeInstanceOf(
      StaffTenantNotConfiguredError
    );
    expect(m.verifyIdToken).not.toHaveBeenCalled();
  });
});
