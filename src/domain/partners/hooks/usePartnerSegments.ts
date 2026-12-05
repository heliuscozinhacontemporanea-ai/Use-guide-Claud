import { useEffect, useMemo } from 'react';
import { rememberPanelSegmentsUseCase } from '../application/usecases/rememberPanelSegmentsUseCase';
import type { PartnerContentRecord } from '../types/partnerContent';
import {
  catalogSegmentsFor,
  catalogTabLabel,
  couponsLabel,
  homeCardsFor,
  offersLabel,
  type PartnerSegment,
  panelTabsFor,
  partnerSegments,
} from '../utils/partnerSegments';
import { usePanelOpeningSegments } from './usePanelOpeningSegments';

const NONE: PartnerSegment[] = [];

/**
 * Segmentos do parceiro e o que o painel mostra para eles (abas, nome do catálogo e partes).
 * Enquanto anúncios e eventos carregam, valem os da abertura (D40): a cópia do aparelho ou os do
 * servidor; `known` falso = nenhum dos dois ainda (abas em skeleton).
 */
export function usePartnerSegments(
  items: readonly Pick<PartnerContentRecord, 'category'>[],
  events: readonly unknown[],
  opening: { uid: string | undefined; ready: boolean }
) {
  const { uid, ready } = opening;
  const early = usePanelOpeningSegments(uid);
  const fromData = useMemo(
    () =>
      partnerSegments({
        categories: items.map((item) => item.category),
        hasEvents: events.length > 0,
      }),
    [items, events]
  );
  const segments = ready ? fromData : (early ?? NONE);
  const known = ready || early !== null;

  // O que o painel acabou de saber vira a cópia da próxima abertura (inclusive segmento novo). Lista
  // vazia não substitui a cópia: pode ser a conta ainda desconhecida ou a leitura que falhou.
  useEffect(() => {
    if (ready && uid && fromData.length > 0) rememberPanelSegmentsUseCase(uid, fromData);
  }, [ready, uid, fromData]);

  return useMemo(
    () => ({
      segments,
      known,
      tabs: panelTabsFor(segments),
      catalogLabel: catalogTabLabel(segments),
      catalogParts: catalogSegmentsFor(segments),
      offersLabel: offersLabel(segments),
      homeCards: homeCardsFor(segments),
      couponsLabel: couponsLabel(segments),
    }),
    [segments, known]
  );
}
