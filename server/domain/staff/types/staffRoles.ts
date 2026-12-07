import type { AuditAreaCode } from './staffAuditAreas';
import type { StaffPermission } from './staffPermissions';

/** Os 22 papéis da equipe (D44, proposta seção 4.3), definidos no código. O console só concede. */
export const STAFF_ROLE_IDS = [
  'support1',
  'moderation',
  'catalogEditor',
  'support2',
  'trustAnalyst',
  'financeAnalyst',
  'partnerships',
  'supportLead',
  'trustLead',
  'financeApprover',
  'partnershipsLead',
  'catalogLead',
  'communicationsLead',
  'accessAdmin',
  'privacy',
  'legal',
  'auditor',
  'data',
  'opsEngineer',
  'quality',
  'planning',
  'communications',
] as const;

export type StaffRoleId = (typeof STAFF_ROLE_IDS)[number];
export type StaffLayer = 1 | 2 | 3 | 4;

/**
 * Quem põe a pessoa no papel e quem aprova (regra 8, §7.11). `groupOwner` é o dono do grupo; `accessAdmin`,
 * quem tem o papel Administrador de acesso; `owner`, o Responsável do produto. Sem aprovador, vale na hora.
 */
export type StaffGrantProposer = 'groupOwner' | 'accessAdmin' | 'owner';
export type StaffGrantApprover = 'accessAdmin' | 'owner' | 'accessAdminOrOwner';

export type StaffTraining = 'role' | 'leader' | 'lgpdAdvanced';

export interface StaffRoleDefinition {
  id: StaffRoleId;
  layer: StaffLayer;
  permissions: readonly StaffPermission[];
  proposer: StaffGrantProposer;
  approver: StaffGrantApprover | null;
  validityDays: number;
  training: StaffTraining;
  /** Para quem o trabalho sobe; `owner` é o Responsável do produto. */
  forwardsTo: readonly (StaffRoleId | 'owner')[];
  /** Áreas da Auditoria que o papel lê com `audit.read.area`. */
  auditAreas: readonly AuditAreaCode[];
}

const SUPPORT_1: readonly StaffPermission[] = [
  'case.read',
  'case.claim',
  'case.reply',
  'case.requestInfo',
  'case.decide',
  'case.forward',
  'case.recordContact',
  'record.read',
  'refund.decide',
];
const LEAD_COMMON: readonly StaffPermission[] = [
  'staff.read',
  'group.manage',
  'grant.request',
  'audit.read.area',
  'config.propose',
];
const LEAD_CASES: readonly StaffPermission[] = [
  'case.assign',
  'case.approve',
  'procedure.approve',
  'quality.review',
  'quality.readTeam',
  'schedule.manage',
  'reports.read',
];
const TRUST_ANALYST: readonly StaffPermission[] = [
  'case.read',
  'case.claim',
  'case.requestInfo',
  'case.decide',
  'case.forward',
  'record.read',
  'record.readWithoutCase',
  'verification.decide',
  'listingClaim.decide',
  'report.decide',
  'watchlist.manage',
  'partner.suspend.propose',
  'buyer.block',
  'partner.read',
];
const PARTNERSHIPS: readonly StaffPermission[] = [
  'case.read',
  'case.claim',
  'case.reply',
  'case.requestInfo',
  'case.decide',
  'case.forward',
  'case.recordContact',
  'record.read',
  'partner.read',
  'partner.notify',
  'forceMajeure.decide',
  'penalty.waive',
];

function role(
  id: StaffRoleId,
  layer: StaffLayer,
  permissions: readonly StaffPermission[],
  rest: Omit<StaffRoleDefinition, 'id' | 'layer' | 'permissions'>
): StaffRoleDefinition {
  return { id, layer, permissions: [...new Set(permissions)], ...rest };
}

