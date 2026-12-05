import { useEffect, useState } from 'react';
import { getRememberedPanelSegmentsUseCase } from '../application/usecases/getRememberedPanelSegmentsUseCase';
import { openPartnerPanelUseCase } from '../application/usecases/openPartnerPanelUseCase';
import { rememberPanelSegmentsUseCase } from '../application/usecases/rememberPanelSegmentsUseCase';
import type { PartnerSegment } from '../utils/partnerSegments';

/**
 * Segmentos para a moldura do painel (D40): a cópia do aparelho na hora e, quando o servidor
 * responde, os dele (que viram a nova cópia). `null` = ainda não se sabe (abas em skeleton).
 */
export function usePanelOpeningSegments(uid: string | undefined): PartnerSegment[] | null {
  const [segments, setSegments] = useState<PartnerSegment[] | null>(() =>
    uid ? getRememberedPanelSegmentsUseCase(uid) : null
  );
  useEffect(() => {
    if (!uid) return;
    let active = true;
    openPartnerPanelUseCase(uid)
      .segments.then((fresh) => {
        if (!active) return;
        setSegments(fresh);
        rememberPanelSegmentsUseCase(uid, fresh);
      })
      // Sem resposta, fica a cópia (ou o skeleton) até a lista de anúncios chegar.
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [uid]);
  return segments;
}
