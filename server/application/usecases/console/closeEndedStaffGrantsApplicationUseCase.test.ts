import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  closeEndedStaffGrantsUseCase: vi.fn(),
  recordAuditEntryUseCase: vi.fn(),
}));

vi.mock('../../../domain/staff', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../domain/staff')>()),
  closeEndedStaffGrantsUseCase: mocks.closeEndedStaffGrantsUseCase,
}));

vi.mock('../../../domain/audit', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../domain/audit')>()),
  recordAuditEntryUseCase: mocks.recordAuditEntryUseCase,
}));

import { closeEndedStaffGrantsApplicationUseCase } from './closeEndedStaffGrantsApplicationUseCase';

describe('closeEndedStaffGrantsApplicationUseCase', () => {
  beforeEach(() => vi.clearAllMocks());

  it('registra na Auditoria, em nome do Use Guide, só o fim por revisão não feita', async () => {
    mocks.closeEndedStaffGrantsUseCase.mockResolvedValue([
      { grant: { id: 'gr-1' }, cause: 'notReviewed' },
      { grant: { id: 'gr-2' }, cause: 'temporaryEnded' },
    ]);
    expect(await closeEndedStaffGrantsApplicationUseCase()).toEqual({ closed: 2, notReviewed: 1 });
    expect(mocks.recordAuditEntryUseCase).toHaveBeenCalledTimes(1);
    expect(mocks.recordAuditEntryUseCase).toHaveBeenCalledWith(
      expect.objectContaining({
        actor: { uid: 'system', isOwner: false, roleIds: [], orgId: 'useguide' },
        action: 'staff.grant.lapse',
        area: 'access',
        target: { type: 'staffGrant', id: 'gr-1' },
        reason: 'notReviewed',
      })
    );
  });
});
