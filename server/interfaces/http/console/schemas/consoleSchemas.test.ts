import { describe, expect, it } from 'vitest';
import {
  acceptInviteSchema,
  auditQuerySchema,
  declarationsSchema,
  grantDecisionSchema,
  grantListQuerySchema,
  grantProposeSchema,
  groupCreateSchema,
  groupUpdateSchema,
  inviteCreateSchema,
  onboardingStepSchema,
} from './consoleSchemas';

const TOKEN = 'A'.repeat(43);

describe('acceptInviteSchema', () => {
  it('aceita token base64url e primeiro nome com inicial', () => {
    expect(acceptInviteSchema.safeParse({ token: TOKEN, displayName: 'Lia S.' }).success).toBe(
      true
    );
    expect(
      acceptInviteSchema.safeParse({ token: TOKEN, displayName: "João D'Ávila" }).success
    ).toBe(true);
  });

  it.each([
    { token: 'curto', displayName: 'Lia S.' },
    { token: `${TOKEN}=`, displayName: 'Lia S.' },
    { token: TOKEN, displayName: 'L' },
    { token: TOKEN, displayName: '<img src=x>' },
    { token: TOKEN, displayName: '1Lia' },
    { token: TOKEN, displayName: 'Lia S.', groupId: 'g-access' },
    { token: TOKEN, displayName: 'Lia S.', isOwner: true },
  ])('recusa %j', (body) => {
    expect(acceptInviteSchema.safeParse(body).success).toBe(false);
  });
});

describe('inviteCreateSchema', () => {
  it('e-mail de trabalho e grupo; o papel vem do grupo, nunca do corpo', () => {
    expect(
      inviteCreateSchema.safeParse({ workEmail: 'lia@atende.com.br', groupId: 'g-s1' }).success
    ).toBe(true);
    expect(
      inviteCreateSchema.safeParse({
        workEmail: 'lia@atende.com.br',
        groupId: 'g-s1',
        roleId: 'auditor',
      }).success
    ).toBe(false);
    expect(inviteCreateSchema.safeParse({ workEmail: 'lia', groupId: 'g-s1' }).success).toBe(false);
  });

  it('acesso temporário: o último dia como AAAA-MM-DD; o intervalo é do serviço', () => {
    const base = { workEmail: 'lia@atende.com.br', groupId: 'g-s1' };
    expect(inviteCreateSchema.safeParse({ ...base, endsOn: '2027-01-31' }).success).toBe(true);
    for (const endsOn of ['31/01/2027', '2027-01-31T23:59', '', 20270131]) {
      expect(inviteCreateSchema.safeParse({ ...base, endsOn }).success).toBe(false);
    }
  });
});

describe('onboardingStepSchema', () => {
  it('cada passo com a versão; treino do papel só com papel conhecido', () => {
    expect(onboardingStepSchema.safeParse({ step: 'confidentiality', version: 1 }).success).toBe(
      true
    );
    expect(
      onboardingStepSchema.safeParse({ step: 'roleTraining', version: 1, roleId: 'support1' })
        .success
    ).toBe(true);
    expect(
      onboardingStepSchema.safeParse({ step: 'roleTraining', version: 1, roleId: 'superuser' })
        .success
    ).toBe(false);
    expect(
      onboardingStepSchema.safeParse({ step: 'confidentiality', version: 1, at: '2020-01-01' })
        .success
    ).toBe(false);
    expect(onboardingStepSchema.safeParse({ step: 'confidentiality', version: 0 }).success).toBe(
      false
    );
  });
});

describe('declarationsSchema', () => {
  it('até 20 contas', () => {
    expect(declarationsSchema.safeParse({ usernames: ['ana'] }).success).toBe(true);
    expect(declarationsSchema.safeParse({ usernames: Array(21).fill('ana') }).success).toBe(false);
    expect(declarationsSchema.safeParse({ usernames: [], uids: ['x'] }).success).toBe(false);
  });
});

