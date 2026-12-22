import { describe, expect, it } from 'vitest';
import { FavoriteDTO } from './FavoriteDTO';

describe('FavoriteDTO.fromGuide', () => {
  it('grava só o que identifica o item e o resumo dele, sem o nome do tipo (B58)', () => {
    const favorite = FavoriteDTO.fromGuide('ana', 'items', {
      id: 'it-1',
      name: 'Buggy do Preá',
      category: 'tour',
      partnerId: 'p1',
      location: 'Preá',
      isVerified: true,
    } as unknown as Parameters<typeof FavoriteDTO.fromGuide>[2]);

    expect(favorite).toEqual({
      userId: 'ana',
      itemId: 'it-1',
      itemCollection: 'items',
      partnerId: 'p1',
      itemDetails: { name: 'Buggy do Preá', description: '', image: '', location: 'Preá' },
    });
  });

  it('de um evento, guarda só o nome do lugar, sem campo vazio que o Firestore recusa', () => {
    const favorite = FavoriteDTO.fromGuide('ana', 'events', {
      id: 'ev-1',
      name: 'Luau na Duna',
      coverImage: 'https://exemplo.com/luau.jpg',
      location: { name: 'Praça Principal', address: 'Rua 1', googleMapsLink: undefined },
    } as unknown as Parameters<typeof FavoriteDTO.fromGuide>[2]);

    expect(favorite.itemDetails).toEqual({
      name: 'Luau na Duna',
      description: '',
      image: 'https://exemplo.com/luau.jpg',
      location: 'Praça Principal',
    });
  });

  it('evento sem lugar fica com o texto vazio', () => {
    const favorite = FavoriteDTO.fromGuide('ana', 'events', {
      id: 'ev-1',
      location: { name: undefined },
    } as unknown as Parameters<typeof FavoriteDTO.fromGuide>[2]);

    expect(favorite.itemDetails).toMatchObject({ location: '' });
  });
});
