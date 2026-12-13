import { readyStaffMember } from '../adapters/inMemoryStaffStore';
import { BASE_STAFF_PERMISSIONS, STAFF_PERMISSIONS } from '../types/staffPermissions';
import { STAFF_ONBOARDING_VERSIONS } from '../types/staffTypes';
import {
  auditAreasOf,
  effectiveGrants,
  isFirstAccessComplete,
  memberHoldsRole,
  onboardingStatusOf,
  staffPermissionsOf,
} from './staffAccess';

const NOW = new Date('2026-12-07T12:00:00.000Z');
const AT = '2026-12-01T12:00:00.000Z';

describe('staffAccess', () => {
  it('soma as permissões dos papéis efetivos às de toda pessoa ativa', () => {
    const member = readyStaffMember('lead', AT, {
      roles: [{ roleId: 'supportLead', groupId: 'g1' }],
    });
    const permissions = staffPermissionsOf(member, NOW);
    for (const base of BASE_STAFF_PERMISSIONS) expect(permissions.has(base)).toBe(true);
    expect(permissions.has('case.approve')).toBe(true);
    expect(permissions.has('group.manage')).toBe(true);
    expect(permissions.has('staff.offboard')).toBe(false);
    expect(auditAreasOf(member, NOW)).toEqual(['support']);
  });

  it('acesso temporário que terminou ou sem o treinamento do papel não vale', () => {
    const expired = readyStaffMember('a', AT, {
      roles: [{ roleId: 'support1', groupId: 'g1', endsAt: '2026-12-07T11:59:59.000Z' }],
    });
    expect(effectiveGrants(expired, NOW)).toEqual([]);
    expect(staffPermissionsOf(expired, NOW).has('case.read')).toBe(false);

    const untrained = readyStaffMember('b', AT, {
      roles: [{ roleId: 'support1', groupId: 'g1' }],
    });
    untrained.onboarding.roleTrainings = {};
    expect(effectiveGrants(untrained, NOW)).toEqual([]);
  });

  it('concessão sem "Manter" na revisão termina às 23h59 (Brasília) do dia 14', () => {
    const member = readyStaffMember('h', AT, { roles: [{ roleId: 'support1', groupId: 'g1' }] });
    expect(effectiveGrants(member, new Date('2027-03-15T02:59:59.999Z'))).toHaveLength(1);
    expect(effectiveGrants(member, new Date('2027-03-15T03:00:00.000Z'))).toEqual([]);

    const kept = readyStaffMember('i', AT, { roles: [{ roleId: 'support1', groupId: 'g1' }] });
    kept.grants = kept.grants.map((grant) => ({
      ...grant,
      reviewedAt: '2027-03-05T15:00:00.000Z',
    }));
    expect(effectiveGrants(kept, new Date('2027-03-15T03:00:00.000Z'))).toHaveLength(1);
  });

  it('sem o primeiro acesso em dia, nenhuma permissão', () => {
    const onboarding = { ...readyStaffMember('c', AT), status: 'onboarding' as const };
    expect(staffPermissionsOf(onboarding, NOW).size).toBe(0);

    const oldLgpd = readyStaffMember('d', '2025-12-01T00:00:00.000Z');
    expect(isFirstAccessComplete(oldLgpd, NOW)).toBe(false);
    expect(staffPermissionsOf(oldLgpd, NOW).size).toBe(0);

    const oldTerm = readyStaffMember('e', AT);
    oldTerm.onboarding.confidentiality = { at: AT, version: 0 };
    expect(isFirstAccessComplete(oldTerm, NOW)).toBe(false);

    const undeclared = readyStaffMember('f', AT);
    undeclared.onboarding.declarationsAt = null;
    expect(isFirstAccessComplete(undeclared, NOW)).toBe(false);
  });

  it('diz o que está em dia no primeiro acesso, com a validade de 12 meses do treinamento', () => {
    const member = readyStaffMember('g', AT, {
      roles: [
        { roleId: 'support1', groupId: 'g1' },
        { roleId: 'moderation', groupId: 'g2' },
      ],
    });
    member.onboarding.roleTrainings.moderation = {
      at: '2025-12-01T00:00:00.000Z',
      version: STAFF_ONBOARDING_VERSIONS.roleTraining,
    };
    member.onboarding.declarationsAt = null;
    expect(onboardingStatusOf(member, NOW)).toEqual({
      confidentiality: true,
      lgpdTraining: true,
      declarations: false,
      roleTrainings: { support1: true, moderation: false },
    });
  });

  it('o Responsável tem todas as permissões e conta como dono de todos os papéis', () => {
    const owner = readyStaffMember('owner', AT, { isOwner: true });
    expect(staffPermissionsOf(owner, NOW).size).toBe(STAFF_PERMISSIONS.length);
    expect(memberHoldsRole(owner, 'accessAdmin', NOW)).toBe(true);
    expect(memberHoldsRole(readyStaffMember('x', AT), 'accessAdmin', NOW)).toBe(false);
  });
});
