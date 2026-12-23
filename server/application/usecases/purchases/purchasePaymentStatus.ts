import type { PaymentOutcome } from './resolvePaymentOutcome';

/** Resposta da tela do resultado, montada campo a campo (AGENTS.md §7.9 regra 4). */
export interface PurchasePaymentStatus {
  id: string;
  /** Número da compra (AGENTS.md §9.6). */
  code: string;
  outcome: PaymentOutcome;
  /** Evento ou local da compra, para "Ver o evento" e "Escolher de novo". */
  itemId: string;
  title: string;
  totalMinor: number;
  expiresAt: string | null;
  /** Hora do servidor: o prazo é contado por ela, porque o relógio do aparelho pode estar errado. */
  serverNow: string;
  timeZone: string | null;
  city: string | null;
}
