import { InMemoryStaffStore, seedStaffScenario } from '../adapters/inMemoryStaffStore';
import type { StaffActor, StaffGrant, StaffMember } from '../types/staffTypes';
import { staffPermissionsOf } from '../utils/staffAccess';
import { StaffGroupService } from './staffGroupService';

const NOW = new Date('2026-12-07T12:00:00.000Z');
const AT = '2026-12-01T12:00:00.000Z';
const SCOPE = { queues: ['compras'], locales: ['pt-BR'], destinations: [] };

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

describe('StaffGroupService', () => {
  let store: InMemoryStaffStore;
  let service: StaffGroupService;

  beforeEach(() => {
    store = new InMemoryStaffStore();
    seedStaffScenario(store, AT);
    service = new StaffGroupService(store, () => NOW);
  });

  const input = {
    name: ' Compras pt-BR ',
    roleId: 'support1' as const,
    scope: SCOPE,
    ownerUid: 'lead1',
  };

  it('o Administrador de acesso cria o grupo com um líder como dono', async () => {
    const group = await service.create(actorOf(store, 'admin1'), input);
    expect(group).toMatchObject({ name: 'Compras pt-BR', ownerUid: 'lead1', createdBy: 'admin1' });
    await expect(service.create(actorOf(store, 'lead1'), input)).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });

  it('dono sem papel de líder é recusado', async () => {
    const actor = actorOf(store, 'admin1');
    await expect(service.create(actor, { ...input, ownerUid: 'agent' })).rejects.toMatchObject({
      code: 'GROUP_OWNER_INVALID',
    });
  });

  it('o escopo novo vale na hora para quem está no grupo', async () => {
    const agent = store.members.get('agent') as StaffMember;
    store.members.set('agent', {
      ...agent,
      grants: [
        {
          grantId: 'gr',
          roleId: 'support1',
          groupId: 'g-s1',
          scope: { queues: [], locales: [], destinations: [] },
          since: AT,
          endsAt: null,
          reviewedAt: null,
        },
      ],
    });
    await service.update(actorOf(store, 'lead1'), 'g-s1', { scope: SCOPE });
    expect(store.members.get('agent')?.grants[0]?.scope).toEqual(SCOPE);
  });

  it('o dono muda o grupo, mas trocar o dono é do Administrador de acesso', async () => {
    await expect(
      service.update(actorOf(store, 'lead1'), 'g-s1', { ownerUid: 'admin1' })
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(
      service.update(actorOf(store, 'admin1'), 'g-s1', { ownerUid: 'admin1' })
    ).resolves.toMatchObject({
      group: { ownerUid: 'admin1' },
      ownerChanged: true,
      detailsChanged: false,
    });
    await expect(
      service.update(actorOf(store, 'lead1'), 'g-access', { name: 'x' })
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('o líder vê os próprios grupos; quem não cuida de grupos não vê', async () => {
    const own = await service.list(actorOf(store, 'lead1'));
    expect(own.map((group) => group.id).sort()).toEqual(['g-fin', 'g-s1', 'g-s2']);
    expect((await service.list(actorOf(store, 'admin1'))).length).toBe(7);
    await expect(service.list(actorOf(store, 'agent'))).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });

  it('o formulário manda tudo; o serviço diz só o que mudou', async () => {
    const admin = actorOf(store, 'admin1');
    const group = store.groups.get('g-s1');
    const same = { name: group?.name, scope: group?.scope, ownerUid: 'lead1' };
    await expect(service.update(admin, 'g-s1', same)).resolves.toMatchObject({
      ownerChanged: false,
      detailsChanged: false,
    });
    await expect(service.update(admin, 'g-s1', { ...same, name: 'Outro' })).resolves.toMatchObject({
      ownerChanged: false,
      detailsChanged: true,
    });
  });

  describe('sem quem cuida (D46)', () => {
    const leadGrant = (patch: Partial<StaffGrant>): StaffGrant => ({
      id: 'seed-lead1-g-lead',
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
    });
    const setLead = (patch: Partial<StaffMember>) =>
      store.members.set('lead1', { ...(store.members.get('lead1') as StaffMember), ...patch });
    const gapOf = async (groupId: string) =>
      (await service.get(actorOf(store, 'admin1'), groupId)).ownerGap;

    it('quem pode cuidar não deixa o grupo sem dono', async () => {
      expect(await gapOf('g-s1')).toBeNull();
      const groups = await service.list(actorOf(store, 'admin1'));
      expect(groups.every((group) => group.ownerGap === null)).toBe(true);
    });

    it('acesso temporário que terminou, antes e depois do job', async () => {
      const endsAt = '2026-12-05T02:59:59.999Z';
      const lead = store.members.get('lead1') as StaffMember;
      setLead({ grants: lead.grants.map((grant) => ({ ...grant, endsAt })) });
      expect(await gapOf('g-s1')).toEqual({
        cause: 'temporaryEnded',
        roleId: 'supportLead',
        at: endsAt,
      });
      setLead({ grants: [] });
      store.grants.set(
        'seed-lead1-g-lead',
        leadGrant({ status: 'expired', endsAt, endedAt: endsAt })
      );
      expect(await gapOf('g-s2')).toEqual({
        cause: 'temporaryEnded',
        roleId: 'supportLead',
        at: endsAt,
      });
      const lapse = '2026-12-15T02:59:59.999Z';
      store.grants.set('seed-lead1-g-lead', leadGrant({ status: 'expired', endedAt: lapse }));
      expect(await gapOf('g-fin')).toMatchObject({ cause: 'notReviewed', at: lapse });
      store.grants.set('seed-lead1-g-lead', leadGrant({ status: 'revoked', endedAt: lapse }));
      expect(await gapOf('g-fin')).toMatchObject({ cause: 'roleEnded', roleId: 'supportLead' });
    });

    it('treinamento do papel vencido, primeiro acesso e quem saiu', async () => {
      const lead = store.members.get('lead1') as StaffMember;
      setLead({ onboarding: { ...lead.onboarding, roleTrainings: {} } });
      expect(await gapOf('g-s1')).toEqual({
        cause: 'roleTraining',
        roleId: 'supportLead',
        at: null,
      });
      setLead({ onboarding: { ...lead.onboarding, declarationsAt: null } });
      expect(await gapOf('g-s1')).toMatchObject({ cause: 'firstAccess' });
      setLead({ status: 'offboarded', offboardedAt: NOW.toISOString() });
      expect(await gapOf('g-s1')).toEqual({
        cause: 'offboarded',
        roleId: null,
        at: NOW.toISOString(),
      });
    });
  });
});
