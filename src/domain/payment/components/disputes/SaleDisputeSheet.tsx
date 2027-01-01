import { CircleAlert, CircleCheck, type LucideIcon, Scale } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { CardRow, CardRowIcon } from '../../../../ui/components/CardRow';
import { Dialog } from '../../../../ui/components/Dialog';
import { ListCard } from '../../../../ui/components/ListRows';
import { ListEmpty, ListError, ListLoading } from '../../../../ui/components/ListState';
import { PurchaseNumber } from '../../../../ui/components/purchases/PurchaseNumber';
import { useSellerDispute } from '../../hooks/useSellerDispute';
import type { SaleRef, SellerDispute } from '../../types/paymentDispute';
import {
  type SaleDisputeCard,
  saleDisputeCard,
  saleDisputeDeadline,
  saleDisputeLines,
  saleDisputeProof,
} from '../../utils/disputeView';
import { MoneyNoticeCard } from '../MoneyNoticeCard';

const LOOK: Record<SaleDisputeCard, { icon: LucideIcon; tone: string }> = {
  open: { icon: Scale, tone: 'text-warn' },
  deciding: { icon: Scale, tone: 'text-warn' },
  won: { icon: CircleCheck, tone: 'text-success' },
  covered: { icon: CircleCheck, tone: 'text-success' },
  lost: { icon: CircleAlert, tone: 'text-danger' },
};

/** Slot da composição: o botão que abre a conversa do atendimento desta venda. */
export type RenderSaleConversation = (props: { caseId: string; label: string }) => ReactNode;

/** Venda contestada no banco, para o parceiro (tela t2): o que acontece com o repasse e como ajudar. */
export function SaleDisputeSheet({
  sale,
  onClose,
  renderConversation,
}: {
  sale: SaleRef | null;
  onClose: () => void;
  renderConversation: RenderSaleConversation;
}) {
  const { t } = useTranslation();
  return (
    <Dialog
      size="full"
      pages
      open={sale !== null}
      onOpenChange={(open) => !open && onClose()}
      title={t('disputes.sale.title')}
    >
      {sale && (
        <SaleDispute
          key={`${sale.referenceType}:${sale.referenceId}`}
          sale={sale}
          renderConversation={renderConversation}
        />
      )}
    </Dialog>
  );
}

function SaleDispute({
  sale,
  renderConversation,
}: {
  sale: SaleRef;
  renderConversation: RenderSaleConversation;
}) {
  const { t } = useTranslation();
  const { state, reload } = useSellerDispute(sale);
  if (state.status === 'loading') return <ListLoading label={t('disputes.sale.loading')} />;
  if (state.status === 'error') {
    return <ListError message={t('disputes.sale.loadError')} onRetry={() => void reload()} />;
  }
  if (state.status === 'missing') return <ListEmpty message={t('disputes.sale.missing')} />;
  return <SaleDisputeDetails dispute={state.dispute} renderConversation={renderConversation} />;
}

function SaleDisputeDetails({
  dispute,
  renderConversation,
}: {
  dispute: SellerDispute;
  renderConversation: RenderSaleConversation;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const card = saleDisputeCard(dispute);
  const closed = dispute.status === 'closed';
  const proof = saleDisputeProof(dispute, t, locale);
  const deadline = saleDisputeDeadline(dispute, t, locale);
  return (
    <div className="flex flex-1 flex-col gap-4">
      <header className="space-y-1">
        <h3 className="font-display text-heading font-bold text-ink break-words">
          {dispute.title}
        </h3>
        <PurchaseNumber number={dispute.code} />
        <p className="text-control text-ink-muted">
          {t(`disputes.sale.units.${dispute.referenceType}`, {
            count: dispute.units,
            amount: formatMoneyMinor(dispute.amountMinor, locale),
          })}
        </p>
      </header>
      <MoneyNoticeCard
        {...LOOK[card]}
        title={t(`disputes.sale.card.${card}`)}
        lines={saleDisputeLines(dispute, t, locale)}
      />
      {!closed && (
        <>
          <section className="space-y-2">
            <h4 className="px-1 text-meta font-semibold text-ink-muted">{proof.question}</h4>
            <ListCard label={proof.question}>
              <CardRow
                leading={
                  dispute.usedAt ? (
                    <CardRowIcon icon={CircleCheck} done />
                  ) : (
                    <CardRowIcon icon={CircleAlert} warn />
                  )
                }
                title={proof.answer}
                sub={proof.detail}
              />
            </ListCard>
          </section>
          <p className="px-1 text-meta text-ink-muted">{deadline.text}</p>
          {dispute.caseId && (
            <div className="mt-auto pt-2">
              {renderConversation({
                caseId: dispute.caseId,
                label: t(deadline.open ? 'disputes.sale.tell' : 'disputes.sale.seeConversation'),
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
