import type { PurchaseCheckout } from '../shared/utils/purchaseCheckout';

/** Resumo de compra para testes: 2 ingressos com cupom e taxa de serviço. */
export function purchaseCheckout(overrides: Partial<PurchaseCheckout> = {}): PurchaseCheckout {
  return {
    title: 'Luau na Duna',
    startsAt: '2027-01-03T22:00:00.000Z',
    endsAt: '2027-01-04T02:00:00.000Z',
    timeZone: 'America/Fortaleza',
    city: 'Preá',
    unit: 'ticket',
    quantity: 2,
    lines: [],
    subtotalMinor: 16000,
    discountMinor: 1600,
    serviceFeeMinor: 600,
    totalMinor: 15000,
    cancellation: {
      fullUntil: '2026-12-31T14:00:00.000Z',
      withFeesUntil: '2026-12-31T14:00:00.000Z',
      partial: null,
    },
    seller: { name: 'Duna Eventos Ltda.', cnpj: '12345678000190' },
    ...overrides,
  };
}
