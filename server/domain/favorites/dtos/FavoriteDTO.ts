import type { PublicResourceDTO } from '../../guide';
import type { FavoriteDocument } from '../ports/favoritesPort';

/** O lugar como texto: no guia já é o destino; no evento é um endereço com nome, e fica só o nome. */
function placeText(location: unknown): string {
  if (typeof location === 'string') return location;
  const name = (location as { name?: unknown } | null | undefined)?.name;
  return typeof name === 'string' ? name : '';
}

export class FavoriteDTO {
  static fromGuide(
    userId: string,
    itemCollection: 'items' | 'events',
    target: PublicResourceDTO
  ): FavoriteDocument {
    const partnerId = (target.partnerId as string) ?? (target.ownerId as string) ?? null;
    const itemDetails = {
      name: (target.name as string) || (target.title as string) || '',
      description: (target.description as string) || '',
      image:
        (target.image as string) ||
        (target.imageUrl as string) ||
        (target.coverImage as string) ||
        '',
      location: placeText(target.location),
    };

    return {
      userId,
      itemId: target.id,
      itemCollection,
      partnerId,
      itemDetails,
    };
  }
}
