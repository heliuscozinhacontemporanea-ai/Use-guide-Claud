import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { formatBusinessDay } from '../../../../shared/utils/businessDateTime';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { stableErrorCode } from '../../../../shared/utils/stableErrorCode';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';
import { ListCard } from '../../../../ui/components/ListRows';
import { ListError, ListLoading } from '../../../../ui/components/ListState';
import { ConsoleFormError } from '../../../../ui/console/ConsoleFormError';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';
import { ConsoleSection } from '../../../../ui/console/ConsoleSection';
import { claimCaseUseCase } from '../../application/usecases/claimCaseUseCase';
import { releaseCaseUseCase } from '../../application/usecases/releaseCaseUseCase';
import { runCaseAction } from '../../hooks/runCaseAction';
import { useCaseDetail } from '../../hooks/useCaseDetail';
import type { CaseDetail } from '../../types/casework';
import type { CaseworkSession } from '../../types/caseworkSession';
import { caseActionsOf } from '../../utils/caseActions';
import { requesterRole } from '../../utils/caseText';
import { caseworkPages, openRecordPage } from '../caseworkPages';
import { subjectIcon } from '../topicIcon';
import { CaseFindings } from './CaseFindings';
import { CaseFooter, DecisionFooter, decisionStepsOf, hasMainAction } from './CaseFooter';
import { CaseHeader } from './CaseHeader';
import { CaseNotices } from './CaseNotices';
import { CaseOtherActions } from './CaseOtherActions';
import { CaseReport } from './CaseReport';
import { CaseTimeline } from './CaseTimeline';
import { RecoveryFooter, recoverySteps } from './RecoveryFooter';

/** Atendimento no console (D54, telas 8 e 12): relato, causa, compra, decisões e histórico. */
export function CasePage({ id, session }: { id: string; session: CaseworkSession }) {
  const { t } = useTranslation();
  const { supportCase, error, retry } = useCaseDetail(id);
  if (supportCase) return <OpenCase supportCase={supportCase} session={session} />;
  return (
    <ConsoleScreen>
      {error ? (
        <ListError
          message={t(`errors.${error}`, { defaultValue: t('errors.INTERNAL_ERROR') })}
          onRetry={retry}
        />
      ) : (
        <ListLoading label={t('common.loading')} />
      )}
    </ConsoleScreen>
  );
}

function OpenCase({ supportCase, session }: { supportCase: CaseDetail; session: CaseworkSession }) {
  const { t, i18n } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { id, reopenUntil } = supportCase;
  const actions = caseActionsOf(supportCase, session.permissions);
  const steps = recoverySteps(actions, supportCase.refundRecovery?.cause);

  const run = async (action: () => Promise<CaseDetail | null>, done?: string) => {
    setBusy(true);
    setError(null);
    try {
      const visible = await runCaseAction(id, action);
      if (done) toast.success(done);
      if (!visible) caseworkPages.back();
    } catch (failure) {
      setError(stableErrorCode(failure));
    } finally {
      setBusy(false);
    }
  };

  const decisions = decisionStepsOf(actions);
  return (
    <ConsoleScreen
      footer={
        decisions.length > 0 ? (
          <DecisionFooter id={id} steps={decisions} />
        ) : hasMainAction(actions) ? (
          <CaseFooter
            id={id}
            actions={actions}
            busy={busy}
            onClaim={() => void run(() => claimCaseUseCase(id))}
          />
        ) : (
          steps.length > 0 && (
            <RecoveryFooter supportCase={supportCase} steps={steps} session={session} />
          )
        )
      }
    >
      <CaseHeader supportCase={supportCase} />
      <ConsoleFormError code={error} />
      <CaseNotices supportCase={supportCase} />
      <CaseReport supportCase={supportCase} />
      <CaseFindings supportCase={supportCase} />
      <CasePurchase supportCase={supportCase} canOpen={session.permissions.has('record.read')} />
      <CaseOtherActions
        id={id}
        actions={actions}
        replyIsMain={decisions.length === 0}
        onRelease={() => void run(() => releaseCaseUseCase(id), t('casework.actions.released'))}
      />
      <CaseTimeline supportCase={supportCase} />
      {reopenUntil && supportCase.topic !== 'app_failure' && (
        <p className="mt-4 px-1 text-meta text-ink-muted">
          {t('casework.page.reopens', {
            who: requesterRole(supportCase.topic, t),
            date: formatBusinessDay(reopenUntil, i18n.language),
          })}
        </p>
      )}
    </ConsoleScreen>
  );
}

function CasePurchase({ supportCase, canOpen }: { supportCase: CaseDetail; canOpen: boolean }) {
  const { t, i18n } = useTranslation();
  const { subject, purchase } = supportCase;
  const { id, type } = subject;
  if (type === 'system') return null;
  const title = t(type === 'payment_account' ? 'casework.page.account' : 'casework.page.purchase');
  return (
    <ConsoleSection title={title}>
      <ListCard label={title}>
        <CardRow
          leading={<CardRowIcon icon={subjectIcon(type)} />}
          title={subject.title}
          sub={
            purchase && subject.code
              ? t('casework.page.amountLine', {
                  code: subject.code,
                  amount: formatMoneyMinor(purchase.totalMinor, i18n.language),
                })
              : subject.code
          }
          onClick={
            canOpen && purchase && type !== 'payment_account'
              ? () => openRecordPage({ type, id })
              : undefined
          }
        />
      </ListCard>
    </ConsoleSection>
  );
}
