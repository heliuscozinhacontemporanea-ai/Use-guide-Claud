import { useTranslation } from 'react-i18next';
import { useMinuteClock } from '../../../../shared/hooks/useMinuteClock';
import { formatMoneyMinor } from '../../../../shared/utils/money';
import type { PriceMethod } from '../../../../shared/utils/platformFees';
import type { PurchaseCheckout } from '../../../../shared/utils/purchaseCheckout';
import { RadioCardGroup, type RadioCardOption } from '../../../../ui/components/RadioCardGroup';
import type { AvailableWallets } from '../../adapters/ui/StripeWalletButton';
import type { PayChoice } from '../../hooks/usePurchasePayment';

const NO_WALLET: AvailableWallets = { applePay: false, googlePay: false };

/** "Como pagar", com o total de cada forma ao lado (D57). */
export function PayChoiceGroup({
  quotes,
  methods,
  wallets = NO_WALLET,
  deadlineAt,
  value,
  onChange,
  disabled,
}: {
  quotes: NonNullable<PurchaseCheckout['quotes']>;
  methods: readonly PriceMethod[];
  wallets?: AvailableWallets;
  deadlineAt: number | null;
  value: PayChoice;
  onChange: (choice: PayChoice) => void;
  /** Enquanto o pagamento é enviado. */
  disabled: boolean;
}) {
  const { t, i18n } = useTranslation();
  const now = useMinuteClock();
  const money = (minor: number) => formatMoneyMinor(minor, i18n.language);
  // O código do Pix vence junto com a reserva.
  const pixMinutes =
    deadlineAt === null ? null : Math.max(Math.ceil((deadlineAt - now) / 60_000), 1);

  const options = methods.flatMap((method): RadioCardOption<PayChoice>[] => {
    if (method === 'pix') {
      return quotes.pix
        ? [
            {
              value: 'pix',
              title: t('checkout.method.pix.title'),
              description:
                pixMinutes === null
                  ? undefined
                  : t('checkout.method.pix.description', { count: pixMinutes }),
              aside: money(quotes.pix.totalMinor),
            },
          ]
        : [];
    }
    const aside = money(quotes.card.totalMinor);
    const { applePay, googlePay } = wallets;
    const card: RadioCardOption<PayChoice> = {
      value: 'card',
      title: t('checkout.method.card.title'),
      description: t('checkout.method.card.description'),
      aside,
    };
    if (!applePay && !googlePay) return [card];
    // O aparelho costuma ter só um: o nome é o do botão que a pessoa vai ver.
    const brand = applePay ? 'Apple Pay' : 'Google Pay';
    return [
      card,
      {
        value: 'wallet',
        title: applePay && googlePay ? t('checkout.method.wallet.title') : brand,
        description: t('checkout.method.wallet.description'),
        aside,
      },
    ];
  });

  return (
    <RadioCardGroup
      name="pay-choice"
      legend={t('checkout.method.legend')}
      options={options.map((option) => ({ ...option, disabled }))}
      value={value}
      onChange={onChange}
    />
  );
}
