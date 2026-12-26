import type { PlatformFeeConfig } from '../shared/kernel/platformFees';

/** Taxas da D57, só para testes: iguais às do `.env.example`. */
export const TEST_FEES: PlatformFeeConfig = {
  unitFeeMinor: 500,
  percentFromMinor: 5_000,
  ticketsBps: 1_000,
  servicesBps: 1_500,
  absorbMinPriceMinor: 1_000,
  transaction: { pixBps: 119, cardBps: 399, cardFixedMinor: 39, foreignCardBps: 200 },
};

export const FEE_ENV: Record<string, string> = {
  PLATFORM_FEE_UNIT_MINOR: '500',
  PLATFORM_FEE_PERCENT_FROM_MINOR: '5000',
  TICKETS_PLATFORM_FEE_BPS: '1000',
  BOOKINGS_PLATFORM_FEE_BPS: '1500',
  PLATFORM_FEE_ABSORB_MIN_PRICE_MINOR: '1000',
  STRIPE_PIX_FEE_BPS: '119',
  STRIPE_CARD_FEE_BPS: '399',
  STRIPE_CARD_FEE_FIXED_MINOR: '39',
  STRIPE_FOREIGN_CARD_FEE_BPS: '200',
};
