import { CASE_QUEUES, type CaseAgent, type CaseQueue } from '../../../../domain/casework';
import { STAFF_ROLES, type StaffActor, type StaffRoleId } from '../../../../domain/staff';

/** Filas em que cada papel trabalha (D44 §5.1). Papel sem fila aqui não recebe caso de compra. */
const WORK_QUEUES: Partial<Record<StaffRoleId, readonly CaseQueue[]>> = {
  support1: ['support1'],
  support2: ['support1', 'support2'],
  supportLead: ['support1', 'support2', 'supportLead'],
  financeAnalyst: ['finance'],
  financeApprover: ['financeApprover'],
  trustAnalyst: ['trust'],
  trustLead: ['trust'],
  partnerships: ['partnerships'],
  partnershipsLead: ['partnerships'],
  legal: ['legal'],
  opsEngineer: ['ops'],
};

/** Só leem, para auditar, medir ou atender um titular. */
const READ_ONLY_ROLES: readonly StaffRoleId[] = ['auditor', 'privacy', 'quality', 'planning'];

/** Fila de quem recebe o que cada papel passa adiante (`forwardsTo`). */
const QUEUE_OF_ROLE: Partial<Record<StaffRoleId, CaseQueue>> = {
  support2: 'support2',
  supportLead: 'supportLead',
  financeAnalyst: 'finance',
  financeApprover: 'financeApprover',
  trustAnalyst: 'trust',
  trustLead: 'trust',
  partnerships: 'partnerships',
  partnershipsLead: 'partnerships',
  legal: 'legal',
};

/** Até quanto cada papel reembolsa sozinho (D44 §4.6), em centavos; `null` é sem teto. */
const REFUND_LIMIT: Partial<Record<StaffRoleId, number | null>> = {
  support1: 50_000,
  support2: 200_000,
  supportLead: 500_000,
  financeApprover: null,
};

const unique = <T>(values: readonly T[]): T[] => [...new Set(values)];

export function caseAgentOf(actor: StaffActor): CaseAgent {
  const { member, roleIds } = actor;
  const [firstName = ''] = (member.displayName ?? '').trim().split(/\s+/);
  return {
    uid: member.uid,
    name: firstName,
    queues: member.isOwner ? CASE_QUEUES : unique(roleIds.flatMap((id) => WORK_QUEUES[id] ?? [])),
    readQueues: roleIds.some((id) => READ_ONLY_ROLES.includes(id)) ? CASE_QUEUES : [],
    declaredUids: member.declaredAccountUids,
  };
}

/** Para onde a pessoa passa o caso adiante; a fila de onde ele veio vale sempre (o serviço confere). */
export function forwardQueuesOf(actor: StaffActor): CaseQueue[] {
  return unique(
    actor.roleIds.flatMap((id) =>
      STAFF_ROLES[id].forwardsTo.flatMap((to) => (to === 'owner' ? [] : (QUEUE_OF_ROLE[to] ?? [])))
    )
  );
}

/** Contestação perdida que o Use Guide cobre com prova de fora do app: a alçada de perdoar dívida (D16, D44 §4.6). */
const DISPUTE_COVER_LIMIT: typeof REFUND_LIMIT = { financeAnalyst: 20_000, financeApprover: null };

export const refundLimitOf = (actor: StaffActor) => limitOf(actor, REFUND_LIMIT);
export const disputeCoverLimitOf = (actor: StaffActor) => limitOf(actor, DISPUTE_COVER_LIMIT);

/** Alçada da pessoa: a maior entre os papéis; `undefined` quando nenhum decide. */
function limitOf(actor: StaffActor, table: typeof REFUND_LIMIT): number | null | undefined {
  const limits = actor.roleIds.flatMap((id) => {
    const limit = table[id];
    return limit === undefined ? [] : [limit];
  });
  if (limits.length === 0) return undefined;
  return limits.includes(null) ? null : Math.max(...limits.map((limit) => limit ?? 0));
}
