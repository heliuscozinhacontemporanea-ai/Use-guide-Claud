import { beforeEach, describe, expect, it, vi } from 'vitest';

const request = vi.hoisted(() => vi.fn(async (_path: string, _init?: RequestInit) => undefined));
vi.mock('../../../shared/infrastructure/firebase/staffApiFetch', async (original) => ({
  ...(await original<typeof import('../../../shared/infrastructure/firebase/staffApiFetch')>()),
  staffApiRequest: request,
}));

const { HttpStaffConsoleApi } = await import('./httpStaffConsoleApi');
const api = new HttpStaffConsoleApi();

const sent = () => {
  const [path, init] = request.mock.calls[0] ?? [];
  return {
    path,
    method: init?.method ?? 'GET',
    body: init?.body ? JSON.parse(String(init.body)) : null,
  };
};

describe('HttpStaffConsoleApi (Equipe)', () => {
  beforeEach(() => request.mockClear());

  it.each([
    ['listMembers', () => api.listMembers({ status: 'active' }), '/members?status=active'],
    [
      'listMembers com cursor',
      () => api.listMembers({ status: 'offboarded', cursor: 'c/2' }),
      '/members?status=offboarded&cursor=c%2F2',
    ],
    [
      'listMembers com limite',
      () => api.listMembers({ status: 'onboarding', limit: 50 }),
      '/members?status=onboarding&limit=50',
    ],
    ['getMember', () => api.getMember('uid/../x'), '/members/uid%2F..%2Fx'],
    ['listInvites', () => api.listInvites('accepted'), '/invites?status=accepted'],
    ['listGroups', () => api.listGroups(), '/groups'],
    ['getGroup', () => api.getGroup('g?1'), '/groups/g%3F1'],
    [
      'listGrants por situação',
      () => api.listGrants({ status: 'pending' }),
      '/grants?status=pending',
    ],
    ['listGrants por pessoa', () => api.listGrants({ uid: 'u1' }), '/grants?uid=u1'],
    ['listGrants por grupo', () => api.listGrants({ groupId: 'g1' }), '/grants?groupId=g1'],
    ['getReview', () => api.getReview(), '/review'],
    ['getGroupOwners de quem sai', () => api.getGroupOwners({ uid: 'u1' }), '/group-owners?uid=u1'],
    [
      'getGroupOwners de quem perde o papel',
      () => api.getGroupOwners({ grantId: 'gr1' }),
      '/group-owners?grantId=gr1',
    ],
    ['getGroupOwners para escolher quem cuida', () => api.getGroupOwners({}), '/group-owners'],
  ])('%s lê o caminho certo', async (_name, call, path) => {
    await call();
    expect(sent()).toEqual({ path, method: 'GET', body: null });
  });

  it.each([
    [
      'offboardMember',
      () => api.offboardMember('u1', { reason: 'leftCompany', newOwners: { g1: 'u2' } }),
      ['/members/u1/offboard', 'POST', { reason: 'leftCompany', newOwners: { g1: 'u2' } }],
    ],
    [
      'createInvite',
      () => api.createInvite({ workEmail: 'rui@atende.com.br', groupId: 'g1' }),
      ['/invites', 'POST', { workEmail: 'rui@atende.com.br', groupId: 'g1' }],
    ],
    [
      'revokeInvite',
      () => api.revokeInvite('i1', { reason: 'wrongEmail', note: 'digitado errado' }),
      ['/invites/i1/revoke', 'POST', { reason: 'wrongEmail', note: 'digitado errado' }],
    ],
    [
      'createGroup',
      () =>
        api.createGroup({
          name: 'Compras',
          roleId: 'support1',
          scope: { queues: [], locales: ['pt-BR'], destinations: [] },
          ownerUid: 'u1',
        }),
      [
        '/groups',
        'POST',
        {
          name: 'Compras',
          roleId: 'support1',
          scope: { queues: [], locales: ['pt-BR'], destinations: [] },
          ownerUid: 'u1',
        },
      ],
    ],
    [
      'updateGroup',
      () => api.updateGroup('g1', { name: 'Compras en e fr' }),
      ['/groups/g1', 'PATCH', { name: 'Compras en e fr' }],
    ],
    [
      'proposeGrant',
      () => api.proposeGrant({ uid: 'u1', groupId: 'g1', reason: 'coverage' }),
      ['/grants', 'POST', { uid: 'u1', groupId: 'g1', reason: 'coverage' }],
    ],
    [
      'proposeGrant temporário',
      () =>
        api.proposeGrant({ uid: 'u1', groupId: 'g1', reason: 'coverage', endsOn: '2027-03-31' }),
      ['/grants', 'POST', { uid: 'u1', groupId: 'g1', reason: 'coverage', endsOn: '2027-03-31' }],
    ],
    [
      'decideGrant',
      () => api.decideGrant('gr1', { approve: false, reason: 'notNeeded' }),
      ['/grants/gr1/decision', 'POST', { approve: false, reason: 'notNeeded' }],
    ],
    [
      'revokeGrant',
      () => api.revokeGrant('gr1', { reason: 'security', newOwners: {} }),
      ['/grants/gr1/revoke', 'POST', { reason: 'security', newOwners: {} }],
    ],
    [
      'revokeGrant na revisão',
      () =>
        api.revokeGrant('gr1', { reason: 'roleChange', newOwners: { g1: 'u2' }, inReview: true }),
      [
        '/grants/gr1/revoke',
        'POST',
        { reason: 'roleChange', newOwners: { g1: 'u2' }, inReview: true },
      ],
    ],
    ['keepGrant', () => api.keepGrant('gr/1'), ['/review/gr%2F1/keep', 'POST', null]],
  ] as const)(
    '%s grava com o método e o corpo certos',
    async (_name, call, [path, method, body]) => {
      await call();
      expect(sent()).toEqual({ path, method, body });
    }
  );
});
