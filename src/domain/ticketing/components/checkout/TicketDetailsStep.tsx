import { useTranslation } from 'react-i18next';
import { CheckoutBar } from '../../../../ui/components/purchases/CheckoutBar';
import { ChoiceTotals } from '../../../../ui/components/purchases/ChoiceTotals';
import { PromoCodeField } from '../../../../ui/components/purchases/PromoCodeField';
import { StatusText } from '../../../../ui/components/StatusText';
import { StickyBar } from '../../../../ui/components/StickyBar';
import { TermsAcceptanceField } from '../../../../ui/legal/TermsAcceptanceField';
import type { TicketCheckoutState } from '../../hooks/useTicketCheckout';
import type { TicketOrderSalesPolicySnapshot } from '../../types/ticketing';
import { ticketBarTotal } from '../../utils/ticketBarTotal';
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
  const { promo, isAllFree, price } = checkout;
  const count = t('checkout.units.ticket', { count: checkout.totalQuantity });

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
        <ChoiceTotals
          label={count}
          state={price}
          promo={
            promo.quote && promo.applied ? { quote: promo.quote, code: promo.applied.code } : null
          }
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
          {...ticketBarTotal(t, i18n.language, checkout)}
          action={t(isAllFree ? 'ticketCheckout.registerFree' : 'checkout.continue')}
          busy={checkout.submitting}
          disabled={!checkout.termsAccepted}
          onAction={() => void checkout.reserve()}
        />
      </StickyBar>
    </div>
  );
}
