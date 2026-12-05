import { listOwnerEventListingsUseCase } from '../../../domain/events';
import { listOwnerGuideItemsUseCase } from '../../../domain/guide';
import { type PartnerSegment, partnerSegments } from '../../../shared/kernel/partnerSegments';

/**
 * Segmentos do parceiro na abertura do painel (D40): o app desenha as abas certas antes de a lista
 * de anúncios chegar, em qualquer aparelho. Só do próprio dono.
 */
export async function getPartnerSegmentsApplicationUseCase(
  ownerUid: string
): Promise<PartnerSegment[]> {
  const [items, events] = await Promise.all([
    listOwnerGuideItemsUseCase(ownerUid),
    listOwnerEventListingsUseCase(ownerUid),
  ]);
  return partnerSegments({
    categories: items.map((item) => item.category),
    hasEvents: events.length > 0,
  });
}
