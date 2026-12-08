import { InMemoryStaffStore, seedStaffScenario } from '../adapters/inMemoryStaffStore';
import type { StaffActor, StaffMember } from '../types/staffTypes';
import { staffPermissionsOf } from '../utils/staffAccess';
import { StaffGroupService } from './staffGroupService';

const NOW = new Date('2026-12-07T12:00:00.000Z');
const AT = '2026-12-01T12:00:00.000Z';
const LATER = '2027-06-01T00:00:00.000Z';
const SCOPE = { queues: ['compras'], locales: ['pt-BR'], destinations: [] };

function actorOf(store: InMemoryStaffStore, uid: string): StaffActor {
  const member = store.members.get(uid) as StaffMember;
  return { member, permissions: staffPermissionsOf(member, NOW), recentSecondFactor: false };
}

describe('StaffGroupService', () => {
  let store: InMemoryStaffStore;
  let service: StaffGroupService;

  beforeEach(() => {
    store = new InMemoryStaffStore();
    seedStaffScenario(store, AT, LATER);
    service = new StaffGroupService(store, () => NOW);
  });

  const input = {
    name: ' Compras pt-BR ',
    roleId: 'support1' as const,
    scope: SCOPE,
    ownerUid: 'lead1',
    validityDays: 180,
  };

  it('o Administrador de acesso cria o grupo com um líder como dono', async () => {
    const group = await service.create(actorOf(store, 'admin1'), input);
    expect(group).toMatchObject({ name: 'Compras pt-BR', ownerUid: 'lead1', createdBy: 'admin1' });
    await expect(service.create(actorOf(store, 'lead1'), input)).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });

  it('validade acima da do papel e dono sem papel de líder são recusados', async () => {
    const actor = actorOf(store, 'admin1');
    await expect(service.create(actor, { ...input, validityDays: 181 })).rejects.toMatchObject({
      code: 'VALIDITY_TOO_LONG',
    });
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
          expiresAt: LATER,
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
    ).resolves.toMatchObject({ ownerUid: 'admin1' });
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
});
