import { StaffError } from '../errors/staffError';
import type { StaffStorePort } from '../ports/staffStorePort';
import type { StaffRoleId } from '../types/staffRoles';
import type { StaffActor, StaffGroup, StaffMember } from '../types/staffTypes';
import { canManageGroup, canProposeForGroup, managesAllGroups } from '../utils/grantPolicy';
import {
  canOwnGroups,
  endsGroupOwnership,
  GROUP_HANDOVER_MAX,
  GROUP_OWNER_ROLE_IDS,
  roleOwnsGroups,
} from '../utils/groupOwnership';
import { effectiveGrants } from '../utils/staffAccess';
import { isGrantCurrent } from '../utils/staffReview';
import { type StaffClock, systemClock } from './staffClock';

const CANDIDATE_SCAN = 100;
const MEMBER_SCAN = 2000;

/** De quem são os grupos a passar: quem sai (EQ3b), quem perde o papel (EQ3c, EQ11b) ou nenhum (EQ5b). */
export type StaffHandoverSubject =
  | { kind: 'offboard'; uid: string }
  | { kind: 'revoke'; grantId: string }
  | { kind: 'owner' };

/** Quem pode passar a cuidar: o papel que permite, ou o Responsável. */
export interface StaffOwnerCandidate {
  uid: string;
  displayName: string | null;
  roleId: StaffRoleId | null;
  isOwner: boolean;
}

export interface StaffHandoverOptions {
  /** Os grupos que precisam de um dono novo, com quantas pessoas cada um tem agora. */
  groups: Array<{ group: StaffGroup; people: number }>;
  candidates: StaffOwnerCandidate[];
}

/**
 * O que a escolha do novo dono mostra (D46 regras 1, 2 e 5), com as mesmas regras de quem desliga, tira o
 * papel ou troca o dono. A troca em si é conferida de novo na transação.
 */
export class StaffHandoverService {
  constructor(
    private readonly store: StaffStorePort,
    private readonly now: StaffClock = systemClock
  ) {}

  async options(actor: StaffActor, subject: StaffHandoverSubject): Promise<StaffHandoverOptions> {
    const now = this.now();
    const { fromUid, groups } = await this.groupsOf(actor, subject, now);
    const showCandidates = groups.length > 0 || subject.kind === 'owner';
    const [people, candidates] = await Promise.all([
      this.peopleIn(groups, now),
      showCandidates ? this.candidatesExcept(fromUid, now) : [],
    ]);
    return {
      groups: groups.map((group) => ({ group, people: people.get(group.id) ?? 0 })),
      candidates,
    };
  }

  private async groupsOf(
    actor: StaffActor,
    subject: StaffHandoverSubject,
    now: Date
  ): Promise<{ fromUid: string | null; groups: StaffGroup[] }> {
    if (subject.kind === 'offboard') {
      if (!actor.permissions.has('staff.offboard')) {
        throw new StaffError('FORBIDDEN', 'Sem permissão para desligar.');
      }
      return { fromUid: subject.uid, groups: await this.ownedBy(subject.uid) };
    }
    if (subject.kind === 'revoke') {
      const grant = await this.store.getGrant(subject.grantId);
      const group = grant ? await this.store.getGroup(grant.groupId) : null;
      const allowed =
        group !== null &&
        (canManageGroup(actor.member, group, now) || canProposeForGroup(actor.member, group, now));
      if (!grant || !allowed) {
        throw new StaffError('FORBIDDEN', 'Sem permissão para tirar este papel.');
      }
      const member = await this.store.getMember(grant.uid);
      const ends =
        member !== null &&
        grant.status === 'active' &&
        endsGroupOwnership(member, { grantId: grant.id, roleId: grant.roleId }, now);
      return { fromUid: grant.uid, groups: ends ? await this.ownedBy(grant.uid) : [] };
    }
    if (!managesAllGroups(actor.member, now)) {
      throw new StaffError('FORBIDDEN', 'Só o Administrador de acesso troca o dono do grupo.');
    }
    return { fromUid: null, groups: [] };
  }

  private ownedBy(uid: string): Promise<StaffGroup[]> {
    return this.store.listGroups({ ownerUid: uid, limit: GROUP_HANDOVER_MAX });
  }

  private async peopleIn(groups: StaffGroup[], now: Date): Promise<Map<string, number>> {
    const counts = new Map<string, number>();
    if (groups.length === 0) return counts;
    const ids = new Set(groups.map((group) => group.id));
    const members = await this.store.listMembersInGroups([...ids], MEMBER_SCAN);
    for (const member of members) {
      const inGroups = new Set(
        member.grants
          .filter((grant) => ids.has(grant.groupId) && isGrantCurrent(grant, now))
          .map((grant) => grant.groupId)
      );
      for (const id of inGroups) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return counts;
  }

  private async candidatesExcept(fromUid: string | null, now: Date) {
    const pages = await Promise.all([
      this.store.listActiveOwners(CANDIDATE_SCAN),
      ...GROUP_OWNER_ROLE_IDS.map((roleId) =>
        this.store.listActiveMembersWithRole(roleId, CANDIDATE_SCAN)
      ),
    ]);
    const unique = new Map<string, StaffMember>();
    for (const member of pages.flat()) unique.set(member.uid, member);
    return [...unique.values()]
      .filter((member) => member.uid !== fromUid && canOwnGroups(member, now))
      .map(
        (member): StaffOwnerCandidate => ({
          uid: member.uid,
          displayName: member.displayName,
          roleId: member.isOwner
            ? null
            : (effectiveGrants(member, now).find((grant) => roleOwnsGroups(grant.roleId))?.roleId ??
              null),
          isOwner: member.isOwner,
        })
      );
  }
}
