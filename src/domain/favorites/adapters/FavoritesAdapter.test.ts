import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiRequestError } from '../../../shared/infrastructure/firebase/apiResponse';

const m = vi.hoisted(() => ({ fetch: vi.fn() }));
vi.mock('../../../shared/infrastructure/firebase/firebaseApiFetch', () => ({
  firebaseApiFetch: m.fetch,
}));
vi.mock('../../database', () => ({
  queryDocumentsUseCase: vi.fn(),
  subscribeToCollectionUseCase: vi.fn(),
}));

import { FavoritesAdapter } from './FavoritesAdapter';

const adapter = new FavoritesAdapter();

describe('FavoritesAdapter', () => {
  beforeEach(() => vi.clearAllMocks());

  it('favorita sem mandar o nome do tipo do item (B58)', async () => {
    m.fetch.mockResolvedValue(new Response('{"status":"success"}'));
    await adapter.addFavorite('ana', 'it-1', 'items', 'p1', { name: 'Buggy' });
    const [path, init] = m.fetch.mock.calls[0]!;
    expect(path).toBe('/api/favorites');
    expect(JSON.parse(init.body)).toEqual({
      itemId: 'it-1',
      itemCollection: 'items',
      partnerId: 'p1',
      itemDetails: { name: 'Buggy' },
    });
  });

  it('recusa do servidor vira ApiRequestError com o código', async () => {
    m.fetch.mockImplementation(async () =>
      Response.json({ error: { code: 'NOT_FOUND', message: 'Não encontrado' } }, { status: 404 })
    );
    await expect(adapter.addFavorite('ana', 'x', 'items')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await expect(adapter.removeFavorite('ana', 'x', 'items')).rejects.toBeInstanceOf(
      ApiRequestError
    );
  });
});
