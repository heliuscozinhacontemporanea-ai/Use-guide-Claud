import { InMemoryStaffStore, seedStaffScenario } from '../adapters/inMemoryStaffStore';
import type { StaffActor, StaffGrant, StaffMember } from '../types/staffTypes';
import { staffPermissionsOf } from '../utils/staffAccess';
import { StaffHandoverService } from './staffHandoverService';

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

function grantOf(id: string, patch: Partial<StaffGrant>): StaffGrant {
  return {
    id,
    uid: 'lead1',
    groupId: 'g-lead',
    roleId: 'supportLead',
    status: 'active',
    proposedBy: 'admin1',
    proposedAt: AT,
    reason: 'newMember',
    decidedBy: 'owner',
    decidedAt: AT,
    approvalMode: 'secondPerson',
    approvalDeadline: null,
    endsAt: null,
    reviewedAt: null,
    reviewedBy: null,
    replacesGrantId: null,
    endedBy: null,
    endedAt: null,
    ...patch,
  };
}

describe('StaffHandoverService', () => {
  let store: InMemoryStaffStore;
  let service: StaffHandoverService;

  beforeEach(() => {
    store = new InMemoryStaffStore();
    seedStaffScenario(store, AT);
    store.grants.set('seed-lead1-g-lead', grantOf('seed-lead1-g-lead', {}));
    const agent = store.members.get('agent') as StaffMember;
    store.members.set('agent', {
      ...agent,
      grants: [
        {
          grantId: 'gr-agent',
          roleId: 'support1',
          groupId: 'g-s1',
          scope: { queues: [], locales: [], destinations: [] },
          since: AT,
          endsAt: null,
          reviewedAt: null,
        },
      ],
      onboarding: {
        ...agent.onboarding,
        roleTrainings: { support1: { at: AT, version: 1 } },
      },
    });
    store.grants.set(
      'gr-agent',
      grantOf('gr-agent', { uid: 'agent', groupId: 'g-s1', roleId: 'support1' })
    );
    service = new StaffHandoverService(store, () => NOW);
  });

  it('desligar: os grupos da pessoa, quantas pessoas cada um tem e quem pode cuidar', async () => {
    const options = await service.options(actorOf(store, 'admin1'), {
      kind: 'offboard',
      uid: 'lead1',
    });
    expect(options.groups.map(({ group, people }) => [group.id, people]).sort()).toEqual([
      ['g-fin', 0],
      ['g-s1', 1],
      ['g-s2', 0],
    ]);
    expect(options.candidates.map((c) => [c.uid, c.roleId, c.isOwner]).sort()).toEqual([
      ['admin1', 'accessAdmin', false],
      ['owner', null, true],
    ]);
  });

  it('desligar pede a permissão de desligar', async () => {
    await expect(
      service.options(actorOf(store, 'lead1'), { kind: 'offboard', uid: 'agent' })
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('tirar o papel de líder lista os grupos; um papel que não deixa cuidar, nenhum', async () => {
    const admin = actorOf(store, 'admin1');
    const lead = await service.options(admin, { kind: 'revoke', grantId: 'seed-lead1-g-lead' });
    expect(lead.groups).toHaveLength(3);
    expect(lead.candidates.some((candidate) => candidate.uid === 'lead1')).toBe(false);
    const agent = await service.options(actorOf(store, 'lead1'), {
      kind: 'revoke',
      grantId: 'gr-agent',
    });
    expect(agent).toEqual({ groups: [], candidates: [] });
  });

  it('só quem pode tirar o papel vê a escolha (IDOR)', async () => {
    await expect(
      service.options(actorOf(store, 'lead1'), { kind: 'revoke', grantId: 'seed-lead1-g-lead' })
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(
      service.options(actorOf(store, 'agent'), { kind: 'revoke', grantId: 'gr-agent' })
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(
      service.options(actorOf(store, 'admin1'), { kind: 'revoke', grantId: 'nao-existe' })
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('escolher quem cuida é do Administrador de acesso e do Responsável', async () => {
    const options = await service.options(actorOf(store, 'owner'), { kind: 'owner' });
    expect(options.groups).toEqual([]);
    expect(options.candidates.map((candidate) => candidate.uid).sort()).toEqual([
      'admin1',
      'lead1',
      'owner',
    ]);
    await expect(service.options(actorOf(store, 'lead1'), { kind: 'owner' })).rejects.toMatchObject(
      { code: 'FORBIDDEN' }
    );
  });

  it('quem não pode cuidar agora (treinamento vencido) não aparece', async () => {
    const lead = store.members.get('lead1') as StaffMember;
    store.members.set('lead1', { ...lead, onboarding: { ...lead.onboarding, roleTrainings: {} } });
    const options = await service.options(actorOf(store, 'admin1'), { kind: 'owner' });
    expect(options.candidates.map((candidate) => candidate.uid).sort()).toEqual([
      'admin1',
      'owner',
    ]);
  });
});
