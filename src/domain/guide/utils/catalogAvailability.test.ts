import { describe, expect, it } from 'vitest';
import { catalogAvailability } from './catalogAvailability';

describe('catalogAvailability (DESIGN.md §8)', () => {
  it('com internet, os cartões ou o skeleton seguem o carregamento', () => {
    expect(catalogAvailability({ loading: true, error: null, online: true })).toBe('ready');
    expect(catalogAvailability({ loading: false, error: null, online: true })).toBe('ready');
  });

  it('sem internet e nada carregado, o aviso de sem internet; com dados, os cartões com a faixa', () => {
    expect(catalogAvailability({ loading: true, error: null, online: false })).toBe('offline');
    expect(catalogAvailability({ loading: false, error: null, online: false })).toBe('stale');
  });

  it('o erro vale com ou sem internet', () => {
    expect(catalogAvailability({ loading: false, error: 'explore.loadError', online: true })).toBe(
      'error'
    );
    expect(catalogAvailability({ loading: true, error: 'explore.loadError', online: false })).toBe(
      'error'
    );
  });
});
