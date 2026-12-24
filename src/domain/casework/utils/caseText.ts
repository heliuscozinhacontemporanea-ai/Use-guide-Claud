import type { Translate } from '../../../shared/i18n/translate';
import { formatBusinessDateTime } from '../../../shared/utils/businessDateTime';
import { formatConsoleWhen } from '../../../shared/utils/consoleTime';
import { formatMoneyMinor } from '../../../shared/utils/money';
import { placeTimeSuffix } from '../../../shared/utils/placeTime';
import type { StatusTone } from '../../../ui/components/StatusText';
import type {
  CaseDetail,
  CaseSubject,
  CaseSummary,
  CaseTopic,
  DeskPerson,
} from '../types/casework';

const HOUR_MS = 3_600_000;
const MINUTE_MS = 60_000;

/** "@ana.souza", ou o nome curto de quem ainda não tem @; conta apagada não tem nenhum dos dois. */
export function deskPersonName(person: DeskPerson | null, t: Translate): string {
  if (person?.username) return `@${person.username}`;
  return person?.shortName ?? t('casework.who.deleted');
}

/** Em evento, o parceiro é o organizador. */
export function caseTopicText(topic: CaseTopic, type: CaseSubject['type'], t: Translate): string {
  const event = topic === 'partner_problem' && type === 'ticket_order';
  return t(`casework.topics.${event ? 'partner_problem_event' : topic}`);
}

const FROM_PARTNER: ReadonlySet<CaseTopic> = new Set(['payout', 'dispute', 'deposit_refused']);

/** Com quem a equipe conversa: o parceiro fala do dinheiro dele e da venda contestada; o resto é de quem comprou. */
export function requesterRole(topic: CaseTopic, t: Translate): string {
  return t(`casework.who.${FROM_PARTNER.has(topic) ? 'partner' : 'buyer'}`);
}

/** Casos que o sistema abre: ninguém pediu ajuda (D56). */
export const OPENED_BY_SYSTEM: ReadonlySet<CaseTopic> = new Set([
  'refund_rejected',
  'dispute',
  'deposit_refused',
]);

/** Data de um registro ou prazo do serviço, na hora do lugar dele (AGENTS.md §1). */
export function serviceDateTime(
  iso: string,
  place: { timeZone: string | null; city?: string | null },
  t: Translate,
  locale: string
): string {
  const zone = { timeZone: place.timeZone ?? undefined, city: place.city ?? undefined };
  return `${formatBusinessDateTime(iso, locale, zone.timeZone)}${placeTimeSuffix(t, zone, iso)}`;
}

/** Quem está com o caso: "Atendimento 1 · com você". */
export function caseHolderText(supportCase: CaseDetail, t: Translate): string {
  const queue = t(`casework.queues.${supportCase.queue}`);
  if (supportCase.mine) return t('casework.holder.mine', { queue });
  const name = supportCase.assigneeUid && supportCase.staffNames[supportCase.assigneeUid];
  return name ? t('casework.holder.other', { queue, name }) : t('casework.holder.none', { queue });
}

export interface CaseStatus {
  tone: StatusTone;
  text: string;
}

/** Situação numa linha: o prazo de quem tem de agir, quem se espera ou o fim. */
export function caseStatus(
  supportCase: CaseSummary,
  t: Translate,
  locale: string,
  now: Date = new Date()
): CaseStatus {
  if (supportCase.state === 'resolved') {
    return { tone: 'success', text: t('casework.status.resolved') };
  }
  if (supportCase.state === 'waiting') {
    const who = requesterRole(supportCase.topic, t);
    const waitingFor = supportCase.waitingFor ?? 'requester';
    return { tone: 'muted', text: t(`casework.status.${waitingFor}`, { who }) };
  }
  const when = formatConsoleWhen(supportCase.dueAt, t, locale, now);
  const left = Date.parse(supportCase.dueAt) - now.getTime();
  if (left < 0) return { tone: 'danger', text: t('casework.status.late', { when }) };
  const deadline = supportCase.firstReplyAt ? 'due' : 'replyBy';
  // Num caso que o sistema abriu ninguém espera resposta: o prazo é o da decisão ou, no depósito, o de olhar.
  const opened = supportCase.topic === 'deposit_refused' ? 'due' : 'decideBy';
  const label = OPENED_BY_SYSTEM.has(supportCase.topic) ? opened : deadline;
  return {
    tone: left <= 24 * HOUR_MS ? 'warn' : 'muted',
    text: t(`casework.status.${label}`, { when }),
  };
}

/** "18 min", "3 h" ou "2 dias" entre o pedido e a solução. */
export function caseDuration(from: string, to: string, t: Translate): string {
  const ms = Math.max(0, Date.parse(to) - Date.parse(from));
  if (ms < HOUR_MS) {
    return t('casework.duration.minutes', { count: Math.max(1, Math.round(ms / MINUTE_MS)) });
  }
  if (ms < 24 * HOUR_MS) {
    return t('casework.duration.hours', { count: Math.round(ms / HOUR_MS) });
  }
  return t('casework.duration.days', { count: Math.round(ms / (24 * HOUR_MS)) });
}

export interface CauseText {
  title: string;
  text: string;
}

/** O que o sistema encontrou, do código e dos fatos da causa. */
export function caseCauseText(
  { cause, subject }: CaseSummary,
  buyer: DeskPerson | null,
  t: Translate,
  locale: string
): CauseText | null {
  if (!cause) return null;
  const { position, date, username, amountMinor } = cause.facts;
  const values = {
    position,
    person: deskPersonName(buyer, t),
    holder: username ? `@${username}` : t('casework.who.deleted'),
    amount: typeof amountMinor === 'number' ? formatMoneyMinor(amountMinor, locale) : '',
    date: typeof date === 'string' ? serviceDateTime(date, subject, t, locale) : '',
  };
  return {
    title: t(`casework.causes.${cause.code}.title`, {
      ...values,
      defaultValue: t('casework.page.foundNone'),
    }),
    text: t(`casework.causes.${cause.code}.text`, { ...values, defaultValue: '' }),
  };
}

/** Prazo para transferir, quando a causa é o ingresso ainda estar com quem comprou. */
export function transferDeadlineText(
  { cause, subject }: CaseSummary,
  t: Translate,
  locale: string
): string | null {
  if (cause?.code !== 'ticket_with_you' || typeof cause.facts.date !== 'string') return null;
  return t('casework.page.transferUntil', {
    date: serviceDateTime(cause.facts.date, subject, t, locale),
  });
}
