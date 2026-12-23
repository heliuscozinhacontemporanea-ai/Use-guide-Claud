import { InMemoryStaffStore, seedStaffScenario } from '../adapters/inMemoryStaffStore';
import type { StaffMember } from '../types/staffTypes';
import { StaffActorService } from './staffActorService';

const NOW = new Date('2026-12-07T12:00:00.000Z');
const AT = '2026-12-01T12:00:00.000Z';
const NOW_S = NOW.getTime() / 1000;

describe('StaffActorService', () => {
  let store: InMemoryStaffStore;
  let service: StaffActorService;
  const claims = (
    uid: string,
    extra: Partial<{ ownerClaim: boolean; secondFactor: boolean; authTime: number }> = {}
  ) => ({
    uid,
    ownerClaim: false,
    secondFactor: true,
    authTime: NOW_S - 3600,
    ...extra,
  });

  beforeEach(() => {
    store = new InMemoryStaffStore();
    seedStaffScenario(store, AT);
    service = new StaffActorService(store, () => NOW);
  });

  it('conta fora da equipe ou desligada não entra', async () => {
    await expect(service.resolve(claims('ninguem'), 'session')).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    store.members.set('agent', {
      ...(store.members.get('agent') as StaffMember),
      status: 'offboarded',
    });
    await expect(service.resolve(claims('agent'), 'session')).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });

  it('sem a segunda etapa, só a sessão (para ver o passo do primeiro acesso)', async () => {
    const noMfa = claims('lead1', { secondFactor: false });
    await expect(service.resolve(noMfa, 'session')).resolves.toBeTruthy();
    await expect(service.resolve(noMfa, 'firstAccess')).rejects.toMatchObject({
      code: 'MFA_REQUIRED',
    });
    await expect(service.resolve(noMfa, 'staff.read')).rejects.toMatchObject({
      code: 'MFA_REQUIRED',
    });
  });

  it('no primeiro acesso, só as rotas do primeiro acesso', async () => {
    store.members.set('agent', {
      ...(store.members.get('agent') as StaffMember),
      status: 'onboarding',
    });
    await expect(service.resolve(claims('agent'), 'firstAccess')).resolves.toBeTruthy();
    await expect(service.resolve(claims('agent'), 'ready')).rejects.toMatchObject({
      code: 'ONBOARDING_INCOMPLETE',
    });
    await expect(service.resolve(claims('agent'), 'config.read')).rejects.toMatchObject({
      code: 'ONBOARDING_INCOMPLETE',
    });
  });

  it('confere a permissão da rota', async () => {
    await expect(service.resolve(claims('lead1'), 'staff.read')).resolves.toBeTruthy();
    await expect(service.resolve(claims('lead1'), 'staff.offboard')).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });

  it('Responsável só com a claim e o documento juntos', async () => {
    const withoutClaim = await service.resolve(claims('owner'), 'ready');
    expect(withoutClaim.member.isOwner).toBe(false);
    expect(withoutClaim.permissions.has('staff.offboard')).toBe(false);
    const withClaim = await service.resolve(
      claims('owner', { ownerClaim: true }),
      'staff.offboard'
    );
    expect(withClaim.member.isOwner).toBe(true);
    const claimOnly = claims('lead1', { ownerClaim: true });
    await expect(service.resolve(claimOnly, 'staff.offboard')).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });

  it('segunda etapa recente: até 5 minutos', async () => {
    const recent = await service.resolve(claims('admin1', { authTime: NOW_S - 300 }), 'ready');
    expect(recent.recentSecondFactor).toBe(true);
    const old = await service.resolve(claims('admin1', { authTime: NOW_S - 301 }), 'ready');
    expect(old.recentSecondFactor).toBe(false);
    const future = await service.resolve(claims('admin1', { authTime: NOW_S + 60 }), 'ready');
    expect(future.recentSecondFactor).toBe(false);
  });

  it('decisão de dinheiro vale por 1 h depois da entrada; aprovar sem outra pessoa, por 5 minutos', async () => {
    const at = async (seconds: number) => {
      const actor = await service.resolve(claims('lead1', { authTime: NOW_S - seconds }), 'ready');
      return [actor.recentSecondFactor, actor.secondFactorForMoney];
    };
    expect(await at(299)).toEqual([true, true]);
    expect(await at(3600)).toEqual([false, true]);
    expect(await at(3601)).toEqual([false, false]);
  });

  it('há outra pessoa no papel? O Responsável conta; a própria pessoa e quem saiu, não', async () => {
    const owner = [...store.members.values()].find((member) => member.isOwner);
    expect(owner).toBeDefined();
    expect(await service.hasOtherInRole('supportLead', ['ninguem'])).toBe(true);
    expect(await service.hasOtherInRole('financeApprover', [owner?.uid ?? ''])).toBe(false);
  });
});
