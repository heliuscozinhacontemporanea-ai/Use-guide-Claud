import { SearchCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';
import { ListCard } from '../../../../ui/components/ListRows';
import { ConsoleSection } from '../../../../ui/console/ConsoleSection';
import type { CaseDetail, OutsideRefundDesk } from '../../types/casework';
import { caseCauseText, serviceDateTime } from '../../utils/caseText';

/** O valor que saiu pelo painel do Stripe e o que cada decisão muda para comprador, parceiro e Use Guide (D56). */
export function OutsideRefundFindings({
  supportCase,
  refund,
}: {
  supportCase: CaseDetail;
  refund: OutsideRefundDesk;
}) {
  const { t, i18n } = useTranslation();
  const money = (minor: number) => formatMoneyMinor(minor, i18n.language);
  const title = t('casework.page.found');
  const cause = caseCauseText(supportCase, null, t, i18n.language);
  const amount = money(refund.refundedMinor);
  const { cancelBlock, keepBlock, partnerPix } = refund;
  return (
    <>
      <ConsoleSection title={title}>
        <ListCard label={title}>
          <CardRow
            leading={<CardRowIcon icon={SearchCheck} />}
            title={
              cancelBlock === 'partial'
                ? t('casework.outside.part', { amount, paid: money(refund.paidMinor) })
                : cause?.title
            }
            // O texto diz o que falta decidir: no caso encerrado, quem conta o fim é a linha do tempo.
            sub={supportCase.state === 'resolved' ? undefined : cause?.text}
          />
        </ListCard>
      </ConsoleSection>
      {supportCase.state !== 'resolved' && (
        <ConsoleSection title={t('casework.outside.money')}>
          <div className="space-y-2 px-1 text-body text-ink-muted break-words">
            <p>
              {cancelBlock
                ? t(`casework.outside.blocked.${cancelBlock}`)
                : t('casework.outside.ifCancel')}
            </p>
            {keepBlock !== 'transfer' && <p>{t('casework.outside.ifKeep', { amount })}</p>}
            {partnerPix && (
              <p>
                {t(`casework.outside.pix.${partnerPix.block ?? 'ready'}`, {
                  amount: money(partnerPix.amountMinor),
                  date: serviceDateTime(partnerPix.from, supportCase.subject, t, i18n.language),
                })}
              </p>
            )}
            {refund.canDecide && keepBlock === 'limit' && <p>{t('casework.outside.aboveLimit')}</p>}
          </div>
        </ConsoleSection>
      )}
    </>
  );
}
