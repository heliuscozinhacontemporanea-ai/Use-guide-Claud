import { StaffError } from '../errors/staffError';
import type { StaffStorePort } from '../ports/staffStorePort';
import type { StaffRoleId } from '../types/staffRoles';
import type { StaffActor, StaffGrant, StaffGroup, StaffMember } from '../types/staffTypes';
import { canManageGroup, managesAllGroups } from '../utils/grantPolicy';
import { endsGroupOwnership } from '../utils/groupOwnership';
import { isRoleTrainingCurrent } from '../utils/staffAccess';
import { keptGrant, lapsedGrant, reviewableOf } from '../utils/staffGrantDraft';
import { withoutGrant, withReviewedGrant } from '../utils/staffMemberDraft';
import {
  isGrantCurrent,
  isInReviewCycle,
  isReviewedIn,
  nextReviewCycle,
  openReviewCycle,
  reviewableEndOf,
  type StaffReviewCycle,
} from '../utils/staffReview';
import { type StaffClock, systemClock } from './staffClock';

const GROUP_SCAN = 100;
const MEMBER_PAGE = 100;
/** Teto de pessoas lidas numa revisão (20 páginas); a equipe da fase 0 cabe com folga. */
const MEMBER_SCAN = 2000;
const GRANT_PAGE = 100;

/** Uma pessoa num grupo, na lista da revisão (EQ11). */
export interface StaffReviewItem {
  grantId: string;
  uid: string;
  displayName: string | null;
  groupId: string;
  groupName: string;
  roleId: StaffRoleId;
  since: string;
  endsAt: string | null;
  /** Alguém já manteve nesta revisão. */
  kept: boolean;
  trainingCurrent: boolean;
  /** Grupos de que a pessoa cuida graças a este papel; tirar pede o novo dono (D46). */
  ownedGroups: number;
}

export interface StaffReviewView {
  /** A revisão aberta; `null` fora dos 14 dias. */
  cycle: StaffReviewCycle | null;
  nextOpensAt: string;
  items: StaffReviewItem[];
}

/** Concessão que o job do fim da revisão encerrou. */
export interface ClosedStaffGrant {
  grant: StaffGrant;
  /** `notReviewed`: ninguém manteve na revisão; `temporaryEnded`: passou do "Até". */
  cause: 'notReviewed' | 'temporaryEnded';
}

/** Revisão trimestral de acessos (D45): a lista do dono do grupo, o "Manter" e o fim automático. */
export class StaffReviewService {
  constructor(
    private readonly store: StaffStorePort,
    private readonly now: StaffClock = systemClock
  ) {}

  /** Quem a pessoa revisa: as concessões dos grupos que ela cuida, menos as dela (regra 3). */
  async list(actor: StaffActor): Promise<StaffReviewView> {
    const now = this.now();
    const cycle = openReviewCycle(now);
    const nextOpensAt = nextReviewCycle(now).opensAt;
    if (!cycle) return { cycle: null, nextOpensAt, items: [] };
    const groups = await this.managedGroups(actor, now);
    if (groups.size === 0) return { cycle, nextOpensAt, items: [] };
    const members = await this.membersOf(actor, [...groups.keys()], now);
    const owners = members.filter(
      (member) =>
        member.uid !== actor.member.uid &&
        member.grants.some(
          (grant) => isGrantCurrent(grant, now) && endsGroupOwnership(member, grant, now)
        )
    );
    const owned = await this.ownedCounts(owners.map((member) => member.uid));
    const items = members
      .filter((member) => member.uid !== actor.member.uid)
      .flatMap((member) =>
        member.grants.flatMap((grant): StaffReviewItem[] => {
          const group = groups.get(grant.groupId);
          if (!group || !isGrantCurrent(grant, now) || !isInReviewCycle(grant, cycle)) return [];
          const ownsThroughThis = endsGroupOwnership(member, grant, now);
          return [
            {
              grantId: grant.grantId,
              uid: member.uid,
              displayName: member.displayName,
              groupId: group.id,
              groupName: group.name,
              roleId: grant.roleId,
              since: grant.since,
              endsAt: grant.endsAt,
              kept: isReviewedIn(grant, cycle),
              trainingCurrent: isRoleTrainingCurrent(member, grant.roleId, now),
              ownedGroups: ownsThroughThis ? (owned.get(member.uid) ?? 0) : 0,
            },
          ];
        })
      );
    return {
      cycle,
      nextOpensAt,
      items: items.sort(
        (a, b) =>
          a.groupName.localeCompare(b.groupName) ||
          (a.displayName ?? '').localeCompare(b.displayName ?? '')
      ),
    };
  }

