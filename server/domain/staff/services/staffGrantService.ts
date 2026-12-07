import { StaffError } from '../errors/staffError';
import type { StaffStorePort } from '../ports/staffStorePort';
import type { StaffActor, StaffGrant, StaffGrantStatus, StaffMember } from '../types/staffTypes';
import { STAFF_ROLES } from '../types/staffRoles';
import {
  canApproveRole,
  canManageGroup,
  canProposeForGroup,
  conflictingRole,
} from '../utils/grantPolicy';
import {
  approvedGrant,
  draftGrant,
  endedGrant,
  grantStatusAt,
  rejectedGrant,
} from '../utils/staffGrantDraft';
import { withEffectiveGrant, withoutGrant } from '../utils/staffMemberDraft';
import { type StaffClock, systemClock } from './staffClock';

const GRANT_LIST_MAX = 100;
const APPROVER_SCAN = 50;

export interface GrantDecision {
  grant: StaffGrant;
  /** Aprovou sem segunda pessoa porque não havia outra que aprova o papel (§7.11). */
  selfApproved: boolean;
}

/** Concessões de papel: propor, aprovar ou recusar e revogar (regra 8, §7.11). */
export class StaffGrantService {
  constructor(
    private readonly store: StaffStorePort,
    private readonly now: StaffClock = systemClock
  ) {}

  /** Põe uma pessoa num grupo. Camada 1 vale na hora; as outras esperam quem aprova. */
  async propose(
    actor: StaffActor,
    input: { uid: string; groupId: string; reason: string }
  ): Promise<StaffGrant> {
    const now = this.now();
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
    if (open.some((grant) => grant.groupId === group.id && grant.status === 'active')) {
      throw new StaffError('GRANT_ALREADY_ACTIVE', 'A pessoa já está neste grupo.');
    }
    if (open.some((grant) => grant.groupId === group.id)) {
      throw new StaffError('GRANT_ALREADY_PENDING', 'Já existe uma proposta para este grupo.');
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
      now,
    });
    await this.store.createGrant(grant, (member) => {
      assertCanReceive(member, group.roleId, now, pendingRoles);
      return withEffectiveGrant(member, grant, group);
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

    const result = await this.store.updateGrant(grantId, (current, member) => {
      if (current.status !== 'pending') {
        throw new StaffError('GRANT_NOT_PENDING', 'A proposta já foi decidida.');
      }
      if (grantStatusAt(current, now) === 'expired') {
        throw new StaffError('APPROVAL_EXPIRED', 'O prazo de 24 h da proposta venceu.');
      }
      if (!approve) return { grant: rejectedGrant(current, actor.member.uid, now), member };
      assertCanReceive(member, current.roleId, now);
      const mode = selfApproved ? 'selfStepUp' : 'secondPerson';
      const approved = approvedGrant(current, group, actor.member.uid, mode, now);
      return { grant: approved, member: withEffectiveGrant(member, approved, group) };
    });
    return { grant: result.grant, selfApproved };
  }

  /** Tira a pessoa do grupo (ou cancela a proposta): perde o papel na hora. */
  async revoke(actor: StaffActor, grantId: string): Promise<StaffGrant> {
    const now = this.now();
    const grant = await this.store.getGrant(grantId);
    if (!grant) throw new StaffError('NOT_FOUND', 'Concessão não encontrada.');
    const group = await this.store.getGroup(grant.groupId);
    const allowed =
      group !== null &&
      (canManageGroup(actor.member, group, now) || canProposeForGroup(actor.member, group, now));
    if (!allowed) throw new StaffError('FORBIDDEN', 'Sem permissão para tirar este papel.');
    const result = await this.store.updateGrant(grantId, (current, member) => {
      if (current.status !== 'active' && current.status !== 'pending') {
        throw new StaffError('INVALID_STATE', 'A concessão já terminou.');
      }
      return {
        grant: endedGrant(current, actor.member.uid, now),
        member: withoutGrant(member, current.id),
      };
    });
    return result.grant;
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
    // "Vencida" não é gravada (sem job): vem das ativas e pendentes que passaram do prazo.
    const stored: Array<StaffGrantStatus | undefined> =
      query.status === 'expired' ? ['active', 'pending'] : [query.status];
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
