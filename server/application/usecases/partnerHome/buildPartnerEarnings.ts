import type { PayoutEntryView } from '../../../domain/payment';
import { businessDayStartMs } from '../../../shared/kernel/businessDay';
import type { PartnerSaleRef } from './partnerHomeTypes';
import { isSameSale, type PartnerPixShare } from './partnerPixShares';

export type PartnerPayoutStatus = 'scheduled' | 'held' | 'paid';

/** Venda dentro de um repasse (p21). */
export interface PartnerPayoutLine {
  id: string;
  title: string | null;
  referenceType: string;
  serviceStartsAt: string;
  /** Fuso do estabelecimento, para o dia do serviço. */
  timeZone: string | null;
  grossMinor: number;
  buyerFeesMinor: number;
  refundedMinor: number;
  platformFeeMinor: number;
  offsetMinor: number;
  /** O que cai na conta por esta venda, já sem desconto de dívida. */
  netMinor: number;
}

/**
 * Repasse como o parceiro vê (p20): as vendas do mesmo CNPJ que caem no mesmo dia. No Stripe cada
 * venda é uma transferência própria; o agrupamento é só da tela.
 */
export interface PartnerPayoutGroup {
  id: string;
  status: PartnerPayoutStatus;
  /** Dia em que o dinheiro cai (programado) ou caiu (pago); retido: a data em que cairia. */
  date: string;
  accountKey: string;
  account: { maskedDocument: string; name: string | null };
  amountMinor: number;
  holdReasons: string[];
  /** Venda paga por Pix, fora do Stripe (D57): fica sozinha, e o app abre a venda, com a chave e o código. */
  pix: (PartnerSaleRef & { status: 'needs_key' | 'in_progress' | 'paid' }) | null;
  lines: PartnerPayoutLine[];
}

export interface PartnerEarningsView {
  toReceiveMinor: number;
  receivedThisMonthMinor: number;
  payouts: PartnerPayoutGroup[];
  accounts: { count: number; ready: number };
}

export interface EarningsInput {
  nowIso: string;
  /** Fuso do painel (D28), para agrupar por dia. */
  timeZone: string;
  monthStartIso: string;
  open: PayoutEntryView[];
  released: PayoutEntryView[];
  pixShares: PartnerPixShare[];
  accounts: Array<{
    accountKey: string;
    maskedDocument: string;
    itemIds: string[];
    ready: boolean;
  }>;
  names: Map<string, string>;
}

const PAID_GROUPS = 10;
const net = (entry: PayoutEntryView) => Math.max(0, entry.partnerAmountMinor - entry.offsetMinor);

function line(entry: PayoutEntryView): PartnerPayoutLine {
  return {
    id: entry.id,
    title: entry.title,
    referenceType: entry.referenceType,
    serviceStartsAt: entry.serviceStartsAt,
    timeZone: entry.timeZone,
    grossMinor: entry.grossMinor,
    buyerFeesMinor: entry.buyerFeesMinor,
    refundedMinor: entry.refundedMinor,
    platformFeeMinor: entry.platformFeeMinor,
    offsetMinor: entry.offsetMinor,
    netMinor: net(entry),
  };
}

/** Ganhos do parceiro: o que falta receber, o que já caiu no mês e os repasses (D14, D16). */
export function buildPartnerEarnings(input: EarningsInput): PartnerEarningsView {
  const accountOf = (accountKey: string) => {
    const account = input.accounts.find((entry) => entry.accountKey === accountKey);
    const name = account?.itemIds.map((id) => input.names.get(id)).find(Boolean) ?? null;
    return { maskedDocument: account?.maskedDocument ?? '', name };
  };

  const grouped = (
    entries: PayoutEntryView[],
    status: PartnerPayoutStatus,
    dateOf: (entry: PayoutEntryView) => string
  ) => {
    const groups = new Map<string, PartnerPayoutGroup>();
    for (const entry of entries) {
      const day = new Date(businessDayStartMs(dateOf(entry), input.timeZone)).toISOString();
      const id = `${status}_${entry.accountKey}_${day}`;
      const group = groups.get(id) ?? {
        id,
        status,
        date: dateOf(entry),
        accountKey: entry.accountKey,
        account: accountOf(entry.accountKey),
        amountMinor: 0,
        holdReasons: [],
        pix: null,
        lines: [],
      };
      group.amountMinor += net(entry);
      group.lines.push(line(entry));
      groups.set(id, group);
    }
    return [...groups.values()];
  };

  // Já transferida, mas com o dinheiro da compra ainda preso no Stripe: para o parceiro, falta receber (D56).
  const onTheWay = input.released.filter((entry) => !entry.arrived);
  const arrived = input.released.filter((entry) => entry.arrived);
  const pending = input.open.filter((entry) => entry.status === 'pending');
  const alone = (
    entry: PayoutEntryView,
    status: PartnerPayoutStatus,
    pix: PartnerPayoutGroup['pix']
  ): PartnerPayoutGroup => ({
    id: `${status}_${entry.id}`,
    status,
    date: entry.expectedAt,
    accountKey: entry.accountKey,
    account: accountOf(entry.accountKey),
    amountMinor: net(entry),
    holdReasons: entry.holdReasons,
    pix,
    lines: [line(entry)],
  });
  const saleOf = ({ referenceType, referenceId }: PayoutEntryView) => ({
    referenceType,
    referenceId,
  });
  const pixOf = (entry: PayoutEntryView): PartnerPayoutGroup['pix'] => {
    // Uma reclamação ou contestação nesse meio-tempo é o que segura a venda.
    if (entry.holdReasons.some((reason) => reason !== 'refund')) return null;
    const status = input.pixShares.find((share) => isSameSale(share, entry))?.status;
    return status === 'needs_key' || status === 'in_progress' ? { ...saleOf(entry), status } : null;
  };
  // Retida fica sozinha: cada uma espera a própria decisão (reclamação, disputa, prova do serviço).
  const held = input.open
    .filter((entry) => entry.status === 'on_hold')
    .map((entry) => alone(entry, 'held', pixOf(entry)));
  const scheduled = grouped(
    [...pending, ...onTheWay],
    'scheduled',
    (entry) => entry.expectedAt
  ).sort((a, b) => a.date.localeCompare(b.date));
  const paid = [
    ...grouped(
      arrived.filter((entry) => !entry.pixPayment),
      'paid',
      (entry) => entry.expectedAt
    ),
    ...arrived
      .filter((entry) => entry.pixPayment)
      .map((entry) => alone(entry, 'paid', { ...saleOf(entry), status: 'paid' })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, PAID_GROUPS);

  return {
    toReceiveMinor: [...input.open, ...onTheWay].reduce((sum, entry) => sum + net(entry), 0),
    receivedThisMonthMinor: arrived
      .filter((entry) => entry.expectedAt >= input.monthStartIso)
      .reduce((sum, entry) => sum + net(entry), 0),
    payouts: [...scheduled, ...held, ...paid],
    accounts: {
      count: input.accounts.length,
      ready: input.accounts.filter((account) => account.ready).length,
    },
  };
}
