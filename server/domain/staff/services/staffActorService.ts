import { StaffError } from '../errors/staffError';
import type { StaffStorePort } from '../ports/staffStorePort';
import type { StaffPermission } from '../types/staffPermissions';
import type { StaffRoleId } from '../types/staffRoles';
import type { StaffSessionClaims, StaffStage } from '../types/staffSession';
import type { StaffActor } from '../types/staffTypes';
import {
  isStaffMemberReady,
  memberHoldsRole,
  staffPermissionsOf,
  staffRoleIdsOf,
} from '../utils/staffAccess';
import { type StaffClock, systemClock } from './staffClock';

/** Aprovar sozinho pede a segunda etapa feita há no máximo 5 minutos (§7.11). */
export const STAFF_STEP_UP_SECONDS = 300;
/** Decisão de dinheiro pede a segunda etapa de novo quando a entrada tem mais de 1 h (§7.10, A07). */
export const STAFF_MONEY_STEP_UP_SECONDS = 3_600;
const ROLE_SCAN = 20;

/** Monta quem está agindo a partir do token e do documento da pessoa (D44, `requireStaff`). */
export class StaffActorService {
  constructor(
    private readonly store: StaffStorePort,
    private readonly now: StaffClock = systemClock
  ) {}

  async resolve(
    claims: StaffSessionClaims,
    requirement: StaffStage | StaffPermission
  ): Promise<StaffActor> {
    const now = this.now();
    const stored = await this.store.getMember(claims.uid);
    if (!stored || stored.status === 'offboarded') {
      throw new StaffError('FORBIDDEN', 'Conta fora da equipe.');
    }
    // Responsável só quando a claim e o documento concordam: os dois vêm do mesmo script.
    const member = { ...stored, isOwner: stored.isOwner && claims.ownerClaim };
    if (requirement !== 'session' && !claims.secondFactor) {
      throw new StaffError('MFA_REQUIRED', 'Ative a segunda etapa para continuar.');
    }
    const ready = isStaffMemberReady(member, now);
    if (requirement !== 'session' && requirement !== 'firstAccess' && !ready) {
      throw new StaffError('ONBOARDING_INCOMPLETE', 'Conclua o primeiro acesso para continuar.');
    }
    const permissions = staffPermissionsOf(member, now);
    if (!isStage(requirement) && !permissions.has(requirement)) {
      throw new StaffError('FORBIDDEN', 'Sem permissão para esta ação.');
    }
    const nowSeconds = Math.floor(now.getTime() / 1000);
    const age = nowSeconds - claims.authTime;
    const within = (seconds: number) => claims.secondFactor && age >= 0 && age <= seconds;
    return {
      member,
      permissions,
      roleIds: staffRoleIdsOf(member, now),
      recentSecondFactor: within(STAFF_STEP_UP_SECONDS),
      secondFactorForMoney: within(STAFF_MONEY_STEP_UP_SECONDS),
    };
  }

  /**
   * Outra pessoa ativa tem o papel agora? Enquanto só uma tiver, ela aprova a própria proposta com nova
   * segunda etapa (§7.11).
   */
  async hasOtherInRole(roleId: StaffRoleId, exceptUids: readonly string[]): Promise<boolean> {
    const now = this.now();
    const [owners, holders] = await Promise.all([
      this.store.listActiveOwners(ROLE_SCAN),
      this.store.listActiveMembersWithRole(roleId, ROLE_SCAN),
    ]);
    return [...owners, ...holders].some(
      (member) => !exceptUids.includes(member.uid) && memberHoldsRole(member, roleId, now)
    );
  }
}

function isStage(value: StaffStage | StaffPermission): value is StaffStage {
  return value === 'session' || value === 'firstAccess' || value === 'ready';
}
