import { panelSegmentsMemory } from '../../factory';
import type { PartnerSegment } from '../../utils/partnerSegments';

/** Guarda no aparelho os segmentos que o painel acabou de saber (D40). */
export function rememberPanelSegmentsUseCase(
  uid: string,
  segments: readonly PartnerSegment[]
): void {
  panelSegmentsMemory.write(uid, segments);
}
