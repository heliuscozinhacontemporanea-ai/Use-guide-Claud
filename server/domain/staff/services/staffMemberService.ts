import { StaffError } from '../errors/staffError';
import type { StaffIdentityPort } from '../ports/staffIdentityPort';
import type { StaffPage, StaffStorePort } from '../ports/staffStorePort';
import type { StaffRoleId } from '../types/staffRoles';
import {
  STAFF_ONBOARDING_VERSIONS,
  type StaffActor,
  type StaffMember,
  type StaffMemberStatus,
} from '../types/staffTypes';
import {
  GROUP_HANDOVER_MAX,
  type GroupHandedOver,
  type GroupOwnerChoices,
  handOverGroups,
} from '../utils/groupOwnership';
import { isFirstAccessComplete } from '../utils/staffAccess';
import { endedGrant } from '../utils/staffGrantDraft';
import { type StaffClock, systemClock } from './staffClock';

const MEMBER_PAGE_MAX = 50;
/** Contas e negócios que uma pessoa declara (EN4): um limite para a lista caber na tela e na regra. */
export const STAFF_DECLARED_ACCOUNTS_MAX = 20;

export type StaffOnboardingStep =
  | { step: 'confidentiality'; version: number }
  | { step: 'lgpdTraining'; version: number }
  | { step: 'roleTraining'; version: number; roleId: StaffRoleId };

/** Quem saiu e os grupos que mudaram de dono junto (D46). */
export interface StaffOffboarding {
  member: StaffMember;
  handedOver: GroupHandedOver[];
}

/** Pessoas da equipe (EQ2, EQ3), o primeiro acesso (EN4) e o desligamento (EQ3b). */
export class StaffMemberService {
  constructor(
    private readonly store: StaffStorePort,
    private readonly identity: StaffIdentityPort,
    private readonly now: StaffClock = systemClock
  ) {}

  async list(
    actor: StaffActor,
    query: { limit: number; cursor?: string; status?: StaffMemberStatus }
  ): Promise<StaffPage<StaffMember>> {
    assertCanRead(actor);
    return this.store.listMembers({ ...query, limit: Math.min(query.limit, MEMBER_PAGE_MAX) });
  }

  async get(actor: StaffActor, uid: string): Promise<StaffMember> {
    if (uid !== actor.member.uid) assertCanRead(actor);
    const member = await this.store.getMember(uid);
    if (!member) throw new StaffError('NOT_FOUND', 'Pessoa não encontrada.');
    return member;
  }

  /** Nomes de exibição para listas e para a Auditoria; quem saiu fica sem nome. */
  async namesOf(uids: readonly string[]): Promise<Map<string, string | null>> {
    const unique = [...new Set(uids)].filter(Boolean);
    const members = unique.length ? await this.store.getMembers(unique) : [];
    return new Map(members.map((member) => [member.uid, member.displayName]));
  }

  /** Registra um item do primeiro acesso na versão vigente; com os três feitos, a pessoa fica ativa. */
  async completeStep(actor: StaffActor, input: StaffOnboardingStep): Promise<StaffMember> {
    const now = this.now();
    if (input.version !== STAFF_ONBOARDING_VERSIONS[input.step]) {
      throw new StaffError(
        'VERSION_OUTDATED',
        'O texto mudou. Abra de novo para ver a versão atual.'
      );
    }
    if (input.step === 'roleTraining')
      await this.assertRoleOfMember(actor.member.uid, input.roleId);
    const completion = { at: now.toISOString(), version: input.version };
    return this.store.updateMember(actor.member.uid, (member) => {
      assertNotOffboarded(member);
      const onboarding =
        input.step === 'roleTraining'
          ? {
              ...member.onboarding,
              roleTrainings: { ...member.onboarding.roleTrainings, [input.roleId]: completion },
            }
          : { ...member.onboarding, [input.step]: completion };
      return activateWhenReady({ ...member, onboarding }, now);
    });
  }

