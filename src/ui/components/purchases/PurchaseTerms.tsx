import { ShieldCheck, Store } from 'lucide-react';
import type { ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { cn } from '../../../shared/utils/cn';
import {
  cancelUntilLabel,
  formatCnpj,
  type PurchaseCheckout,
} from '../../../shared/utils/purchaseCheckout';

function TermsLine({
  icon: Icon,
  tone,
  children,
}: {
  icon: typeof Store;
  tone: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon size={20} aria-hidden="true" className={cn('mt-px shrink-0', tone)} />
      <div className="min-w-0 break-words text-control text-ink">{children}</div>
    </div>
  );
}

const STRONG = { b: <strong className="font-semibold" /> };

/** Até quando cancelar devolve o dinheiro, com a data desta compra (AGENTS.md §8.7). */
function CancellationLine({ checkout }: { checkout: PurchaseCheckout }) {
  const { t, i18n } = useTranslation();
  const { fullUntil, withFeesUntil, partial } = checkout.cancellation;
  const at = (iso: string) => cancelUntilLabel(iso, i18n.language, checkout.timeZone);

  if (!fullUntil && !partial) {
    return (
      <TermsLine icon={ShieldCheck} tone="text-ink-muted">
        {t('checkout.cancel.none')}
      </TermsLine>
    );
  }
  // As taxas só voltam no arrependimento; o preço pode voltar por mais tempo.
  const hasFees = checkout.quotes !== null || checkout.serviceFeeMinor > 0;
  const feesEndFirst =
    hasFees && fullUntil !== null && (withFeesUntil === null || withFeesUntil < fullUntil);
  const partialWithoutFees = hasFees && fullUntil === null && withFeesUntil === null;
  const notes = [
    (feesEndFirst || partialWithoutFees) &&
      (withFeesUntil
        ? t('checkout.cancel.feeUntil', { time: at(withFeesUntil) })
        : t('checkout.cancel.feeKept')),
    fullUntil &&
      partial &&
      t('checkout.cancel.thenPartial', { percent: partial.percent, time: at(partial.until) }),
  ].filter(Boolean);
  return (
    <TermsLine icon={ShieldCheck} tone="text-success">
      {fullUntil ? (
        <Trans
          i18nKey={
            feesEndFirst
              ? `checkout.cancel.withoutFee.${checkout.unit === 'ticket' ? 'ticket' : 'booking'}`
              : 'checkout.cancel.full'
          }
          values={{ time: at(fullUntil) }}
          components={STRONG}
        />
      ) : (
        partial && (
          <Trans
            i18nKey="checkout.cancel.partialOnly"
            values={{ time: at(partial.until), percent: partial.percent }}
            components={STRONG}
          />
        )
      )}
      {notes.length > 0 && <p className="text-meta text-ink-muted">{notes.join(' ')}</p>}
    </TermsLine>
  );
}

/** Quem vende, com a empresa e o CNPJ (Decreto 7.962/2013, art. 2º). */
function SellerLine({ seller }: { seller: NonNullable<PurchaseCheckout['seller']> }) {
  const { t } = useTranslation();
  return (
    <TermsLine icon={Store} tone="text-ink-muted">
      <Trans i18nKey="checkout.seller" values={{ name: seller.name }} components={STRONG} />
      <p className="text-meta text-ink-muted tabular-nums">
        {t('checkout.cnpj', { number: formatCnpj(seller.cnpj) })}
      </p>
    </TermsLine>
  );
}

/** O que vale antes de pagar: o prazo para cancelar e quem está vendendo. */
export function PurchaseTerms({ checkout }: { checkout: PurchaseCheckout }) {
  return (
    <div className="space-y-2.5">
      <CancellationLine checkout={checkout} />
      {checkout.seller && <SellerLine seller={checkout.seller} />}
    </div>
  );
}
