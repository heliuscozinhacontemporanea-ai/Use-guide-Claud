import { partnerPanelOpening } from '../partnerPanelOpening';

/** Começa a abertura do painel no toque do botão (DESIGN.md P12, D40). */
export function prefetchPartnerPanelUseCase(uid: string): void {
  partnerPanelOpening(uid);
}
