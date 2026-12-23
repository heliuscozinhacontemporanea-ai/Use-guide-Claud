import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  type PaymentOutcome,
  type PurchasePaymentStatus,
  usePaymentOutcome,
} from './usePaymentOutcome';

const NOW = new Date('2026-12-22T12:00:00.000Z');

function status(outcome: PaymentOutcome, minutesLeft = 10): PurchasePaymentStatus {
  const serverNow = new Date();
  return {
    id: 'ord_1',
    code: 'UG-7K4M-9XWR',
    outcome,
    itemId: 'ev_1',
    title: 'Luau',
    totalMinor: 1000,
    expiresAt: new Date(serverNow.getTime() + minutesLeft * 60_000).toISOString(),
    serverNow: serverNow.toISOString(),
    timeZone: 'America/Fortaleza',
    city: 'Preá',
  };
}

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe('usePaymentOutcome (D52)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => vi.useRealTimers());

  it('consulta a cada 3 s, avisa a demora depois de 2 min e passa a consultar a cada 10 s', async () => {
    const load = vi.fn(async () => status('confirming'));
    const { result } = renderHook(() => usePaymentOutcome(load, { paying: false }));
    await wait(0);
    expect(load).toHaveBeenCalledTimes(1);
    await wait(3_000);
    expect(load).toHaveBeenCalledTimes(2);
    await wait(2 * 60_000);
    expect(result.current.slow).toBe(true);
    load.mockClear();
    await wait(30_000);
    expect(load).toHaveBeenCalledTimes(3);
  });

  it.each(['confirmed', 'expired', 'late_refund', 'closed'] as const)(
    'para de consultar quando termina: %s',
    async (outcome) => {
      const load = vi.fn(async () => status(outcome));
      const { result } = renderHook(() => usePaymentOutcome(load, { paying: false }));
      await wait(60_000);
      expect(load).toHaveBeenCalledTimes(1);
      expect(result.current.status?.outcome).toBe(outcome);
    }
  );

  it('recusado: só volta a perguntar quando o prazo acaba', async () => {
    const load = vi
      .fn<() => Promise<PurchasePaymentStatus>>()
      .mockImplementationOnce(async () => status('declined', 5))
      .mockImplementation(async () => status('expired', 0));
    const { result } = renderHook(() => usePaymentOutcome(load, { paying: false }));
    await wait(4 * 60_000);
    expect(load).toHaveBeenCalledTimes(1);
    expect(result.current.status?.outcome).toBe('declined');
    await wait(62_000);
    expect(result.current.status?.outcome).toBe('expired');
  });

  it('não consulta com a tela escondida; volta a consultar quando ela aparece', async () => {
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    const load = vi.fn(async () => status('confirming'));
    renderHook(() => usePaymentOutcome(load, { paying: false }));
    await wait(30_000);
    expect(load).not.toHaveBeenCalled();
    visibility.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    await wait(0);
    expect(load).toHaveBeenCalledTimes(1);
    visibility.mockRestore();
  });

  it('falha de rede só aparece depois de 3 tentativas seguidas e sem resposta anterior', async () => {
    const load = vi.fn(async (): Promise<PurchasePaymentStatus> => {
      throw new Error('offline');
    });
    const { result } = renderHook(() => usePaymentOutcome(load, { paying: false }));
    await wait(3_000);
    expect(result.current.failed).toBe(false);
    await wait(3_000);
    expect(result.current.failed).toBe(true);
    load.mockImplementation(async () => status('confirmed'));
    act(() => result.current.refresh());
    await wait(0);
    expect(result.current).toMatchObject({ failed: false, status: { outcome: 'confirmed' } });
  });

  it('o prazo usa o relógio do servidor, não o do aparelho', async () => {
    const load = vi.fn(async () => ({
      ...status('confirming'),
      serverNow: '2026-12-22T15:00:00.000Z',
      expiresAt: '2026-12-22T15:10:00.000Z',
    }));
    const { result } = renderHook(() => usePaymentOutcome(load, { paying: true }));
    await wait(0);
    expect(result.current.deadlineAt).toBe(NOW.getTime() + 10 * 60_000);
  });
});
