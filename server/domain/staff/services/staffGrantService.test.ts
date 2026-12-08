import { InMemoryStaffStore, seedStaffScenario } from '../adapters/inMemoryStaffStore';
import type { StaffActor, StaffMember } from '../types/staffTypes';
import { staffPermissionsOf } from '../utils/staffAccess';
import { StaffGrantService } from './staffGrantService';

const NOW = new Date('2026-12-07T12:00:00.000Z');
const AT = '2026-12-01T12:00:00.000Z';
const LATER = '2027-06-01T00:00:00.000Z';

function actorOf(store: InMemoryStaffStore, uid: string, recentSecondFactor = false): StaffActor {
  const member = store.members.get(uid) as StaffMember;
  return { member, permissions: staffPermissionsOf(member, NOW), recentSecondFactor };
}

describe('StaffGrantService', () => {
  let store: InMemoryStaffStore;
  let clock: Date;
  let service: StaffGrantService;

  beforeEach(() => {
    store = new InMemoryStaffStore();
    seedStaffScenario(store, AT, LATER);
    clock = NOW;
    service = new StaffGrantService(store, () => clock);
  });

  it('camada 1 pelo dono do grupo vale na hora e entra no documento da pessoa', async () => {
    const grant = await service.propose(actorOf(store, 'lead1'), {
      uid: 'agent',
      groupId: 'g-s1',
      reason: 'newMember',
    });
    expect(grant.status).toBe('active');
    expect(grant.approvalMode).toBe('none');
    expect(grant.expiresAt).toBe('2027-06-05T12:00:00.000Z');
    expect(store.members.get('agent')?.grants.map((g) => g.roleId)).toEqual(['support1']);
  });

  it('camada 2 espera 24 h pela aprovação de outra pessoa', async () => {
    const grant = await service.propose(actorOf(store, 'lead1'), {
      uid: 'agent',
      groupId: 'g-s2',
      reason: 'roleChange',
    });
    expect(grant.status).toBe('pending');
    expect(grant.approvalDeadline).toBe('2026-12-08T12:00:00.000Z');
    expect(store.members.get('agent')?.grants).toEqual([]);

    const decision = await service.decide(actorOf(store, 'admin1'), grant.id, true);
    expect(decision.selfApproved).toBe(false);
    expect(decision.grant).toMatchObject({ status: 'active', approvalMode: 'secondPerson' });
    // O grupo vale 60 dias, menos que os 180 do papel.
    expect(decision.grant.expiresAt).toBe('2027-02-05T12:00:00.000Z');
    expect(store.members.get('agent')?.grants.map((g) => g.roleId)).toEqual(['support2']);
  });

  it('quem não aprova o papel recebe FORBIDDEN', async () => {
    const grant = await service.propose(actorOf(store, 'lead1'), {
      uid: 'agent',
      groupId: 'g-s2',
      reason: 'roleChange',
    });
    await expect(service.decide(actorOf(store, 'lead1'), grant.id, true)).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });

  it('quem propôs só aprova sozinho sem outra pessoa que aprove, e com a segunda etapa agora', async () => {
    const grant = await service.propose(actorOf(store, 'admin1'), {
      uid: 'agent',
      groupId: 'g-s2',
      reason: 'newMember',
    });
    // O Responsável também aprova Atendimento 2: há outra pessoa.
    await expect(
      service.decide(actorOf(store, 'admin1', true), grant.id, true)
    ).rejects.toMatchObject({ code: 'SELF_APPROVAL' });

    store.members.set('owner', {
      ...(store.members.get('owner') as StaffMember),
      status: 'offboarded',
    });
    await expect(service.decide(actorOf(store, 'admin1'), grant.id, true)).rejects.toMatchObject({
      code: 'STEP_UP_REQUIRED',
    });
    const decision = await service.decide(actorOf(store, 'admin1', true), grant.id, true);
    expect(decision.selfApproved).toBe(true);
    expect(decision.grant.approvalMode).toBe('selfStepUp');
  });

  it('ninguém aprova o próprio papel nem concede papel a si', async () => {
    await expect(
      service.propose(actorOf(store, 'admin1'), { uid: 'admin1', groupId: 'g-s2', reason: 'other' })
    ).rejects.toMatchObject({ code: 'SELF_APPROVAL' });

    const grant = await service.propose(actorOf(store, 'owner'), {
      uid: 'admin1',
      groupId: 'g-s2',
      reason: 'coverage',
    });
    await expect(
      service.decide(actorOf(store, 'admin1', true), grant.id, true)
    ).rejects.toMatchObject({ code: 'SELF_APPROVAL' });
  });

  it('proposta sem resposta em 24 h vence', async () => {
    const grant = await service.propose(actorOf(store, 'lead1'), {
      uid: 'agent',
      groupId: 'g-s2',
      reason: 'newMember',
    });
    clock = new Date('2026-12-08T12:00:00.000Z');
    await expect(service.decide(actorOf(store, 'admin1'), grant.id, true)).rejects.toMatchObject({
      code: 'APPROVAL_EXPIRED',
    });
  });

  it('recusa não dá o papel', async () => {
    const grant = await service.propose(actorOf(store, 'lead1'), {
      uid: 'agent',
      groupId: 'g-s2',
      reason: 'newMember',
    });
    const decision = await service.decide(actorOf(store, 'admin1'), grant.id, false);
    expect(decision.grant.status).toBe('rejected');
    expect(store.members.get('agent')?.grants).toEqual([]);
    await expect(service.decide(actorOf(store, 'admin1'), grant.id, true)).rejects.toMatchObject({
      code: 'GRANT_NOT_PENDING',
    });
  });

  it('separação de funções: acesso não soma com dinheiro', async () => {
    await expect(
      service.propose(actorOf(store, 'admin1'), {
        uid: 'admin1',
        groupId: 'g-fap',
        reason: 'other',
      })
    ).rejects.toMatchObject({ code: 'SELF_APPROVAL' });
    await expect(
      service.propose(actorOf(store, 'owner'), {
        uid: 'lead1',
        groupId: 'g-aud',
        reason: 'project',
      })
    ).rejects.toMatchObject({ code: 'SEPARATION_OF_DUTIES' });

    // Proposta aberta de Auditor também conta, e a aprovação confere de novo.
    const auditor = await service.propose(actorOf(store, 'owner'), {
      uid: 'agent',
      groupId: 'g-aud',
      reason: 'project',
    });
    await expect(
      service.propose(actorOf(store, 'lead1'), { uid: 'agent', groupId: 'g-s1', reason: 'other' })
    ).rejects.toMatchObject({ code: 'SEPARATION_OF_DUTIES' });
    const agent = store.members.get('agent') as StaffMember;
    store.members.set('agent', {
      ...agent,
      grants: [
        {
          grantId: 'x',
          roleId: 'support1',
          groupId: 'g-s1',
          scope: { queues: [], locales: [], destinations: [] },
          expiresAt: LATER,
        },
      ],
    });
    await expect(service.decide(actorOf(store, 'admin1'), auditor.id, true)).rejects.toMatchObject({
      code: 'SEPARATION_OF_DUTIES',
    });
  });

  it('não propõe papel que o próprio papel não concede', async () => {
    await expect(
      service.propose(actorOf(store, 'lead1'), { uid: 'agent', groupId: 'g-lead', reason: 'other' })
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(
      service.propose(actorOf(store, 'admin1'), { uid: 'agent', groupId: 'g-fin', reason: 'other' })
    ).resolves.toMatchObject({ status: 'pending' });
  });

  it('não repete pessoa no mesmo grupo', async () => {
    const actor = actorOf(store, 'lead1');
    await service.propose(actor, { uid: 'agent', groupId: 'g-s1', reason: 'newMember' });
    await expect(
      service.propose(actor, { uid: 'agent', groupId: 'g-s1', reason: 'newMember' })
    ).rejects.toMatchObject({ code: 'GRANT_ALREADY_ACTIVE' });
    await service.propose(actor, { uid: 'agent', groupId: 'g-s2', reason: 'newMember' });
    await expect(
      service.propose(actor, { uid: 'agent', groupId: 'g-s2', reason: 'newMember' })
    ).rejects.toMatchObject({ code: 'GRANT_ALREADY_PENDING' });
  });

  it('tirar do grupo tira o papel na hora', async () => {
    const grant = await service.propose(actorOf(store, 'lead1'), {
      uid: 'agent',
      groupId: 'g-s1',
      reason: 'newMember',
    });
    const ended = await service.revoke(actorOf(store, 'lead1'), grant.id);
    expect(ended).toMatchObject({ status: 'revoked', endedBy: 'lead1' });
    expect(store.members.get('agent')?.grants).toEqual([]);
    await expect(service.revoke(actorOf(store, 'agent'), grant.id)).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });

  it('a fila mostra a proposta vencida como vencida e quem pode decidir', async () => {
    const grant = await service.propose(actorOf(store, 'lead1'), {
      uid: 'agent',
      groupId: 'g-s2',
      reason: 'newMember',
    });
    const admin = actorOf(store, 'admin1');
    expect(service.canDecide(admin, grant)).toBe(true);
    expect(service.canDecide(actorOf(store, 'lead1'), grant)).toBe(false);
    clock = new Date('2026-12-09T00:00:00.000Z');
    expect(await service.list(admin, { status: 'pending' })).toEqual([]);
    const [listed] = await service.list(admin, { status: 'expired' });
    expect(listed).toMatchObject({ id: grant.id, status: 'expired' });
    await expect(
      service.list(actorOf(store, 'agent'), { status: 'pending' })
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('o filtro usa a situação de agora: ativa que passou da validade sai de "ativas"', async () => {
    const grant = await service.propose(actorOf(store, 'lead1'), {
      uid: 'agent',
      groupId: 'g-s1',
      reason: 'newMember',
    });
    const admin = actorOf(store, 'admin1');
    expect((await service.list(admin, { status: 'active' })).map((g) => g.id)).toEqual([grant.id]);
    clock = new Date('2027-07-01T00:00:00.000Z');
    expect(await service.list(admin, { status: 'active' })).toEqual([]);
    expect((await service.list(admin, { status: 'expired' })).map((g) => g.id)).toEqual([grant.id]);
    expect((await service.list(admin, { uid: 'agent' }))[0]?.status).toBe('expired');
  });
});
