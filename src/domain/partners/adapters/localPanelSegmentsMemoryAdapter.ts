import type { PanelSegmentsMemoryPort } from '../ports/panelSegmentsMemoryPort';
import type { PartnerSegment } from '../utils/partnerSegments';

const KEY = 'useguide.panelSegments';
const SEGMENTS = new Set<string>([
  'tours',
  'rentals',
  'transfers',
  'attraction',
  'events',
  'lodging',
  'restaurant',
]);

/**
 * Uma conta por aparelho, só os nomes dos segmentos (sem dado pessoal). O armazenamento pode faltar
 * (navegação privada, bloqueado): sem ele, a moldura sai com as abas em skeleton.
 */
export class LocalPanelSegmentsMemoryAdapter implements PanelSegmentsMemoryPort {
  read(uid: string): PartnerSegment[] | null {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (!raw) return null;
      const stored = JSON.parse(raw) as { uid?: unknown; segments?: unknown };
      if (stored.uid !== uid || !Array.isArray(stored.segments)) return null;
      return stored.segments.filter(
        (segment): segment is PartnerSegment => typeof segment === 'string' && SEGMENTS.has(segment)
      );
    } catch {
      return null;
    }
  }

  write(uid: string, segments: readonly PartnerSegment[]): void {
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ uid, segments }));
    } catch {
      // Sem armazenamento: a próxima abertura usa a resposta do servidor.
    }
  }

  forget(): void {
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      // Nada guardado para apagar.
    }
  }
}
