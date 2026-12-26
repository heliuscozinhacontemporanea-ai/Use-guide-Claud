import { zodResolver } from '@hookform/resolvers/zod';
import { TriangleAlert } from 'lucide-react';
import { useId } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { formatConsoleWhen } from '../../../../shared/utils/consoleTime';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { TextButton } from '../../../../ui/components/TextButton';
import { ConsoleField } from '../../../../ui/console/ConsoleField';
import { ConsoleFormError } from '../../../../ui/console/ConsoleFormError';
import { ConsoleNote } from '../../../../ui/console/ConsoleNote';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';
import { BUTTON_PRIMARY } from '../../../../ui/styles/controls';
import { markPaidByPixUseCase } from '../../application/usecases/markPaidByPixUseCase';
import { useFinishDecision } from '../../hooks/useFinishDecision';
import { useRevealedPixKey } from '../../hooks/useRevealedPixKey';
import { useStepUpAction } from '../../hooks/useStepUpAction';
import { type PixPaymentForm, pixPaymentSchema } from '../../schemas/caseworkSchemas';
import type { CaseDetail, RefundRecoveryDesk } from '../../types/casework';
import type { CaseworkSession } from '../../types/caseworkSession';
import { deskPersonName, payeeContext } from '../../utils/caseText';
import { caseworkPages } from '../caseworkPages';
import { PixKeyCard } from './PixKeyCard';

/** Quem pediu paga no banco e anota o código do comprovante (D56, tela k3). */
export function PixPaymentPage({
  supportCase,
  recovery,
  session,
}: {
  supportCase: CaseDetail;
  recovery: RefundRecoveryDesk;
  session: CaseworkSession;
}) {
  const { t, i18n } = useTranslation();
  const formId = useId();
  const { id, staffNames, purchase } = supportCase;
  const { approval } = recovery;
  const payee = payeeContext(recovery.recipient === 'partner');
  const finish = useFinishDecision(id);
  const { pixKey, secondsLeft, reveal } = useRevealedPixKey(id);
  const { run, busy, error, sheet } = useStepUpAction({
    Sheet: session.StepUpSheet,
    description: t('casework.stepUp.money'),
  });
  const form = useForm<PixPaymentForm>({
    resolver: zodResolver(pixPaymentSchema),
    defaultValues: { transactionCode: '' },
  });

  return (
    <ConsoleScreen
      footer={
        <>
          <ConsoleFormError code={error} />
          <button
            type="submit"
            form={formId}
            disabled={busy}
            className={`${BUTTON_PRIMARY} w-full min-h-[52px] text-base`}
          >
            {t('casework.pixPay.submit')}
          </button>
        </>
      }
    >
      <h2 className="font-display text-heading font-bold text-ink break-words">
        {formatMoneyMinor(recovery.amountMinor, i18n.language)}
      </h2>
      {approval?.decidedBy && approval.decidedAt && (
        <p className="mt-1.5 text-meta text-ink-muted break-words">
          {t('casework.pixPay.approvedBy', {
            name: staffNames[approval.decidedBy] ?? t('casework.who.deleted'),
            when: formatConsoleWhen(approval.decidedAt, t, i18n.language),
          })}
        </p>
      )}
      {recovery.pixKey && (
        <PixKeyCard
          masked={recovery.pixKey}
          pixKey={pixKey}
          secondsLeft={secondsLeft}
          busy={busy}
          onShow={() => void run(reveal)}
        />
      )}
      {pixKey && (
        <div className="mt-4">
          <ConsoleNote icon={TriangleAlert} tone="warn">
            {t('casework.pixPay.nameNote', {
              name:
                pixKey.holderName ||
                (payee.context
                  ? t('casework.who.partner')
                  : deskPersonName(purchase?.buyer ?? null, t)),
            })}
          </ConsoleNote>
        </div>
      )}
      <div className="mt-2">
        <TextButton onClick={() => caseworkPages.push({ view: 'pixKeyProblem', id })}>
          {t('casework.pixPay.problem')}
        </TextButton>
      </div>
      <form
        id={formId}
        noValidate
        onSubmit={form.handleSubmit(({ transactionCode }) =>
          run(() =>
            finish(
              () => markPaidByPixUseCase(id, transactionCode),
              t('casework.pixPay.done', payee)
            )
          )
        )}
      >
        <ConsoleField
          id={`${formId}-code`}
          label={t('casework.pixPay.code')}
          registration={form.register('transactionCode')}
          error={form.formState.errors.transactionCode?.message}
          hint={t('casework.pixPay.after', payee)}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={60}
        />
      </form>
      {sheet}
    </ConsoleScreen>
  );
}
