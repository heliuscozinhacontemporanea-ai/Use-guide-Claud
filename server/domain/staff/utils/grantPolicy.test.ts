import { readyStaffMember } from '../adapters/inMemoryStaffStore';
import type { StaffGroup } from '../types/staffTypes';
import {
  canApproveRole,
  canManageGroup,
  canProposeForGroup,
  conflictingRole,
  grantExpiresAt,
} from './grantPolicy';

const NOW = new Date('2026-12-07T12:00:00.000Z');
const AT = '2026-12-01T12:00:00.000Z';
const LATER = '2027-03-01T00:00:00.000Z';

const group = (roleId: StaffGroup['roleId'], ownerUid: string, validityDays = 180): StaffGroup => ({
  id: `g-${roleId}`,
  name: roleId,
  roleId,
  scope: { queues: [], locales: [], destinations: [] },
  ownerUid,
  orgId: 'useguide',
  validityDays,
  createdBy: 'owner',
  createdAt: AT,
  updatedAt: AT,
});

const lead = readyStaffMember('lead', AT, {
  roles: [{ roleId: 'supportLead', groupId: 'g-lead', expiresAt: LATER }],
});
const admin = readyStaffMember('admin', AT, {
  roles: [{ roleId: 'accessAdmin', groupId: 'g-access', expiresAt: LATER }],
});
const owner = readyStaffMember('owner', AT, { isOwner: true });

describe('grantPolicy', () => {
  it('o dono do grupo concede os papéis do grupo; outro líder, não', () => {
    expect(canManageGroup(lead, group('support1', 'lead'), NOW)).toBe(true);
    expect(canProposeForGroup(lead, group('support1', 'lead'), NOW)).toBe(true);
    expect(canProposeForGroup(lead, group('support1', 'other'), NOW)).toBe(false);
    expect(canProposeForGroup(admin, group('support1', 'other'), NOW)).toBe(true);
  });

  it('papéis de líder vêm do Administrador de acesso; papéis sensíveis, só do Responsável', () => {
    expect(canProposeForGroup(lead, group('supportLead', 'lead'), NOW)).toBe(false);
    expect(canProposeForGroup(admin, group('supportLead', 'admin'), NOW)).toBe(true);
    expect(canProposeForGroup(admin, group('privacy', 'admin'), NOW)).toBe(false);
    expect(canProposeForGroup(owner, group('privacy', 'owner'), NOW)).toBe(true);
  });

  it('quem aprova segue o catálogo; a camada 1 não pede aprovação', () => {
    expect(canApproveRole(admin, 'support1', NOW)).toBe(false);
    expect(canApproveRole(admin, 'support2', NOW)).toBe(true);
    expect(canApproveRole(admin, 'financeAnalyst', NOW)).toBe(false);
    expect(canApproveRole(owner, 'financeAnalyst', NOW)).toBe(true);
    expect(canApproveRole(admin, 'privacy', NOW)).toBe(true);
    expect(canApproveRole(lead, 'support2', NOW)).toBe(false);
  });

  it('separa acesso de dinheiro e não deixa o Auditor somar papéis', () => {
    expect(conflictingRole(admin, 'financeApprover', NOW)).toBe('accessAdmin');
    expect(conflictingRole(lead, 'auditor', NOW)).toBe('supportLead');
    expect(conflictingRole(lead, 'support2', NOW)).toBeNull();
    expect(conflictingRole(readyStaffMember('x', AT), 'support1', NOW, ['auditor'])).toBe(
      'auditor'
    );
    const expired = readyStaffMember('y', AT, {
      roles: [{ roleId: 'accessAdmin', groupId: 'g', expiresAt: '2026-12-01T00:00:00.000Z' }],
    });
    expect(conflictingRole(expired, 'financeApprover', NOW)).toBeNull();
  });

  it('a concessão vence no menor prazo entre o grupo e o papel', () => {
    expect(grantExpiresAt(NOW, group('support2', 'lead', 30))).toBe('2027-01-06T12:00:00.000Z');
    expect(grantExpiresAt(NOW, group('financeAnalyst', 'lead', 180))).toBe(
      '2027-03-07T12:00:00.000Z'
    );
  });
});
