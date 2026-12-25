import { InMemoryStaffStore, seedStaffScenario } from '../adapters/inMemoryStaffStore';
import type { InviteTokenPort } from '../ports/inviteTokenPort';
import { StaffAccountExistsError, type StaffIdentityPort } from '../ports/staffIdentityPort';
import type { StaffActor, StaffMember } from '../types/staffTypes';
import { staffPermissionsOf } from '../utils/staffAccess';
import { StaffInviteService } from './staffInviteService';

const NOW = new Date('2026-12-07T12:00:00.000Z');
const AT = '2026-12-01T12:00:00.000Z';

class FakeIdentity implements StaffIdentityPort {
  created: string[] = [];
  deleted: string[] = [];
  revoked: string[] = [];
  existing = new Set<string>();
  async createAccount(input: { workEmail: string }) {
    if (this.existing.has(input.workEmail)) throw new StaffAccountExistsError();
    const uid = `uid-${this.created.length + 1}`;
    this.created.push(uid);
    return uid;
  }
  async createSignInToken(uid: string) {
    return `custom-${uid}`;
  }
  async revokeSessions(uid: string) {
    this.revoked.push(uid);
  }
  async deleteAccount(uid: string) {
    this.deleted.push(uid);
  }
  async removeOwnerClaim() {}
  async ensureOwnerAccount() {
    return 'owner';
  }
}

const tokens: InviteTokenPort = {
  issue: () => ({ token: 'tok-1', tokenHash: 'hash:tok-1' }),
  hash: (token) => `hash:${token}`,
};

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

