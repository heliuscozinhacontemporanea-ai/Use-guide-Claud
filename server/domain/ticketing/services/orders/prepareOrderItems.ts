import { computePromoDiscount, type PromoCode } from '../../../promotions';
import {
  type PlatformFeeConfig,
  type ServiceFeeMode,
  saleFeesOf,
} from '../../../../shared/kernel/platformFees';
import { TicketingDomainError } from '../../errors/ticketingDomainError';
import { isCourtesyTicketTypeId } from '../../types/courtesyTypes';
import { deriveTicketTypeSaleStatus, type TicketType } from '../../types/ticketingTypes';
import { generateOpaqueTicketQrToken } from '../../utils/qrToken';

export interface OrderItemRequest {
  ticketTypeId: string;
  quantity: number;
  holders?: Array<{ name: string }>;
}

/**
 * Confere cada lote (quantidade, estoque, janela de venda), aplica o cupom, gera os QR opacos dos titulares
 * e calcula a taxa de serviço, ingresso por ingresso (D57). Preço sempre do lote no servidor (AGENTS.md §8.5).
 */
export function prepareOrderItems(params: {
  items: OrderItemRequest[];
  typeMap: Map<string, TicketType>;
  occurrenceCapacity: number;
  totalCommitted: number;
  nowMs: number;
  /** Cupom que vale para o evento e os lotes que levam desconto (B1). */
  promo: { promo: PromoCode; optionIds: string[] | null } | null;
  buyer: { name: string };
  feeConfig: PlatformFeeConfig;
  serviceFeeMode: ServiceFeeMode;
}) {
  let subtotalMinor = 0;
  let discountMinor = 0;

  const rawItemsPrepared: Array<{
    ticketType: TicketType;
    quantity: number;
    unitPriceMinor: number;
    lineSubtotal: number;
    lineDiscount: number;
    /** Preço de cada ingresso depois do cupom. */
    unitNets: number[];
    holders: Array<{
      name: string;
      qrTokenHash: string;
      rawQrToken: string;
    }>;
  }> = [];

  for (const reqItem of params.items) {
    const ticketType = params.typeMap.get(reqItem.ticketTypeId);
    // O lote das cortesias nunca é vendido, mesmo que alguém mande o ID dele (D27).
    if (!ticketType || isCourtesyTicketTypeId(ticketType.id)) {
      throw new TicketingDomainError('LOT_NOT_FOUND', 'Lote de ingresso não encontrado.');
    }

    if (reqItem.quantity < ticketType.minPerOrder || reqItem.quantity > ticketType.maxPerOrder) {
      throw new TicketingDomainError(
        'LOT_QUANTITY_OUT_OF_RANGE',
        `A quantidade para "${ticketType.name}" deve estar entre ${ticketType.minPerOrder} e ${ticketType.maxPerOrder}.`
      );
    }

    const { saleStatus, availableQuantity } = deriveTicketTypeSaleStatus({
      ticketType,
      occurrenceCapacity: params.occurrenceCapacity,
      occurrenceCommittedCount: params.totalCommitted,
      nowMs: params.nowMs,
    });

    if (saleStatus !== 'on_sale') {
      if (saleStatus === 'sold_out') {
        throw new TicketingDomainError(
          'LOT_SOLD_OUT',
          `O lote "${ticketType.name}" está esgotado.`
        );
      }
      throw new TicketingDomainError(
        'LOT_NOT_ON_SALE',
        `O lote "${ticketType.name}" não está aberto para vendas.`
      );
    }

    if (reqItem.quantity > availableQuantity) {
      throw new TicketingDomainError(
        'NOT_ENOUGH_TICKETS',
        `Restam apenas ${availableQuantity} ingressos disponíveis para "${ticketType.name}".`
      );
    }

    const unitPriceMinor = ticketType.priceMinor;
    const lineSubtotal = unitPriceMinor * reqItem.quantity;
    subtotalMinor += lineSubtotal;

    const holders: Array<{
      name: string;
      qrTokenHash: string;
      rawQrToken: string;
    }> = [];

    for (let idx = 0; idx < reqItem.quantity; idx += 1) {
      const customHolder = reqItem.holders?.[idx];
      const { rawQrToken, qrTokenHash } = generateOpaqueTicketQrToken();
      holders.push({
        name: customHolder?.name?.trim() || params.buyer.name.trim(),
        qrTokenHash,
        rawQrToken,
      });
    }

    rawItemsPrepared.push({
      ticketType,
      quantity: reqItem.quantity,
      unitPriceMinor,
      lineSubtotal,
      lineDiscount: 0,
      unitNets: Array.from({ length: reqItem.quantity }, () => unitPriceMinor),
      holders,
    });
  }

  // O desconto depende do pedido inteiro (valor fixo por pedido, máximo de ingressos com desconto).
  if (params.promo) {
    const discounts = computePromoDiscount(
      params.promo.promo,
      params.promo.optionIds,
      rawItemsPrepared.map((item) => ({
        optionId: item.ticketType.id,
        unitPriceMinor: item.unitPriceMinor,
        quantity: item.quantity,
      }))
    );
    rawItemsPrepared.forEach((item, index) => {
      item.unitNets = item.unitNets.map((net, unit) => net - (discounts[index]?.[unit] ?? 0));
      item.lineDiscount = item.lineSubtotal - item.unitNets.reduce((sum, net) => sum + net, 0);
      discountMinor += item.lineDiscount;
    });
  }

  const sale = { family: 'tickets', mode: params.serviceFeeMode } as const;
  const preparedItems = rawItemsPrepared.map((item) => {
    const fees = saleFeesOf(item.unitNets, sale, params.feeConfig);
    return {
      ticketTypeId: item.ticketType.id,
      quantity: item.quantity,
      unitPriceMinor: item.unitPriceMinor,
      discountMinor: item.lineDiscount,
      allocatedPlatformFeeMinor: fees.platformFeeMinor,
      allocatedServiceFeeMinor: fees.serviceFeeMinor,
      totalMinor: item.lineSubtotal - item.lineDiscount,
      ticketTypeSnapshot: {
        name: item.ticketType.name,
        kind: item.ticketType.kind,
        ...(item.ticketType.description ? { description: item.ticketType.description } : {}),
      },
      holders: item.holders,
    };
  });
  const platformFeeMinor = preparedItems.reduce((sum, i) => sum + i.allocatedPlatformFeeMinor, 0);
  const serviceFeeMinor = preparedItems.reduce((sum, i) => sum + i.allocatedServiceFeeMinor, 0);
  return {
    subtotalMinor,
    discountMinor,
    platformFeeMinor,
    serviceFeeMinor,
    // Sem a taxa de transação: ela depende da forma de pagar e entra quando a compra é paga.
    totalMinor: subtotalMinor - discountMinor + serviceFeeMinor,
    preparedItems,
  };
}
