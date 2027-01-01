import { useTranslation } from 'react-i18next';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import { CheckoutBar } from '../../../../ui/components/purchases/CheckoutBar';
import { PromoCodeField } from '../../../../ui/components/purchases/PromoCodeField';
import {
  PurchaseTotals,
  type PurchaseTotalsLine,
} from '../../../../ui/components/purchases/PurchaseTotals';
import { StatusText } from '../../../../ui/components/StatusText';
import { StickyBar } from '../../../../ui/components/StickyBar';
import { TermsAcceptanceField } from '../../../../ui/legal/TermsAcceptanceField';
import type { TicketCheckoutState } from '../../hooks/useTicketCheckout';
import type { TicketOrderSalesPolicySnapshot } from '../../types/ticketing';
import { SalesPolicyNotice } from './SalesPolicyNotice';
import { TicketBuyerForm } from './TicketBuyerForm';

/** "Seus dados" (D56): os nomes, o cupom conferido na hora, a conta e o aceite. */
export function TicketDetailsStep({
  checkout,
  policy,
  event,
}: {
  checkout: TicketCheckoutState;
  event: { title: string; when?: string };
  policy: Pick<TicketOrderSalesPolicySnapshot, 'cancellationPolicy'> | null | undefined;
}) {
  const { t, i18n } = useTranslation();
  const { promo, isAllFree, totalMinor } = checkout;
  const count = t('checkout.units.ticket', { count: checkout.totalQuantity });
  const serviceFeeMinor = promo.quote?.serviceFeeMinor ?? checkout.serviceFeeMinor;

  const lines: PurchaseTotalsLine[] = [
    { key: 'tickets', label: count, amountMinor: checkout.subtotalMinor },
  ];
  if (promo.quote && promo.applied) {
    lines.push({
      key: 'promo',
      label: t('checkout.totals.promo', { code: promo.applied.code }),
      amountMinor: promo.quote.discountMinor,
      credit: true,
    });
  }
  if (serviceFeeMinor > 0) {
    lines.push({
      key: 'fee',
      label: t('checkout.totals.serviceFee'),
      amountMinor: serviceFeeMinor,
    });
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      {/* Sem valor não há passo de pagar, onde fica o resumo: ele vem aqui, antes de confirmar. */}
      {isAllFree && (
        <section
          aria-label={event.title}
          className="space-y-0.5 rounded-card border border-line bg-surface p-4"
        >
          <h3 className="break-words text-title font-semibold text-ink">{event.title}</h3>
          <p className="text-meta text-ink-muted">
            {[event.when, count].filter(Boolean).join(' · ')}
          </p>
        </section>
      )}
      <TicketBuyerForm checkout={checkout} />
      {!isAllFree && <PromoCodeField promo={promo} copy="tickets" />}
      {!isAllFree && (
        <PurchaseTotals
          lines={lines}
          totalMinor={totalMinor}
          className="rounded-card border border-line bg-surface p-4"
        />
      )}
      {policy && !isAllFree && <SalesPolicyNotice policy={policy} />}
      <TermsAcceptanceField
        audience="buyer"
        checked={checkout.termsAccepted}
        onChange={checkout.setTermsAccepted}
      />
      <StickyBar className="space-y-2">
        {checkout.error && (
          <p role="alert">
            <StatusText tone="danger">{checkout.error}</StatusText>
          </p>
        )}
        <CheckoutBar
          label={count}
          total={isAllFree ? t('ticketCheckout.free') : formatMoneyMinor(totalMinor, i18n.language)}
          action={t(isAllFree ? 'ticketCheckout.registerFree' : 'checkout.continue')}
          busy={checkout.submitting}
          disabled={!checkout.termsAccepted}
          onAction={() => void checkout.reserve()}
        />
      </StickyBar>
    </div>
  );
}
