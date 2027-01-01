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

const FROM_PARTNER: ReadonlySet<CaseTopic> = new Set([
  'payout',
  'partner_pix',
  'dispute',
  'deposit_refused',
  'payout_refused',
]);

/** Com quem a equipe conversa: o parceiro fala do dinheiro dele e da venda contestada; o resto é de quem comprou. */
export function requesterRole(topic: CaseTopic, t: Translate): string {
  return t(`casework.who.${FROM_PARTNER.has(topic) ? 'partner' : 'buyer'}`);
}

/** Casos que o sistema abre: ninguém pediu ajuda (D56). */
export const OPENED_BY_SYSTEM: ReadonlySet<CaseTopic> = new Set([
  'refund_rejected',
  'partner_pix',
  'dispute',
  'deposit_refused',
  'refund_outside_app',
  'payment_unmatched',
  'stripe_events',
  'stripe_fees',
  'payout_refused',
]);

/** O sistema encerra quando a causa acaba: o prazo da equipe é o de olhar, e não o de decidir. */
const CLOSED_BY_SYSTEM: ReadonlySet<CaseTopic> = new Set(['deposit_refused', 'payout_refused']);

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

/** Quem recebe por Pix: o texto é do comprador, com variante para o parceiro (D57). */
export function payeeContext(toPartner: boolean): { context: 'partner' | undefined } {
  return { context: toPartner ? 'partner' : undefined };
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
    const payee = payeeContext(supportCase.topic === 'partner_pix');
    return { tone: 'muted', text: t(`casework.status.${waitingFor}`, { who, ...payee }) };
  }
  const when = formatConsoleWhen(supportCase.dueAt, t, locale, now);
  const left = Date.parse(supportCase.dueAt) - now.getTime();
  if (left < 0) return { tone: 'danger', text: t('casework.status.late', { when }) };
  const deadline = supportCase.firstReplyAt ? 'due' : 'replyBy';
  const opened = CLOSED_BY_SYSTEM.has(supportCase.topic) ? 'due' : 'decideBy';
  const label = OPENED_BY_SYSTEM.has(supportCase.topic) ? opened : deadline;
  return {
    tone: left <= 24 * HOUR_MS ? 'warn' : 'muted',
    text: t(`casework.status.${label}`, { when }),
  };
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
  const { position, date, since, username, amountMinor, chargedMinor, expectedMinor } = cause.facts;
  const { payments, sales, sale, reason } = cause.facts;
  const count = payments ?? sales;
  const money = (value: unknown) =>
    typeof value === 'number' ? formatMoneyMinor(value, locale) : '';
  const values = {
    position,
    person: deskPersonName(buyer, t),
    holder: username ? `@${username}` : t('casework.who.deleted'),
    amount: money(amountMinor),
    charged: money(chargedMinor),
    expected: money(expectedMinor),
    sale,
    reason,
    ...(typeof count === 'number' ? { count } : {}),
    date: typeof date === 'string' ? serviceDateTime(date, subject, t, locale) : '',
    since: typeof since === 'string' ? formatConsoleWhen(since, t, locale) : '',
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
