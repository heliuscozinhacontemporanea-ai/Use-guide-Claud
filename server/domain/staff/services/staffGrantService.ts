import { StaffError } from '../errors/staffError';
import type { StaffStorePort } from '../ports/staffStorePort';
import { STAFF_ROLES } from '../types/staffRoles';
import type {
  StaffActor,
  StaffGrant,
  StaffGrantStatus,
  StaffGroup,
  StaffMember,
} from '../types/staffTypes';
import {
  canApproveRole,
  canManageGroup,
  canProposeForGroup,
  conflictingRole,
} from '../utils/grantPolicy';
import {
  endsGroupOwnership,
  type GroupHandedOver,
  type GroupOwnerChoices,
  handOverGroups,
} from '../utils/groupOwnership';
import {
  approvedGrant,
  draftGrant,
  endedGrant,
  grantStatusAt,
  rejectedGrant,
  reviewableOf,
} from '../utils/staffGrantDraft';
import { withEffectiveGrant, withoutGrant } from '../utils/staffMemberDraft';
import { isGrantCurrent, temporaryEndsAt } from '../utils/staffReview';
import { type StaffClock, systemClock } from './staffClock';

const GRANT_LIST_MAX = 100;
const APPROVER_SCAN = 50;

export interface GrantDecision {
  grant: StaffGrant;
  /** Aprovou sem segunda pessoa porque não havia outra que aprova o papel (§7.11). */
  selfApproved: boolean;
}

/** Concessão que terminou e os grupos que mudaram de dono junto (D46). */
export interface GrantRevocation {
  grant: StaffGrant;
  handedOver: GroupHandedOver[];
}

/** Concessões de papel: propor, aprovar ou recusar e revogar (regra 8, §7.11). */
export class StaffGrantService {
  constructor(
    private readonly store: StaffStorePort,
    private readonly now: StaffClock = systemClock
  ) {}

  /**
   * Põe uma pessoa num grupo. Camada 1 vale na hora; as outras esperam quem aprova. `endsOn` é o último
   * dia do acesso temporário; sobre uma concessão temporária ativa do mesmo grupo, a proposta é a
   * prorrogação dela (D45).
   */
  async propose(
    actor: StaffActor,
    input: { uid: string; groupId: string; reason: string; endsOn?: string }
  ): Promise<StaffGrant> {
    const now = this.now();
    const endsAt = input.endsOn === undefined ? null : temporaryEndsAt(input.endsOn, now);
    if (input.endsOn !== undefined && endsAt === null) {
      throw new StaffError('END_DATE_INVALID', 'Escolha um dia de amanhã até 180 dias.');
    }
    // Ninguém concede papel a si mesmo; pedir para si é a fase 6 (EQ8).
    if (input.uid === actor.member.uid) {
      throw new StaffError('SELF_APPROVAL', 'Ninguém concede papel a si mesmo.');
    }
    const group = await this.store.getGroup(input.groupId);
    if (!group) throw new StaffError('NOT_FOUND', 'Grupo não encontrado.');
    if (!canProposeForGroup(actor.member, group, now)) {
      throw new StaffError('FORBIDDEN', 'Sem permissão para conceder este papel.');
    }
    const target = await this.store.getMember(input.uid);
    if (!target || target.status === 'offboarded' || target.orgId !== group.orgId) {
      throw new StaffError('NOT_FOUND', 'Pessoa não encontrada.');
    }

    const open = (await this.store.listGrants({ uid: input.uid, limit: GRANT_LIST_MAX })).filter(
      (grant) => ['active', 'pending'].includes(grantStatusAt(grant, now))
    );
    if (open.some((grant) => grant.groupId === group.id && grant.status === 'pending')) {
      throw new StaffError('GRANT_ALREADY_PENDING', 'Já existe uma proposta para este grupo.');
    }
    const extended = open.find((grant) => grant.groupId === group.id);
    if (extended?.endsAt === null) {
      throw new StaffError('GRANT_ALREADY_ACTIVE', 'A pessoa já está neste grupo.');
    }
    if (extended?.endsAt && endsAt !== null && endsAt <= extended.endsAt) {
      throw new StaffError('END_DATE_INVALID', 'A prorrogação termina depois do acesso atual.');
    }
    const pendingRoles = open
      .filter((grant) => grant.status === 'pending')
      .map((grant) => grant.roleId);

    const grant = draftGrant({
      id: this.store.newId('grant'),
      uid: input.uid,
      group,
      proposedBy: actor.member.uid,
      reason: input.reason,
      endsAt,
      replacesGrantId: extended?.id ?? null,
      now,
    });
    await this.store.createGrant(grant, (member, replaced) => {
      assertCanReceive(member, group.roleId, now, pendingRoles);
      return activated(grant, member, replaced, group, actor.member.uid, now);
    });
    return grant;
  }

