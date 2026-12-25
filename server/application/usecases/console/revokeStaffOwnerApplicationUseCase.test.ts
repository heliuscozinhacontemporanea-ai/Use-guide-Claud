import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../domain/staff', () => ({
  STAFF_SYSTEM_UID: 'system',
  revokeStaffOwnerUseCase: vi.fn(),
}));
vi.mock('./consoleAudit', () => ({ recordConsoleAudit: vi.fn() }));

import { revokeStaffOwnerUseCase } from '../../../domain/staff';
import { recordConsoleAudit } from './consoleAudit';
import { revokeStaffOwnerApplicationUseCase } from './revokeStaffOwnerApplicationUseCase';

describe('revokeStaffOwnerApplicationUseCase', () => {
  beforeEach(() => vi.clearAllMocks());

  it('grava quem perdeu o papel e o motivo, sem o e-mail', async () => {
    vi.mocked(revokeStaffOwnerUseCase).mockResolvedValue({
      member: { uid: 'u1' },
      groups: 0,
    } as never);
    await revokeStaffOwnerApplicationUseCase({ workEmail: 'a@b.co', reason: 'roleChange' });
    expect(recordConsoleAudit).toHaveBeenCalledWith({
      actor: 'system',
      action: 'staff.owner.revoke',
      target: { type: 'staffMember', id: 'u1' },
      reason: 'roleChange',
    });
  });

  it('recusado (último Responsável): nada vai para a Auditoria', async () => {
    vi.mocked(revokeStaffOwnerUseCase).mockRejectedValue(new Error('LAST_OWNER'));
    await expect(
      revokeStaffOwnerApplicationUseCase({ workEmail: 'a@b.co', reason: 'security' })
    ).rejects.toThrow('LAST_OWNER');
    expect(recordConsoleAudit).not.toHaveBeenCalled();
  });
});
