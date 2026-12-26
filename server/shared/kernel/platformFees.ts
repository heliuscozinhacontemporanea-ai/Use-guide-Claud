/** Quem paga a taxa de serviço (D57): o comprador, ou o parceiro, que a absorve. */
export const SERVICE_FEE_MODES = ['pass_to_buyer', 'absorb'] as const;
export type ServiceFeeMode = (typeof SERVICE_FEE_MODES)[number];

/** Ingresso e entrada de atração têm um percentual; passeio, aluguel e translado, outro (AGENTS.md §8.1). */
export type FeeFamily = 'tickets' | 'services';

/** Custo de cada forma de pagar; Apple Pay e Google Pay custam como o cartão. */
export const PAYMENT_VARIANTS = ['pix', 'card', 'foreign_card'] as const;
export type PaymentVariant = (typeof PAYMENT_VARIANTS)[number];

export interface TransactionFeeRates {
  pixBps: number;
  cardBps: number;
  /** Parte fixa do cartão, uma vez por compra. */
  cardFixedMinor: number;
  /** Somado ao cartão emitido fora do Brasil. */
  foreignCardBps: number;
}

/** Tabela de taxas (D57): classe pública, a mesma que o app mostra antes da compra. */
export interface PlatformFeeConfig {
  /** Taxa de serviço por unidade abaixo de `percentFromMinor`. */
  unitFeeMinor: number;
  /** Preço da unidade a partir do qual vale o percentual. */
  percentFromMinor: number;
  ticketsBps: number;
  servicesBps: number;
  /** Menor preço em que o parceiro pode absorver a taxa de serviço. */
  absorbMinPriceMinor: number;
  transaction: TransactionFeeRates;
}

const MAX_BPS = 10_000;
/** Teto de sanidade: pega erro de digitação, como centavos no lugar de reais. */
const MAX_TRANSACTION_BPS = 2_000;
const MAX_MINOR = 100_000;

/** Falta ou erro na configuração de taxas: a venda para com 503 em vez de cobrar uma taxa inventada. */
export class PlatformFeeConfigError extends Error {
  readonly code = 'PLATFORM_FEE_NOT_CONFIGURED';
  constructor(variable: string) {
    super(`${variable} ausente ou inválida.`);
    this.name = 'PlatformFeeConfigError';
  }
}

function readInteger(env: Record<string, string | undefined>, name: string, max: number): number {
  const raw = env[name]?.trim() ?? '';
  const value = Number(raw);
  if (raw === '' || !Number.isInteger(value) || value < 0 || value > max) {
    throw new PlatformFeeConfigError(name);
  }
  return value;
}

/** Sem valor padrão no código: a configuração vem só das variáveis de ambiente (§2.2.1). */
export function resolvePlatformFeeConfig(
  env: Record<string, string | undefined> = process.env
): PlatformFeeConfig {
  return {
    unitFeeMinor: readInteger(env, 'PLATFORM_FEE_UNIT_MINOR', MAX_MINOR),
    percentFromMinor: readInteger(env, 'PLATFORM_FEE_PERCENT_FROM_MINOR', MAX_MINOR),
    ticketsBps: readInteger(env, 'TICKETS_PLATFORM_FEE_BPS', MAX_BPS),
    servicesBps: readInteger(env, 'BOOKINGS_PLATFORM_FEE_BPS', MAX_BPS),
    absorbMinPriceMinor: readInteger(env, 'PLATFORM_FEE_ABSORB_MIN_PRICE_MINOR', MAX_MINOR),
    transaction: {
      pixBps: readInteger(env, 'STRIPE_PIX_FEE_BPS', MAX_TRANSACTION_BPS),
      cardBps: readInteger(env, 'STRIPE_CARD_FEE_BPS', MAX_TRANSACTION_BPS),
      cardFixedMinor: readInteger(env, 'STRIPE_CARD_FEE_FIXED_MINOR', MAX_MINOR),
      foreignCardBps: readInteger(env, 'STRIPE_FOREIGN_CARD_FEE_BPS', MAX_TRANSACTION_BPS),
    },
  };
}

/** Para o que não é venda (cartão de vitrine): sem as taxas configuradas, segue sem elas. */
export function platformFeeConfigOrNull(): PlatformFeeConfig | null {
  try {
    return resolvePlatformFeeConfig();
  } catch (error) {
    if (error instanceof PlatformFeeConfigError) return null;
    throw error;
  }
}