  /**
   * Aprova ou recusa uma proposta. Quem propôs só aprova quando não há outra pessoa que aprove o papel,
   * e com a segunda etapa feita agora (§7.11); a Auditoria marca.
   */
  async decide(actor: StaffActor, grantId: string, approve: boolean): Promise<GrantDecision> {
    const now = this.now();
    const grant = await this.store.getGrant(grantId);
    if (!grant) throw new StaffError('NOT_FOUND', 'Proposta não encontrada.');
    if (!canApproveRole(actor.member, grant.roleId, now)) {
      throw new StaffError('FORBIDDEN', 'Sem permissão para aprovar este papel.');
    }
    if (grant.uid === actor.member.uid) {
      throw new StaffError('SELF_APPROVAL', 'Ninguém aprova o próprio papel.');
    }
    let selfApproved = false;
    if (approve && grant.proposedBy === actor.member.uid) {
      const others = await this.otherApprovers(grant, actor.member.uid, now);
      if (others.length > 0) {
        throw new StaffError('SELF_APPROVAL', 'Outra pessoa precisa aprovar a sua proposta.');
      }
      if (!actor.recentSecondFactor) {
        throw new StaffError('STEP_UP_REQUIRED', 'Confirme a segunda etapa para aprovar sozinho.');
      }
      selfApproved = true;
    }
    const group = await this.store.getGroup(grant.groupId);
    if (!group) throw new StaffError('INVALID_STATE', 'O grupo da proposta não existe mais.');

    const result = await this.store.updateGrant(grantId, (current, member, replaced) => {
      if (current.status !== 'pending') {
        throw new StaffError('GRANT_NOT_PENDING', 'A proposta já foi decidida.');
      }
      if (grantStatusAt(current, now) === 'expired') {
        throw new StaffError('APPROVAL_EXPIRED', 'O prazo de 24 h da proposta venceu.');
      }
      if (!approve) return { grant: rejectedGrant(current, actor.member.uid, now), member };
      assertCanReceive(member, current.roleId, now);
      const mode = selfApproved ? 'selfStepUp' : 'secondPerson';
      const approved = approvedGrant(current, actor.member.uid, mode, now);
      return {
        grant: approved,
        ...activated(approved, member, replaced, group, actor.member.uid, now),
      };
    });
    return { grant: result.grant, selfApproved };
  }

  /**
   * Tira a pessoa do grupo (ou cancela a proposta): perde o papel na hora. Se era o papel que a deixava
   * cuidar de grupos, os grupos dela passam para quem foi escolhido, na mesma transação (D46 regra 5).
   */
  async revoke(
    actor: StaffActor,
    grantId: string,
    choices: GroupOwnerChoices = {}
  ): Promise<GrantRevocation> {
    const now = this.now();
    const grant = await this.store.getGrant(grantId);
    if (!grant) throw new StaffError('NOT_FOUND', 'Concessão não encontrada.');
    const group = await this.store.getGroup(grant.groupId);
    const allowed =
      group !== null &&
      (canManageGroup(actor.member, group, now) || canProposeForGroup(actor.member, group, now));
    if (!allowed) throw new StaffError('FORBIDDEN', 'Sem permissão para tirar este papel.');
    const candidateUids = [...new Set(Object.values(choices))];
    let needed = false;
    let handedOver: GroupHandedOver[] = [];
    const result = await this.store.updateGrant(
      grantId,
      (current, member) => {
        if (current.status !== 'active' && current.status !== 'pending') {
          throw new StaffError('INVALID_STATE', 'A concessão já terminou.');
        }
        needed =
          current.status === 'active' &&
          endsGroupOwnership(member, { grantId: current.id, roleId: current.roleId }, now);
        return {
          grant: endedGrant(current, actor.member.uid, now),
          member: withoutGrant(member, current.id),
        };
      },
      {
        fromUid: grant.uid,
        candidateUids,
        apply: (owned, candidates) => {
          const groups = handOverGroups({
            owned,
            choices,
            candidates,
            fromUid: grant.uid,
            needed,
            now,
          });
          handedOver = groups.map((changed) => ({
            groupId: changed.id,
            ownerUid: changed.ownerUid,
          }));
          return groups;
        },
      }
    );
    return { grant: result.grant, handedOver };
  }

