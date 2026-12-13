import { StaffError } from '../errors/staffError';
import type { InviteTokenPort } from '../ports/inviteTokenPort';
import { StaffAccountExistsError, type StaffIdentityPort } from '../ports/staffIdentityPort';
import type { StaffStorePort } from '../ports/staffStorePort';
import type {
  StaffActor,
  StaffGrant,
  StaffInvite,
  StaffInviteStatus,
  StaffMember,
} from '../types/staffTypes';
import { USE_GUIDE_ORG_ID } from '../types/staffTypes';
import { canManageGroup, canProposeForGroup } from '../utils/grantPolicy';
import { isStaffMemberReady } from '../utils/staffAccess';
import { draftGrant } from '../utils/staffGrantDraft';
import { newStaffMember, normalizeWorkEmail, withEffectiveGrant } from '../utils/staffMemberDraft';
import { temporaryEndsAt } from '../utils/staffReview';
import { type StaffClock, systemClock } from './staffClock';

/** O link do convite vale 72 h (EQ10). */
export const STAFF_INVITE_HOURS = 72;
/** Dias depois do vencimento em que o convite, com o e-mail, é apagado (§7.5). */
export const STAFF_INVITE_RETENTION_DAYS = 30;
const INVITE_LIST_MAX = 50;

export interface IssuedStaffInvite {
  invite: StaffInvite;
  /** Mostrado uma vez a quem convidou, para copiar o link; nunca é gravado. */
  token: string;
}

export interface AcceptedStaffInvite {
  invite: StaffInvite;
  member: StaffMember;
  grant: StaffGrant;
  signInToken: string;
}

/** Convites da equipe (EQ10): a conta da equipe só nasce de um convite (regra 7). */
export class StaffInviteService {
  constructor(
    private readonly store: StaffStorePort,
    private readonly identity: StaffIdentityPort,
    private readonly tokens: InviteTokenPort,
    private readonly now: StaffClock = systemClock
  ) {}

  /**
   * O dono do grupo ou o Administrador de acesso convida, para um grupo que pode conceder. Com
   * `endsOn`, o acesso é temporário até 23h59 (Brasília) desse dia (D45).
   */
  async create(
    actor: StaffActor,
    input: { workEmail: string; groupId: string; endsOn?: string }
  ): Promise<IssuedStaffInvite> {
    const now = this.now();
    const endsAt = input.endsOn === undefined ? null : temporaryEndsAt(input.endsOn, now);
    if (input.endsOn !== undefined && endsAt === null) {
      throw new StaffError('END_DATE_INVALID', 'Escolha um dia de amanhã até 180 dias.');
    }
    const group = await this.store.getGroup(input.groupId);
    if (!group) throw new StaffError('NOT_FOUND', 'Grupo não encontrado.');
    const allowed =
      (actor.permissions.has('staff.invite') || canManageGroup(actor.member, group, now)) &&
      canProposeForGroup(actor.member, group, now);
    if (!allowed) throw new StaffError('FORBIDDEN', 'Sem permissão para convidar para este grupo.');

    const workEmail = normalizeWorkEmail(input.workEmail);
    if (await this.store.findMemberByWorkEmail(workEmail)) {
      throw new StaffError('STAFF_ALREADY_EXISTS', 'Este e-mail já é de uma pessoa da equipe.');
    }
    const pending = await this.store.findPendingInviteByEmail(workEmail);
    if (pending && Date.parse(pending.expiresAt) > now.getTime()) {
      throw new StaffError(
        'INVITE_ALREADY_PENDING',
        'Já existe um convite aberto para este e-mail.'
      );
    }

    const { token, tokenHash } = this.tokens.issue();
    // O convite de acesso temporário vence junto com o acesso, se ele acabar antes das 72 h.
    const expiresAt = Math.min(
      now.getTime() + STAFF_INVITE_HOURS * 3_600_000,
      endsAt ? Date.parse(endsAt) : Number.POSITIVE_INFINITY
    );
    const invite: StaffInvite = {
      id: this.store.newId('invite'),
      tokenHash,
      workEmail,
      orgId: USE_GUIDE_ORG_ID,
      groupId: group.id,
      roleId: group.roleId,
      endsAt,
      status: 'pending',
      invitedBy: actor.member.uid,
      createdAt: now.toISOString(),
      expiresAt: new Date(expiresAt).toISOString(),
      purgeAt: new Date(expiresAt + STAFF_INVITE_RETENTION_DAYS * 86_400_000).toISOString(),
      acceptedUid: null,
      acceptedAt: null,
    };
    await this.store.createInvite(invite);
    return { invite, token };
  }

