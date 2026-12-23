import { InMemoryStaffStore, seedStaffScenario } from '../adapters/inMemoryStaffStore';
import type { StaffActor, StaffGrant, StaffMember } from '../types/staffTypes';
import { staffPermissionsOf } from '../utils/staffAccess';
import { draftGrant } from '../utils/staffGrantDraft';
import { withEffectiveGrant } from '../utils/staffMemberDraft';
import { StaffReviewService } from './staffReviewService';

const AT = '2026-12-01T12:00:00.000Z';
// Revisão de março de 2027: abre 1/3 às 0h e termina 14/3 às 23h59 (Brasília).
const OPEN = new Date('2027-03-10T15:00:00.000Z');
const CLOSED = new Date('2027-03-15T03:00:00.000Z');
const LAST_MS = '2027-03-15T02:59:59.999Z';

function actorOf(store: InMemoryStaffStore, uid: string, now: Date): StaffActor {
  const member = store.members.get(uid) as StaffMember;
  return {
    member,
    permissions: staffPermissionsOf(member, now),
    recentSecondFactor: false,
    roleIds: [],
    secondFactorForMoney: false,
  };
}

/** Concessão ativa gravada e copiada na pessoa, decidida em `since`. */
function giveGrant(
  store: InMemoryStaffStore,
  uid: string,
  groupId: string,
  since: string,
  endsAt: string | null = null
): StaffGrant {
  const group = store.groups.get(groupId);
  if (!group) throw new Error(groupId);
  const grant = {
    ...draftGrant({
      id: `gr-${uid}-${groupId}`,
      uid,
      group,
      proposedBy: group.ownerUid,
      reason: 'newMember',
      endsAt,
      now: new Date(since),
    }),
    status: 'active' as const,
    decidedBy: group.ownerUid,
    decidedAt: since,
  };
  store.grants.set(grant.id, grant);
  const member = store.members.get(uid) as StaffMember;
  store.members.set(uid, withEffectiveGrant(member, grant, group));
  return grant;
}

function trained(store: InMemoryStaffStore, uid: string, roleId: StaffGrant['roleId']) {
  const member = store.members.get(uid) as StaffMember;
  member.onboarding.roleTrainings[roleId] = { at: AT, version: 2 };
}

