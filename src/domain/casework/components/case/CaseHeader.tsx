import { useTranslation } from 'react-i18next';
import { StatusText } from '../../../../ui/components/StatusText';
import { PurchaseNumber } from '../../../../ui/components/purchases/PurchaseNumber';
import type { CaseDetail } from '../../types/casework';
import { caseDuration, caseHolderText, caseStatus, caseTopicText } from '../../utils/caseText';

/** Assunto, protocolo sozinho na linha com o botão de copiar, com quem está e o prazo (D54, telas 8 e 12). */
export function CaseHeader({ supportCase }: { supportCase: CaseDetail }) {
  const { t, i18n } = useTranslation();
  const { resolvedAt, topic, refundRecovery } = supportCase;
  const status = caseStatus(supportCase, t, i18n.language);
  return (
    <header>
      <h2 className="font-display text-heading font-bold text-ink break-words">
        {topic === 'refund_rejected' && refundRecovery?.cause === 'bank'
          ? t('casework.topics.refund_rejected_bank')
          : caseTopicText(topic, supportCase.subject.type, t)}
      </h2>
      <PurchaseNumber number={supportCase.code} />
      <p className="mt-1 text-meta text-ink-muted break-words">{caseHolderText(supportCase, t)}</p>
      <p className="mt-1.5">
        <StatusText tone={status.tone}>
          {resolvedAt
            ? t('casework.status.resolvedIn', {
                time: caseDuration(supportCase.createdAt, resolvedAt, t),
              })
            : status.text}
        </StatusText>
      </p>
    </header>
  );
}
