import { InMemoryStaffStore, seedStaffScenario } from '../adapters/inMemoryStaffStore';
import type { StaffIdentityPort } from '../ports/staffIdentityPort';
import { STAFF_ONBOARDING_VERSIONS, type StaffActor, type StaffMember } from '../types/staffTypes';
import { staffPermissionsOf } from '../utils/staffAccess';
import { StaffMemberService } from './staffMemberService';

const NOW = new Date('2026-12-07T12:00:00.000Z');
const AT = '2026-12-01T12:00:00.000Z';

function actorOf(store: InMemoryStaffStore, uid: string): StaffActor {
  const member = store.members.get(uid) as StaffMember;
  return { member, permissions: staffPermissionsOf(member, NOW), recentSecondFactor: false };
}

describe('StaffMemberService', () => {
  let store: InMemoryStaffStore;
  let calls: string[];
  let service: StaffMemberService;

  beforeEach(() => {
    store = new InMemoryStaffStore();
    seedStaffScenario(store, AT);
    calls = [];
    const identity: StaffIdentityPort = {
      createAccount: async () => 'x',
      createSignInToken: async () => 'x',
      revokeSessions: async (uid) => {
        calls.push(`revoke:${uid}`);
      },
      deleteAccount: async (uid) => {
        calls.push(`delete:${uid}`);
      },
      ensureOwnerAccount: async () => 'x',
    };
    service = new StaffMemberService(store, identity, () => NOW);
  });

  function newcomer(): StaffActor {
    const member: StaffMember = {
      ...(store.members.get('agent') as StaffMember),
      uid: 'new',
      workEmail: 'new@x.com',
      status: 'onboarding',
      onboarding: {
        confidentiality: null,
        lgpdTraining: null,
        roleTrainings: {},
        declarationsAt: null,
      },
      activatedAt: null,
    };
    store.members.set('new', member);
    store.grants.set('gr-1', {
      id: 'gr-1',
      uid: 'new',
      groupId: 'g-s1',
      roleId: 'support1',
      status: 'active',
      proposedBy: 'lead1',
      proposedAt: AT,
      reason: 'newMember',
      decidedBy: 'lead1',
      decidedAt: AT,
      approvalMode: 'none',
      approvalDeadline: null,
      endsAt: null,
      reviewedAt: null,
      reviewedBy: null,
      replacesGrantId: null,
      endedBy: null,
      endedAt: null,
    });
    return { member, permissions: new Set(), recentSecondFactor: false };
  }

  it('termo, LGPD e declaração na versão vigente ativam a pessoa', async () => {
    const actor = newcomer();
    await service.completeStep(actor, {
      step: 'confidentiality',
      version: STAFF_ONBOARDING_VERSIONS.confidentiality,
    });
    await service.completeStep(actor, {
      step: 'lgpdTraining',
      version: STAFF_ONBOARDING_VERSIONS.lgpdTraining,
    });
    expect(store.members.get('new')?.status).toBe('onboarding');
    const member = await service.declareAccounts(actor, ['app-1', 'app-1', 'app-2']);
    expect(member).toMatchObject({
      status: 'active',
      activatedAt: NOW.toISOString(),
      declaredAccountUids: ['app-1', 'app-2'],
    });
  });

  it('versão antiga do texto é recusada', async () => {
    await expect(
      service.completeStep(newcomer(), { step: 'confidentiality', version: 0 })
    ).rejects.toMatchObject({ code: 'VERSION_OUTDATED' });
  });

  it('treinamento só de papel da pessoa', async () => {
    const actor = newcomer();
    const member = await service.completeStep(actor, {
      step: 'roleTraining',
      roleId: 'support1',
      version: STAFF_ONBOARDING_VERSIONS.roleTraining,
    });
    expect(member.onboarding.roleTrainings.support1?.at).toBe(NOW.toISOString());
    await expect(
      service.completeStep(actor, {
        step: 'roleTraining',
        roleId: 'financeApprover',
        version: STAFF_ONBOARDING_VERSIONS.roleTraining,
      })
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('desligar encerra sessões, tira papéis e dados de contato e apaga a conta', async () => {
    newcomer();
    const member = await service.offboard(actorOf(store, 'admin1'), 'new');
    expect(member).toMatchObject({
      status: 'offboarded',
      workEmail: null,
      displayName: null,
      grants: [],
      offboardedAt: NOW.toISOString(),
    });
    expect(store.grants.get('gr-1')).toMatchObject({ status: 'revoked', endedBy: 'admin1' });
    expect(calls).toEqual(['revoke:new', 'delete:new']);
    await expect(service.offboard(actorOf(store, 'admin1'), 'new')).rejects.toMatchObject({
      code: 'INVALID_STATE',
    });
  });

  it('ninguém desliga a si, o Responsável nem sem a permissão', async () => {
    await expect(service.offboard(actorOf(store, 'admin1'), 'admin1')).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    await expect(service.offboard(actorOf(store, 'admin1'), 'owner')).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    await expect(service.offboard(actorOf(store, 'lead1'), 'agent')).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    expect(calls).toEqual([]);
  });

  it('ver a equipe pede staff.read; a própria ficha, não', async () => {
    await expect(service.get(actorOf(store, 'agent'), 'agent')).resolves.toMatchObject({
      uid: 'agent',
    });
    await expect(service.get(actorOf(store, 'agent'), 'lead1')).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    await expect(service.list(actorOf(store, 'lead1'), { limit: 10 })).resolves.toMatchObject({
      nextCursor: null,
    });
  });
});
