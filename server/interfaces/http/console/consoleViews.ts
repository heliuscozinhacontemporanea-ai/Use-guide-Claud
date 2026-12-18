import type { ConsoleAuditEntryView } from '../../../application/usecases/console/listConsoleAuditApplicationUseCase';
import {
  isStaffGrantCurrent,
  type StaffGrant,
  type StaffGroup,
  type StaffGroupEntry,
  type StaffHandoverOptions,
  type StaffInvite,
  type StaffMember,
  type StaffReviewView,
  type StaffRoleDefinition,
  type StaffTargetLabel,
} from '../../../domain/staff';

/**
 * Respostas por lista de campos (§7.9 regra 4): o documento interno nunca sai inteiro. O papel que
 * deixou de valer (revisão não feita ou "Até" passado) sai da lista antes do job gravar o fim.
 */
export function memberView(member: StaffMember, now: Date) {
  const { onboarding } = member;
  return {
    uid: member.uid,
    displayName: member.displayName,
    workEmail: member.workEmail,
    status: member.status,
    isOwner: member.isOwner,
    orgId: member.orgId,
    grants: member.grants
      .filter((grant) => isStaffGrantCurrent(grant, now))
      .map((grant) => ({
        grantId: grant.grantId,
        roleId: grant.roleId,
        groupId: grant.groupId,
        scope: grant.scope,
        since: grant.since,
        endsAt: grant.endsAt,
        reviewedAt: grant.reviewedAt,
        trainedAt: onboarding.roleTrainings[grant.roleId]?.at ?? null,
      })),
    onboarding: {
      confidentialityAcceptedAt: onboarding.confidentiality?.at ?? null,
      confidentialityVersion: onboarding.confidentiality?.version ?? null,
      lgpdTrainingAt: onboarding.lgpdTraining?.at ?? null,
      lgpdTrainingVersion: onboarding.lgpdTraining?.version ?? null,
      roleTrainings: Object.fromEntries(
        Object.entries(onboarding.roleTrainings).map(([roleId, done]) => [
          roleId,
          { at: done?.at ?? null, version: done?.version ?? null },
        ])
      ),
      declarationsAt: onboarding.declarationsAt,
    },
    /** Quantas contas do app a pessoa declarou; quais, só ela vê (Minhas contas). */
    declaredAccounts: member.declaredAccountUids.length,
    invitedBy: member.invitedBy,
    createdAt: member.createdAt,
    activatedAt: member.activatedAt,
    offboardedAt: member.offboardedAt,
  };
}

/** Sem o HMAC do token: o link só existe na resposta de quem convidou. */
export function inviteView(invite: StaffInvite, now: Date) {
  const expired = invite.status === 'pending' && Date.parse(invite.expiresAt) <= now.getTime();
  return {
    id: invite.id,
    workEmail: invite.workEmail,
    groupId: invite.groupId,
    roleId: invite.roleId,
    endsAt: invite.endsAt,
    status: expired ? 'expired' : invite.status,
    invitedBy: invite.invitedBy,
    createdAt: invite.createdAt,
    expiresAt: invite.expiresAt,
    acceptedAt: invite.acceptedAt,
  };
}

/** Com `ownerGap` quando a leitura calculou o "sem quem cuida" (EQ4, EQ5; D46). */
export function groupView(group: StaffGroup | StaffGroupEntry) {
  return {
    id: group.id,
    name: group.name,
    roleId: group.roleId,
    scope: group.scope,
    ownerUid: group.ownerUid,
    orgId: group.orgId,
    createdBy: group.createdBy,
    createdAt: group.createdAt,
    updatedAt: group.updatedAt,
    ...('ownerGap' in group
      ? {
          ownerGap: group.ownerGap
            ? { cause: group.ownerGap.cause, roleId: group.ownerGap.roleId, at: group.ownerGap.at }
            : null,
        }
      : {}),
  };
}

/** A escolha do novo dono (EQ3b, EQ3c, EQ11b, EQ5b): os grupos e quem pode passar a cuidar. */
export function handoverView(options: StaffHandoverOptions) {
  return {
    groups: options.groups.map(({ group, people }) => ({
      id: group.id,
      name: group.name,
      roleId: group.roleId,
      people,
    })),
    candidates: options.candidates.map((candidate) => ({
      uid: candidate.uid,
      displayName: candidate.displayName,
      roleId: candidate.roleId,
      isOwner: candidate.isOwner,
    })),
  };
}

