import { panelSegmentsMemory } from '../../factory';

/** Apaga a cópia dos segmentos ao sair da conta (D40). */
export function forgetPanelSegmentsUseCase(): void {
  panelSegmentsMemory.forget();
}
