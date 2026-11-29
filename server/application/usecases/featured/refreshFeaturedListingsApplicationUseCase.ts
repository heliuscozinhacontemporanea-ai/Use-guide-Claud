import { listPublicEventListingsUseCase } from '../../../domain/events';
import {
  FEATURED_LISTS,
  type FeaturedList,
  type FeaturedListingsProjection,
  listPublicGuideItemsUseCase,
  saveFeaturedListingsUseCase,
} from '../../../domain/guide';
import { listActivePlanItemIdsUseCase } from '../../../domain/partners';
import { resolveFeaturedSlotsPerList } from '../../../shared/kernel/featuredSlots';

const ACTIVE_PLANS_LIMIT = 2000;

/**
 * Assinantes do destaque (D11, atualizada em 2026-11-29): em cada lista, todos os estabelecimentos
 * com plano em vigor. O app sorteia as vagas a cada visita, entre eles, com a mesma chance para todos;
 * o evento concorre pelo plano do estabelecimento.
 */
export async function refreshFeaturedListingsApplicationUseCase(
  now: Date = new Date()
): Promise<{ eligible: number }> {
  const slots = resolveFeaturedSlotsPerList();
  const withPlan = new Set(await listActivePlanItemIdsUseCase(ACTIVE_PLANS_LIMIT));

  const candidates = new Map<FeaturedList, Set<string>>(
    FEATURED_LISTS.map((list) => [list, new Set<string>()])
  );
  for (const item of await listPublicGuideItemsUseCase()) {
    const list = candidates.get(item.category as FeaturedList);
    if (list && withPlan.has(item.id)) list.add(item.id);
  }
  const events = candidates.get('events');
  for (const event of await listPublicEventListingsUseCase()) {
    if (event.isActive && event.establishmentId && withPlan.has(event.establishmentId)) {
      events?.add(event.id);
    }
  }

  const updatedAt = now.toISOString();
  const projections: FeaturedListingsProjection[] = FEATURED_LISTS.map((list) => ({
    list,
    // Ordem fixa: o documento só muda quando muda quem tem plano.
    listingIds: [...(candidates.get(list) ?? [])].sort(),
    slots,
    updatedAt,
  }));
  await saveFeaturedListingsUseCase(projections);
  return {
    eligible: projections.reduce((total, projection) => total + projection.listingIds.length, 0),
  };
}