/** Taxa de serviço de uma unidade, pelo preço dela depois do cupom. Grátis não tem taxa. */
export function unitServiceFeeMinor(
  unitNetMinor: number,
  family: FeeFamily,
  config: PlatformFeeConfig
): number {
  if (unitNetMinor <= 0) return 0;
  if (unitNetMinor < config.percentFromMinor) return config.unitFeeMinor;
  const bps = family === 'tickets' ? config.ticketsBps : config.servicesBps;
  // Arredonda para baixo: a diferença de centavo nunca fica com a plataforma.
  return Math.floor((unitNetMinor * bps) / MAX_BPS);
}

export interface SaleFees {
  /** Parte que o comprador paga além do preço. */
  serviceFeeMinor: number;
  /** Parte que sai do valor do parceiro. */
  platformFeeMinor: number;
}

/** Taxas de um grupo de unidades (o preço de cada uma depois do cupom), conforme quem paga. */
export function saleFeesOf(
  unitNetsMinor: readonly number[],
  sale: { family: FeeFamily; mode: ServiceFeeMode },
  config: PlatformFeeConfig
): SaleFees {
  const fees = unitNetsMinor.map((net) => {
    const fee = unitServiceFeeMinor(net, sale.family, config);
    // Um cupom pode deixar a unidade abaixo da taxa fixa: o parceiro nunca fica devendo pela venda.
    return sale.mode === 'absorb' ? Math.min(fee, net) : fee;
  });
  const total = fees.reduce((sum, fee) => sum + fee, 0);
  return sale.mode === 'absorb'
    ? { serviceFeeMinor: 0, platformFeeMinor: total }
    : { serviceFeeMinor: total, platformFeeMinor: 0 };
}

/** O que o comprador pagou além do preço: a taxa de serviço, quando é dele, e a de transação. */
export function buyerFeesOf(purchase: {
  serviceFeeMinor: number;
  paymentFeeMinor: number;
}): number {
  return purchase.serviceFeeMinor + purchase.paymentFeeMinor;
}

/** Preço pago baixo demais para o parceiro absorver a taxa (D57). */
export function isBelowAbsorbMinimum(
  priceMinor: number,
  mode: ServiceFeeMode,
  config: PlatformFeeConfig
): boolean {
  return mode === 'absorb' && priceMinor > 0 && priceMinor < config.absorbMinPriceMinor;
}

function rateOf(variant: PaymentVariant, rates: TransactionFeeRates) {
  if (variant === 'pix') return { bps: rates.pixBps, fixedMinor: 0 };
  const foreignBps = variant === 'foreign_card' ? rates.foreignCardBps : 0;
  return { bps: rates.cardBps + foreignBps, fixedMinor: rates.cardFixedMinor };
}

/**
 * Taxa de transação: exatamente o que o Stripe cobra pela forma de pagar. O Stripe cobra sobre o total,
 * inclusive sobre esta taxa, por isso a divisão: total = (base + fixo) ÷ (1 − percentual), para cima.
 */
export function transactionFeeMinor(
  baseMinor: number,
  variant: PaymentVariant,
  rates: TransactionFeeRates
): number {
  if (baseMinor <= 0) return 0;
  const { bps, fixedMinor } = rateOf(variant, rates);
  return Math.ceil((baseMinor * bps + fixedMinor * MAX_BPS) / (MAX_BPS - bps));
}

/** Tarifa que o Stripe deve ter cobrado de um pagamento já feito, pela configuração. */
export function expectedProviderFeeMinor(
  totalMinor: number,
  variant: PaymentVariant,
  rates: TransactionFeeRates
): number {
  const { bps, fixedMinor } = rateOf(variant, rates);
  return Math.round((totalMinor * bps) / MAX_BPS) + fixedMinor;
}

export interface PaymentQuote {
  transactionFeeMinor: number;
  totalMinor: number;
}

export type PaymentQuotes = Record<PaymentVariant, PaymentQuote>;

/** Quanto a compra custa em cada forma de pagar. `baseMinor`: preço, já com cupom e taxa de serviço. */
export function paymentQuotesOf(baseMinor: number, rates: TransactionFeeRates): PaymentQuotes {
  const quote = (variant: PaymentVariant): PaymentQuote => {
    const fee = transactionFeeMinor(baseMinor, variant, rates);
    return { transactionFeeMinor: fee, totalMinor: baseMinor + fee };
  };
  return { pix: quote('pix'), card: quote('card'), foreign_card: quote('foreign_card') };
}
