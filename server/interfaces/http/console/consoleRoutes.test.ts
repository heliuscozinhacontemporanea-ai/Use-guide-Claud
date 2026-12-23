import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuditEntry, AuditPage, AuditQuery } from '../../../domain/audit/types/auditEntry';
import type { StaffIdentityPort } from '../../../domain/staff/ports/staffIdentityPort';
import type { StaffStorePort } from '../../../domain/staff/ports/staffStorePort';
import type { StaffSessionClaims } from '../../../domain/staff/types/staffSession';

// Montado no beforeEach, antes de qualquer requisição.
const state = vi.hoisted(() => ({
  store: null as unknown as StaffStorePort,
  identity: null as unknown as StaffIdentityPort,
  audit: [] as AuditEntry[],
  claims: new Map<string, StaffSessionClaims>(),
  tenantMissing: false,
  reviewNow: null as Date | null,
}));

vi.mock('../../../domain/staff/factory', async () => {
  const { StaffActorService } = await import('../../../domain/staff/services/staffActorService');
  const { StaffGrantService } = await import('../../../domain/staff/services/staffGrantService');
  const { StaffGroupService } = await import('../../../domain/staff/services/staffGroupService');
  const { StaffHandoverService } = await import(
    '../../../domain/staff/services/staffHandoverService'
  );
  const { StaffInviteService } = await import('../../../domain/staff/services/staffInviteService');
  const { StaffMemberService } = await import('../../../domain/staff/services/staffMemberService');
  const { StaffReviewService } = await import('../../../domain/staff/services/staffReviewService');
  const { StaffTargetLabelService } = await import(
    '../../../domain/staff/services/staffTargetLabelService'
  );
  const tokens = {
    issue: () => ({ token: 'T'.repeat(43), tokenHash: `hash:${'T'.repeat(43)}` }),
    hash: (token: string) => `hash:${token}`,
  };
  return {
    getStaffActorService: () => new StaffActorService(state.store),
    getStaffInviteService: () => new StaffInviteService(state.store, state.identity, tokens),
    getStaffGrantService: () => new StaffGrantService(state.store),
    getStaffGroupService: () => new StaffGroupService(state.store),
    getStaffHandoverService: () => new StaffHandoverService(state.store),
    getStaffMemberService: () => new StaffMemberService(state.store, state.identity),
    getStaffTargetLabelService: () => new StaffTargetLabelService(state.store),
    getStaffReviewService: () =>
      new StaffReviewService(state.store, () => state.reviewNow ?? new Date()),
  };
});

vi.mock('../../../domain/audit/factory', async () => {
  const { AuditService } = await import('../../../domain/audit/services/auditService');
  const store = {
    newId: () => `audit-${state.audit.length + 1}`,
    append: async (entry: AuditEntry) => {
      state.audit.push(entry);
    },
    list: async (query: AuditQuery): Promise<AuditPage> => ({
      entries: state.audit.filter(
        (entry) =>
          (!query.actorUid || entry.actor.uid === query.actorUid) &&
          (!query.areas?.length || query.areas.includes(entry.area))
      ),
      nextCursor: null,
    }),
  };
  return { getAuditService: () => new AuditService(store) };
});

vi.mock('../../../infrastructure/firebase/firestoreRateLimiter', () => ({
  consumeRateLimit: async () => true,
}));

vi.mock('../../../domain/users', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../domain/users')>()),
  resolveUsernameOwnerUseCase: async (username: string) => ({ uid: `app-${username}` }),
  getUserProfilesBatchUseCase: async () => [],
}));

import {
  InMemoryStaffStore,
  seedStaffScenario,
} from '../../../domain/staff/adapters/inMemoryStaffStore';
import { StaffAccountExistsError } from '../../../domain/staff/ports/staffIdentityPort';
import type { StaffMember } from '../../../domain/staff/types/staffTypes';
import { draftGrant } from '../../../domain/staff/utils/staffGrantDraft';
import { withEffectiveGrant } from '../../../domain/staff/utils/staffMemberDraft';
import { addDaysToDayKey, nextReviewCycle } from '../../../domain/staff/utils/staffReview';
import { StaffTenantNotConfiguredError } from '../../../infrastructure/firebase/staffTenant';
import { runWithLogContext } from '../../../infrastructure/logging/structuredLog';
import { PLATFORM_TIME_ZONE, zonedDayKey } from '../../../shared/kernel/timeZones';
import { consoleRouter } from './consoleRoutes';
import { resetStaffTokenVerifier, setStaffTokenVerifier } from './requireStaff';

