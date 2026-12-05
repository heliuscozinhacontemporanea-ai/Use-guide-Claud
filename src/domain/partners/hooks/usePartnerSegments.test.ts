import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../application/usecases/openPartnerPanelUseCase', () => ({
  openPartnerPanelUseCase: () => ({
    profile: new Promise(() => undefined),
    segments: new Promise(() => undefined),
  }),
}));

import { usePartnerSegments } from './usePartnerSegments';

const KEY = 'useguide.panelSegments';
const remember = (uid: string, segments: string[]) =>
  window.localStorage.setItem(KEY, JSON.stringify({ uid, segments }));
const stored = () => JSON.parse(window.localStorage.getItem(KEY) ?? 'null');

describe('usePartnerSegments com a abertura (D40)', () => {
  afterEach(() => window.localStorage.clear());

  it('enquanto anúncios e eventos carregam, usa a cópia do aparelho (as abas não pulam)', () => {
    remember('u1', ['restaurant']);
    const { result } = renderHook(() => usePartnerSegments([], [], { uid: 'u1', ready: false }));
    expect(result.current.known).toBe(true);
    expect(result.current.tabs).toEqual(['home', 'catalog', 'more']);
  });

  it('sem cópia nem resposta, segmentos desconhecidos (abas em skeleton)', () => {
    const { result } = renderHook(() => usePartnerSegments([], [], { uid: 'u1', ready: false }));
    expect(result.current.known).toBe(false);
  });

  it('com a lista pronta, valem os segmentos dela, que viram a nova cópia', () => {
    remember('u1', ['restaurant']);
    const { result } = renderHook(() =>
      usePartnerSegments([{ category: 'tour' }], [{}], { uid: 'u1', ready: true })
    );
    expect(result.current.segments).toEqual(['tours', 'events']);
    expect(stored()).toEqual({ uid: 'u1', segments: ['tours', 'events'] });
  });

  it('lista vazia (conta ainda desconhecida ou leitura que falhou) não apaga a cópia', () => {
    remember('u1', ['restaurant']);
    renderHook(() => usePartnerSegments([], [], { uid: 'u1', ready: true }));
    expect(stored()).toEqual({ uid: 'u1', segments: ['restaurant'] });
  });
});