describe('StaffReviewService', () => {
  let store: InMemoryStaffStore;
  let clock: Date;
  let service: StaffReviewService;

  beforeEach(() => {
    store = new InMemoryStaffStore();
    seedStaffScenario(store, AT);
    // As concessões do cenário ganham o documento, para "Manter" e o job.
    giveGrant(store, 'admin1', 'g-access', AT);
    giveGrant(store, 'lead1', 'g-lead', AT);
    giveGrant(store, 'agent', 'g-s1', AT);
    trained(store, 'agent', 'support1');
    clock = OPEN;
    service = new StaffReviewService(store, () => clock);
  });

  it('o dono do grupo vê as concessões com 30 dias ou mais, sem as dele', async () => {
    store.members.set('young', { ...(store.members.get('agent') as StaffMember), uid: 'young' });
    store.members.get('young')!.grants = [];
    giveGrant(store, 'young', 'g-s2', '2027-02-15T12:00:00.000Z');
    store.members.set('temp', { ...(store.members.get('agent') as StaffMember), uid: 'temp' });
    store.members.get('temp')!.grants = [];
    // Temporária que acaba antes do fim da revisão fica de fora.
    giveGrant(store, 'temp', 'g-fin', AT, '2027-03-12T02:59:59.999Z');

    const view = await service.list(actorOf(store, 'lead1', OPEN));
    expect(view.cycle).toEqual({
      id: '2027-03',
      opensAt: '2027-03-01T03:00:00.000Z',
      closesAt: LAST_MS,
    });
    expect(view.nextOpensAt).toBe('2027-06-01T03:00:00.000Z');
    expect(view.items).toEqual([
      {
        grantId: 'gr-agent-g-s1',
        uid: 'agent',
        displayName: 'agent X.',
        groupId: 'g-s1',
        groupName: 'g-s1',
        roleId: 'support1',
        since: AT,
        endsAt: null,
        kept: false,
        trainingCurrent: true,
        ownedGroups: 0,
      },
    ]);
  });

  it('o Administrador de acesso revisa todos os grupos, menos a própria concessão', async () => {
    (store.members.get('lead1') as StaffMember).onboarding.roleTrainings = {};
    const view = await service.list(actorOf(store, 'admin1', OPEN));
    expect(view.items.map((item) => item.grantId).sort()).toEqual([
      'gr-agent-g-s1',
      'gr-lead1-g-lead',
    ]);
    const lead = view.items.find((item) => item.uid === 'lead1');
    // Sem o treinamento do papel, a pessoa aparece marcada na lista.
    expect(lead?.trainingCurrent).toBe(false);
    // Tirar o papel de líder pede o dono novo dos 3 grupos dele (D46).
    expect(lead?.ownedGroups).toBe(3);
    expect(view.items.find((item) => item.uid === 'agent')?.ownedGroups).toBe(0);
  });

  it('fora dos 14 dias não há lista, só a próxima abertura', async () => {
    clock = new Date('2027-04-02T12:00:00.000Z');
    const view = await service.list(actorOf(store, 'lead1', clock));
    expect(view).toEqual({ cycle: null, nextOpensAt: '2027-06-01T03:00:00.000Z', items: [] });
  });

  it('"Manter" grava uma vez e copia a data na pessoa', async () => {
    const actor = actorOf(store, 'lead1', OPEN);
    const first = await service.keep(actor, 'gr-agent-g-s1');
    expect(first.changed).toBe(true);
    expect(first.grant).toMatchObject({ reviewedBy: 'lead1', reviewedAt: OPEN.toISOString() });
    expect(store.members.get('agent')?.grants[0]?.reviewedAt).toBe(OPEN.toISOString());
    expect((await service.list(actor)).items[0]?.kept).toBe(true);

    const again = await service.keep(actor, 'gr-agent-g-s1');
    expect(again.changed).toBe(false);
  });

  it('ninguém revisa a própria concessão nem grupo que não cuida', async () => {
    await expect(
      service.keep(actorOf(store, 'admin1', OPEN), 'gr-admin1-g-access')
    ).rejects.toMatchObject({ code: 'SELF_REVIEW' });
    await expect(
      service.keep(actorOf(store, 'agent', OPEN), 'gr-lead1-g-lead')
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(
      service.keep(actorOf(store, 'lead1', OPEN), 'gr-lead1-g-lead')
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('fora da revisão, ou concessão nova, "Manter" é recusado', async () => {
    store.members.set('young', { ...(store.members.get('agent') as StaffMember), uid: 'young' });
    store.members.get('young')!.grants = [];
    giveGrant(store, 'young', 'g-s2', '2027-02-15T12:00:00.000Z');
    await expect(
      service.keep(actorOf(store, 'lead1', OPEN), 'gr-young-g-s2')
    ).rejects.toMatchObject({ code: 'NOT_IN_REVIEW' });
    // Em abril, o Responsável (o líder perdeu o papel na revisão de março).
    clock = new Date('2027-04-02T12:00:00.000Z');
    await expect(
      service.keep(actorOf(store, 'owner', clock), 'gr-young-g-s2')
    ).rejects.toMatchObject({ code: 'REVIEW_CLOSED' });
  });

  it('o job grava o fim de quem não foi mantido e do temporário vencido, uma vez', async () => {
    await service.keep(actorOf(store, 'admin1', OPEN), 'gr-lead1-g-lead');
    store.members.set('temp', { ...(store.members.get('agent') as StaffMember), uid: 'temp' });
    store.members.get('temp')!.grants = [];
    giveGrant(store, 'temp', 'g-fin', '2027-03-01T12:00:00.000Z', '2027-03-12T02:59:59.999Z');

    clock = CLOSED;
    const closed = await service.closeEnded();
    expect(
      closed.map(({ grant, cause }) => [grant.id, cause, grant.endedAt, grant.status]).sort()
    ).toEqual([
      ['gr-admin1-g-access', 'notReviewed', LAST_MS, 'expired'],
      ['gr-agent-g-s1', 'notReviewed', LAST_MS, 'expired'],
      ['gr-temp-g-fin', 'temporaryEnded', '2027-03-12T02:59:59.999Z', 'expired'],
    ]);
    expect(store.grants.get('gr-agent-g-s1')?.endedBy).toBeNull();
    expect(store.members.get('agent')?.grants).toEqual([]);
    expect(store.grants.get('gr-lead1-g-lead')?.status).toBe('active');
    expect(store.members.get('lead1')?.grants).toHaveLength(1);

    expect(await service.closeEnded()).toEqual([]);
  });

  it('o job percorre todas as páginas mesmo tirando concessões da consulta', async () => {
    for (let i = 0; i < 230; i += 1) {
      const uid = `p${String(i).padStart(3, '0')}`;
      store.members.set(uid, { ...(store.members.get('agent') as StaffMember), uid, grants: [] });
      giveGrant(store, uid, 'g-s1', AT);
    }
    clock = CLOSED;
    const closed = await service.closeEnded();
    // 230 novas + agent, admin1 e lead1 do cenário.
    expect(closed).toHaveLength(233);
    expect([...store.grants.values()].filter((grant) => grant.status === 'active')).toEqual([]);
  });
});
