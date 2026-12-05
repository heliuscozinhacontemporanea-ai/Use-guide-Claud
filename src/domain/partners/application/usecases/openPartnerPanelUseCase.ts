import { type PartnerPanelOpening, partnerPanelOpening } from '../partnerPanelOpening';

/** Perfil e segmentos da abertura do painel, reaproveitando o que o toque já começou (D40). */
export function openPartnerPanelUseCase(uid: string): PartnerPanelOpening {
  return partnerPanelOpening(uid);
}
