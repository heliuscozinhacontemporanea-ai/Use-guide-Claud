import type { InteractionCounter, ItemStats, PurchaseStepCounts } from '../types/interaction';

export interface RecordInteractionInput {
  itemId: string;
  itemCollection: 'items' | 'events';
  counter: InteractionCounter;
  /** Dia no fuso do negócio (AAAA-MM-DD). */
  day: string;
  /** Chave opaca de quem interagiu com este item; só serve para não contar duas vezes. */
  guardId: string;
  now: Date;
  guardWindowMs: number;
}

export interface InsightsRepositoryPort {
  /** Soma 1 no contador do dia, salvo se o mesmo visitante já contou dentro da janela. */
  recordInteraction(input: RecordInteractionInput): Promise<boolean>;
  getItemStats(itemId: string, itemCollection: 'items' | 'events', today: Date): Promise<ItemStats>;
  /** Soma das etapas de compra de `fromDay` (AAAA-MM-DD, inclusive) em diante. */
  sumPurchaseSteps(
    itemCollection: 'items' | 'events',
    fromDay: string
  ): Promise<PurchaseStepCounts>;
}
