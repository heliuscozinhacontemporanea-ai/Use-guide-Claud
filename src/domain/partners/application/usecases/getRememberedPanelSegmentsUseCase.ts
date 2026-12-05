import { panelSegmentsMemory } from '../../factory';
import type { PartnerSegment } from '../../utils/partnerSegments';

/** Segmentos guardados no aparelho para esta conta (D40), ou `null`. */
export function getRememberedPanelSegmentsUseCase(uid: string): PartnerSegment[] | null {
  return panelSegmentsMemory.read(uid);
}
