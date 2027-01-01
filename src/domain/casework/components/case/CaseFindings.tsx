import { SearchCheck, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';
import { ListCard } from '../../../../ui/components/ListRows';
import { ConsoleSection } from '../../../../ui/console/ConsoleSection';
import type { CaseDetail, CaseTopic } from '../../types/casework';
import { caseCauseText, transferDeadlineText } from '../../utils/caseText';
import { OutsideRefundFindings } from './OutsideRefundFindings';
import { DisputeFindings } from './DisputeFindings';
import { RecoveryFindings } from './RecoveryFindings';

/** O que faz o caso terminar sem ninguém fechar. */
const CLOSES_ALONE: Partial<
  Record<CaseTopic, 'closesAlone' | 'closesWithStripe' | 'closesWithFees' | 'closesWithPayout'>
> = {
  deposit_refused: 'closesAlone',
  stripe_events: 'closesWithStripe',
  stripe_fees: 'closesWithFees',
  payout_refused: 'closesWithPayout',
};

/** "O que o sistema encontrou": a causa automática, que orienta e não decide nada (D54, tela 8). */
export function CaseFindings({ supportCase }: { supportCase: CaseDetail }) {
  const { t, i18n } = useTranslation();
  if (supportCase.refundRecovery) {
    return <RecoveryFindings recovery={supportCase.refundRecovery} mine={supportCase.mine} />;
  }
  if (supportCase.dispute) {
    return <DisputeFindings supportCase={supportCase} dispute={supportCase.dispute} />;
  }
  const { outsideRefund } = supportCase;
  if (outsideRefund) {
    return <OutsideRefundFindings supportCase={supportCase} refund={outsideRefund} />;
  }
  const closing = CLOSES_ALONE[supportCase.topic];
  const title = t('casework.page.found');
  const cause = caseCauseText(supportCase, supportCase.purchase?.buyer ?? null, t, i18n.language);
  const deadline = transferDeadlineText(supportCase, t, i18n.language);
  return (
    <ConsoleSection title={title}>
      <ListCard label={title}>
        <CardRow
          leading={<CardRowIcon icon={SearchCheck} />}
          title={cause?.title ?? t('casework.page.foundNone')}
          sub={cause?.text}
        />
        {deadline && (
          <CardRow
            leading={<CardRowIcon icon={Send} />}
            title={deadline}
            sub={t('casework.page.transferRule')}
          />
        )}
      </ListCard>
      {closing && supportCase.state !== 'resolved' && (
        <p className="mt-2 px-1 text-meta text-ink-muted">{t(`casework.page.${closing}`)}</p>
      )}
    </ConsoleSection>
  );
}
