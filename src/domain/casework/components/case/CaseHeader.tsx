import { useTranslation } from 'react-i18next';
import { elapsedText } from '../../../../shared/utils/consoleTime';
import { StatusText } from '../../../../ui/components/StatusText';
import { PurchaseNumber } from '../../../../ui/components/purchases/PurchaseNumber';
import type { CaseDetail } from '../../types/casework';
import { disputeStatus } from '../../utils/disputeText';
import { caseHolderText, caseStatus, caseTopicText } from '../../utils/caseText';

/** Assunto, protocolo sozinho na linha com o botão de copiar, com quem está e o prazo (D54, telas 8 e 12). */
export function CaseHeader({ supportCase }: { supportCase: CaseDetail }) {
  const { t, i18n } = useTranslation();
  const { resolvedAt, topic, dispute, refundRecovery } = supportCase;
  const status =
    (dispute && disputeStatus(dispute, t, i18n.language)) ??
    caseStatus(supportCase, t, i18n.language);
  const title =
    topic === 'refund_rejected' && refundRecovery?.cause === 'bank'
      ? t('casework.topics.refund_rejected_bank')
      : caseTopicText(topic, supportCase.subject.type, t);
  return (
    <header>
      <h2 className="font-display text-heading font-bold text-ink break-words">
        {dispute
          ? t(`casework.dispute.${dispute.method === 'pix' ? 'titlePix' : 'titleCard'}`)
          : title}
      </h2>
      <PurchaseNumber number={supportCase.code} />
      <p className="mt-1 text-meta text-ink-muted break-words">{caseHolderText(supportCase, t)}</p>
      <p className="mt-1.5">
        <StatusText tone={status.tone}>
          {resolvedAt
            ? t('casework.status.resolvedIn', {
                time: elapsedText(supportCase.createdAt, resolvedAt, t),
              })
            : status.text}
        </StatusText>
      </p>
    </header>
  );
}
