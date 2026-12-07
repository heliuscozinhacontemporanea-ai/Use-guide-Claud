import { StaffError } from '../errors/staffError';
import type { StaffStorePort } from '../ports/staffStorePort';
import type { StaffPermission } from '../types/staffPermissions';
import type { StaffSessionClaims, StaffStage } from '../types/staffSession';
import type { StaffActor } from '../types/staffTypes';
import { isStaffMemberReady, staffPermissionsOf } from '../utils/staffAccess';
import { type StaffClock, systemClock } from './staffClock';

/** Aprovar sozinho pede a segunda etapa feita há no máximo 5 minutos (§7.11). */
export const STAFF_STEP_UP_SECONDS = 300;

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
    return {
      member,
      permissions,
      recentSecondFactor: claims.secondFactor && age >= 0 && age <= STAFF_STEP_UP_SECONDS,
    };
  }
}

function isStage(value: StaffStage | StaffPermission): value is StaffStage {
  return value === 'session' || value === 'firstAccess' || value === 'ready';
}