describe('StaffInviteService', () => {
  let store: InMemoryStaffStore;
  let identity: FakeIdentity;
  let clock: Date;
  let service: StaffInviteService;

  beforeEach(() => {
    store = new InMemoryStaffStore();
    seedStaffScenario(store, AT);
    identity = new FakeIdentity();
    clock = NOW;
    service = new StaffInviteService(store, identity, tokens, () => clock);
  });

  it('o dono do grupo convida por 72 h e só o HMAC do token é gravado', async () => {
    const issued = await service.create(actorOf(store, 'lead1'), {
      workEmail: '  Lia.S@Atende.com.br ',
      groupId: 'g-s1',
    });
    expect(issued.token).toBe('tok-1');
    expect(issued.invite).toMatchObject({
      workEmail: 'lia.s@atende.com.br',
      groupId: 'g-s1',
      roleId: 'support1',
      status: 'pending',
      expiresAt: '2026-12-10T12:00:00.000Z',
      purgeAt: '2027-01-09T12:00:00.000Z',
      tokenHash: 'hash:tok-1',
    });
    expect(JSON.stringify([...store.invites.values()])).not.toContain('"tok-1"');
  });

  it('quem não cuida do grupo nem convida pela equipe não convida', async () => {
    await expect(
      service.create(actorOf(store, 'agent'), { workEmail: 'a@b.com', groupId: 'g-s1' })
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    // Líder de atendimento só o Administrador de acesso concede.
    await expect(
      service.create(actorOf(store, 'lead1'), { workEmail: 'a@b.com', groupId: 'g-lead' })
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('um convite aberto por e-mail e nenhum para quem já é da equipe', async () => {
    const actor = actorOf(store, 'admin1');
    await service.create(actor, { workEmail: 'nova@x.com', groupId: 'g-s1' });
    await expect(
      service.create(actor, { workEmail: 'nova@x.com', groupId: 'g-s1' })
    ).rejects.toMatchObject({ code: 'INVITE_ALREADY_PENDING' });
    await expect(
      service.create(actor, { workEmail: 'agent@useguide.com.br', groupId: 'g-s1' })
    ).rejects.toMatchObject({ code: 'STAFF_ALREADY_EXISTS' });
  });

  it('aceitar cria a conta, a pessoa no primeiro acesso e o papel do grupo', async () => {
    await service.create(actorOf(store, 'lead1'), { workEmail: 'lia@x.com', groupId: 'g-s1' });
    const accepted = await service.accept({ token: 'tok-1', displayName: ' Lia S. ' });
    expect(accepted.signInToken).toBe('custom-uid-1');
    expect(accepted.member).toMatchObject({
      uid: 'uid-1',
      displayName: 'Lia S.',
      status: 'onboarding',
      invitedBy: 'lead1',
    });
    expect(accepted.grant).toMatchObject({ status: 'active', roleId: 'support1' });
    expect(store.members.get('uid-1')?.grants.map((g) => g.roleId)).toEqual(['support1']);
    expect(store.invites.get(accepted.invite.id)).toMatchObject({
      status: 'accepted',
      acceptedUid: 'uid-1',
      workEmail: null,
    });
    expect(accepted.member.workEmail).toBe('lia@x.com');

    await expect(service.accept({ token: 'tok-1', displayName: 'Lia' })).rejects.toMatchObject({
      code: 'INVITE_INVALID',
    });
  });

  it('convite de acesso temporário: o papel termina no dia escolhido e o convite não passa dele', async () => {
    await expect(
      service.create(actorOf(store, 'lead1'), {
        workEmail: 'c@x.com',
        groupId: 'g-s1',
        endsOn: '2026-12-07',
      })
    ).rejects.toMatchObject({ code: 'END_DATE_INVALID' });
    const issued = await service.create(actorOf(store, 'lead1'), {
      workEmail: 'c@x.com',
      groupId: 'g-s1',
      endsOn: '2026-12-08',
    });
    // Acaba às 23h59 de 8/12 em Brasília, antes das 72 h do convite.
    expect(issued.invite).toMatchObject({
      endsAt: '2026-12-09T02:59:59.999Z',
      expiresAt: '2026-12-09T02:59:59.999Z',
    });
    const accepted = await service.accept({ token: 'tok-1', displayName: 'Caio' });
    expect(accepted.grant.endsAt).toBe('2026-12-09T02:59:59.999Z');
    expect(store.members.get(accepted.member.uid)?.grants[0]?.endsAt).toBe(
      '2026-12-09T02:59:59.999Z'
    );
  });

  it('papel da camada 2 nasce como proposta para quem aprova', async () => {
    await service.create(actorOf(store, 'lead1'), { workEmail: 'b@x.com', groupId: 'g-s2' });
    const accepted = await service.accept({ token: 'tok-1', displayName: 'Bia' });
    expect(accepted.grant).toMatchObject({ status: 'pending', proposedBy: 'lead1' });
    expect(accepted.member.grants).toEqual([]);
  });

  it('convite vencido, de quem saiu da equipe ou com token errado é inválido', async () => {
    await service.create(actorOf(store, 'lead1'), { workEmail: 'c@x.com', groupId: 'g-s1' });
    await expect(service.accept({ token: 'outro', displayName: 'C' })).rejects.toMatchObject({
      code: 'INVITE_INVALID',
    });
    clock = new Date('2026-12-10T12:00:00.000Z');
    await expect(service.accept({ token: 'tok-1', displayName: 'C' })).rejects.toMatchObject({
      code: 'INVITE_INVALID',
    });
    clock = NOW;
    store.members.set('lead1', {
      ...(store.members.get('lead1') as StaffMember),
      status: 'offboarded',
    });
    await expect(service.accept({ token: 'tok-1', displayName: 'C' })).rejects.toMatchObject({
      code: 'INVITE_INVALID',
    });
    expect(identity.created).toEqual([]);
  });

  it('e-mail que já tem conta no locatário responde STAFF_ALREADY_EXISTS', async () => {
    await service.create(actorOf(store, 'lead1'), { workEmail: 'd@x.com', groupId: 'g-s1' });
    identity.existing.add('d@x.com');
    await expect(service.accept({ token: 'tok-1', displayName: 'D' })).rejects.toMatchObject({
      code: 'STAFF_ALREADY_EXISTS',
    });
  });

  it('se outro aceite ganhou a corrida, a conta criada é apagada', async () => {
    const { invite } = await service.create(actorOf(store, 'lead1'), {
      workEmail: 'e@x.com',
      groupId: 'g-s1',
    });
    const original = store.acceptInvite.bind(store);
    store.acceptInvite = async (id, accept, member, grant) => {
      store.invites.set(id, { ...invite, status: 'accepted' });
      return original(id, accept, member, grant);
    };
    await expect(service.accept({ token: 'tok-1', displayName: 'E' })).rejects.toMatchObject({
      code: 'INVITE_INVALID',
    });
    expect(identity.deleted).toEqual(['uid-1']);
  });

  it('quem convidou ou o Administrador de acesso cancela; outro, não', async () => {
    const { invite } = await service.create(actorOf(store, 'lead1'), {
      workEmail: 'f@x.com',
      groupId: 'g-s1',
    });
    await expect(service.revoke(actorOf(store, 'agent'), invite.id)).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    await expect(service.revoke(actorOf(store, 'admin1'), invite.id)).resolves.toMatchObject({
      status: 'revoked',
    });
    await expect(service.revoke(actorOf(store, 'lead1'), invite.id)).rejects.toMatchObject({
      code: 'INVALID_STATE',
    });
  });
});
