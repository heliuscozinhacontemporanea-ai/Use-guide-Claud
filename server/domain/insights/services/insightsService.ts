import { getEventListingByIdUseCase } from '../../events';
import { getResourceOwnerIdUseCase } from '../../guide';
import { InsightsAccessError } from '../errors/insightsErrors';
import type { InsightsRepositoryPort } from '../ports/insightsRepositoryPort';
import type { ViewerKeyPort } from '../ports/viewerKeyPort';
import type {
  InteractionCounter,
  InteractionType,
  ItemStats,
  PurchaseFunnel,
  PurchaseStepInput,
} from '../types/interaction';
import { businessDayKey, lastBusinessDays } from '../utils/businessDay';

/** O mesmo visitante abrindo o mesmo item de novo em até 30 minutos conta uma vez só. */
export const INTERACTION_GUARD_WINDOW_MS = 30 * 60 * 1000;

/** O Stripe reenvia o aviso do pagamento por até 3 dias: a mesma compra continua contando uma vez. */
export const PURCHASE_GUARD_WINDOW_MS = 4 * 24 * 60 * 60 * 1000;

export interface TrackInteractionInput {
  itemId: string;
  itemCollection: 'items' | 'events';
  type: InteractionType;
  /** Usuário logado, quando houver. */
  uid?: string | null;
  /** IP do visitante (resolvido pelo `trust proxy`); só vira chave opaca, nunca é gravado. */
  ip?: string | null;
}

function counterFor(type: InteractionType, signedIn: boolean): InteractionCounter {
  if (type === 'view') return signedIn ? 'viewsSignedIn' : 'viewsAnonymous';
  return type;
}

export class InsightsService {
  constructor(
    private readonly repoPort: InsightsRepositoryPort,
    private readonly viewerKeys: ViewerKeyPort
  ) {}

  /** Devolve `false` quando a interação não foi contada (repetida na janela ou sem visitante). */
  async trackInteraction(input: TrackInteractionInput, now: Date = new Date()): Promise<boolean> {
    const viewer = input.uid ? `u:${input.uid}` : input.ip ? `ip:${input.ip}` : null;
    if (!viewer) return false;
    const guardId = this.viewerKeys.keyFor(
      `${viewer}|${input.type}|${input.itemCollection}|${input.itemId}`
    );
    return this.repoPort.recordInteraction({
      itemId: input.itemId,
      itemCollection: input.itemCollection,
      counter: counterFor(input.type, Boolean(input.uid)),
      day: businessDayKey(now),
      guardId,
      now,
      guardWindowMs: INTERACTION_GUARD_WINDOW_MS,
    });
  }

  /** Etapa da compra, uma vez por compra; a chave gravada não revela qual foi. */
  async recordPurchaseStep(input: PurchaseStepInput, now: Date = new Date()): Promise<boolean> {
    return this.repoPort.recordInteraction({
      itemId: input.itemId,
      itemCollection: input.itemCollection,
      counter: input.step,
      day: businessDayKey(now),
      guardId: this.viewerKeys.keyFor(`purchase:${input.purchaseId}|${input.step}`),
      now,
      guardWindowMs: PURCHASE_GUARD_WINDOW_MS,
    });
  }

  /** Compras por etapa nos últimos `days` dias, contando hoje (Brasília). */
  async getPurchaseFunnel(days: number, now: Date = new Date()): Promise<PurchaseFunnel> {
    const fromDay = lastBusinessDays(now, days)[0] ?? businessDayKey(now);
    const [tickets, bookings] = await Promise.all([
      this.repoPort.sumPurchaseSteps('events', fromDay),
      this.repoPort.sumPurchaseSteps('items', fromDay),
    ]);
    return { tickets, bookings };
  }

  async getItemStats(
    itemId: string,
    itemCollection: 'items' | 'events',
    userContext: { uid: string; admin?: boolean },
    now: Date = new Date()
  ): Promise<ItemStats> {
    if (!userContext.admin) {
      const ownerId =
        itemCollection === 'events'
          ? ((await getEventListingByIdUseCase(itemId))?.ownerId ?? null)
          : await getResourceOwnerIdUseCase('items', itemId);
      if (!ownerId || ownerId !== userContext.uid) {
        throw new InsightsAccessError();
      }
    }
    return this.repoPort.getItemStats(itemId, itemCollection, now);
  }
}
