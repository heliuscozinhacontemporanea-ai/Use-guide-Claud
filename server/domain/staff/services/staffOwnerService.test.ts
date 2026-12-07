import { InMemoryStaffStore, seedStaffScenario } from '../adapters/inMemoryStaffStore';
import type { StaffIdentityPort } from '../ports/staffIdentityPort';
import { StaffOwnerService } from './staffOwnerService';

const NOW = new Date('2026-12-07T12:00:00.000Z');

describe('StaffOwnerService', () => {
  let store: InMemoryStaffStore;
  let owners: string[];
  let service: StaffOwnerService;

  beforeEach(() => {
    store = new InMemoryStaffStore();
    owners = [];
    const accounts = new Map<string, string>();
    const identity: StaffIdentityPort = {
      createAccount: async () => 'x',
      createSignInToken: async () => 'x',
      revokeSessions: async () => undefined,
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
    seedStaffScenario(store, NOW.toISOString(), '2027-06-01T00:00:00.000Z');
    store.members.set('uid-1', { ...(store.members.get('agent') ?? ({} as never)), uid: 'uid-1' });
    const member = await service.bootstrap({
      workEmail: 'agent@useguide.com.br',
      displayName: 'Ag X.',
    });
    expect(member.isOwner).toBe(true);
  });

  it('recusa quem saiu da equipe e entrada fora do padrão, sem tocar na conta', async () => {
    seedStaffScenario(store, NOW.toISOString(), '2027-06-01T00:00:00.000Z');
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
});
