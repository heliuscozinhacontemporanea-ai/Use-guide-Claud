import { InMemoryStaffStore, seedStaffScenario } from '../adapters/inMemoryStaffStore';
import type { StaffActor, StaffMember } from '../types/staffTypes';
import { staffPermissionsOf } from '../utils/staffAccess';
import { StaffGrantService } from './staffGrantService';

const NOW = new Date('2026-12-07T12:00:00.000Z');
const AT = '2026-12-01T12:00:00.000Z';

function actorOf(store: InMemoryStaffStore, uid: string, recentSecondFactor = false): StaffActor {
  const member = store.members.get(uid) as StaffMember;
  return {
    member,
    permissions: staffPermissionsOf(member, NOW),
    recentSecondFactor,
    roleIds: [],
    secondFactorForMoney: false,
  };
}

describe('StaffGrantService', () => {
  let store: InMemoryStaffStore;
  let clock: Date;
  let service: StaffGrantService;

  beforeEach(() => {
    store = new InMemoryStaffStore();
    seedStaffScenario(store, AT);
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
    // Sem data de fim: a revisão trimestral confirma ou tira (D45).
    expect(grant.endsAt).toBeNull();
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
    expect(decision.grant.endsAt).toBeNull();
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
          since: AT,
          endsAt: null,
          reviewedAt: null,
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
    const { grant: ended, handedOver } = await service.revoke(actorOf(store, 'lead1'), grant.id);
    expect(ended).toMatchObject({ status: 'revoked', endedBy: 'lead1' });
    expect(handedOver).toEqual([]);
    expect(store.members.get('agent')?.grants).toEqual([]);
    await expect(service.revoke(actorOf(store, 'agent'), grant.id)).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });

  describe('tirar o papel de quem cuida de grupos (D46)', () => {
    const LEAD_GRANT = 'seed-lead1-g-lead';
    const ALL = { 'g-s1': 'admin1', 'g-s2': 'owner', 'g-fin': 'admin1' };
    beforeEach(() => {
      store.grants.set(LEAD_GRANT, {
        id: LEAD_GRANT,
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
      });
    });

    it('passa os grupos para quem foi escolhido, junto com o fim do papel', async () => {
      const result = await service.revoke(actorOf(store, 'admin1'), LEAD_GRANT, ALL);
      expect(result.grant).toMatchObject({ status: 'revoked', endedBy: 'admin1' });
      expect(result.handedOver).toHaveLength(3);
      expect(store.groups.get('g-s2')?.ownerUid).toBe('owner');
      expect(store.members.get('lead1')?.grants).toEqual([]);
    });

    it('sem escolhas ou com dono inválido, nada muda', async () => {
      const admin = actorOf(store, 'admin1');
      await expect(service.revoke(admin, LEAD_GRANT)).rejects.toMatchObject({
        code: 'OWNED_GROUPS_CHANGED',
      });
      await expect(
        service.revoke(admin, LEAD_GRANT, { ...ALL, 'g-s1': 'agent' })
      ).rejects.toMatchObject({ code: 'GROUP_OWNER_INVALID' });
      await expect(
        service.revoke(admin, LEAD_GRANT, { ...ALL, 'g-s1': 'lead1' })
      ).rejects.toMatchObject({ code: 'GROUP_OWNER_INVALID' });
      expect(store.grants.get(LEAD_GRANT)?.status).toBe('active');
      expect(store.groups.get('g-s1')?.ownerUid).toBe('lead1');
      expect(store.members.get('lead1')?.grants).toHaveLength(1);
    });

    it('com outro papel que deixa cuidar, ou papel que não deixa, não pede dono novo', async () => {
      const lead = store.members.get('lead1') as StaffMember;
      store.members.set('lead1', {
        ...lead,
        grants: [...lead.grants, { ...lead.grants[0], grantId: 'other', groupId: 'g-x' }],
      } as StaffMember);
      await expect(service.revoke(actorOf(store, 'admin1'), LEAD_GRANT, ALL)).rejects.toMatchObject(
        { code: 'OWNED_GROUPS_CHANGED' }
      );
      const result = await service.revoke(actorOf(store, 'admin1'), LEAD_GRANT);
      expect(result.handedOver).toEqual([]);
      expect(store.groups.get('g-s1')?.ownerUid).toBe('lead1');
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

  it('o filtro usa a situação de agora: ativa que perdeu a revisão sai de "ativas"', async () => {
    const grant = await service.propose(actorOf(store, 'lead1'), {
      uid: 'agent',
      groupId: 'g-s1',
      reason: 'newMember',
    });
    const admin = actorOf(store, 'admin1');
    expect((await service.list(admin, { status: 'active' })).map((g) => g.id)).toEqual([grant.id]);
    // Revisão de março de 2027 sem "Manter": terminou às 23h59 de 14/3 (Brasília).
    clock = new Date('2027-07-01T00:00:00.000Z');
    expect(await service.list(admin, { status: 'active' })).toEqual([]);
    expect((await service.list(admin, { status: 'expired' })).map((g) => g.id)).toEqual([grant.id]);
    expect((await service.list(admin, { uid: 'agent' }))[0]?.status).toBe('expired');
  });

  describe('acesso temporário e prorrogação (D45)', () => {
    it('"Até" termina às 23h59 de Brasília do dia, de amanhã até 180 dias', async () => {
      const actor = actorOf(store, 'lead1');
      const grant = await service.propose(actor, {
        uid: 'agent',
        groupId: 'g-s1',
        reason: 'coverage',
        endsOn: '2026-12-20',
      });
      expect(grant.endsAt).toBe('2026-12-21T02:59:59.999Z');
      expect(store.members.get('agent')?.grants[0]?.endsAt).toBe('2026-12-21T02:59:59.999Z');
      for (const endsOn of ['2026-12-07', '2027-06-06', '2026-02-30', '20-12-2026']) {
        await expect(
          service.propose(actor, { uid: 'agent', groupId: 'g-s2', reason: 'coverage', endsOn })
        ).rejects.toMatchObject({ code: 'END_DATE_INVALID' });
      }
      await expect(
        service.propose(actor, {
          uid: 'agent',
          groupId: 'g-s2',
          reason: 'coverage',
          endsOn: '2027-06-05',
        })
      ).resolves.toMatchObject({ status: 'pending', endsAt: '2027-06-06T02:59:59.999Z' });
    });

    it('a temporária termina sozinha no fim do dia escolhido', async () => {
      await service.propose(actorOf(store, 'lead1'), {
        uid: 'agent',
        groupId: 'g-s1',
        reason: 'coverage',
        endsOn: '2026-12-20',
      });
      const admin = actorOf(store, 'admin1');
      clock = new Date('2026-12-21T02:59:59.999Z');
      expect(await service.list(admin, { status: 'active' })).toHaveLength(1);
      clock = new Date('2026-12-21T03:00:00.000Z');
      expect(await service.list(admin, { status: 'active' })).toEqual([]);
    });

    it('prorrogar na camada 1 troca a concessão na hora e encerra a anterior', async () => {
      const actor = actorOf(store, 'lead1');
      const first = await service.propose(actor, {
        uid: 'agent',
        groupId: 'g-s1',
        reason: 'coverage',
        endsOn: '2026-12-20',
      });
      await expect(
        service.propose(actor, {
          uid: 'agent',
          groupId: 'g-s1',
          reason: 'coverage',
          endsOn: '2026-12-20',
        })
      ).rejects.toMatchObject({ code: 'END_DATE_INVALID' });

      const extension = await service.propose(actor, {
        uid: 'agent',
        groupId: 'g-s1',
        reason: 'coverage',
        endsOn: '2027-01-31',
      });
      expect(extension).toMatchObject({ status: 'active', replacesGrantId: first.id });
      expect(store.grants.get(first.id)).toMatchObject({ status: 'revoked', endedBy: 'lead1' });
      expect(store.members.get('agent')?.grants).toEqual([
        expect.objectContaining({ grantId: extension.id, endsAt: '2027-02-01T02:59:59.999Z' }),
      ]);

      // Sem data de fim também é prorrogar; depois disso, não há o que prorrogar.
      const permanent = await service.propose(actor, {
        uid: 'agent',
        groupId: 'g-s1',
        reason: 'coverage',
      });
      expect(permanent).toMatchObject({ endsAt: null, replacesGrantId: extension.id });
      await expect(
        service.propose(actor, {
          uid: 'agent',
          groupId: 'g-s1',
          reason: 'coverage',
          endsOn: '2027-03-01',
        })
      ).rejects.toMatchObject({ code: 'GRANT_ALREADY_ACTIVE' });
    });

    it('prorrogar na camada 2 mantém a anterior até a aprovação', async () => {
      const first = await service.propose(actorOf(store, 'lead1'), {
        uid: 'agent',
        groupId: 'g-s2',
        reason: 'coverage',
        endsOn: '2026-12-20',
      });
      await service.decide(actorOf(store, 'admin1'), first.id, true);
      const extension = await service.propose(actorOf(store, 'lead1'), {
        uid: 'agent',
        groupId: 'g-s2',
        reason: 'coverage',
        endsOn: '2027-01-31',
      });
      expect(extension).toMatchObject({ status: 'pending', replacesGrantId: first.id });
      expect(store.grants.get(first.id)?.status).toBe('active');
      await expect(
        service.propose(actorOf(store, 'lead1'), {
          uid: 'agent',
          groupId: 'g-s2',
          reason: 'coverage',
          endsOn: '2027-02-28',
        })
      ).rejects.toMatchObject({ code: 'GRANT_ALREADY_PENDING' });

      await service.decide(actorOf(store, 'admin1'), extension.id, true);
      expect(store.grants.get(first.id)).toMatchObject({ status: 'revoked', endedBy: 'admin1' });
      expect(store.members.get('agent')?.grants.map((g) => g.grantId)).toEqual([extension.id]);
    });

    it('a temporária que já terminou não é prorrogada: a proposta é nova', async () => {
      const first = await service.propose(actorOf(store, 'lead1'), {
        uid: 'agent',
        groupId: 'g-s1',
        reason: 'coverage',
        endsOn: '2026-12-20',
      });
      clock = new Date('2026-12-22T12:00:00.000Z');
      const again = await service.propose(actorOf(store, 'lead1'), {
        uid: 'agent',
        groupId: 'g-s1',
        reason: 'coverage',
      });
      expect(again.replacesGrantId).toBeNull();
      // O fim da anterior fica para o job gravar.
      expect(store.grants.get(first.id)?.status).toBe('active');
      expect(store.members.get('agent')?.grants.map((g) => g.grantId)).toEqual([again.id]);
    });
  });
});
