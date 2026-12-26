import { getPaymentChecksApplicationUseCase } from '../../../application/usecases/paymentChecks/getPaymentChecksApplicationUseCase';
import { cancelOutsideRefundedPurchaseApplicationUseCase } from '../../../application/usecases/support/desk/paymentCheck/cancelOutsideRefundedPurchaseApplicationUseCase';
import { keepOutsideRefundedPurchaseApplicationUseCase } from '../../../application/usecases/support/desk/paymentCheck/keepOutsideRefundedPurchaseApplicationUseCase';
import { payPartnerByPixApplicationUseCase } from '../../../application/usecases/support/desk/paymentCheck/payPartnerByPixApplicationUseCase';
import { returnUnmatchedPaymentApplicationUseCase } from '../../../application/usecases/support/desk/paymentCheck/returnUnmatchedPaymentApplicationUseCase';
import type { SupportCase } from '../../../domain/casework';
import { getStripeWatchSummaryUseCase, type PaymentCheckDay } from '../../../domain/payment';
import { caseAction } from './caseAction';
import { handleStaff, parse } from './consoleHttp';
import { caseOutsideRefundSchema, casePaymentReturnSchema } from './schemas/caseSchemas';

const checkDayView = ({ day, finishedAt, payments, corrected, casesOpened }: PaymentCheckDay) => ({
  day,
  finishedAt,
  payments,
  corrected,
  casesOpened,
});

const foundCaseView = ({ id, topic, subject, cause }: SupportCase) => ({
  id,
  topic,
  code: subject.code,
  amountMinor: Number(cause?.facts.amountMinor ?? 0),
});

/** Conferência com o Stripe, vigia dos avisos e os casos que eles abrem (D56). */
export const ConsolePaymentCheckController = {
  checks: handleStaff('paymentChecks', 200, async (actor) => {
    const { today, days, cases } = await getPaymentChecksApplicationUseCase(actor);
    return {
      today: today && checkDayView(today),
      days: days.map(checkDayView),
      cases: cases.map(foundCaseView),
    };
  }),
  stripeWatch: handleStaff('stripeWatch', 200, () => getStripeWatchSummaryUseCase()),
  cancelPurchase: caseAction('cases.outsideRefundCancellation', (actor, id, req) =>
    cancelOutsideRefundedPurchaseApplicationUseCase(
      actor,
      id,
      parse(caseOutsideRefundSchema, req.body)
    )
  ),
  keepPurchase: caseAction('cases.outsideRefundCoverage', (actor, id, req) =>
    keepOutsideRefundedPurchaseApplicationUseCase(
      actor,
      id,
      parse(caseOutsideRefundSchema, req.body)
    )
  ),
  payPartnerByPix: caseAction('cases.partnerPix', (actor, id, req) =>
    payPartnerByPixApplicationUseCase(actor, id, parse(caseOutsideRefundSchema, req.body))
  ),
  returnPayment: caseAction('cases.paymentReturn', (actor, id, req) =>
    returnUnmatchedPaymentApplicationUseCase(actor, id, parse(casePaymentReturnSchema, req.body))
  ),
};
