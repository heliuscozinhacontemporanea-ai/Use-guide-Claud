import { isStaffRoleId, type StaffRoleId } from '../types/staffRoles';
import type {
  EffectiveGrant,
  StaffApprovalMode,
  StaffCompletion,
  StaffGrant,
  StaffGrantStatus,
  StaffGroup,
  StaffInvite,
  StaffInviteStatus,
  StaffMember,
  StaffMemberStatus,
  StaffScope,
} from '../types/staffTypes';

type Doc = Record<string, unknown>;

const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const textOrNull = (value: unknown): string | null => (typeof value === 'string' ? value : null);
const texts = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
const record = (value: unknown): Doc =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Doc) : {};

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function roleId(value: unknown): StaffRoleId {
  if (!isStaffRoleId(value)) throw new Error('Papel desconhecido no documento da equipe.');
  return value;
}

function completion(value: unknown): StaffCompletion | null {
  const data = record(value);
  return typeof data.at === 'string' && typeof data.version === 'number'
    ? { at: data.at, version: data.version }
    : null;
}

export function scopeFromDoc(value: unknown): StaffScope {
  const data = record(value);
  return {
    queues: texts(data.queues),
    locales: texts(data.locales),
    destinations: texts(data.destinations),
  };
}

function effectiveGrant(value: unknown): EffectiveGrant | null {
  const data = record(value);
  if (!isStaffRoleId(data.roleId) || typeof data.grantId !== 'string') return null;
  return {
    grantId: data.grantId,
    roleId: data.roleId,
    groupId: text(data.groupId),
    scope: scopeFromDoc(data.scope),
    since: text(data.since),
    endsAt: textOrNull(data.endsAt),
    reviewedAt: textOrNull(data.reviewedAt),
  };
}

export function memberFromDoc(uid: string, data: Doc): StaffMember {
  const onboarding = record(data.onboarding);
  const trainings = record(onboarding.roleTrainings);
  const roleTrainings: StaffMember['onboarding']['roleTrainings'] = {};
  for (const [key, value] of Object.entries(trainings)) {
    const done = completion(value);
    if (isStaffRoleId(key) && done) roleTrainings[key] = done;
  }
  return {
    uid,
    orgId: text(data.orgId),
    isOwner: data.isOwner === true,
    displayName: textOrNull(data.displayName),
    workEmail: textOrNull(data.workEmail),
    status: oneOf<StaffMemberStatus>(
      data.status,
      ['onboarding', 'active', 'offboarded'],
      'offboarded'
    ),
    onboarding: {
      confidentiality: completion(onboarding.confidentiality),
      lgpdTraining: completion(onboarding.lgpdTraining),
      roleTrainings,
      declarationsAt: textOrNull(onboarding.declarationsAt),
    },
    declaredAccountUids: texts(data.declaredAccountUids),
    grants: (Array.isArray(data.grants) ? data.grants : [])
      .map(effectiveGrant)
      .filter((grant): grant is EffectiveGrant => grant !== null),
    invitedBy: textOrNull(data.invitedBy),
    createdAt: text(data.createdAt),
    activatedAt: textOrNull(data.activatedAt),
    offboardedAt: textOrNull(data.offboardedAt),
  };
}

/** Grava a pessoa com os papéis e grupos em listas, para as buscas por papel e por grupo. */
export function memberToDoc(member: StaffMember): Doc {
  const { uid: _uid, ...rest } = member;
  return {
    ...rest,
    roleIds: [...new Set(member.grants.map((grant) => grant.roleId))],
    groupIds: [...new Set(member.grants.map((grant) => grant.groupId))],
  };
}

export function groupFromDoc(id: string, data: Doc): StaffGroup {
  return {
    id,
    name: text(data.name),
    roleId: roleId(data.roleId),
    scope: scopeFromDoc(data.scope),
    ownerUid: text(data.ownerUid),
    orgId: text(data.orgId),
    createdBy: text(data.createdBy),
    createdAt: text(data.createdAt),
    updatedAt: text(data.updatedAt),
  };
}

export function groupToDoc(group: StaffGroup): Doc {
  const { id: _id, ...rest } = group;
  return rest;
}

export function grantFromDoc(id: string, data: Doc): StaffGrant {
  return {
    id,
    uid: text(data.uid),
    groupId: text(data.groupId),
    roleId: roleId(data.roleId),
    status: oneOf<StaffGrantStatus>(
      data.status,
      ['pending', 'active', 'rejected', 'revoked', 'expired'],
      'revoked'
    ),
    proposedBy: text(data.proposedBy),
    proposedAt: text(data.proposedAt),
    reason: text(data.reason),
    decidedBy: textOrNull(data.decidedBy),
    decidedAt: textOrNull(data.decidedAt),
    approvalMode:
      data.approvalMode === null || data.approvalMode === undefined
        ? null
        : oneOf<StaffApprovalMode>(
            data.approvalMode,
            ['none', 'secondPerson', 'selfStepUp'],
            'secondPerson'
          ),
    approvalDeadline: textOrNull(data.approvalDeadline),
    endsAt: textOrNull(data.endsAt),
    reviewedAt: textOrNull(data.reviewedAt),
    reviewedBy: textOrNull(data.reviewedBy),
    replacesGrantId: textOrNull(data.replacesGrantId),
    endedBy: textOrNull(data.endedBy),
    endedAt: textOrNull(data.endedAt),
  };
}

export function grantToDoc(grant: StaffGrant): Doc {
  const { id: _id, ...rest } = grant;
  return rest;
}

export function inviteFromDoc(id: string, data: Doc): StaffInvite {
  return {
    id,
    tokenHash: text(data.tokenHash),
    workEmail: textOrNull(data.workEmail),
    orgId: text(data.orgId),
    groupId: text(data.groupId),
    roleId: roleId(data.roleId),
    endsAt: textOrNull(data.endsAt),
    status: oneOf<StaffInviteStatus>(data.status, ['pending', 'accepted', 'revoked'], 'revoked'),
    invitedBy: text(data.invitedBy),
    createdAt: text(data.createdAt),
    expiresAt: text(data.expiresAt),
    purgeAt: text(data.purgeAt),
    acceptedUid: textOrNull(data.acceptedUid),
    acceptedAt: textOrNull(data.acceptedAt),
  };
}

export function inviteToDoc(invite: StaffInvite): Doc {
  const { id: _id, ...rest } = invite;
  return rest;
}
