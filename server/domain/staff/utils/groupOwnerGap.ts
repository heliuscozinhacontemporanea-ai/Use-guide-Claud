import type { StaffRoleId } from '../types/staffRoles';
import type { StaffGrant, StaffMember } from '../types/staffTypes';
import { canOwnGroups, roleOwnsGroups } from './groupOwnership';
import { isStaffMemberReady } from './staffAccess';
import { isGrantCurrent, reviewableEndOf } from './staffReview';

/**
 * Por que o dono não pode mais cuidar do grupo (D46 regra 6). `temporaryEnded`, `notReviewed` e
 * `roleTraining` são os fins sozinhos; `roleEnded` e `offboarded` só acontecem fora das telas que pedem
 * o novo dono (script ou dado de antes da D46).
 */
export type StaffOwnerGapCause =
  | 'temporaryEnded'
  | 'notReviewed'
  | 'roleTraining'
  | 'roleEnded'
  | 'firstAccess'
  | 'offboarded'
  | 'other';

export interface StaffOwnerGap {
  cause: StaffOwnerGapCause;
  /** O papel que permitia cuidar, quando a causa é dele. */
  roleId: StaffRoleId | null;
  /** Quando terminou; `null` quando não há data (treinamento, primeiro acesso). */
  at: string | null;
}

const gap = (
  cause: StaffOwnerGapCause,
  roleId: StaffRoleId | null = null,
  at: string | null = null
): StaffOwnerGap => ({ cause, roleId, at });

/**
 * "Sem quem cuida", calculado na leitura: o grupo continua com o dono gravado, que não pode mais cuidar.
 * `ownerGrants` são as concessões gravadas do dono, lidas só quando ele não pode cuidar.
 */
export function ownerGapOf(
  owner: StaffMember | null,
  ownerGrants: readonly StaffGrant[],
  now: Date
): StaffOwnerGap | null {
  if (owner && canOwnGroups(owner, now)) return null;
  if (!owner || owner.status === 'offboarded') {
    return gap('offboarded', null, owner?.offboardedAt ?? null);
  }
  if (!isStaffMemberReady(owner, now)) return gap('firstAccess');
  const copies = owner.grants.filter((grant) => roleOwnsGroups(grant.roleId));
  const untrained = copies.find((grant) => isGrantCurrent(grant, now));
  if (untrained) return gap('roleTraining', untrained.roleId);
  // Fim que o job ainda não gravou: a cópia continua na pessoa.
  const lapsed = copies
    .map((grant) => ({ roleId: grant.roleId, end: reviewableEndOf(grant, now) }))
    .sort((a, b) => (b.end?.at ?? '').localeCompare(a.end?.at ?? ''))[0];
  if (lapsed?.end) return gap(lapsed.end.cause, lapsed.roleId, lapsed.end.at);
  const ended = ownerGrants
    .filter(
      (grant) =>
        roleOwnsGroups(grant.roleId) &&
        (grant.status === 'expired' || grant.status === 'revoked') &&
        grant.endedAt !== null
    )
    .sort((a, b) => (b.endedAt ?? '').localeCompare(a.endedAt ?? ''))[0];
  if (!ended) return gap('other');
  if (ended.status === 'revoked') return gap('roleEnded', ended.roleId, ended.endedAt);
  const temporary = ended.endsAt !== null && ended.endedAt === ended.endsAt;
  return gap(temporary ? 'temporaryEnded' : 'notReviewed', ended.roleId, ended.endedAt);
}