  /** As contas do app que a pessoa declara como dela; o console não entrega casos ligados a elas. */
  async declareAccounts(actor: StaffActor, accountUids: readonly string[]): Promise<StaffMember> {
    const now = this.now();
    const unique = [...new Set(accountUids)];
    if (unique.length > STAFF_DECLARED_ACCOUNTS_MAX) {
      throw new StaffError('TOO_MANY_ACCOUNTS', 'Contas demais na declaração.');
    }
    return this.store.updateMember(actor.member.uid, (member) => {
      assertNotOffboarded(member);
      return activateWhenReady(
        {
          ...member,
          declaredAccountUids: unique,
          onboarding: { ...member.onboarding, declarationsAt: now.toISOString() },
        },
        now
      );
    });
  }

  /**
   * Desliga na hora (EQ3b): encerra as sessões, tira os papéis, passa os grupos dela para quem foi escolhido
   * e apaga a conta da equipe. Fica só o uid, que a Auditoria usa. O Responsável só sai por script.
   */
  async offboard(
    actor: StaffActor,
    uid: string,
    choices: GroupOwnerChoices = {}
  ): Promise<StaffOffboarding> {
    if (!actor.permissions.has('staff.offboard')) {
      throw new StaffError('FORBIDDEN', 'Sem permissão para desligar.');
    }
    if (uid === actor.member.uid) throw new StaffError('FORBIDDEN', 'Ninguém desliga a si mesmo.');
    const target = await this.store.getMember(uid);
    if (!target) throw new StaffError('NOT_FOUND', 'Pessoa não encontrada.');
    if (target.isOwner) throw new StaffError('FORBIDDEN', 'O Responsável não sai pelo console.');
    if (target.status === 'offboarded') {
      throw new StaffError('INVALID_STATE', 'A pessoa já foi desligada.');
    }
    const now = this.now();
    const candidateUids = [...new Set(Object.values(choices))];
    // Confere antes de encerrar as sessões; a transação confere de novo (D46 regra 3).
    const [owned, candidates] = await Promise.all([
      this.store.listGroups({ ownerUid: uid, limit: GROUP_HANDOVER_MAX + 1 }),
      candidateUids.length > 0 ? this.store.getMembers(candidateUids) : [],
    ]);
    const handover = { owned, choices, candidates, fromUid: uid, needed: true, now };
    handOverGroups(handover);
    await this.identity.revokeSessions(uid);
    let handedOver: GroupHandedOver[] = [];
    const member = await this.store.offboardMember(
      uid,
      (current) => ({
        ...current,
        status: 'offboarded',
        displayName: null,
        workEmail: null,
        grants: [],
        declaredAccountUids: [],
        offboardedAt: now.toISOString(),
      }),
      (grant) => endedGrant(grant, actor.member.uid, now),
      {
        fromUid: uid,
        candidateUids,
        apply: (current, people) => {
          const groups = handOverGroups({ ...handover, owned: current, candidates: people });
          handedOver = groups.map((group) => ({ groupId: group.id, ownerUid: group.ownerUid }));
          return groups;
        },
      }
    );
    await this.identity.deleteAccount(uid);
    return { member, handedOver };
  }

  /** "Encerrar sessões" em Minha conta (EN6): sai de todos os aparelhos. */
  revokeOwnSessions(actor: StaffActor): Promise<void> {
    return this.identity.revokeSessions(actor.member.uid);
  }

  /** Só treina um papel quem está no grupo dele ou tem uma proposta aberta para ele. */
  private async assertRoleOfMember(uid: string, roleId: StaffRoleId): Promise<void> {
    const grants = await this.store.listGrants({ uid, limit: 100 });
    const open = grants.some(
      (grant) =>
        grant.roleId === roleId && (grant.status === 'active' || grant.status === 'pending')
    );
    if (!open) throw new StaffError('FORBIDDEN', 'Este papel não é seu.');
  }
}

function assertCanRead(actor: StaffActor): void {
  if (!actor.permissions.has('staff.read')) {
    throw new StaffError('FORBIDDEN', 'Sem permissão para ver a equipe.');
  }
}

function assertNotOffboarded(member: StaffMember): void {
  if (member.status === 'offboarded') throw new StaffError('FORBIDDEN', 'Conta desligada.');
}

function activateWhenReady(member: StaffMember, now: Date): StaffMember {
  if (member.status !== 'onboarding' || !isFirstAccessComplete(member, now)) return member;
  return { ...member, status: 'active', activatedAt: now.toISOString() };
}
