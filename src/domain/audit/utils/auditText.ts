import type { Translate } from '../../../shared/i18n/translate';
import { formatBusinessDate, formatBusinessDay } from '../../../shared/utils/businessDateTime';
import { isDeviceInOtherZone } from '../../../shared/utils/placeTime';
import { PLATFORM_TIME_ZONE, zonedDayKey } from '../../../shared/utils/timeZones';
import { AUDIT_SYSTEM_UID, type AuditEntryView } from '../types/auditEntry';

const DAY_MS = 86_400_000;
// O servidor grava a versão no código da ação (`staff.onboarding.lgpdTraining.v1`).
const ONBOARDING = /^(staff\.onboarding\.[a-zA-Z]+)\.v(\d+)$/;
const GRANT = /^staff\.grant\.(propose|approve|reject|activate|revoke|keep|lapse)$/;

/** Lista de motivos de cada ação (§7.10 A09); a mesma chave pode existir em mais de uma lista. */
const REASON_KEYS: Record<string, string> = {
  'staff.grant.propose': 'reasons.proposal',
  'staff.grant.activate': 'reasons.proposal',
  // O convite propõe o papel do grupo a uma pessoa nova (`newMember`).
  'staff.invite.create': 'reasons.proposal',
  'staff.grant.approve': 'reasons.approval',
  'staff.grant.reject': 'reasons.rejection',
  'staff.grant.revoke': 'reasons.revocation',
  'staff.grant.keep': 'reasons.review',
  'staff.grant.lapse': 'reasons.review',
  'staff.member.offboard': 'reasons.offboarding',
  'staff.invite.revoke': 'reasons.inviteRevocation',
  'case.forward': 'casework.forwardReasons',
  'case.reopen': 'casework.reopenReasons',
  'case.return.ask': 'casework.returnReasons',
  'case.return.manual': 'casework.manualReturnReasons',
  'case.refund.request': 'casework.appFailureReasons',
  'case.refund.appFailure': 'casework.appFailureReasons',
  'case.refund.retry': 'casework.recovery.causes',
  'case.pix.request': 'casework.recovery.causes',
  'case.pix.approve': 'casework.recovery.causes',
  'case.pix.reveal': 'casework.recovery.causes',
  'case.pix.paid': 'casework.recovery.causes',
  'case.pix.decline': 'casework.pixDeclineReasons',
  'case.pix.askAnother': 'casework.pixKeyProblems',
  'case.dispute.accept': 'casework.dispute.acceptReasons',
  'case.dispute.conclude': 'casework.dispute.conclusions',
  'case.outsideRefund.cancel': 'casework.outside.reasons',
  'case.outsideRefund.keep': 'casework.outside.reasons',
  'case.outsideRefund.payPartner': 'casework.outside.reasons',
  'case.payment.return': 'casework.outside.paymentReasons',
  'case.contact': 'casework.channels',
  // Com atendimento, o motivo é o protocolo dele, e aparece como veio.
  'record.open': 'casework.recordReasons',
  'record.open.blocked': 'reasons.recordBlocked',
};

/**
 * A troca de dono junto do desligamento ou do fim do papel leva o motivo dessa decisão, com a marca de
 * onde veio (D46); trocar pelo Editar grupo não tem motivo.
 */
const GROUP_OWNER = 'staff.group.owner';
function groupOwnerReasons(entry: AuditEntryView): string | undefined {
  if (entry.flags.includes('onOffboard')) return 'reasons.offboarding';
  if (entry.flags.includes('onRoleEnd') || entry.flags.includes('onReviewRemove')) {
    return 'reasons.revocation';
  }
  return undefined;
}

const unknownPerson = (name: string | null | undefined, t: Translate) =>
  name ?? t('common.unknownPerson');

const roleName = (roleId: string, t: Translate) =>
  t(`roleNames.${roleId}`, { defaultValue: roleId });

/** "Aprovou concessão", "Concluiu a LGPD": a ação sem o alvo (PC5, AU2). */
export function auditActionName(entry: AuditEntryView, t: Translate): string {
  const code = ONBOARDING.exec(entry.action)?.[1] ?? entry.action;
  return t(`auditActions.${code}`, {
    defaultValue: t('auditActions.unknown', { code: entry.action }),
  });
}