describe('grupos', () => {
  const scope = { queues: ['reembolsos'], locales: ['pt-BR'], destinations: [] };

  it('cria sem validade e com escopo fechado', () => {
    const group = { name: 'Atendimento 1', roleId: 'support1', scope, ownerUid: 'lead1' };
    expect(groupCreateSchema.safeParse(group).success).toBe(true);
    expect(groupCreateSchema.safeParse({ ...group, validityDays: 90 }).success).toBe(false);
    expect(
      groupCreateSchema.safeParse({ ...group, scope: { ...scope, locales: ['de'] } }).success
    ).toBe(false);
    expect(groupCreateSchema.safeParse({ ...group, scope: { ...scope, all: true } }).success).toBe(
      false
    );
  });

  it('a edição não troca o papel e não aceita corpo vazio', () => {
    expect(groupUpdateSchema.safeParse({ name: 'Novo nome' }).success).toBe(true);
    expect(groupUpdateSchema.safeParse({}).success).toBe(false);
    expect(groupUpdateSchema.safeParse({ roleId: 'auditor' }).success).toBe(false);
  });
});

describe('proposta de concessão', () => {
  it('pessoa, grupo, motivo e, no acesso temporário, o último dia', () => {
    const base = { uid: 'agent', groupId: 'g-s1', reason: 'coverage' };
    expect(grantProposeSchema.safeParse(base).success).toBe(true);
    expect(grantProposeSchema.safeParse({ ...base, endsOn: '2027-01-31' }).success).toBe(true);
    expect(grantProposeSchema.safeParse({ ...base, endsOn: '31/01/2027' }).success).toBe(false);
    // Fim calculado, papel e situação nunca vêm do corpo.
    for (const extra of [
      { endsAt: '2027-02-01T02:59:59.999Z' },
      { roleId: 'auditor' },
      { status: 'active' },
      { replacesGrantId: 'gr-1' },
    ]) {
      expect(grantProposeSchema.safeParse({ ...base, ...extra }).success).toBe(false);
    }
  });
});

describe('decisão de concessão', () => {
  it('motivo da lista de aprovar ou de recusar, conforme a decisão', () => {
    expect(grantDecisionSchema.safeParse({ approve: true, reason: 'justified' }).success).toBe(
      true
    );
    expect(grantDecisionSchema.safeParse({ approve: false, reason: 'notNeeded' }).success).toBe(
      true
    );
    expect(grantDecisionSchema.safeParse({ approve: true, reason: 'notNeeded' }).success).toBe(
      false
    );
    expect(
      grantDecisionSchema.safeParse({ approve: true, reason: 'justified', mode: 'selfStepUp' })
        .success
    ).toBe(false);
    expect(
      grantDecisionSchema.safeParse({ approve: true, reason: 'justified', note: 'x'.repeat(501) })
        .success
    ).toBe(false);
  });

  it('lista de concessões com um filtro só', () => {
    expect(grantListQuerySchema.safeParse({ groupId: 'g-s1' }).success).toBe(true);
    expect(grantListQuerySchema.safeParse({}).success).toBe(false);
    expect(grantListQuerySchema.safeParse({ uid: 'a', groupId: 'g' }).success).toBe(false);
  });
});

describe('auditQuerySchema', () => {
  it('"próprias" sem filtro; "área" só com área; "todas" com um filtro', () => {
    expect(auditQuerySchema.safeParse({}).success).toBe(true);
    expect(auditQuerySchema.safeParse({ scope: 'own', area: 'access' }).success).toBe(false);
    expect(auditQuerySchema.safeParse({ scope: 'area', area: 'access' }).success).toBe(true);
    expect(auditQuerySchema.safeParse({ scope: 'area', actorUid: 'x' }).success).toBe(false);
    expect(auditQuerySchema.safeParse({ scope: 'all', actorUid: 'x' }).success).toBe(true);
    expect(
      auditQuerySchema.safeParse({ scope: 'all', targetType: 'staffGrant', targetId: 'g1' }).success
    ).toBe(true);
    expect(auditQuerySchema.safeParse({ scope: 'all', targetType: 'staffGrant' }).success).toBe(
      false
    );
    expect(
      auditQuerySchema.safeParse({ scope: 'all', actorUid: 'x', area: 'access' }).success
    ).toBe(false);
    expect(auditQuerySchema.safeParse({ limit: '51' }).success).toBe(false);
  });
});