export const STAFF_ROLES: Readonly<Record<StaffRoleId, StaffRoleDefinition>> = {
  support1: role('support1', 1, SUPPORT_1, {
    proposer: 'groupOwner',
    approver: null,
    validityDays: 180,
    training: 'role',
    forwardsTo: ['support2', 'trustAnalyst', 'financeAnalyst'],
    auditAreas: [],
  }),
  moderation: role(
    'moderation',
    1,
    ['case.read', 'case.claim', 'case.decide', 'case.forward', 'record.read', 'report.decide'],
    {
      proposer: 'groupOwner',
      approver: null,
      validityDays: 180,
      training: 'role',
      forwardsTo: ['trustLead', 'legal'],
      auditAreas: [],
    }
  ),
  catalogEditor: role('catalogEditor', 1, ['catalog.edit', 'catalog.publish'], {
    proposer: 'groupOwner',
    approver: null,
    validityDays: 180,
    training: 'role',
    forwardsTo: ['catalogLead'],
    auditAreas: [],
  }),
  support2: role('support2', 2, [...SUPPORT_1, 'case.reopen'], {
    proposer: 'groupOwner',
    approver: 'accessAdmin',
    validityDays: 180,
    training: 'role',
    forwardsTo: ['supportLead', 'trustAnalyst', 'financeAnalyst', 'legal'],
    auditAreas: [],
  }),
  trustAnalyst: role('trustAnalyst', 2, TRUST_ANALYST, {
    proposer: 'groupOwner',
    approver: 'accessAdmin',
    validityDays: 180,
    training: 'role',
    forwardsTo: ['trustLead', 'legal', 'privacy'],
    auditAreas: [],
  }),
  financeAnalyst: role(
    'financeAnalyst',
    2,
    [
      'case.read',
      'case.claim',
      'case.decide',
      'case.forward',
      'record.read',
      'refund.retry',
      'debt.forgive',
      'dispute.evidence',
      'payout.read',
      'reconciliation.read',
      'partner.read',
    ],
    {
      proposer: 'groupOwner',
      approver: 'owner',
      validityDays: 90,
      training: 'role',
      forwardsTo: ['financeApprover'],
      auditAreas: [],
    }
  ),
  partnerships: role('partnerships', 2, PARTNERSHIPS, {
    proposer: 'groupOwner',
    approver: 'accessAdmin',
    validityDays: 180,
    training: 'role',
    forwardsTo: ['partnershipsLead', 'trustAnalyst', 'financeAnalyst'],
    auditAreas: [],
  }),
  supportLead: role(
    'supportLead',
    3,
    [...SUPPORT_1, 'case.reopen', ...LEAD_CASES, ...LEAD_COMMON],
    {
      proposer: 'accessAdmin',
      approver: 'owner',
      validityDays: 180,
      training: 'leader',
      forwardsTo: ['financeApprover', 'owner'],
      auditAreas: ['support'],
    }
  ),
  trustLead: role(
    'trustLead',
    3,
    [
      ...TRUST_ANALYST,
      'partner.suspend.approve',
      'buyer.unblock',
      'session.revoke',
      ...LEAD_CASES,
      ...LEAD_COMMON,
    ],
    {
      proposer: 'accessAdmin',
      approver: 'owner',
      validityDays: 180,
      training: 'leader',
      forwardsTo: ['legal', 'privacy', 'owner'],
      auditAreas: ['trust'],
    }
  ),
  financeApprover: role(
    'financeApprover',
    3,
    [
      'case.read',
      'case.approve',
      'record.read',
      'money.approve',
      'refund.decide',
      'debt.forgive',
      'penalty.waive',
      'payout.read',
      'reconciliation.read',
      'revenue.read',
      'partner.read',
      'plan.read',
      'procedure.approve',
      'reports.read',
      'audit.read.area',
    ],
    {
      proposer: 'accessAdmin',
      approver: 'owner',
      validityDays: 90,
      training: 'role',
      forwardsTo: ['owner'],
      auditAreas: ['finance'],
    }
  ),
  partnershipsLead: role(
    'partnershipsLead',
    3,
    [...PARTNERSHIPS, 'plan.read', 'plan.price.propose', ...LEAD_CASES, ...LEAD_COMMON],
    {
      proposer: 'accessAdmin',
      approver: 'owner',
      validityDays: 180,
      training: 'leader',
      forwardsTo: ['financeApprover', 'owner'],
      auditAreas: ['partners'],
    }
  ),
  catalogLead: role(
    'catalogLead',
    3,
    [
      'catalog.edit',
      'catalog.publish',
      'featured.manage',
      'destination.manage',
      'catalogBulk.approve',
      'procedure.approve',
      'reports.read',
      ...LEAD_COMMON,
    ],
    {
      proposer: 'accessAdmin',
      approver: 'owner',
      validityDays: 180,
      training: 'leader',
      forwardsTo: ['owner'],
      auditAreas: ['catalog'],
    }
  ),
  communicationsLead: role(
    'communicationsLead',
    3,
    ['notice.write', 'notice.approveBroad', 'macro.write', 'macro.approve', ...LEAD_COMMON],
    {
      proposer: 'accessAdmin',
      approver: 'owner',
      validityDays: 180,
      training: 'leader',
      forwardsTo: ['owner'],
      auditAreas: ['communication'],
    }
  ),
  accessAdmin: role(
    'accessAdmin',
    4,
    [
      'staff.read',
      'staff.invite',
      'staff.offboard',
      'grant.request',
      'grant.approve',
      'group.manage',
      'accessReview.run',
      'breakGlass.confirm',
      'org.manage',
      'audit.read.area',
    ],
    {
      proposer: 'owner',
      approver: 'accessAdminOrOwner',
      validityDays: 90,
      training: 'role',
      forwardsTo: ['owner'],
      auditAreas: ['access'],
    }
  ),
  privacy: role(
    'privacy',
    4,
    [
      'privacy.subject.handle',
      'privacy.incident.manage',
      'record.read',
      'record.readWithoutCase',
      'record.reveal',
      'record.readAccessLog',
      'reports.read',
      'reports.exportPersonal.approve',
      'case.read',
      'audit.read.all',
    ],
    {
      proposer: 'owner',
      approver: 'accessAdminOrOwner',
      validityDays: 90,
      training: 'lgpdAdvanced',
      forwardsTo: ['legal', 'owner'],
      auditAreas: [],
    }
  ),
  legal: role(
    'legal',
    4,
    [
      'privacy.authority.handle',
      'case.read',
      'case.claim',
      'case.reply',
      'case.decide',
      'case.forward',
      'record.read',
    ],
    {
      proposer: 'owner',
      approver: 'accessAdminOrOwner',
      validityDays: 90,
      training: 'role',
      forwardsTo: ['owner'],
      auditAreas: [],
    }
  ),
  auditor: role(
    'auditor',
    4,
    [
      'audit.read.all',
      'audit.export',
      'case.read',
      'record.read',
      'staff.read',
      'payout.read',
      'reconciliation.read',
      'revenue.read',
      'partner.read',
      'plan.read',
      'quality.readTeam',
      'reports.read',
      'ops.read',
    ],
    {
      proposer: 'owner',
      approver: 'accessAdminOrOwner',
      validityDays: 90,
      training: 'role',
      forwardsTo: ['owner'],
      auditAreas: [],
    }
  ),
  data: role('data', 4, ['reports.read', 'reports.export'], {
    proposer: 'owner',
    approver: 'accessAdminOrOwner',
    validityDays: 90,
    training: 'lgpdAdvanced',
    forwardsTo: ['privacy'],
    auditAreas: [],
  }),
  opsEngineer: role(
    'opsEngineer',
    4,
    ['ops.read', 'ops.reprocess', 'ops.runJob', 'incident.manage'],
    {
      proposer: 'owner',
      approver: 'accessAdminOrOwner',
      validityDays: 90,
      training: 'role',
      forwardsTo: ['privacy', 'owner'],
      auditAreas: ['ops'],
    }
  ),
  quality: role(
    'quality',
    4,
    ['quality.review', 'quality.readTeam', 'procedure.write', 'case.read', 'reports.read'],
    {
      proposer: 'accessAdmin',
      approver: 'owner',
      validityDays: 180,
      training: 'role',
      forwardsTo: ['supportLead', 'trustLead', 'partnershipsLead'],
      auditAreas: [],
    }
  ),
  planning: role(
    'planning',
    4,
    ['schedule.manage', 'routing.propose', 'config.propose', 'case.read', 'reports.read'],
    {
      proposer: 'accessAdmin',
      approver: 'owner',
      validityDays: 180,
      training: 'role',
      forwardsTo: ['supportLead', 'trustLead', 'partnershipsLead'],
      auditAreas: [],
    }
  ),
  communications: role('communications', 4, ['notice.write', 'macro.write'], {
    proposer: 'groupOwner',
    approver: 'accessAdmin',
    validityDays: 180,
    training: 'role',
    forwardsTo: ['communicationsLead'],
    auditAreas: [],
  }),
};

/**
 * Pares que a mesma pessoa não pode ter ao mesmo tempo (§7.11): quem concede acesso não aprova dinheiro.
 * O Auditor não acumula nenhum outro papel, porque quem audita não decide.
 */
export function rolesConflict(a: StaffRoleId, b: StaffRoleId): boolean {
  if (a === b) return false;
  if (a === 'auditor' || b === 'auditor') return true;
  const pair = new Set([a, b]);
  return pair.has('accessAdmin') && pair.has('financeApprover');
}

export function isStaffRoleId(value: unknown): value is StaffRoleId {
  return typeof value === 'string' && (STAFF_ROLE_IDS as readonly string[]).includes(value);
}
