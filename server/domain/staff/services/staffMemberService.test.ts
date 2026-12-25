import { InMemoryStaffStore, seedStaffScenario } from '../adapters/inMemoryStaffStore';
import type { StaffIdentityPort } from '../ports/staffIdentityPort';
import { STAFF_ONBOARDING_VERSIONS, type StaffActor, type StaffMember } from '../types/staffTypes';
import { staffPermissionsOf } from '../utils/staffAccess';
import { StaffMemberService } from './staffMemberService';

const NOW = new Date('2026-12-07T12:00:00.000Z');
const AT = '2026-12-01T12:00:00.000Z';

function actorOf(store: InMemoryStaffStore, uid: string): StaffActor {
  const member = store.members.get(uid) as StaffMember;
  return {
    member,
    permissions: staffPermissionsOf(member, NOW),
    recentSecondFactor: false,
    roleIds: [],
    secondFactorForMoney: false,
  };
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
      removeOwnerClaim: async () => undefined,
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
    return {
      member,
      permissions: new Set(),
      recentSecondFactor: false,
      roleIds: [],
      secondFactorForMoney: false,
    };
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
    const { member, handedOver } = await service.offboard(actorOf(store, 'admin1'), 'new');
    expect(handedOver).toEqual([]);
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

  it('desligar quem cuida de grupos passa cada grupo para quem foi escolhido, na mesma transação', async () => {
    const choices = { 'g-s1': 'admin1', 'g-s2': 'owner', 'g-fin': 'admin1' };
    const { member, handedOver } = await service.offboard(
      actorOf(store, 'admin1'),
      'lead1',
      choices
    );
    expect(member.status).toBe('offboarded');
    expect(handedOver).toEqual([
      { groupId: 'g-s1', ownerUid: 'admin1' },
      { groupId: 'g-s2', ownerUid: 'owner' },
      { groupId: 'g-fin', ownerUid: 'admin1' },
    ]);
    expect(store.groups.get('g-s2')).toMatchObject({
      ownerUid: 'owner',
      updatedAt: NOW.toISOString(),
    });
    expect(calls).toEqual(['revoke:lead1', 'delete:lead1']);
  });

  it('sem escolher o dono de cada grupo, não desliga nem encerra as sessões', async () => {
    const admin = actorOf(store, 'admin1');
    await expect(service.offboard(admin, 'lead1')).rejects.toMatchObject({
      code: 'OWNED_GROUPS_CHANGED',
    });
    await expect(
      service.offboard(admin, 'lead1', { 'g-s1': 'admin1', 'g-s2': 'admin1' })
    ).rejects.toMatchObject({ code: 'OWNED_GROUPS_CHANGED' });
    await expect(
      service.offboard(admin, 'lead1', {
        'g-s1': 'admin1',
        'g-s2': 'admin1',
        'g-fin': 'admin1',
        'g-aud': 'admin1',
      })
    ).rejects.toMatchObject({ code: 'OWNED_GROUPS_CHANGED' });
    expect(calls).toEqual([]);
    expect(store.members.get('lead1')?.status).toBe('active');
    expect(store.groups.get('g-s1')?.ownerUid).toBe('lead1');
  });

  it('o novo dono precisa poder cuidar de grupo e não pode ser quem sai', async () => {
    const admin = actorOf(store, 'admin1');
    for (const owner of ['agent', 'lead1', 'ninguem']) {
      await expect(
        service.offboard(admin, 'lead1', { 'g-s1': owner, 'g-s2': 'admin1', 'g-fin': 'admin1' })
      ).rejects.toMatchObject({ code: 'GROUP_OWNER_INVALID' });
    }
    expect(calls).toEqual([]);
    expect(store.groups.get('g-s2')?.ownerUid).toBe('lead1');
  });

  it('grupo novo da pessoa no meio da escolha desfaz tudo na transação', async () => {
    const original = store.offboardMember.bind(store);
    store.offboardMember = async (...args) => {
      const group = store.groups.get('g-s1');
      if (group) store.groups.set('g-new', { ...group, id: 'g-new', name: 'Novo' });
      return original(...args);
    };
    await expect(
      service.offboard(actorOf(store, 'admin1'), 'lead1', {
        'g-s1': 'admin1',
        'g-s2': 'admin1',
        'g-fin': 'admin1',
      })
    ).rejects.toMatchObject({ code: 'OWNED_GROUPS_CHANGED' });
    expect(store.members.get('lead1')?.status).toBe('active');
    expect(store.groups.get('g-s1')?.ownerUid).toBe('lead1');
    expect(calls).toEqual(['revoke:lead1']);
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
