import { useTranslation } from 'react-i18next';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { KeyValueList } from '../../../../ui/components/KeyValueList';
import { refundAppFailureUseCase } from '../../application/usecases/refundAppFailureUseCase';
import { useFinishDecision } from '../../hooks/useFinishDecision';
import {
  APP_FAILURE_REASONS,
  type AppFailureReason,
  type AppFailureRefund,
  type CaseDetail,
} from '../../types/casework';
import type { CaseworkSession } from '../../types/caseworkSession';
import { CaseDecisionPage } from './CaseDecisionPage';

/** Valor inteiro de volta por falha do app, sem multa ao parceiro (D54, decisão 5). */
export function CaseRefundPage({
  supportCase,
  session,
}: {
  supportCase: CaseDetail;
  session: CaseworkSession;
}) {
  const { t, i18n } = useTranslation();
  const finish = useFinishDecision(supportCase.id);
  const { purchase, refundApproval } = supportCase;
  const amount = formatMoneyMinor(purchase?.totalMinor ?? 0, i18n.language);
  return (
    <CaseDecisionPage
      title={t('casework.refund.title')}
      intro={t('casework.refund.intro')}
      groups={[
        {
          name: 'reason',
          legend: t('common.reason'),
          options: APP_FAILURE_REASONS.map((reason) => ({
            value: reason,
            label: t(`casework.appFailureReasons.${reason}`),
          })),
          // Quem aprova parte do motivo de quem pediu.
          initial: refundApproval?.reason,
        },
      ]}
      note={{
        required: true,
        label: t('casework.incident.note'),
        placeholder: t('casework.incident.placeholder'),
      }}
      submitLabel={t('casework.refund.submit', { amount })}
      tone="danger"
      stepUp={{ Sheet: session.StepUpSheet, description: t('casework.stepUp.money') }}
      onSubmit={async ({ choices, note }) => {
        let outcome: AppFailureRefund['outcome'] = 'refunded';
        await finish(
          async () => {
            const result = await refundAppFailureUseCase(supportCase.id, {
              reason: choices.reason as AppFailureReason,
              note,
            });
            outcome = result.outcome;
            return result.case;
          },
          () => t(`casework.refund.${outcome === 'refunded' ? 'done' : 'awaiting'}`)
        );
      }}
    >
      <div className="mt-4">
        <KeyValueList
          label={t('casework.refund.title')}
          items={[
            { key: 'amount', label: t('casework.refund.amount'), value: amount },
            {
              key: 'purchase',
              label: t('casework.page.purchase'),
              value: supportCase.subject.code,
            },
          ]}
        />
      </div>
    </CaseDecisionPage>
  );
}
