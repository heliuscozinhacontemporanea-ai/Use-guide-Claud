import type { Translate } from '../../../shared/i18n/translate';
import { formatConsoleWhen } from '../../../shared/utils/consoleTime';
import { formatMoneyMinor } from '../../../shared/utils/money';
import type { CaseDetail, CaseEvent, CaseTopic } from '../types/casework';
import {
  caseCauseText,
  deskPersonName,
  OPENED_BY_SYSTEM,
  payeeContext,
  requesterRole,
} from './caseText';

export interface HistoryLine {
  id: string;
  title: string;
  /** "@ana.souza · hoje, 14:02". */
  by: string;
  /** Motivo e nota de quem decidiu. */
  detail: string | null;
}

const REASON_GROUP: Record<string, string> = {
  forwarded: 'forwardReasons',
  return_asked: 'returnReasons',
  returned_by_team: 'manualReturnReasons',
  refund_requested: 'appFailureReasons',
  refunded: 'appFailureReasons',
  reopened: 'reopenReasons',
  refund_refused: 'recovery.causes',
  pix_key_asked: 'recovery.causes',
  pix_declined: 'pixDeclineReasons',
  pix_key_asked_again: 'pixKeyProblems',
  dispute_accepted: 'dispute.acceptReasons',
  deposit_refused: 'depositReasons',
};

/** Fim com o motivo de uma decisão; os outros casos dizem só o desfecho. */
const OUTCOME_REASONS: Partial<Record<CaseTopic, string>> = {
  dispute: 'dispute.conclusions',
  refund_outside_app: 'outside.reasons',
};

/** Feitos por quem pediu ajuda ou recebeu o ingresso, e não pelo sistema, quando não há `staffUid`. */
const BY_REQUESTER = new Set(['opened', 'message', 'reopened']);
const BY_RECEIVER = new Set(['return_answered', 'returned']);

function eventTitle(event: CaseEvent, supportCase: CaseDetail, t: Translate, locale: string) {
  const { params } = event;
  switch (event.type) {
    case 'opened':
      if (OPENED_BY_SYSTEM.has(supportCase.topic)) return t('casework.events.openedBySystem');
      return params.from
        ? t('casework.events.incident', { from: params.from })
        : t('casework.events.opened');
    case 'contact':
      return t('casework.events.contact', {
        channel: t(`casework.channels.${params.channel}`, { defaultValue: '' }),
      });
    case 'cause': {
      const cause = caseCauseText(supportCase, supportCase.purchase?.buyer ?? null, t, locale);
      return t('casework.events.cause', { cause: cause?.title ?? '' });
    }
    case 'replied':
      return t(
        params.thread === 'receiver'
          ? 'casework.events.repliedReceiver'
          : 'casework.events.repliedRequester'
      );
    case 'forwarded':
      return t('casework.events.forwarded', {
        from: t(`casework.queues.${params.from}`, { defaultValue: '' }),
        to: t(`casework.queues.${params.to}`, { defaultValue: '' }),
      });
    case 'refund_requested':
    case 'refunded':
    case 'pix_requested':
    case 'pix_paid':
    case 'dispute_opened':
    case 'dispute_returned':
    case 'deposit_refused':
    case 'outside_refund_found':
    case 'unmatched_payment_found':
    case 'stripe_fee_found':
    case 'payout_refused':
      return t(`casework.events.${event.type}`, {
        amount: formatMoneyMinor(Number(params.amountMinor), locale),
      });
    case 'resolved':
      return t(`casework.outcomes.${params.outcome}`, {
        ...payeeContext(supportCase.topic === 'partner_pix'),
        defaultValue: t('casework.status.resolved'),
      });
    default:
      return t(`casework.events.${event.type}`, {
        ...params,
        defaultValue: t('casework.events.unknown'),
      });
  }
}

function eventActor(event: CaseEvent, supportCase: CaseDetail, t: Translate): string {
  const { staffUid, params } = event;
  if (event.type === 'transferred' && params.username) {
    return t('casework.events.transferredTo', { username: params.username });
  }
  if (staffUid) return supportCase.staffNames[staffUid] ?? t('casework.who.deleted');
  if (event.type === 'pix_key_received') {
    return supportCase.topic === 'partner_pix'
      ? requesterRole(supportCase.topic, t)
      : deskPersonName(supportCase.purchase?.buyer ?? null, t);
  }
  if (event.type === 'opened' && OPENED_BY_SYSTEM.has(supportCase.topic))
    return t('casework.who.system');
  if (BY_REQUESTER.has(event.type)) return deskPersonName(supportCase.requester, t);
  if (BY_RECEIVER.has(event.type)) return deskPersonName(supportCase.receiver, t);
  return t('casework.who.system');
}

/** O histórico em linhas, da mais antiga para a mais nova (D54). */
export function caseHistory(
  supportCase: CaseDetail,
  t: Translate,
  locale: string,
  now: Date = new Date()
): HistoryLine[] {
  const separator = t('common.listSeparator');
  return supportCase.events.map((event) => {
    const group =
      event.type === 'resolved' ? OUTCOME_REASONS[supportCase.topic] : REASON_GROUP[event.type];
    const code = event.params.reason ?? event.params.cause;
    const reason = group && code ? t(`casework.${group}.${code}`, { defaultValue: '' }) : '';
    return {
      id: event.id,
      title: eventTitle(event, supportCase, t, locale),
      by: [eventActor(event, supportCase, t), formatConsoleWhen(event.at, t, locale, now)].join(
        separator
      ),
      detail: [reason, event.params.note].filter(Boolean).join(separator) || null,
    };
  });
}