  async list(actor: StaffActor, status: StaffInviteStatus): Promise<StaffInvite[]> {
    if (!actor.permissions.has('staff.invite') && !actor.permissions.has('group.manage')) {
      throw new StaffError('FORBIDDEN', 'Sem permissão para ver convites.');
    }
    return this.store.listInvites({ limit: INVITE_LIST_MAX, status });
  }

  /** Quem convidou ou quem convida pela equipe toda cancela um convite aberto. */
  async revoke(actor: StaffActor, inviteId: string): Promise<StaffInvite> {
    const invite = await this.store.getInvite(inviteId);
    if (!invite) throw new StaffError('NOT_FOUND', 'Convite não encontrado.');
    if (invite.invitedBy !== actor.member.uid && !actor.permissions.has('staff.invite')) {
      throw new StaffError('FORBIDDEN', 'Sem permissão para cancelar este convite.');
    }
    return this.store.updateInvite(inviteId, (current) => {
      if (current.status !== 'pending') {
        throw new StaffError('INVALID_STATE', 'O convite já foi usado ou cancelado.');
      }
      return { ...current, status: 'revoked' };
    });
  }

  /**
   * Primeiro acesso: o link cria a conta no locatário da equipe, sem senha, e devolve um token de
   * entrada. A pessoa define a senha e ativa a segunda etapa no console (EN3).
   */
  async accept(input: { token: string; displayName: string }): Promise<AcceptedStaffInvite> {
    const now = this.now();
    const at = now.toISOString();
    const invite = await this.store.findInviteByTokenHash(this.tokens.hash(input.token));
    const workEmail = invite?.workEmail;
    if (
      invite?.status !== 'pending' ||
      !workEmail ||
      Date.parse(invite.expiresAt) <= now.getTime()
    ) {
      throw new StaffError('INVITE_INVALID', 'Convite inválido ou vencido.');
    }
    const [inviter, group] = await Promise.all([
      this.store.getMember(invite.invitedBy),
      this.store.getGroup(invite.groupId),
    ]);
    // Quem convidou pode ter saído da equipe ou o grupo pode ter mudado nas 72 h.
    if (!inviter || !isStaffMemberReady(inviter, now) || !group || group.roleId !== invite.roleId) {
      throw new StaffError('INVITE_INVALID', 'Convite inválido ou vencido.');
    }
    if (await this.store.findMemberByWorkEmail(workEmail)) {
      throw new StaffError('STAFF_ALREADY_EXISTS', 'Este e-mail já é de uma pessoa da equipe.');
    }

    const displayName = input.displayName.trim();
    const uid = await this.identity
      .createAccount({ workEmail, displayName })
      .catch((error: unknown) => {
        if (error instanceof StaffAccountExistsError) {
          throw new StaffError('STAFF_ALREADY_EXISTS', 'Este e-mail já é de uma pessoa da equipe.');
        }
        throw error;
      });

    const grant = draftGrant({
      id: this.store.newId('grant'),
      uid,
      group,
      proposedBy: invite.invitedBy,
      reason: 'newMember',
      endsAt: invite.endsAt,
      now,
    });
    const member = withEffectiveGrant(
      newStaffMember({
        uid,
        orgId: invite.orgId,
        displayName,
        workEmail,
        invitedBy: invite.invitedBy,
        createdAt: at,
      }),
      grant,
      group
    );
    const accepted = (current: StaffInvite): StaffInvite => {
      if (current.status !== 'pending') {
        throw new StaffError('INVITE_INVALID', 'Convite inválido ou vencido.');
      }
      return { ...current, status: 'accepted', workEmail: null, acceptedUid: uid, acceptedAt: at };
    };
    try {
      await this.store.acceptInvite(invite.id, accepted, member, grant);
    } catch (error) {
      // Dois aceites ao mesmo tempo: a conta criada por quem perdeu é apagada.
      await this.identity.deleteAccount(uid).catch(() => undefined);
      throw error;
    }
    const signInToken = await this.identity.createSignInToken(uid);
    return { invite: accepted(invite), member, grant, signInToken };
  }
}
