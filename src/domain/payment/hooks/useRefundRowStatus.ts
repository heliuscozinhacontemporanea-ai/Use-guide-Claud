import { useTranslation } from 'react-i18next';
import type { StatusTone } from '../../../ui/components/StatusText';
import { refundRowStatus } from '../utils/refundRecoveryView';
import { useMyRefundRecoveries } from './myRefundRecoveriesContext';

/** O que a linha da compra diz quando o reembolso dela não chegou; `needsAction`: falta a chave Pix. */
export function useRefundRowStatus(): (
  referenceType: string,
  referenceId: string
) => { status: { tone: StatusTone; text: string }; needsAction: boolean } | null {
  const { t } = useTranslation();
  const { recoveries } = useMyRefundRecoveries();
  return (referenceType, referenceId) => {
    const own = recoveries.filter(
      (recovery) => recovery.referenceType === referenceType && recovery.referenceId === referenceId
    );
    const recovery = own.find(({ status }) => status === 'needs_key') ?? own[0];
    const status = recovery && refundRowStatus(recovery, t);
    return status ? { status, needsAction: recovery.status === 'needs_key' } : null;
  };
}
