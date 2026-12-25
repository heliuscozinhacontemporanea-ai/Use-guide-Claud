import { Hourglass } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { ConsoleNote } from '../../../../ui/console/ConsoleNote';
import { ConsoleScreen } from '../../../../ui/console/ConsoleScreen';
import { concludeDisputeUseCase } from '../../application/usecases/concludeDisputeUseCase';
import { useFinishDecision } from '../../hooks/useFinishDecision';
import type { DisputeConclusion, DisputeDesk } from '../../types/casework';
import type { CaseworkSession } from '../../types/caseworkSession';
import { disputeMoneyText, partnerDeadline, waitsPartner } from '../../utils/disputeText';
import { CaseDecisionPage } from './CaseDecisionPage';

/** O banco já devolveu o valor: a equipe decide, pela prova, se sai do parceiro ou do Use Guide (D16, D56). */
export function DisputeConcludePage({
  id,
  dispute,
  session,
}: {
  id: string;
  dispute: DisputeDesk;
  session: CaseworkSession;
}) {
  const { t, i18n } = useTranslation();
  const finish = useFinishDecision(id);
  const text = (key: string, values: Record<string, string> = {}) =>
    t(`casework.dispute.conclude.${key}`, values);
  const share = dispute.seller?.amountMinor ?? dispute.amountMinor;
  const canCover = dispute.coverLimitMinor === null || share <= dispute.coverLimitMinor;
  const waiting = waitsPartner(dispute);
  const until = partnerDeadline(dispute, i18n.language);
  const conclusions: DisputeConclusion[] = [
    ...(waiting ? [] : (['no_proof'] as const)),
    ...(canCover ? (['proof_outside_app'] as const) : []),
  ];
  const cover = canCover
    ? text('covers', { amount: formatMoneyMinor(dispute.amountMinor, i18n.language) })
    : text('aboveLimit');

  if (conclusions.length === 0) {
    return (
      <ConsoleScreen>
        <h2 className="font-display text-heading font-bold text-ink break-words">
          {text('title')}
        </h2>
        <div className="mt-4 space-y-3">
          <ConsoleNote icon={Hourglass} tone="warn">
            {text('nothingYet', { until })}
          </ConsoleNote>
          <p className="px-1 text-meta text-ink-muted break-words">{cover}</p>
        </div>
      </ConsoleScreen>
    );
  }
  return (
    <CaseDecisionPage
      title={text('title')}
      intro={text('intro')}
      groups={[
        {
          name: 'reason',
          legend: t('common.reason'),
          options: conclusions.map((reason) => ({
            value: reason,
            label: t(`casework.dispute.conclusions.${reason}`),
          })),
        },
      ]}
      submitLabel={text('submit')}
      stepUp={{ Sheet: session.StepUpSheet, description: t('casework.stepUp.money') }}
      onSubmit={({ choices, note }) =>
        finish(
          () => concludeDisputeUseCase(id, { reason: choices.reason as DisputeConclusion, note }),
          text('done')
        )
      }
    >
      {waiting && (
        <div className="mt-3">
          <ConsoleNote icon={Hourglass}>{text('waits', { until })}</ConsoleNote>
        </div>
      )}
      <div className="mt-2 space-y-1.5 text-meta text-ink-muted break-words">
        {!waiting && <p>{disputeMoneyText(dispute, t, i18n.language)}</p>}
        <p>{cover}</p>
      </div>
    </CaseDecisionPage>
  );
}
