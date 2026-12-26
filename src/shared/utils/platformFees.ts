/** Espelho das contas de server/shared/kernel/platformFees.ts (teste de paridade): o app só mostra, quem cobra é o servidor. */
export type ServiceFeeMode = 'pass_to_buyer' | 'absorb';
export type FeeFamily = 'tickets' | 'services';
export type PaymentVariant = 'pix' | 'card' | 'foreign_card';

export interface TransactionFeeRates {
  pixBps: number;
  cardBps: number;
  cardFixedMinor: number;
  foreignCardBps: number;
}

/** Tabela de taxas do dia, lida em `GET /api/fees`. */
export interface PlatformFees {
  unitFeeMinor: number;
  percentFromMinor: number;
  ticketsBps: number;
  servicesBps: number;
  absorbMinPriceMinor: number;
  transaction: TransactionFeeRates;
}

/** De quem é a venda e quem paga a taxa de serviço dela. */
export interface FeeSale {
  family: FeeFamily;
  mode: ServiceFeeMode;
}

const MAX_BPS = 10_000;

export function unitServiceFeeMinor(
  unitNetMinor: number,
  family: FeeFamily,
  fees: PlatformFees
): number {
  if (unitNetMinor <= 0) return 0;
  if (unitNetMinor < fees.percentFromMinor) return fees.unitFeeMinor;
  const bps = family === 'tickets' ? fees.ticketsBps : fees.servicesBps;
  return Math.floor((unitNetMinor * bps) / MAX_BPS);
}

export function isBelowAbsorbMinimum(
  priceMinor: number,
  mode: ServiceFeeMode,
  fees: PlatformFees
): boolean {
  return mode === 'absorb' && priceMinor > 0 && priceMinor < fees.absorbMinPriceMinor;
}

export function transactionFeeMinor(
  baseMinor: number,
  variant: PaymentVariant,
  rates: TransactionFeeRates
): number {
  if (baseMinor <= 0) return 0;
  const bps =
    variant === 'pix'
      ? rates.pixBps
      : rates.cardBps + (variant === 'foreign_card' ? rates.foreignCardBps : 0);
  const fixedMinor = variant === 'pix' ? 0 : rates.cardFixedMinor;
  return Math.ceil((baseMinor * bps + fixedMinor * MAX_BPS) / (MAX_BPS - bps));
}

/** Preço das unidades com a taxa de serviço, quando é o comprador que paga; sem a de transação. */
export function buyerBaseOf(
  units: ReadonlyArray<{ priceMinor: number; quantity: number }>,
  sale: FeeSale,
  fees: PlatformFees
): { priceMinor: number; serviceFeeMinor: number } {
  let priceMinor = 0;
  let serviceFeeMinor = 0;
  for (const unit of units) {
    priceMinor += unit.priceMinor * unit.quantity;
    if (sale.mode === 'pass_to_buyer') {
      serviceFeeMinor += unitServiceFeeMinor(unit.priceMinor, sale.family, fees) * unit.quantity;
    }
  }
  return { priceMinor, serviceFeeMinor };
}

/** O que sobra para o parceiro numa unidade. */
export function partnerUnitNetMinor(priceMinor: number, sale: FeeSale, fees: PlatformFees): number {
  if (sale.mode === 'pass_to_buyer') return priceMinor;
  return Math.max(priceMinor - unitServiceFeeMinor(priceMinor, sale.family, fees), 0);
}

export type PriceMethod = 'pix' | 'card';

/** Pix primeiro para quem lê em português; quem vem de fora paga quase sempre com cartão. */
export function priceMethodsFor(language: string, pixAvailable = true): PriceMethod[] {
  if (!pixAvailable) return ['card'];
  return language === 'pt-BR' ? ['pix', 'card'] : ['card', 'pix'];
}

export interface MethodPrice {
  method: PriceMethod;
  totalMinor: number;
  /** Tudo que não é o preço: a taxa de serviço, quando é do comprador, e a de transação. */
  feesMinor: number;
  transactionFeeMinor: number;
}

/** O preço completo em cada forma de pagar, na ordem em que a tela mostra. */
export function methodPricesOf(
  base: { priceMinor: number; serviceFeeMinor: number },
  fees: PlatformFees,
  methods: readonly PriceMethod[]
): MethodPrice[] {
  const baseMinor = base.priceMinor + base.serviceFeeMinor;
  return methods.map((method) => {
    const transaction = transactionFeeMinor(baseMinor, method, fees.transaction);
    return {
      method,
      totalMinor: baseMinor + transaction,
      feesMinor: base.serviceFeeMinor + transaction,
      transactionFeeMinor: transaction,
    };
  });
}

/** O reembolso de Pix só vale por 90 dias: para serviço mais distante que isso, só cartão (AGENTS.md §8.3). */
export const PIX_MAX_DAYS_BEFORE_SERVICE = 80;

export function isPixAvailableFor(
  serviceStartsAt: string | undefined,
  nowMs = Date.now()
): boolean {
  if (!serviceStartsAt) return true;
  return (Date.parse(serviceStartsAt) - nowMs) / 86_400_000 <= PIX_MAX_DAYS_BEFORE_SERVICE;
}