class FakeIdentity {
  created: string[] = [];
  revoked: string[] = [];
  deleted: string[] = [];
  async createAccount(input: { workEmail: string }) {
    if (input.workEmail.startsWith('existe')) throw new StaffAccountExistsError();
    const uid = `new-${this.created.length + 1}`;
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

const DAY = 86_400_000;
let server: Server;
let base: string;
let store: InMemoryStaffStore;

function session(
  uid: string,
  options: { owner?: boolean; mfa?: boolean; ageSeconds?: number } = {}
) {
  const token = `tok-${uid}-${options.mfa === false ? 'nomfa' : 'mfa'}-${options.ageSeconds ?? 0}`;
  state.claims.set(token, {
    uid,
    ownerClaim: options.owner ?? false,
    secondFactor: options.mfa ?? true,
    authTime: Math.floor(Date.now() / 1000) - (options.ageSeconds ?? 0),
  });
  return token;
}

async function call(
  method: string,
  path: string,
  token?: string,
  body?: unknown,
  headers: Record<string, string> = {}
) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...headers,
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  return {
    status: response.status,
    cache: response.headers.get('cache-control'),
    body: text ? JSON.parse(text) : null,
  };
}

beforeAll(async () => {
  setStaffTokenVerifier({
    verify: async (token: string) => {
      if (state.tenantMissing) throw new StaffTenantNotConfiguredError();
      const claims = state.claims.get(token);
      if (!claims) throw new Error('token inválido');
      return claims;
    },
  });
  const app = express();
  app.use((_req, _res, next) => runWithLogContext({ requestId: 'req-1' }, next));
  app.use(express.json());
  app.use('/api/console', consoleRouter);
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
  });
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/console`;
});

afterAll(async () => {
  resetStaffTokenVerifier();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

beforeEach(() => {
  store = new InMemoryStaffStore();
  const now = Date.now();
  seedStaffScenario(store, new Date(now - DAY).toISOString());
  state.store = store;
  state.identity = new FakeIdentity();
  state.audit = [];
  state.claims.clear();
  state.tenantMissing = false;
  state.reviewNow = null;
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('porta do console (requireStaff)', () => {
  it('sem token: 401 no formato único, com requestId', async () => {
    const result = await call('GET', '/me');
    expect(result.status).toBe(401);
    expect(result.body).toEqual({
      error: { code: 'UNAUTHENTICATED', message: expect.any(String), requestId: 'req-1' },
    });
  });

  it('token que não é do locatário da equipe (ou revogado): 401', async () => {
    expect((await call('GET', '/me', 'token-do-app')).status).toBe(401);
  });

  it('locatário não configurado: 503 STAFF_UNAVAILABLE, sem derrubar o servidor', async () => {
    state.tenantMissing = true;
    const result = await call('GET', '/me', session('owner', { owner: true }));
    expect(result.status).toBe(503);
    expect(result.body.error.code).toBe('STAFF_UNAVAILABLE');
  });

  it('sem a segunda etapa: vê o próprio passo (/me), mas nada além', async () => {
    const token = session('agent', { mfa: false });
    expect((await call('GET', '/me', token)).status).toBe(200);
    const roles = await call('GET', '/roles', token);
    expect(roles.status).toBe(403);
    expect(roles.body.error.code).toBe('MFA_REQUIRED');
  });

  it('primeiro acesso incompleto: só os passos do primeiro acesso', async () => {
    const agent = store.members.get('agent');
    if (!agent) throw new Error('seed');
    store.members.set('agent', {
      ...agent,
      status: 'onboarding',
      onboarding: { ...agent.onboarding, confidentiality: null },
    });
    const token = session('agent');
    const groups = await call('GET', '/groups', token);
    expect(groups.body.error.code).toBe('ONBOARDING_INCOMPLETE');
    // O treinamento do papel é do primeiro acesso: os papéis já podem ser lidos.
    expect((await call('GET', '/roles', token)).status).toBe(200);
    const step = await call('POST', '/me/onboarding', token, {
      step: 'confidentiality',
      version: 1,
    });
    expect(step.status).toBe(200);
    expect(step.body.data.status).toBe('active');
  });

  it('pessoa que saiu da equipe: 403 mesmo com token válido', async () => {
    const owner = session('owner', { owner: true });
    const out = await call('POST', '/members/agent/offboard', owner, { reason: 'leftCompany' });
    expect(out.status).toBe(200);
    expect(out.body.data).toMatchObject({
      status: 'offboarded',
      displayName: null,
      workEmail: null,
    });
    const after = await call('GET', '/me', session('agent'));
    expect(after.status).toBe(403);
    expect(after.body.error.code).toBe('FORBIDDEN');
  });

  it('a claim admin sem o documento de Responsável não vira Responsável', async () => {
    const result = await call('GET', '/members', session('agent', { owner: true }));
    expect(result.status).toBe(403);
  });

  it('/me traz os grupos da própria pessoa, com quem cuida de cada um, por lista de campos', async () => {
    const result = await call('GET', '/me', session('lead1'));
    expect(result.status).toBe(200);
    expect(Object.keys(result.body.data).sort()).toEqual([
      'declaredUsernames',
      'firstAccessComplete',
      'groups',
      'member',
      'onboardingDone',
      'onboardingVersions',
      'permissions',
    ]);
    expect(Object.keys(result.body.data.onboardingDone).sort()).toEqual([
      'confidentiality',
      'declarations',
      'lgpdTraining',
      'roleTrainings',
    ]);
    const owner = store.groups.get('g-lead')?.ownerUid;
    expect(result.body.data.groups).toEqual([
      expect.objectContaining({ id: 'g-lead', roleId: 'supportLead', ownerName: `${owner} X.` }),
    ]);
  });

  it('respostas do console não ficam em cache', async () => {
    const result = await call('GET', '/me', session('owner', { owner: true }));
    expect(result.cache).toBe('private, no-store');
  });
});

describe('validação de entrada (§7.3)', () => {
  it('campo a mais no corpo é recusado com 400 VALIDATION_ERROR', async () => {
    const result = await call('POST', '/invites', session('lead1'), {
      workEmail: 'lia@atende.com.br',
      groupId: 'g-s1',
      isOwner: true,
    });
    expect(result.status).toBe(400);
    expect(result.body).toEqual({
      error: { code: 'VALIDATION_ERROR', message: expect.any(String), requestId: 'req-1' },
    });
  });

  it('filtro de concessões: exatamente um', async () => {
    const token = session('owner', { owner: true });
    expect((await call('GET', '/grants', token)).status).toBe(400);
    expect((await call('GET', '/grants?status=pending&uid=agent', token)).status).toBe(400);
    expect((await call('GET', '/grants?status=pending', token)).status).toBe(200);
  });

  it('Auditoria: filtro de quem agiu só no escopo "todas"', async () => {
    const result = await call('GET', '/audit?scope=own&actorUid=owner', session('lead1'));
    expect(result.status).toBe(400);
  });
});

const CHROME_MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const SAFARI_IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';

describe('ficha da equipe', () => {
  it('mostra quantas contas do app a pessoa declarou, sem dizer quais (decisão 6)', async () => {
    const before = await call('GET', '/members/agent', session('owner', { owner: true }));
    expect(before.body.data.declaredAccounts).toBe(0);
    expect(before.body.data).not.toHaveProperty('declaredAccountUids');
    const declared = await call('POST', '/me/declarations', session('agent'), {
      usernames: ['ana', 'bia'],
    });
    expect(declared.status).toBe(200);
    const after = await call('GET', '/members/agent', session('owner', { owner: true }));
    expect(after.body.data.declaredAccounts).toBe(2);
    expect(JSON.stringify(after.body)).not.toContain('app-ana');
  });
});

describe('IDOR e escopo (§7.10 A01)', () => {
  it('sem staff.read, não lê a ficha de outra pessoa, só a própria', async () => {
    const token = session('agent');
    expect((await call('GET', '/members/lead1', token)).status).toBe(403);
    expect((await call('GET', '/members', token)).status).toBe(403);
    expect((await call('GET', '/members/agent', token)).status).toBe(200);
  });

  it('o líder vê só os próprios grupos e não abre o grupo de outro', async () => {
    const token = session('lead1');
    const list = await call('GET', '/groups', token);
    expect(list.body.data.map((group: { id: string }) => group.id).sort()).toEqual([
      'g-fin',
      'g-s1',
      'g-s2',
    ]);
    const other = await call('GET', '/groups/g-access', token);
    expect(other.status).toBe(404);
    expect(other.body.error.code).toBe('NOT_FOUND');
  });

  it('o líder não muda o grupo de outro dono nem troca o dono do próprio', async () => {
    const token = session('lead1');
    expect((await call('PATCH', '/groups/g-fap', token, { name: 'Outro nome' })).status).toBe(404);
    const owner = await call('PATCH', '/groups/g-s1', token, { ownerUid: 'agent' });
    expect(owner.status).toBe(403);
  });

  it('o líder não convida para grupo que não é dele', async () => {
    const result = await call('POST', '/invites', session('lead1'), {
      workEmail: 'lia@atende.com.br',
      groupId: 'g-fap',
    });
    expect(result.status).toBe(403);
  });

  it('quem recebe o papel não decide a própria concessão', async () => {
    const proposed = await call('POST', '/grants', session('lead1'), {
      uid: 'admin1',
      groupId: 'g-s2',
      reason: 'roleChange',
    });
    expect(proposed.status).toBe(201);
    const decision = await call(
      'POST',
      `/grants/${proposed.body.data.id}/decision`,
      session('admin1'),
      { approve: true, reason: 'justified' }
    );
    expect(decision.status).toBe(403);
    expect(decision.body.error.code).toBe('SELF_APPROVAL');
  });
});

describe('convites', () => {
  it('o link sai uma vez para quem convidou; a lista nunca traz token nem HMAC', async () => {
    const lead = session('lead1');
    const created = await call('POST', '/invites', lead, {
      workEmail: 'Lia@Atende.com.br',
      groupId: 'g-s1',
    });
    expect(created.status).toBe(201);
    expect(created.body.data.token).toHaveLength(43);
    expect(created.body.data.invite).not.toHaveProperty('tokenHash');
    const list = await call('GET', '/invites', lead);
    expect(JSON.stringify(list.body)).not.toContain('hash:');
    expect(JSON.stringify(list.body)).not.toContain(created.body.data.token);
    expect(state.audit.map((entry) => entry.action)).toContain('staff.invite.create');
  });

  it('aceitar cria a conta, devolve o token de entrada e registra na Auditoria', async () => {
    const created = await call('POST', '/invites', session('lead1'), {
      workEmail: 'lia@atende.com.br',
      groupId: 'g-s1',
    });
    const accepted = await call('POST', '/invites/accept', undefined, {
      token: created.body.data.token,
      displayName: 'Lia S.',
    });
    expect(accepted.status).toBe(201);
    expect(accepted.body.data).toEqual({ signInToken: 'custom-new-1' });
    expect(state.audit.map((entry) => entry.action)).toEqual(
      expect.arrayContaining(['staff.invite.accept', 'staff.grant.activate'])
    );
    const again = await call('POST', '/invites/accept', undefined, {
      token: created.body.data.token,
      displayName: 'Lia S.',
    });
    expect(again.status).toBe(404);
    expect(again.body.error.code).toBe('INVITE_INVALID');
  });

  it('token desconhecido ou nome fora do padrão', async () => {
    const unknown = await call('POST', '/invites/accept', undefined, {
      token: 'x'.repeat(43),
      displayName: 'Lia S.',
    });
    expect(unknown.body.error.code).toBe('INVITE_INVALID');
    const badName = await call('POST', '/invites/accept', undefined, {
      token: 'x'.repeat(43),
      displayName: '<script>',
    });
    expect(badName.status).toBe(400);
  });
});

describe('concessões e Auditoria', () => {
  it('proposta e aprovação por outra pessoa ficam na Auditoria, sem marca de pessoa só', async () => {
    const proposed = await call('POST', '/grants', session('lead1'), {
      uid: 'agent',
      groupId: 'g-s2',
      reason: 'roleChange',
    });
    expect(proposed.body.data.status).toBe('pending');
    const approved = await call(
      'POST',
      `/grants/${proposed.body.data.id}/decision`,
      session('admin1'),
      { approve: true, reason: 'justified' }
    );
    expect(approved.status).toBe(200);
    expect(approved.body.data.status).toBe('active');
    const approval = state.audit.find((entry) => entry.action === 'staff.grant.approve');
    expect(approval).toMatchObject({ area: 'access', reason: 'justified', requestId: 'req-1' });
    expect(approval?.flags).toBeUndefined();
  });

  it('sem outra pessoa que aprove: aprova sozinho só com segunda etapa recente, e fica marcado', async () => {
    store.members.delete('owner');
    const proposed = await call('POST', '/grants', session('admin1'), {
      uid: 'agent',
      groupId: 'g-s2',
      reason: 'coverage',
    });
    expect(proposed.status).toBe(201);
    const path = `/grants/${proposed.body.data.id}/decision`;
    const old = await call('POST', path, session('admin1', { ageSeconds: 600 }), {
      approve: true,
      reason: 'justified',
    });
    expect(old.status).toBe(401);
    expect(old.body.error.code).toBe('STEP_UP_REQUIRED');
    const fresh = await call('POST', path, session('admin1'), {
      approve: true,
      reason: 'justified',
    });
    expect(fresh.status).toBe(200);
    expect(fresh.body.data.approvalMode).toBe('selfStepUp');
    const approval = state.audit.find((entry) => entry.action === 'staff.grant.approve');
    expect(approval?.flags).toEqual(['noSecondPerson', 'stepUp']);
  });

  it('sem grant.approve não decide', async () => {
    const proposed = await call('POST', '/grants', session('lead1'), {
      uid: 'agent',
      groupId: 'g-s2',
      reason: 'roleChange',
    });
    const decision = await call(
      'POST',
      `/grants/${proposed.body.data.id}/decision`,
      session('lead1'),
      { approve: true, reason: 'justified' }
    );
    expect(decision.status).toBe(403);
  });

  it('Auditoria: cada um vê as próprias ações; "todas" só com audit.read.all', async () => {
    await call('POST', '/invites', session('lead1'), {
      workEmail: 'lia@atende.com.br',
      groupId: 'g-s1',
    });
    const own = await call('GET', '/audit?scope=own', session('agent'));
    expect(own.status).toBe(200);
    expect(own.body.data.entries).toEqual([]);
    expect((await call('GET', '/audit?scope=all', session('lead1'))).status).toBe(403);
    const all = await call('GET', '/audit?scope=all', session('owner', { owner: true }));
    expect(all.body.data.entries[0]).toMatchObject({
      action: 'staff.invite.create',
      actor: { uid: 'lead1', name: 'lead1 X.' },
    });
  });

  it('de onde (opção B): a entrada guarda IP inteiro, sessão e aparelho; a API mostra o IP mascarado', async () => {
    const created = await call(
      'POST',
      '/invites',
      session('lead1'),
      { workEmail: 'lia@atende.com.br', groupId: 'g-s1' },
      { 'user-agent': CHROME_MAC }
    );
    await call(
      'POST',
      '/invites/accept',
      undefined,
      { token: created.body.data.token, displayName: 'Lia S.' },
      { 'user-agent': SAFARI_IPHONE }
    );

    const invite = state.audit.find((entry) => entry.action === 'staff.invite.create');
    expect(invite?.origin).toEqual({
      ip: '127.0.0.1',
      session: expect.stringMatching(/^[0-9a-f]{16}$/),
      device: 'Chrome · macOS',
    });
    const accept = state.audit.find((entry) => entry.action === 'staff.invite.accept');
    expect(accept?.origin).toEqual({ ip: '127.0.0.1', session: null, device: 'Safari · iOS' });

    const all = await call('GET', '/audit?scope=all', session('owner', { owner: true }));
    const view = all.body.data.entries.find(
      (entry: { action: string }) => entry.action === 'staff.invite.create'
    );
    expect(view.origin).toEqual({
      ip: '127.0.*.*',
      session: invite?.origin?.session,
      device: 'Chrome · macOS',
    });
    expect(JSON.stringify(all.body)).not.toContain('127.0.0.1');
    expect(Object.keys(view).sort()).toEqual(
      [
        'action',
        'actor',
        'area',
        'at',
        'expireAt',
        'flags',
        'id',
        'note',
        'origin',
        'reason',
        'requestId',
        'retention',
        'target',
      ].sort()
    );
    expect(Object.keys(view.actor).sort()).toEqual(['isOwner', 'name', 'roleIds', 'uid']);
  });

  it('Auditoria: o alvo vem com pessoa, papel e grupo, sem o e-mail do convite (AU1)', async () => {
    const created = await call('POST', '/invites', session('lead1'), {
      workEmail: 'lia@atende.com.br',
      groupId: 'g-s1',
    });
    await call('POST', '/invites/accept', undefined, {
      token: created.body.data.token,
      displayName: 'Lia S.',
    });
    const all = await call('GET', '/audit?scope=all', session('owner', { owner: true }));
    const target = (action: string) =>
      all.body.data.entries.find((entry: { action: string }) => entry.action === action)?.target;
    expect(target('staff.invite.create')).toEqual({
      type: 'staffInvite',
      id: created.body.data.invite.id,
      groupName: 'g-s1',
      roleId: 'support1',
    });
    expect(target('staff.grant.activate')).toMatchObject({
      type: 'staffGrant',
      personName: 'Lia S.',
      roleId: 'support1',
    });
    expect(target('staff.invite.create')).not.toHaveProperty('personName');
    expect(JSON.stringify(all.body)).not.toContain('lia@atende.com.br');
  });

  it('falha ao gravar a Auditoria não desfaz a ação e vai para o log', async () => {
    state.audit = new Proxy([] as AuditEntry[], {
      get(target, key) {
        if (key === 'push') throw new Error('Firestore fora');
        return Reflect.get(target, key);
      },
    });
    const created = await call('POST', '/invites', session('lead1'), {
      workEmail: 'lia@atende.com.br',
      groupId: 'g-s1',
    });
    expect(created.status).toBe(201);
    expect(console.error).toHaveBeenCalledWith(
      { domain: 'console', operation: 'audit.record' },
      expect.stringContaining('staff.invite.create'),
      'Error'
    );
  });
});

describe('revisão trimestral e acesso temporário (D45)', () => {
  // Dentro da próxima revisão, seja qual for o dia em que o teste roda.
  const cycle = nextReviewCycle(new Date());
  const since = new Date(Date.parse(cycle.opensAt) - 40 * DAY).toISOString();

  function giveGrant(uid: string, groupId: string) {
    const group = store.groups.get(groupId);
    if (!group) throw new Error(groupId);
    const grant = {
      ...draftGrant({
        id: `gr-${uid}-${groupId}`,
        uid,
        group,
        proposedBy: group.ownerUid,
        reason: 'newMember',
        endsAt: null,
        now: new Date(since),
      }),
      status: 'active' as const,
      decidedAt: since,
    };
    store.grants.set(grant.id, grant);
    store.members.set(uid, withEffectiveGrant(store.members.get(uid) as StaffMember, grant, group));
  }

  beforeEach(() => {
    state.reviewNow = new Date(Date.parse(cycle.opensAt) + 9 * DAY);
    giveGrant('agent', 'g-s1');
    giveGrant('agent', 'g-access');
  });

  it('o dono do grupo vê quem revisa; sem group.manage, 403', async () => {
    const review = await call('GET', '/review', session('lead1'));
    expect(review.status).toBe(200);
    expect(review.body.data.cycle).toEqual(cycle);
    expect(review.body.data.items).toEqual([
      expect.objectContaining({ grantId: 'gr-agent-g-s1', uid: 'agent', kept: false, since }),
    ]);
    expect((await call('GET', '/review', session('agent'))).status).toBe(403);
  });

  it('"Manter" grava, vai para a Auditoria uma vez e não abre grupo de outro dono', async () => {
    const kept = await call('POST', '/review/gr-agent-g-s1/keep', session('lead1'));
    expect(kept.status).toBe(200);
    expect(kept.body.data).toMatchObject({ id: 'gr-agent-g-s1', status: 'active' });
    expect(kept.body.data.reviewedAt).toBe(state.reviewNow?.toISOString());
    expect((await call('POST', '/review/gr-agent-g-s1/keep', session('lead1'))).status).toBe(200);
    const audit = state.audit.filter((entry) => entry.action === 'staff.grant.keep');
    expect(audit).toEqual([
      expect.objectContaining({
        reason: 'stillNeeded',
        target: { type: 'staffGrant', id: 'gr-agent-g-s1' },
      }),
    ]);

    const other = await call('POST', '/review/gr-agent-g-access/keep', session('lead1'));
    expect(other.status).toBe(403);
    expect(other.body.error.code).toBe('FORBIDDEN');
  });

  it('acesso temporário: "Até" no dia de Brasília; fora do intervalo, 422 END_DATE_INVALID', async () => {
    const today = zonedDayKey(new Date().toISOString(), PLATFORM_TIME_ZONE);
    const ok = await call('POST', '/grants', session('lead1'), {
      uid: 'agent',
      groupId: 'g-s2',
      reason: 'coverage',
      endsOn: addDaysToDayKey(today, 30),
    });
    expect(ok.status).toBe(201);
    expect(ok.body.data.endsAt).toMatch(/T02:59:59\.999Z$/);
    const late = await call('POST', '/grants', session('lead1'), {
      uid: 'agent',
      groupId: 'g-fin',
      reason: 'coverage',
      endsOn: addDaysToDayKey(today, 181),
    });
    expect(late.status).toBe(422);
    expect(late.body.error.code).toBe('END_DATE_INVALID');
  });
});

describe('quem cuida do grupo quando o dono sai (D46)', () => {
  const ALL = { 'g-s1': 'admin1', 'g-s2': 'owner', 'g-fin': 'admin1' };
  const leadGrant = () => {
    const group = store.groups.get('g-lead');
    if (!group) throw new Error('g-lead');
    const at = new Date(Date.now() - DAY);
    const grant = {
      ...draftGrant({
        id: 'seed-lead1-g-lead',
        uid: 'lead1',
        group,
        proposedBy: 'admin1',
        reason: 'newMember',
        endsAt: null,
        now: at,
      }),
      status: 'active' as const,
      decidedBy: 'owner',
      decidedAt: at.toISOString(),
    };
    store.grants.set(grant.id, grant);
    return grant;
  };

  it('a escolha mostra os grupos e quem pode cuidar, sem e-mail', async () => {
    const out = await call('GET', '/group-owners?uid=lead1', session('admin1'));
    expect(out.status).toBe(200);
    expect(out.body.data.groups.map((group: { id: string }) => group.id).sort()).toEqual([
      'g-fin',
      'g-s1',
      'g-s2',
    ]);
    expect(out.body.data.candidates).toEqual(
      expect.arrayContaining([
        { uid: 'admin1', displayName: 'admin1 X.', roleId: 'accessAdmin', isOwner: false },
        { uid: 'owner', displayName: 'owner X.', roleId: null, isOwner: true },
      ])
    );
    expect(JSON.stringify(out.body)).not.toContain('@');
  });

  it('a escolha só para quem pode desligar ou tirar o papel (IDOR)', async () => {
    leadGrant();
    const lead = session('lead1');
    expect((await call('GET', '/group-owners?uid=agent', lead)).status).toBe(403);
    expect((await call('GET', '/group-owners?grantId=seed-lead1-g-lead', lead)).status).toBe(403);
    expect((await call('GET', '/group-owners', lead)).status).toBe(403);
    expect((await call('GET', '/group-owners?uid=a&grantId=b', lead)).status).toBe(400);
    expect((await call('GET', '/group-owners?uid=a%2Fb', session('admin1'))).status).toBe(400);
  });

  it('desligar sem as escolhas: 409 e nada muda; com elas, tudo junto e na Auditoria', async () => {
    const admin = session('admin1');
    const missing = await call('POST', '/members/lead1/offboard', admin, {
      reason: 'contractEnded',
    });
    expect(missing.status).toBe(409);
    expect(missing.body.error.code).toBe('OWNED_GROUPS_CHANGED');
    expect(store.members.get('lead1')?.status).toBe('active');

    const bad = await call('POST', '/members/lead1/offboard', admin, {
      reason: 'contractEnded',
      newOwners: { ...ALL, 'g-s1': 'agent' },
    });
    expect(bad.status).toBe(422);
    expect(bad.body.error.code).toBe('GROUP_OWNER_INVALID');

    const done = await call('POST', '/members/lead1/offboard', admin, {
      reason: 'contractEnded',
      note: 'fim do contrato',
      newOwners: ALL,
    });
    expect(done.status).toBe(200);
    expect(store.groups.get('g-s2')?.ownerUid).toBe('owner');
    const owners = state.audit.filter((entry) => entry.action === 'staff.group.owner');
    expect(owners.map((entry) => entry.target.id).sort()).toEqual([
      'g-fin:admin1',
      'g-s1:admin1',
      'g-s2:owner',
    ]);
    for (const entry of owners) {
      expect(entry).toMatchObject({ reason: 'contractEnded', flags: ['onOffboard'] });
      expect(entry.note).toBeUndefined();
    }
    expect(state.audit.at(-1)).toMatchObject({ action: 'staff.member.offboard' });

    const audit = await call('GET', '/audit?scope=all', session('owner', { owner: true }));
    const entry = audit.body.data.entries.find(
      (item: { target: { id: string } }) => item.target.id === 'g-s2:owner'
    );
    expect(entry.target).toEqual({
      type: 'staffGroup',
      id: 'g-s2:owner',
      groupName: 'g-s2',
      personUid: 'owner',
      personName: 'owner X.',
    });
    expect(entry.flags).toEqual(['onOffboard']);
  });

  it('tirar na revisão marca a troca com "ao tirar na revisão"', async () => {
    leadGrant();
    const out = await call('POST', '/grants/seed-lead1-g-lead/revoke', session('admin1'), {
      reason: 'roleChange',
      newOwners: ALL,
      inReview: true,
    });
    expect(out.status).toBe(200);
    const flags = state.audit
      .filter((entry) => entry.action === 'staff.group.owner')
      .map((entry) => entry.flags);
    expect(flags).toEqual([['onReviewRemove'], ['onReviewRemove'], ['onReviewRemove']]);
  });

  it('o grupo diz quando ninguém pode cuidar dele', async () => {
    const admin = session('admin1');
    expect((await call('GET', '/groups/g-s1', admin)).body.data.ownerGap).toBeNull();
    const lead = store.members.get('lead1') as StaffMember;
    store.members.set('lead1', { ...lead, onboarding: { ...lead.onboarding, roleTrainings: {} } });
    const list = await call('GET', '/groups', admin);
    const group = list.body.data.find((item: { id: string }) => item.id === 'g-s1');
    expect(group.ownerGap).toEqual({ cause: 'roleTraining', roleId: 'supportLead', at: null });
  });

  it('trocar o dono no formulário registra a troca, e não uma edição', async () => {
    const group = store.groups.get('g-s1');
    const out = await call('PATCH', '/groups/g-s1', session('admin1'), {
      name: group?.name,
      scope: group?.scope,
      ownerUid: 'admin1',
    });
    expect(out.status).toBe(200);
    expect(state.audit.map((entry) => [entry.action, entry.target.id])).toEqual([
      ['staff.group.owner', 'g-s1:admin1'],
    ]);
  });
});