/** "Aprovou Atendimento 2": título da linha (AU1), com o papel quando a ação é de concessão. */
export function auditActionTitle(entry: AuditEntryView, t: Translate): string {
  const grant = GRANT.exec(entry.action)?.[1];
  if (grant && entry.target.roleId) {
    return t(`auditGrantActions.${grant}`, { role: roleName(entry.target.roleId, t) });
  }
  return auditActionName(entry, t);
}

/** "versão 1" ou "Atendimento 1 · versão 1" de um passo do primeiro acesso. */
function onboardingTarget(entry: AuditEntryView, t: Translate): string | null {
  const version = ONBOARDING.exec(entry.action)?.[2];
  if (!version) return null;
  const text = t('auditTargets.version', { version });
  return entry.target.roleId
    ? [roleName(entry.target.roleId, t), text].join(t('common.listSeparator'))
    : text;
}

/** Atendimento e compra pelo número inteiro, que é público (§9.6); a busca, pelo tipo do dado (D54). */
function caseworkTarget({ target }: AuditEntryView, t: Translate): string | null {
  if (target.type === 'case' || target.type === 'purchase') return target.id;
  if (target.type === 'search') return t(`auditSearch.${target.id}`, { defaultValue: target.id });
  return null;
}

/** Pessoa do alvo quando não é quem agiu (a própria pessoa não se repete na linha). */
function otherPerson(entry: AuditEntryView, t: Translate): string | null {
  const { target } = entry;
  if (!('personName' in target)) return null;
  if (target.personUid === entry.actor.uid) return null;
  return unknownPerson(target.personName, t);
}

function groupTarget(entry: AuditEntryView, t: Translate): string | null {
  if (!('groupName' in entry.target)) return null;
  return t('auditTargets.group', { name: entry.target.groupName ?? t('common.none') });
}

/** "grupo Cobertura · para Ana A.": quem passou a cuidar, mesmo quando foi quem agiu (D46). */
function groupOwnerTarget(entry: AuditEntryView, t: Translate): string | null {
  const { target } = entry;
  if (entry.action !== GROUP_OWNER || !('personName' in target)) return null;
  return t('auditTargets.groupOwner', {
    group: target.groupName ?? t('common.none'),
    name: unknownPerson(target.personName, t),
  });
}

/**
 * "para Fábio L.", "grupo Compras pt-BR", "versão 1": o alvo na linha da lista (AU1). Quando o alvo é a
 * própria pessoa ("Desligou · Elisa T."), o nome vem sem "para".
 */
export function auditTargetLine(entry: AuditEntryView, t: Translate): string {
  const own = caseworkTarget(entry, t) ?? onboardingTarget(entry, t);
  if (own) return own;
  const owner = groupOwnerTarget(entry, t);
  if (owner) return owner;
  const person = otherPerson(entry, t);
  if (person) {
    return entry.target.type === 'staffMember'
      ? person
      : t('auditTargets.forPerson', { name: person });
  }
  return groupTarget(entry, t) ?? '';
}

/** "Fábio L. → Atendimento 2": o alvo por extenso, na tabela (PC5) e na entrada (AU2). */
export function auditTargetFull(entry: AuditEntryView, t: Translate): string {
  const own = caseworkTarget(entry, t) ?? onboardingTarget(entry, t);
  if (own) return own;
  const owner = groupOwnerTarget(entry, t);
  if (owner) return owner;
  const person = otherPerson(entry, t);
  if (entry.target.type === 'staffGrant' && entry.target.roleId) {
    const role = roleName(entry.target.roleId, t);
    return person ? t('auditTargets.personRole', { name: person, role }) : role;
  }
  return person ?? groupTarget(entry, t) ?? '';
}

/** "concessão #g7Kx…": tipo e começo do id, para achar a entrada certa entre parecidas (AU2). */
export function auditTargetId(entry: AuditEntryView, t: Translate): string {
  const { type, id } = entry.target;
  return t('auditTargets.withId', {
    type: t(`auditTargetTypes.${type}`, { defaultValue: type }),
    id: id.length > 6 ? `${id.slice(0, 4)}…` : id,
  });
}

/**
 * O alvo na entrada (AU2): "concessão #g7Kx… · Fábio L."; o grupo já se diz no texto, sem repetir
 * "grupo" ("grupo Compras pt-BR · para Rui P.").
 */
