import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { cn } from '../../../../shared/utils/cn';
import { afterSheetsClose } from '../../../../ui/components/sheet/useSheetHistory';
import { ConsoleFormError } from '../../../../ui/console/ConsoleFormError';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../../../../ui/styles/controls';
import { requestPixUseCase } from '../../application/usecases/requestPixUseCase';
import { retryRefundUseCase } from '../../application/usecases/retryRefundUseCase';
import { runCaseAction } from '../../hooks/runCaseAction';
import { useStepUpAction } from '../../hooks/useStepUpAction';
import type { CaseDetail, RefundRecoveryDesk, RefundRetry } from '../../types/casework';
import type { CaseworkSession } from '../../types/caseworkSession';
import type { CaseActions } from '../../utils/caseActions';
import { caseworkPages } from '../caseworkPages';

type Step = 'requestPix' | 'retryRefund' | 'decidePix' | 'payPix';
const LABEL: Record<Step, string> = {
  requestPix: 'requestPix',
  retryRefund: 'retry',
  decidePix: 'decidePix',
  payPix: 'payPix',
};

/** O passo mais provável vem primeiro: se o banco não recusou, uma nova tentativa costuma bastar (D56). */
export function recoverySteps(
  actions: CaseActions,
  cause: RefundRecoveryDesk['cause'] | undefined
): Step[] {
  const order: Step[] =
    cause === 'bank'
      ? ['decidePix', 'payPix', 'requestPix', 'retryRefund']
      : ['decidePix', 'payPix', 'retryRefund', 'requestPix'];
  return order.filter((step) => actions[step]);
}

export function RecoveryFooter({
  supportCase: { id },
  steps,
  session,
}: {
  supportCase: CaseDetail;
  steps: Step[];
  session: CaseworkSession;
}) {
  const { t } = useTranslation();
  const { run, busy, error, sheet } = useStepUpAction({
    Sheet: session.StepUpSheet,
    description: t('casework.stepUp.money'),
  });

  const act = (action: () => Promise<CaseDetail | null>, done: () => string) =>
    run(async () => {
      const visible = await runCaseAction(id, action);
      toast.success(done());
      if (!visible) afterSheetsClose(() => caseworkPages.back());
    });

  const retry = () => {
    let outcome: RefundRetry['outcome'] = 'waiting_bank';
    return act(
      async () => {
        const result = await retryRefundUseCase(id);
        outcome = result.outcome;
        return result.case;
      },
      () => t(`casework.recovery.actions.retry_${outcome}`)
    );
  };

  const press: Record<Step, () => void> = {
    requestPix: () =>
      void act(
        () => requestPixUseCase(id),
        () => t('casework.recovery.actions.requestDone')
      ),
    retryRefund: () => void retry(),
    decidePix: () => caseworkPages.push({ view: 'decidePix', id }),
    payPix: () => caseworkPages.push({ view: 'payPix', id }),
  };

  return (
    <>
      <ConsoleFormError code={error} />
      {steps.map((step, index) => (
        <button
          key={step}
          type="button"
          disabled={busy}
          onClick={press[step]}
          className={cn(
            index === 0 ? BUTTON_PRIMARY : BUTTON_SECONDARY,
            'w-full min-h-[52px] text-base'
          )}
        >
          {t(`casework.recovery.actions.${LABEL[step]}`)}
        </button>
      ))}
      {sheet}
    </>
  );
}
