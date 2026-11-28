import type { Destination } from '../../data/destinations';

/** Foto trocada pelo admin ou, sem troca, a foto padrão do Commons (D37 item 16). */
export function destinationPhoto(
  destination: Destination,
  overrides: Readonly<Record<string, string>>
): string {
  return overrides[destination.slug] ?? destination.photo;
}
