import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiRequestError } from '../infrastructure/firebase/apiResponse';
import { type PurchaseQuote, usePromoCode } from './usePromoCode';

const answer = (discountMinor: number, promo: PurchaseQuote['promo']): PurchaseQuote => ({
  subtotalMinor: 16000,
  discountMinor,
  serviceFeeMinor: 600,
  totalMinor: 16600 - discountMinor,
  promo,
});
const DUNA = { code: 'DUNA10', percentage: 10 };

function setup(quote: (code: string) => Promise<PurchaseQuote>) {
  return renderHook(({ choice }) => usePromoCode({ choice, quote }), {
    initialProps: { choice: '2 ingressos' },
  });
}

describe('usePromoCode (D56)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('confere na hora e guarda o preço que o servidor calculou', async () => {
    const quote = vi.fn(async () => answer(1600, DUNA));
    const { result } = setup(quote);
    act(() => result.current.setText('duna-10 '));
    expect(result.current.text).toBe('DUNA10');
    await act(async () => expect(await result.current.apply()).toBe(true));
    expect(quote).toHaveBeenCalledExactlyOnceWith('DUNA10');
    expect(result.current.applied).toEqual(DUNA);
    expect(result.current.quote?.totalMinor).toBe(15000);
    act(() => result.current.remove());
    expect(result.current).toMatchObject({ text: '', applied: null, quote: null });
  });

  it('recusado: guarda o motivo, e digitar de novo limpa', async () => {
    const { result } = setup(vi.fn().mockRejectedValue(new ApiRequestError('PROMO_EXPIRED')));
    act(() => result.current.setText('VERAO'));
    await act(async () => expect(await result.current.apply()).toBe(false));
    expect(result.current.error).toBe('PROMO_EXPIRED');
    act(() => result.current.setText('VERAO2'));
    expect(result.current.error).toBeNull();
  });

  it('código curto demais nem chega ao servidor', async () => {
    const quote = vi.fn();
    const { result } = setup(quote);
    act(() => result.current.setText('AB'));
    await act(async () => expect(await result.current.apply()).toBe(false));
    expect(result.current.error).toBe('PROMO_INVALID');
    expect(quote).not.toHaveBeenCalled();
  });

  it('vale, mas não desconta nada desta escolha', async () => {
    const { result } = setup(vi.fn(async () => answer(0, null)));
    act(() => result.current.setText('CAMAROTE'));
    await act(async () => expect(await result.current.apply()).toBe(false));
    expect(result.current.error).toBe('PROMO_NOT_FOR_CHOICE');
  });

  it('mudou a escolha com o cupom aplicado: pede o preço de novo, uma vez', async () => {
    const quote = vi.fn(async () => answer(1600, DUNA));
    const { result, rerender } = setup(quote);
    act(() => result.current.setText('DUNA10'));
    await act(async () => void (await result.current.apply()));
    rerender({ choice: '3 ingressos' });
    rerender({ choice: '4 ingressos' });
    await act(() => vi.advanceTimersByTimeAsync(400));
    expect(quote).toHaveBeenCalledTimes(2);
  });

  it('seguir com o cupom só digitado confere antes; sem cupom, segue direto', async () => {
    const quote = vi.fn(async () => answer(1600, DUNA));
    const { result } = setup(quote);
    await act(async () => expect(await result.current.settle()).toBe(true));
    expect(quote).not.toHaveBeenCalled();
    act(() => result.current.setText('DUNA10'));
    await act(async () => expect(await result.current.settle()).toBe(true));
    expect(quote).toHaveBeenCalledTimes(1);
    await act(async () => expect(await result.current.settle()).toBe(true));
    expect(quote).toHaveBeenCalledTimes(1);
  });

  it('esgotou ao reservar: o preço cheio volta e o motivo aparece', async () => {
    const { result } = setup(vi.fn(async () => answer(1600, DUNA)));
    act(() => result.current.setText('DUNA10'));
    await act(async () => void (await result.current.apply()));
    act(() => result.current.refuse('PROMO_EXHAUSTED'));
    expect(result.current).toMatchObject({ quote: null, applied: null, error: 'PROMO_EXHAUSTED' });
  });
});
