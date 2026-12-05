import { partnerAdapter, partnerHomeAdapter } from '../factory';
import type { PartnerProfile } from '../types/partner';
import type { PartnerSegment } from '../utils/partnerSegments';

/**
 * Uma abertura do painel em andamento ou recém-terminada (D40): o toque no botão começa as
 * requisições e a tela que abre em seguida usa as mesmas, sem buscar de novo.
 */
export interface PartnerPanelOpening {
  profile: Promise<PartnerProfile | null>;
  segments: Promise<PartnerSegment[]>;
}

const FRESH_MS = 30_000;
let current: { uid: string; at: number; opening: PartnerPanelOpening } | null = null;

export function partnerPanelOpening(uid: string, now = Date.now()): PartnerPanelOpening {
  if (current && current.uid === uid && now - current.at < FRESH_MS) return current.opening;
  const opening: PartnerPanelOpening = {
    profile: partnerAdapter.getPartnerProfile(uid),
    segments: partnerHomeAdapter.getSegments(),
  };
  // Falha não fica guardada (a próxima abertura tenta de novo) e não vira erro solto no console.
  const drop = () => {
    if (current?.opening === opening) current = null;
  };
  opening.profile.catch(drop);
  opening.segments.catch(drop);
  current = { uid, at: now, opening };
  return opening;
}
