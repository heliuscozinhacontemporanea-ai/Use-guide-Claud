import { readApiBody } from '../../../shared/infrastructure/firebase/apiResponse';
import { firebaseApiFetch } from '../../../shared/infrastructure/firebase/firebaseApiFetch';
import { queryDocumentsUseCase, subscribeToCollectionUseCase } from '../../database';
import type { FavoritesPort } from '../ports/favoritesPort';
import type { FavoriteItem, FavoriteItemDetails } from '../types/favorite';

export class FavoritesAdapter implements FavoritesPort {
  async addFavorite(
    _userId: string,
    itemId: string,
    itemCollection: 'items' | 'events',
    partnerId?: string,
    itemDetails?: FavoriteItemDetails
  ): Promise<void> {
    const res = await firebaseApiFetch(
      '/api/favorites',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          itemId,
          itemCollection,
          partnerId: partnerId || null,
          itemDetails: itemDetails || undefined,
        }),
      },
      { requireAuth: true }
    );

    await readApiBody(res);
  }

  async removeFavorite(
    _userId: string,
    itemId: string,
    itemCollection: 'items' | 'events'
  ): Promise<void> {
    const res = await firebaseApiFetch(
      `/api/favorites/${itemCollection}/${itemId}`,
      {
        method: 'DELETE',
      },
      { requireAuth: true }
    );

    await readApiBody(res);
  }

  async getUserFavorites(userId: string): Promise<FavoriteItem[]> {
    return queryDocumentsUseCase<FavoriteItem>('favorites', [
      { field: 'userId', op: '==', value: userId },
    ]);
  }

  subscribeUserFavorites(
    userId: string,
    onUpdate: (favorites: FavoriteItem[]) => void,
    onError?: (error: Error) => void
  ): () => void {
    return subscribeToCollectionUseCase<FavoriteItem>('favorites', onUpdate, onError, [
      { field: 'userId', op: '==', value: userId },
    ]);
  }
}
