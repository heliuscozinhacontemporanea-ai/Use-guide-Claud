import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useAsyncData } from './useAsyncData';

const deferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((ok, fail) => {
    resolve = ok;
    reject = fail;
  });
  return { promise, resolve, reject };
};

describe('useAsyncData', () => {
  it('carrega, mostra o dado e relê em silêncio', async () => {
    const load = vi.fn().mockResolvedValueOnce('a').mockResolvedValueOnce('b');
    const { result } = renderHook(() => useAsyncData('k', load));
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.data).toBe('a'));
    act(() => result.current.reload());
    expect(result.current.loading).toBe(false);
    expect(result.current.data).toBe('a');
    await waitFor(() => expect(result.current.data).toBe('b'));
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('erro vira o código estável, e reler tenta de novo', async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce({ code: 'NETWORK' })
      .mockRejectedValueOnce(new Error('detalhe do SDK'))
      .mockResolvedValueOnce(1);
    const { result } = renderHook(() => useAsyncData('k', load));
    await waitFor(() => expect(result.current.error).toBe('NETWORK'));
    expect(result.current.loading).toBe(false);
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.error).toBe('INTERNAL_ERROR'));
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.data).toBe(1));
    expect(result.current.error).toBeNull();
  });

  it('trocar a chave limpa o dado e descarta a resposta da chave antiga', async () => {
    const slow = deferred<string>();
    const fast = deferred<string>();
    const loads: Record<string, Promise<string>> = { a: slow.promise, b: fast.promise };
    const { result, rerender } = renderHook(({ key }) => useAsyncData(key, () => loads[key]!), {
      initialProps: { key: 'a' },
    });
    rerender({ key: 'b' });
    expect(result.current.loading).toBe(true);
    await act(async () => fast.resolve('do b'));
    expect(result.current.data).toBe('do b');
    await act(async () => slow.resolve('do a'));
    expect(result.current.data).toBe('do b');
  });

  it('chave null não lê', () => {
    const load = vi.fn();
    const { result } = renderHook(() => useAsyncData(null, load));
    expect(load).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
  });

  it('setData troca o dado depois de uma escrita', async () => {
    const { result } = renderHook(() => useAsyncData('k', async () => 'lido'));
    await waitFor(() => expect(result.current.data).toBe('lido'));
    act(() => result.current.setData('escrito'));
    expect(result.current.data).toBe('escrito');
  });
});
