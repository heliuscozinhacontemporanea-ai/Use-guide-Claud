import { describe, expect, it } from 'vitest';
import type { GuideItem } from '../types/guide';
import { listingPlaceName } from './listingPlace';

const item = (extra: Partial<GuideItem>) =>
  ({ id: 'a', category: 'tour', location: '', ...extra }) as GuideItem;

describe('listingPlaceName', () => {
  it('dentro de um destino do Use Guide, o nome do destino', () => {
    expect(listingPlaceName(item({ location: 'Praia do Preá' }))).toBe('Preá');
    expect(listingPlaceName(item({ location: 'Jericoacoara', city: 'Jijoca' }))).toBe(
      'Jericoacoara'
    );
  });

  it('fora dos destinos, a cidade; sem cidade, o local cadastrado', () => {
    expect(listingPlaceName(item({ location: 'Camocim', city: 'Camocim' }))).toBe('Camocim');
    expect(listingPlaceName(item({ location: 'Tatajuba' }))).toBe('Tatajuba');
  });
});
