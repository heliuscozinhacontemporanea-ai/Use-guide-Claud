import { describe, expect, it, vi } from 'vitest';

vi.mock('../../guide', () => ({ getItemByIdUseCase: vi.fn() }));
vi.mock('../../events', () => ({ getEventListingByIdUseCase: vi.fn() }));

import type { FavoriteDocument, FavoritesPort } from '../ports/favoritesPort';
import { FavoriteService } from './favoriteService';

class InMemoryFavorites implements FavoritesPort {
  constructor(public docs: FavoriteDocument[]) {}
  addFavorite = async (data: FavoriteDocument) => void this.docs.push(data);
  removeFavorite = async () => undefined;
  getUserFavorites = async (userId: string) => this.docs.filter((doc) => doc.userId === userId);
  deleteAllForUser = async (userId: string) => {
    this.docs = this.docs.filter((doc) => doc.userId !== userId);
  };
}

describe('favoritos na exclusão da conta (§7.5)', () => {
  it('apaga os da pessoa e deixa os das outras', async () => {
    const port = new InMemoryFavorites([
      { userId: 'a', itemId: '1', itemCollection: 'items' },
      { userId: 'a', itemId: '2', itemCollection: 'events' },
      { userId: 'b', itemId: '1', itemCollection: 'items' },
    ]);
    await new FavoriteService(port).deleteAllForUser('a');
    expect(port.docs).toEqual([{ userId: 'b', itemId: '1', itemCollection: 'items' }]);
  });

  it('sem a pessoa, recusa em vez de procurar às cegas', async () => {
    const service = new FavoriteService(new InMemoryFavorites([]));
    await expect(service.deleteAllForUser('')).rejects.toThrow();
  });
});