export function grantView(grant: StaffGrant & { canDecide?: boolean }) {
  return {
    id: grant.id,
    uid: grant.uid,
    groupId: grant.groupId,
    roleId: grant.roleId,
    status: grant.status,
    proposedBy: grant.proposedBy,
    proposedAt: grant.proposedAt,
    reason: grant.reason,
    decidedBy: grant.decidedBy,
    decidedAt: grant.decidedAt,
    approvalMode: grant.approvalMode,
    approvalDeadline: grant.approvalDeadline,
    endsAt: grant.endsAt,
    reviewedAt: grant.reviewedAt,
    replacesGrantId: grant.replacesGrantId,
    endedBy: grant.endedBy,
    endedAt: grant.endedAt,
    ...(grant.canDecide !== undefined ? { canDecide: grant.canDecide } : {}),
  };
}

export function roleView(role: StaffRoleDefinition) {
  return {
    id: role.id,
    layer: role.layer,
    permissions: [...role.permissions],
    proposer: role.proposer,
    approver: role.approver,
    training: role.training,
    forwardsTo: [...role.forwardsTo],
  };
}

/** Revisão trimestral (EQ11): a revisão aberta, a próxima e quem a pessoa revisa. */
export function reviewView(review: StaffReviewView) {
  return {
    cycle: review.cycle
      ? { id: review.cycle.id, opensAt: review.cycle.opensAt, closesAt: review.cycle.closesAt }
      : null,
    nextOpensAt: review.nextOpensAt,
    items: review.items.map((item) => ({
      grantId: item.grantId,
      uid: item.uid,
      displayName: item.displayName,
      groupId: item.groupId,
      groupName: item.groupName,
      roleId: item.roleId,
      since: item.since,
      endsAt: item.endsAt,
      kept: item.kept,
      trainingCurrent: item.trainingCurrent,
      ownedGroups: item.ownedGroups,
    })),
  };
}

/**
 * Entrada da Auditoria por lista de campos. O IP inteiro nunca sai do servidor: só os dois primeiros
 * blocos (decisão 5 da fase 0b); revelar o IP inteiro é do papel Privacidade, na fase 6.
 */
export function auditEntryView(entry: ConsoleAuditEntryView) {
  return {
    id: entry.id,
    at: entry.at,
    expireAt: entry.expireAt,
    retention: entry.retention,
    actor: {
      uid: entry.actor.uid,
      name: entry.actorName,
      isOwner: entry.actor.isOwner,
      roleIds: [...entry.actor.roleIds],
    },
    action: entry.action,
    area: entry.area,
    target: {
      type: entry.target.type,
      id: entry.target.id,
      ...pick(entry.targetLabel, 'personUid'),
      ...pick(entry.targetLabel, 'personName'),
      ...pick(entry.targetLabel, 'roleId'),
      ...pick(entry.targetLabel, 'groupName'),
    },
    reason: entry.reason ?? null,
    note: entry.note ?? null,
    flags: entry.flags ? [...entry.flags] : [],
    origin: entry.origin
      ? {
          ip: entry.origin.ip ? maskIp(entry.origin.ip) : null,
          session: entry.origin.session,
          device: entry.origin.device,
        }
      : null,
    requestId: entry.requestId ?? null,
  };
}

/** O campo só sai quando o rótulo tem ele (`null` inclusive: quem saiu da equipe). */
function pick<K extends keyof StaffTargetLabel>(label: StaffTargetLabel, key: K) {
  return key in label ? { [key]: label[key] ?? null } : {};
}

/** `201.17.4.9` → `201.17.*.*`; `2804:14c:5b80::1` → `2804:14c:*`. */
export function maskIp(ip: string): string {
  if (!ip.includes(':')) {
    const [a = '*', b = '*'] = ip.split('.');
    return `${a}.${b}.*.*`;
  }
  const head = (ip.split('::')[0] ?? '').split(':').filter(Boolean);
  const [a = '0', b = '0'] = head;
  return `${a}:${b}:*`;
}
