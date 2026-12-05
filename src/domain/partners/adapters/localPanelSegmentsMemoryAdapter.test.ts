import { afterEach, describe, expect, it } from 'vitest';
import { LocalPanelSegmentsMemoryAdapter } from './localPanelSegmentsMemoryAdapter';

const memory = new LocalPanelSegmentsMemoryAdapter();

describe('cópia dos segmentos no aparelho (D40)', () => {
  afterEach(() => window.localStorage.clear());

  it('guarda e devolve só para a mesma conta', () => {
    memory.write('u1', ['tours', 'rentals']);
    expect(memory.read('u1')).toEqual(['tours', 'rentals']);
    expect(memory.read('outra')).toBeNull();
  });

  it('sem cópia, ilegível ou com valor estranho: nada ou só os segmentos conhecidos', () => {
    expect(memory.read('u1')).toBeNull();
    window.localStorage.setItem('useguide.panelSegments', '{lixo');
    expect(memory.read('u1')).toBeNull();
    window.localStorage.setItem(
      'useguide.panelSegments',
      JSON.stringify({ uid: 'u1', segments: ['restaurant', '<script>', 7] })
    );
    expect(memory.read('u1')).toEqual(['restaurant']);
  });

  it('ao sair da conta, apaga', () => {
    memory.write('u1', ['events']);
    memory.forget();
    expect(memory.read('u1')).toBeNull();
  });
});
