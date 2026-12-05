import type { PartnerSegment } from '../utils/partnerSegments';

/** Cópia dos segmentos no aparelho (D40), só para desenhar a moldura antes da primeira resposta. */
export interface PanelSegmentsMemoryPort {
  /** Segmentos guardados desta conta, ou `null` sem cópia (aparelho novo, outra conta). */
  read(uid: string): PartnerSegment[] | null;
  write(uid: string, segments: readonly PartnerSegment[]): void;
  /** Ao sair da conta. */
  forget(): void;
}