export function auditTargetEntry(entry: AuditEntryView, t: Translate): string {
  const full = auditTargetFull(entry, t);
  const casework = caseworkTarget(entry, t);
  if (casework) {
    const type = t(`auditTargetTypes.${entry.target.type}`, { defaultValue: entry.target.type });
    return `${type} ${casework}`;
  }
  if (entry.target.type === 'staffGroup' && full) return full;
  return [auditTargetId(entry, t), full].filter(Boolean).join(t('common.listSeparator'));
}

const bySystem = (entry: AuditEntryView) => entry.actor.uid === AUDIT_SYSTEM_UID;

/** Nome de quem agiu; `null` é quem saiu da equipe, e o Use Guide é o fim automático (D45). */
export function auditActorName(entry: AuditEntryView, t: Translate): string {
  if (bySystem(entry)) return t('auditSystem.name');
  return unknownPerson(entry.actor.name, t);
}

/**
 * Papéis de quem agiu na hora da ação. O Responsável aparece com o nome curto na coluna da tabela e
 * com o nome inteiro na entrada (AU2).
 */
export function auditActorRole(
  entry: AuditEntryView,
  t: Translate,
  ownerName: 'short' | 'full' = 'short'
): string {
  if (bySystem(entry)) return t('auditSystem.role');
  if (entry.actor.isOwner) return t(ownerName === 'full' ? 'ownerRole' : 'ownerRoleShort');
  return entry.actor.roleIds.map((id) => roleName(id, t)).join(t('common.listSeparator'));
}

/** Motivo pela lista da ação; sem motivo, o traço. */
export function auditReasonText(entry: AuditEntryView, t: Translate): string {
  if (!entry.reason) return t('common.none');
  const group = entry.action === GROUP_OWNER ? groupOwnerReasons(entry) : REASON_KEYS[entry.action];
  return group ? t(`${group}.${entry.reason}`, { defaultValue: entry.reason }) : entry.reason;
}

/** "10:31" hoje, "ontem" ou "3 de dez.": a hora curta da linha (AU1). */
export function auditShortTime(
  iso: string,
  t: Translate,
  locale: string,
  now = new Date()
): string {
  const day = zonedDayKey(iso, PLATFORM_TIME_ZONE);
  if (day === zonedDayKey(now.toISOString(), PLATFORM_TIME_ZONE)) {
    return formatBusinessDate(iso, locale, { hour: '2-digit', minute: '2-digit' });
  }
  if (day === zonedDayKey(new Date(now.getTime() - DAY_MS).toISOString(), PLATFORM_TIME_ZONE)) {
    return t('time.yesterday');
  }
  return formatBusinessDay(iso, locale);
}

/**
 * "hoje, 10:31:07 (Brasília)": a hora inteira, com os segundos (AU2, PC5). A Auditoria é conta da
 * plataforma (AGENTS.md §1), sempre em Brasília; o fuso aparece para quem está em outro.
 */
export function auditFullTime(iso: string, t: Translate, locale: string, now = new Date()): string {
  const day = zonedDayKey(iso, PLATFORM_TIME_ZONE);
  const time = formatBusinessDate(iso, locale, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  let text: string;
  if (day === zonedDayKey(now.toISOString(), PLATFORM_TIME_ZONE)) {
    text = t('time.todayAt', { time });
  } else if (
    day === zonedDayKey(new Date(now.getTime() - DAY_MS).toISOString(), PLATFORM_TIME_ZONE)
  ) {
    text = t('time.yesterdayAt', { time });
  } else {
    text = `${formatBusinessDay(iso, locale)}, ${time}`;
  }
  return isDeviceInOtherZone(undefined, iso) ? `${text} ${t('common.brasilia')}` : text;
}

/** "sessão 7f2… · Chrome · macOS · 201.17.*.*": de onde veio a ação; sem origem, o traço. */
export function auditOriginText(entry: AuditEntryView, t: Translate): string {
  const { origin } = entry;
  if (!origin) return t('common.none');
  const parts = [
    origin.session ? t('auditEntry.session', { code: `${origin.session.slice(0, 3)}…` }) : null,
    origin.device,
    origin.ip,
  ].filter((part): part is string => Boolean(part));
  return parts.length ? parts.join(t('common.listSeparator')) : t('common.none');
}
