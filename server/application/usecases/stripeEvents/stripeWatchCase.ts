import {
  openPaymentCheckCaseUseCase,
  settlePaymentCheckCaseUseCase,
} from '../../../domain/casework';
import { attachStripeWatchCaseUseCase, type StripeWatchAlert } from '../../../domain/payment';
import { DEFAULT_LOCALE } from '../../../shared/kernel/locale';

const SUBJECT = {
  type: 'system',
  id: 'stripe_events',
  code: '',
  title: 'Stripe',
  startsAt: null,
  timeZone: null,
  city: null,
} as const;

/** Um caso da Operação técnica enquanto o alerta durar; ele termina sozinho junto do alerta (D56). */
export async function openStripeWatchCase(alert: StripeWatchAlert): Promise<void> {
  const { supportCase, opened } = await openPaymentCheckCaseUseCase({
    topic: 'stripe_events',
    subject: SUBJECT,
    linkId: SUBJECT.id,
    cause: {
      code: alert.problem === 'silent' ? 'stripe_silent' : 'stripe_failing',
      facts: { since: alert.since },
    },
    relatedUids: [],
    locale: DEFAULT_LOCALE,
  });
  if (alert.caseId !== supportCase.id) await attachStripeWatchCaseUseCase(supportCase.id);
  if (opened) {
    console.error({ domain: 'payment', operation: 'stripeWatch' }, 'alerta aberto', {
      problem: alert.problem,
      since: alert.since,
      caseCode: supportCase.code,
    });
  }
}

export function settleStripeWatchCase(): Promise<void> {
  return settlePaymentCheckCaseUseCase('stripe_events', SUBJECT, SUBJECT.id, 'stripe_back');
}
