import { InMemoryStaffStore, seedStaffScenario } from '../adapters/inMemoryStaffStore';
import type { StaffIdentityPort } from '../ports/staffIdentityPort';
import { StaffOwnerService } from './staffOwnerService';

const NOW = new Date('2026-12-07T12:00:00.000Z');

describe('StaffOwnerService', () => {
  let store: InMemoryStaffStore;
  let owners: string[];
  let left: string[];
  let service: StaffOwnerService;

  beforeEach(() => {
    store = new InMemoryStaffStore();
    owners = [];
    left = [];
    const accounts = new Map<string, string>();
    const identity: StaffIdentityPort = {
      createAccount: async () => 'x',
      createSignInToken: async () => 'x',
      revokeSessions: async (uid) => void left.push(`sessões ${uid}`),
      removeOwnerClaim: async (uid) => void left.push(`claim ${uid}`),
      deleteAccount: async () => undefined,
      ensureOwnerAccount: async ({ workEmail }) => {
        const uid = accounts.get(workEmail) ?? `uid-${accounts.size + 1}`;
        accounts.set(workEmail, uid);
        owners.push(uid);
        return uid;
      },
    };
    service = new StaffOwnerService(store, identity, () => NOW);
  });

  it('cria a pessoa com isOwner, sem papel e no primeiro acesso', async () => {
    const member = await service.bootstrap({
      workEmail: ' Dono@UseGuide.com.br ',
      displayName: 'Rui D.',
    });
    expect(member).toMatchObject({
      uid: 'uid-1',
      isOwner: true,
      status: 'onboarding',
      workEmail: 'dono@useguide.com.br',
      invitedBy: null,
      grants: [],
    });
    expect(owners).toEqual(['uid-1']);
    expect(store.members.get('uid-1')?.isOwner).toBe(true);
  });

  it('rodar de novo não cria outra conta nem apaga o primeiro acesso feito', async () => {
    const first = await service.bootstrap({
      workEmail: 'dono@useguide.com.br',
      displayName: 'Rui D.',
    });
    store.members.set(first.uid, { ...first, status: 'active', activatedAt: NOW.toISOString() });
    const again = await service.bootstrap({
      workEmail: 'dono@useguide.com.br',
      displayName: 'Rui D.',
    });
    expect(again).toMatchObject({ uid: first.uid, status: 'active', isOwner: true });
    expect(store.members.size).toBe(1);
  });

  it('pessoa da equipe que já existe vira Responsável', async () => {
    seedStaffScenario(store, NOW.toISOString());
    store.members.set('uid-1', { ...(store.members.get('agent') ?? ({} as never)), uid: 'uid-1' });
    const member = await service.bootstrap({
      workEmail: 'agent@useguide.com.br',
      displayName: 'Ag X.',
    });
    expect(member.isOwner).toBe(true);
  });

  it('recusa quem saiu da equipe e entrada fora do padrão, sem tocar na conta', async () => {
    seedStaffScenario(store, NOW.toISOString());
    const agent = store.members.get('agent');
    if (!agent) throw new Error('seed');
    store.members.set('agent', { ...agent, status: 'offboarded' });
    await expect(
      service.bootstrap({ workEmail: 'agent@useguide.com.br', displayName: 'Ag X.' })
    ).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await expect(
      service.bootstrap({ workEmail: 'sem-arroba', displayName: 'Rui D.' })
    ).rejects.toMatchObject({
      code: 'INVALID_INPUT',
    });
    await expect(
      service.bootstrap({ workEmail: 'dono@useguide.com.br', displayName: '<b>Rui</b>' })
    ).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    expect(owners).toEqual([]);
  });

  describe('tirar o papel de Responsável (B101)', () => {
    const second = (over: Record<string, unknown> = {}) => {
      seedStaffScenario(store, NOW.toISOString());
      const owner = store.members.get('owner');
      if (!owner) throw new Error('seed');
      store.members.set('dois', {
        ...owner,
        uid: 'dois',
        workEmail: 'dois@useguide.com.br',
        ...over,
      });
    };

    it('tira a claim, as sessões e o papel; a pessoa continua na equipe', async () => {
      second();
      const { member } = await service.revoke({ workEmail: ' Dois@UseGuide.com.br ' });
      expect(member).toMatchObject({ uid: 'dois', isOwner: false, status: 'active' });
      expect(left).toEqual(['claim dois', 'sessões dois']);
      expect(store.members.get('owner')?.isOwner).toBe(true);
    });

    it('recusa o último Responsável ativo: quem ainda não entrou não conta', async () => {
      second({ status: 'onboarding' });
      await expect(service.revoke({ workEmail: 'owner@useguide.com.br' })).rejects.toMatchObject({
        code: 'LAST_OWNER',
      });
      expect(store.members.get('owner')?.isOwner).toBe(true);
      expect(left).toEqual([]);
    });

    it('rodar de novo termina o que faltou, e e-mail desconhecido é recusado', async () => {
      second({ isOwner: false });
      await service.revoke({ workEmail: 'dois@useguide.com.br' });
      expect(left).toEqual(['claim dois', 'sessões dois']);
      await expect(service.revoke({ workEmail: 'x@useguide.com.br' })).rejects.toMatchObject({
        code: 'NOT_FOUND',
      });
    });

    it('diz quantos grupos ficaram sem quem cuida', async () => {
      second();
      const group = [...store.groups.values()][0];
      if (!group) throw new Error('seed');
      store.groups.set(group.id, { ...group, ownerUid: 'dois' });
      expect((await service.revoke({ workEmail: 'dois@useguide.com.br' })).groups).toBe(1);
    });
  });
});
