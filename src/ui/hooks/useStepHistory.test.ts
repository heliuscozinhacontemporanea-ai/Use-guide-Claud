import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useStepHistory } from './useStepHistory';

type Step = 'select' | 'details' | 'checkout';
const pagesInHistory = () => (window.history.state as { ugPages?: string[] } | null)?.ugPages ?? [];

describe('useStepHistory (P19)', () => {
  afterEach(() => window.history.replaceState(null, ''));

  it('o voltar do aparelho e o `<` voltam um passo por vez', async () => {
    const { result } = renderHook(() => useStepHistory<Step>('reserva', 'select'));
    act(() => result.current.go('details'));
    act(() => result.current.go('checkout'));
    act(() => window.history.back());
    await waitFor(() => expect(result.current.step).toBe('details'));
    act(() => result.current.back());
    await waitFor(() => expect(result.current.step).toBe('select'));
    expect(pagesInHistory()).toEqual([]);
  });

  it('no fim da compra, os passos saem do histórico de uma vez', async () => {
    const { result } = renderHook(() => useStepHistory<Step>('reserva', 'select'));
    act(() => result.current.go('details'));
    act(() => result.current.go('checkout'));
    act(() => void result.current.leave());
    expect(result.current.step).toBe('select');
    await waitFor(() => expect(pagesInHistory()).toEqual([]));
  });

  it('recarregado no meio, recomeça e tira as entradas dos passos antigos', async () => {
    window.history.pushState({ ugPages: ['reserva#1'] }, '');
    const { result } = renderHook(() => useStepHistory<Step>('reserva', 'select'));
    expect(result.current.step).toBe('select');
    await waitFor(() => expect(pagesInHistory()).toEqual([]));
  });
});
