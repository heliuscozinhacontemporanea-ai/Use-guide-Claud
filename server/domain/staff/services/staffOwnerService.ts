import { StaffError } from '../errors/staffError';
import type { StaffIdentityPort } from '../ports/staffIdentityPort';
import type { StaffStorePort } from '../ports/staffStorePort';
import {
  STAFF_DISPLAY_NAME_MAX,
  STAFF_DISPLAY_NAME_PATTERN,
  type StaffMember,
  USE_GUIDE_ORG_ID,
} from '../types/staffTypes';
import { canOwnGroups, GROUP_HANDOVER_MAX } from '../utils/groupOwnership';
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

  /**
   * Tira o papel de Responsável (B101): as permissões acabam na hora e as sessões também. A pessoa continua
   * na equipe com os outros papéis que tiver; para sair de vez, é desligada pelo console. Rodar de novo
   * termina o que tiver ficado pela metade.
   */
  async revoke(input: { workEmail: string }): Promise<{ member: StaffMember; groups: number }> {
    const found = await this.store.findMemberByWorkEmail(normalizeWorkEmail(input.workEmail));
    if (!found) throw new StaffError('NOT_FOUND', 'Pessoa não encontrada.');
    const member = await this.store.updateOwner(found.uid, (current, activeOwnerUids) => {
      if (!current.isOwner) return current;
      if (!activeOwnerUids.some((uid) => uid !== current.uid)) {
        throw new StaffError('LAST_OWNER', 'É o último Responsável ativo.');
      }
      return { ...current, isOwner: false };
    });
    await this.identity.removeOwnerClaim(member.uid);
    await this.identity.revokeSessions(member.uid);
    const owned = canOwnGroups(member, this.now())
      ? []
      : await this.store.listGroups({ ownerUid: member.uid, limit: GROUP_HANDOVER_MAX });
    return { member, groups: owned.length };
  }
}