  /** Fila de propostas (EQ1) e papéis de uma pessoa ou de um grupo (EQ3, EQ5). */
  async list(
    actor: StaffActor,
    query: { status?: StaffGrantStatus; uid?: string; groupId?: string }
  ): Promise<StaffGrant[]> {
    const own = query.uid === actor.member.uid;
    if (!own && !actor.permissions.has('staff.read') && !actor.permissions.has('grant.approve')) {
      throw new StaffError('FORBIDDEN', 'Sem permissão para ver os papéis da equipe.');
    }
    const now = this.now();
    // "Vencida" também vem das ativas e pendentes que passaram do prazo antes do job gravar o fim.
    const stored: Array<StaffGrantStatus | undefined> =
      query.status === 'expired' ? ['active', 'pending', 'expired'] : [query.status];
    const pages = await Promise.all(
      stored.map((status) => this.store.listGrants({ ...query, status, limit: GRANT_LIST_MAX }))
    );
    return pages
      .flat()
      .map((grant) => ({ ...grant, status: grantStatusAt(grant, now) }))
      .filter((grant) => !query.status || grant.status === query.status)
      .sort((a, b) => b.proposedAt.localeCompare(a.proposedAt))
      .slice(0, GRANT_LIST_MAX);
  }

  canDecide(actor: StaffActor, grant: StaffGrant): boolean {
    return (
      grant.status === 'pending' &&
      grant.uid !== actor.member.uid &&
      canApproveRole(actor.member, grant.roleId, this.now())
    );
  }

  private async otherApprovers(grant: StaffGrant, deciderUid: string, now: Date) {
    const needsOwner = STAFF_ROLES[grant.roleId].approver === 'owner';
    const [owners, admins] = await Promise.all([
      this.store.listActiveOwners(APPROVER_SCAN),
      needsOwner ? [] : this.store.listActiveMembersWithRole('accessAdmin', APPROVER_SCAN),
    ]);
    const seen = new Set([deciderUid, grant.uid]);
    return [...owners, ...admins].filter((member) => {
      if (seen.has(member.uid)) return false;
      seen.add(member.uid);
      return canApproveRole(member, grant.roleId, now);
    });
  }
}

/**
 * Concessão que passa a valer: copiada na pessoa e, se prorroga uma temporária que ainda vale, essa
 * termina na mesma transação. A que já terminou fica para o job do fim da revisão gravar.
 */
function activated(
  grant: StaffGrant,
  member: StaffMember,
  replaced: StaffGrant | null,
  group: StaffGroup,
  by: string,
  now: Date
): { member: StaffMember; replaced: StaffGrant | null } {
  if (grant.status !== 'active') return { member, replaced: null };
  const sameAccess =
    replaced?.status === 'active' &&
    replaced.uid === grant.uid &&
    replaced.groupId === grant.groupId &&
    isGrantCurrent(reviewableOf(replaced), now);
  return {
    member: withEffectiveGrant(member, grant, group),
    replaced: sameAccess && replaced ? endedGrant(replaced, by, now) : null,
  };
}

function assertCanReceive(
  member: StaffMember,
  roleId: StaffGrant['roleId'],
  now: Date,
  pendingRoles: StaffGrant['roleId'][] = []
): void {
  if (member.status === 'offboarded') {
    throw new StaffError('INVALID_STATE', 'A pessoa saiu da equipe.');
  }
  const conflict = conflictingRole(member, roleId, now, pendingRoles);
  if (conflict) {
    throw new StaffError(
      'SEPARATION_OF_DUTIES',
      'Este papel não pode ser somado a outro da pessoa.'
    );
  }
}
