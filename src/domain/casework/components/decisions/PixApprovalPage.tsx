import { CircleCheck, CircleHelp, TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatConsoleWhen } from '../../../../shared/utils/consoleTime';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';
import { KeyValueList } from '../../../../ui/components/KeyValueList';
import { ListCard } from '../../../../ui/components/ListRows';
import { ConsoleFormError } from '../../../../ui/console/ConsoleFormError';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';
import { ConsoleSection } from '../../../../ui/console/ConsoleSection';
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from '../../../../ui/styles/controls';
import { decidePixUseCase } from '../../application/usecases/decidePixUseCase';
import { useFinishDecision } from '../../hooks/useFinishDecision';
import { useStepUpAction } from '../../hooks/useStepUpAction';
import type { CaseDetail, RefundRecoveryDesk } from '../../types/casework';
import type { CaseworkSession } from '../../types/caseworkSession';
import { deskPersonName, payeeContext } from '../../utils/caseText';
import { pixKeyText } from '../../utils/recoveryText';
import { caseworkPages } from '../caseworkPages';

/** A segunda pessoa confere e aprova o pagamento por Pix, com a chave coberta (D56, tela k2). */
export function PixApprovalPage({
  supportCase,
  recovery,
  session,
}: {
  supportCase: CaseDetail;
  recovery: RefundRecoveryDesk;
  session: CaseworkSession;
}) {
  const { t, i18n } = useTranslation();
  const { id, staffNames, purchase, subject } = supportCase;
  const { approval, checks, pixKey, cause } = recovery;
  const finish = useFinishDecision(id);
  const { run, busy, error, sheet } = useStepUpAction({
    Sheet: session.StepUpSheet,
    description: t('casework.stepUp.money'),
  });
  const toPartner = recovery.recipient === 'partner';
  const text = (key: string) => t(`casework.pixApproval.${key}`, payeeContext(toPartner));
  const money = (minor: number) => formatMoneyMinor(minor, i18n.language);
  const blocked = Boolean(
    checks && !(checks.returnedToBalance && checks.noOtherRefund && checks.notDisputed)
  );

  return (
    <ConsoleScreen
      footer={
        <>
          <ConsoleFormError code={error} />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => caseworkPages.push({ view: 'declinePix', id })}
              className={`${BUTTON_SECONDARY} min-h-[52px] grow basis-32 text-base`}
            >
              {text('decline')}
            </button>
            <button
              type="button"
              disabled={busy || blocked}
              onClick={() =>
                void run(() =>
                  finish(() => decidePixUseCase(id, { approve: true }), text('approved'))
                )
              }
              className={`${BUTTON_PRIMARY} min-h-[52px] grow basis-32 text-base`}
            >
              {text('approve')}
            </button>
          </div>
        </>
      }
    >
      <h2 className="font-display text-heading font-bold text-ink break-words">{text('title')}</h2>
      {approval && (
        <p className="mt-1.5 text-meta text-ink-muted break-words">
          {t('casework.pixApproval.requestedBy', {
            name: staffNames[approval.requestedBy] ?? t('casework.who.deleted'),
            when: formatConsoleWhen(approval.requestedAt, t, i18n.language),
          })}
        </p>
      )}
      <div className="mt-4">
        <KeyValueList
          label={text('title')}
          items={[
            { key: 'amount', label: text('amount'), value: money(recovery.amountMinor) },
            { key: 'purchase', label: t('casework.page.purchase'), value: subject.code },
            {
              key: 'receiver',
              label: text('receiver'),
              value: toPartner
                ? (recovery.sellerName ?? t('casework.who.partner'))
                : t('casework.pixApproval.buyer', {
                    person: deskPersonName(purchase?.buyer ?? null, t),
                  }),
            },
            {
              key: 'key',
              label: text('key'),
              value: pixKey ? pixKeyText(pixKey, t) : t('common.none'),
            },
            {
              key: 'reason',
              label: t('common.reason'),
              value: t(`casework.recovery.causes.${cause}`),
            },
            ...(checks && !toPartner
              ? [
                  {
                    key: 'returned',
                    label: text('returned'),
                    value: money(checks.alreadyReturnedMinor),
                  },
                ]
              : []),
          ]}
        />
      </div>
      <SystemChecks checks={checks} toPartner={toPartner} />
      {sheet}
    </ConsoleScreen>
  );
}

function SystemChecks({
  checks,
  toPartner,
}: {
  checks: RefundRecoveryDesk['checks'];
  toPartner: boolean;
}) {
  const { t } = useTranslation();
  const payee = payeeContext(toPartner);
  const title = t('casework.pixApproval.checked');
  const rows = checks
    ? [
        {
          key: 'money',
          ok: checks.returnedToBalance,
          done: 'casework.pixApproval.checkMoney',
          problem: 'moneyMissing',
        },
        {
          key: 'refunds',
          ok: checks.noOtherRefund,
          // Um reembolso parcial anterior não impede; o que importa é não passar do que foi pago.
          done: checks.alreadyReturnedMinor
            ? 'casework.pixApproval.checkFits'
            : 'casework.pixApproval.checkRefunds',
          problem: 'otherRefund',
        },
        {
          key: 'dispute',
          ok: checks.notDisputed,
          done: 'casework.pixApproval.checkDispute',
          problem: 'disputed',
        },
      ]
    : [];
  return (
    <ConsoleSection title={title}>
      <ListCard label={title}>
        {rows.map(({ key, ok, done, problem }) => (
          <CardRow
            key={key}
            leading={<CardRowIcon icon={ok ? CircleCheck : TriangleAlert} done={ok} warn={!ok} />}
            title={ok ? t(done, payee) : t(`casework.recovery.${problem}`, payee)}
            sub={ok ? undefined : t(`casework.recovery.${problem}Hint`, payee)}
          />
        ))}
        {!checks && (
          <CardRow
            leading={<CardRowIcon icon={CircleHelp} warn />}
            title={t('casework.recovery.unchecked')}
            sub={t('casework.recovery.uncheckedHint')}
          />
        )}
      </ListCard>
    </ConsoleSection>
  );
}
