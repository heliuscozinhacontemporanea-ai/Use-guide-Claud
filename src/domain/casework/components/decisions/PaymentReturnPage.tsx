import { useTranslation } from 'react-i18next';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { returnPaymentUseCase } from '../../application/usecases/returnPaymentUseCase';
import { useFinishDecision } from '../../hooks/useFinishDecision';
import type { CaseDetail } from '../../types/casework';
import type { CaseworkSession } from '../../types/caseworkSession';
import { CaseDecisionPage } from './CaseDecisionPage';

/** Pago no Stripe sem compra que o aceite: só há uma saída, devolver inteiro (D52, D56). */
export function PaymentReturnPage({
  supportCase: { id, cause },
  session,
}: {
  supportCase: CaseDetail;
  session: CaseworkSession;
}) {
  const { t, i18n } = useTranslation();
  const finish = useFinishDecision(id);
  const amount = formatMoneyMinor(Number(cause?.facts.amountMinor ?? 0), i18n.language);
  return (
    <CaseDecisionPage
      title={t('casework.actions.returnPayment')}
      intro={t('casework.outside.return.intro', { amount })}
      submitLabel={t('casework.outside.return.submit', { amount })}
      stepUp={{ Sheet: session.StepUpSheet, description: t('casework.stepUp.money') }}
      onSubmit={({ note }) =>
        finish(() => returnPaymentUseCase(id, note), t('casework.outside.return.done'))
      }
    />
  );
}
