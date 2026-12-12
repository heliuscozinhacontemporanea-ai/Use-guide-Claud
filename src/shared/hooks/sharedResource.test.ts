import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createSharedResource, useSharedResource } from './sharedResource';

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason: unknown) => void = () => undefined;
  const promise = new Promise<T>((ok, fail) => {
    resolve = ok;
    reject = fail;
  });
  return { promise, resolve, reject };
}

describe('createSharedResource', () => {
  it('telas abertas juntas dividem uma leitura só', async () => {
    const load = vi.fn().mockResolvedValue(['a']);
    const resource = createSharedResource(load);
    const first = renderHook(() => useSharedResource(resource, 'lia'));
    const second = renderHook(() => useSharedResource(resource, 'lia'));
    await waitFor(() => expect(first.result.current.data).toEqual(['a']));
    expect(second.result.current.data).toEqual(['a']);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('a releitura depois de uma escrita mantém o dado anterior na tela até a resposta', async () => {
    const next = deferred<string[]>();
    const load = vi.fn().mockResolvedValueOnce(['a']).mockReturnValueOnce(next.promise);
    const resource = createSharedResource(load);
    const { result } = renderHook(() => useSharedResource(resource, 'lia'));
    await waitFor(() => expect(result.current.data).toEqual(['a']));

    let refreshing: Promise<void> = Promise.resolve();
    act(() => {
      refreshing = resource.refresh('lia');
    });
    expect(result.current).toMatchObject({ data: ['a'], loading: false });
    await act(async () => {
      next.resolve(['a', 'b']);
      await refreshing;
    });
    expect(result.current.data).toEqual(['a', 'b']);
  });

  it('outra pessoa na mesma aba não vê o dado de quem saiu', async () => {
    const load = vi.fn().mockResolvedValueOnce(['da Lia']).mockResolvedValueOnce(['do Rui']);
    const resource = createSharedResource(load);
    const { result, rerender } = renderHook(({ key }) => useSharedResource(resource, key), {
      initialProps: { key: 'lia' },
    });
    await waitFor(() => expect(result.current.data).toEqual(['da Lia']));
    rerender({ key: 'rui' });
    expect(result.current.data).toBeNull();
    await waitFor(() => expect(result.current.data).toEqual(['do Rui']));
  });

  it('sem a permissão (chave nula), não lê', () => {
    const load = vi.fn().mockResolvedValue([]);
    const resource = createSharedResource(load);
    const { result } = renderHook(() => useSharedResource(resource, null));
    expect(result.current).toMatchObject({ data: null, loading: false, error: null });
    expect(load).not.toHaveBeenCalled();
  });

  it('a falha aparece só sem dado na tela, e "Tentar novamente" lê de novo', async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error('x'), { code: 'NETWORK' }))
      .mockResolvedValueOnce(['a']);
    const resource = createSharedResource(load);
    const { result } = renderHook(() => useSharedResource(resource, 'lia'));
    await waitFor(() => expect(result.current.error).toBe('NETWORK'));
    expect(result.current.loading).toBe(false);
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.data).toEqual(['a']));
    expect(result.current.error).toBeNull();
  });

  it('abrir de novo uma tela com dado recente não lê outra vez', async () => {
    const load = vi.fn().mockResolvedValue(['a']);
    const resource = createSharedResource(load);
    const first = renderHook(() => useSharedResource(resource, 'lia'));
    await waitFor(() => expect(first.result.current.data).toEqual(['a']));
    first.unmount();
    renderHook(() => useSharedResource(resource, 'lia'));
    expect(load).toHaveBeenCalledTimes(1);
  });
});
