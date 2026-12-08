import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { type Page, usePagedData } from './usePagedData';

const deferred = <T>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((ok) => {
    resolve = ok;
  });
  return { promise, resolve };
};

const page = (items: number[], nextCursor: string | null = null): Page<number> => ({
  items,
  nextCursor,
});

describe('usePagedData', () => {
  it('lê a primeira página e as seguintes pelo cursor', async () => {
    const load = vi
      .fn<(cursor?: string) => Promise<Page<number>>>()
      .mockResolvedValueOnce(page([1, 2], 'c2'))
      .mockResolvedValueOnce(page([3]));
    const { result } = renderHook(() => usePagedData('k', load));
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.items).toEqual([1, 2]));
    expect(result.current.hasMore).toBe(true);
    act(() => result.current.loadMore());
    expect(result.current.loadingMore).toBe(true);
    await waitFor(() => expect(result.current.items).toEqual([1, 2, 3]));
    expect(load).toHaveBeenLastCalledWith('c2');
    expect(result.current.hasMore).toBe(false);
    act(() => result.current.loadMore());
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('falha em "Ver mais" mantém a lista', async () => {
    const load = vi
      .fn<(cursor?: string) => Promise<Page<number>>>()
      .mockResolvedValueOnce(page([1], 'c2'))
      .mockRejectedValueOnce({ code: 'NETWORK' });
    const { result } = renderHook(() => usePagedData('k', load));
    await waitFor(() => expect(result.current.items).toEqual([1]));
    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.moreError).toBe('NETWORK'));
    expect(result.current.items).toEqual([1]);
    expect(result.current.error).toBeNull();
  });

  it('falha da primeira página vira o código estável', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('x'));
    const { result } = renderHook(() => usePagedData('k', load));
    await waitFor(() => expect(result.current.error).toBe('INTERNAL_ERROR'));
    expect(result.current.loading).toBe(false);
  });

  it('reler mantém a lista na tela e descarta um "Ver mais" antigo', async () => {
    const more = deferred<Page<number>>();
    const load = vi
      .fn<(cursor?: string) => Promise<Page<number>>>()
      .mockResolvedValueOnce(page([1], 'c2'))
      .mockReturnValueOnce(more.promise)
      .mockResolvedValueOnce(page([9]));
    const { result } = renderHook(() => usePagedData('k', load));
    await waitFor(() => expect(result.current.items).toEqual([1]));
    act(() => result.current.loadMore());
    act(() => result.current.reload());
    expect(result.current.items).toEqual([1]);
    expect(result.current.loading).toBe(false);
    await waitFor(() => expect(result.current.items).toEqual([9]));
    await act(async () => more.resolve(page([2])));
    expect(result.current.items).toEqual([9]);
  });

  it('trocar a chave limpa a lista', async () => {
    const load = vi.fn(async (cursor?: string) => page(cursor ? [] : [1]));
    const { result, rerender } = renderHook(({ key }) => usePagedData(key, load), {
      initialProps: { key: 'ativas' },
    });
    await waitFor(() => expect(result.current.items).toEqual([1]));
    rerender({ key: 'desligadas' });
    expect(result.current.items).toBeNull();
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.items).toEqual([1]));
  });
});
