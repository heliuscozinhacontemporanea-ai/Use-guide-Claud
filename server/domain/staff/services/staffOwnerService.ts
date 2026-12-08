import { StaffError } from '../errors/staffError';
import type { StaffIdentityPort } from '../ports/staffIdentityPort';
import type { StaffStorePort } from '../ports/staffStorePort';
import {
  STAFF_DISPLAY_NAME_MAX,
  STAFF_DISPLAY_NAME_PATTERN,
  type StaffMember,
  USE_GUIDE_ORG_ID,
} from '../types/staffTypes';
import { newStaffMember, normalizeWorkEmail } from '../utils/staffMemberDraft';
import { type StaffClock, systemClock } from './staffClock';

const WORK_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Responsável do produto (regra 1 da D44, AGENTS.md §7.10): só pelo script operacional auditado. A
 * claim `admin` e o documento com `isOwner` nascem juntos; o primeiro acesso é feito no console, como
 * o de qualquer pessoa. Rodar de novo com o mesmo e-mail não cria outra conta.
 */
export class StaffOwnerService {
  constructor(
    private readonly store: StaffStorePort,
    private readonly identity: StaffIdentityPort,
    private readonly now: StaffClock = systemClock
  ) {}

  async bootstrap(input: { workEmail: string; displayName: string }): Promise<StaffMember> {
    const workEmail = normalizeWorkEmail(input.workEmail);
    const displayName = input.displayName.trim();
    if (
      !WORK_EMAIL.test(workEmail) ||
      displayName.length < 2 ||
      displayName.length > STAFF_DISPLAY_NAME_MAX ||
      !STAFF_DISPLAY_NAME_PATTERN.test(displayName)
    ) {
      throw new StaffError('INVALID_INPUT', 'E-mail ou nome inválido.');
    }
    const existing = await this.store.findMemberByWorkEmail(workEmail);
    if (existing?.status === 'offboarded') {
      throw new StaffError('INVALID_STATE', 'Esta pessoa saiu da equipe.');
    }
    const uid = await this.identity.ensureOwnerAccount({ workEmail, displayName });
    const created = {
      ...newStaffMember({
        uid,
        orgId: USE_GUIDE_ORG_ID,
        displayName,
        workEmail,
        invitedBy: null,
        createdAt: this.now().toISOString(),
      }),
      isOwner: true,
    };
    return this.store.upsertMember(created, (member) => {
      if (member.status === 'offboarded') {
        throw new StaffError('INVALID_STATE', 'Esta pessoa saiu da equipe.');
      }
      return { ...member, isOwner: true };
    });
  }
}