  /**
   * "Manter" (regra 4): um toque, só com a revisão aberta e na concessão que está nela. Repetir não muda
   * nada; `changed` diz se gravou agora, para a Auditoria registrar uma vez.
   */
  async keep(actor: StaffActor, grantId: string): Promise<{ grant: StaffGrant; changed: boolean }> {
    const now = this.now();
    const grant = await this.store.getGrant(grantId);
    if (!grant) throw new StaffError('NOT_FOUND', 'Concessão não encontrada.');
    const group = await this.store.getGroup(grant.groupId);
    if (!group || !canManageGroup(actor.member, group, now)) {
      throw new StaffError('FORBIDDEN', 'Sem permissão para revisar este grupo.');
    }
    if (grant.uid === actor.member.uid) {
      throw new StaffError('SELF_REVIEW', 'Ninguém revisa a própria concessão.');
    }
    const cycle = openReviewCycle(now);
    if (!cycle) throw new StaffError('REVIEW_CLOSED', 'A revisão não está aberta.');
    let changed = false;
    const result = await this.store.updateGrant(grantId, (current, member) => {
      const reviewable = reviewableOf(current);
      if (current.status !== 'active' || !isGrantCurrent(reviewable, now)) {
        throw new StaffError('INVALID_STATE', 'A concessão já terminou.');
      }
      if (!isInReviewCycle(reviewable, cycle)) {
        throw new StaffError('NOT_IN_REVIEW', 'Esta concessão fica para a próxima revisão.');
      }
      if (isReviewedIn(reviewable, cycle)) return { grant: current, member };
      changed = true;
      const kept = keptGrant(current, actor.member.uid, now);
      return { grant: kept, member: withReviewedGrant(member, kept) };
    });
    return { grant: result.grant, changed };
  }

  /**
   * Job diário: grava o fim das concessões que deixaram de valer (revisão não feita ou "Até" passado) e
   * tira a cópia da pessoa. O acesso já tinha acabado na hora certa pelas datas (`isGrantCurrent`).
   */
  async closeEnded(): Promise<ClosedStaffGrant[]> {
    const now = this.now();
    const closed: ClosedStaffGrant[] = [];
    let cursor: string | undefined;
    do {
      const page = await this.store.listActiveGrants({ limit: GRANT_PAGE, cursor });
      for (const grant of page.items) {
        if (reviewableEndOf(reviewableOf(grant), now) === null) continue;
        let ended: ClosedStaffGrant | null = null;
        await this.store.updateGrant(grant.id, (current, member) => {
          const end =
            current.status === 'active' ? reviewableEndOf(reviewableOf(current), now) : null;
          if (!end) return { grant: current, member };
          ended = { grant: lapsedGrant(current, end.at), cause: end.cause };
          return { grant: ended.grant, member: withoutGrant(member, current.id) };
        });
        if (ended) closed.push(ended);
      }
      cursor = page.nextCursor ?? undefined;
    } while (cursor);
    return closed;
  }

  /** Quantos grupos cada pessoa cuida, para a linha da revisão (D46). */
  private async ownedCounts(uids: string[]): Promise<Map<string, number>> {
    const counts = await Promise.all(
      uids.map(async (uid) => {
        const groups = await this.store.listGroups({ ownerUid: uid, limit: GROUP_SCAN });
        return [uid, groups.length] as const;
      })
    );
    return new Map(counts);
  }

  private async managedGroups(actor: StaffActor, now: Date): Promise<Map<string, StaffGroup>> {
    const groups = await this.store.listGroups(
      managesAllGroups(actor.member, now)
        ? { limit: GROUP_SCAN }
        : { limit: GROUP_SCAN, ownerUid: actor.member.uid }
    );
    return new Map(
      groups
        .filter((group) => canManageGroup(actor.member, group, now))
        .map((group) => [group.id, group])
    );
  }

  private async membersOf(
    actor: StaffActor,
    groupIds: string[],
    now: Date
  ): Promise<StaffMember[]> {
    if (!managesAllGroups(actor.member, now)) {
      return this.store.listMembersInGroups(groupIds, MEMBER_SCAN);
    }
    const members: StaffMember[] = [];
    let cursor: string | undefined;
    do {
      const page = await this.store.listMembers({ status: 'active', limit: MEMBER_PAGE, cursor });
      members.push(...page.items);
      cursor = page.nextCursor ?? undefined;
    } while (cursor && members.length < MEMBER_SCAN);
    return members;
  }
}
