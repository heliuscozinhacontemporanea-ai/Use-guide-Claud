import { Hourglass, Undo2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatConsoleWhen } from '../../../../shared/utils/consoleTime';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { ConsoleNote } from '../../../../ui/console/ConsoleNote';
import type { CaseDetail } from '../../types/casework';
import { deskPersonName } from '../../utils/caseText';

/** O que está parado esperando alguém: a devolução do ingresso e a segunda pessoa do reembolso. */
export function CaseNotices({ supportCase }: { supportCase: CaseDetail }) {
  const { t, i18n } = useTranslation();
  const { returnRequest, refundApproval, staffNames } = supportCase;
  const when = (iso: string) => formatConsoleWhen(iso, t, i18n.language);
  const waitingApproval = refundApproval && supportCase.state !== 'resolved';
  if (!returnRequest && !waitingApproval) return null;
  return (
    <div className="mt-4 space-y-2">
      {waitingApproval && (
        <ConsoleNote icon={Hourglass} tone="warn">
          {t('casework.page.refundPending', {
            name: staffNames[refundApproval.requestedBy] ?? t('casework.page.team'),
            amount: formatMoneyMinor(refundApproval.amountMinor, i18n.language),
            when: when(refundApproval.expiresAt),
          })}
        </ConsoleNote>
      )}
      {returnRequest && (
        <ConsoleNote
          icon={Undo2}
          tone={
            returnRequest.status === 'answered' || returnRequest.status === 'expired'
              ? 'warn'
              : 'neutral'
          }
        >
          {t(`casework.returnStatus.${returnRequest.status}`, {
            position: returnRequest.position,
            person: deskPersonName(supportCase.receiver, t),
            when: when(returnRequest.dueAt),
          })}
        </ConsoleNote>
      )}
    </div>
  );
}
