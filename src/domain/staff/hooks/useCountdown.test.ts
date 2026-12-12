import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCountdown } from './useCountdown';

describe('useCountdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-08T12:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('sem prazo, 0', () => {
    const { result } = renderHook(() => useCountdown(null));
    expect(result.current).toBe(0);
  });

  it('conta de 1 em 1 segundo até 0 e para', () => {
    const until = Date.now() + 3_000;
    const { result } = renderHook(() => useCountdown(until));
    expect(result.current).toBe(3);
    act(() => vi.advanceTimersByTime(1_000));
    expect(result.current).toBe(2);
    act(() => vi.advanceTimersByTime(5_000));
    expect(result.current).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('conta pelo relógio: a aba parada em segundo plano não atrasa a contagem', () => {
    const until = Date.now() + 60_000;
    const { result } = renderHook(() => useCountdown(until));
    // O navegador segura os ticks da aba escondida; o relógio anda assim mesmo.
    vi.setSystemTime(Date.now() + 45_000);
    act(() => vi.advanceTimersByTime(1_000));
    expect(result.current).toBe(14);
  });

  it('prazo novo recomeça a contagem', () => {
    const { result, rerender } = renderHook(({ until }) => useCountdown(until), {
      initialProps: { until: (Date.now() + 2_000) as number | null },
    });
    act(() => vi.advanceTimersByTime(2_000));
    expect(result.current).toBe(0);
    rerender({ until: Date.now() + 60_000 });
    expect(result.current).toBe(60);
  });
});
