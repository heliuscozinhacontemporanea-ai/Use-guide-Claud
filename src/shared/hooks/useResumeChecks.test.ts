import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useResumeChecks } from './useResumeChecks';

describe('useResumeChecks', () => {
  it('confere cada compra uma vez; sem resposta, vale como aberta', async () => {
    const check = vi.fn(async ({ id }: { id: string }) => {
      if (id === 'b') throw new Error('sem internet');
      return { state: 'soldOut' as const };
    });
    const { result, rerender } = renderHook(({ list }) => useResumeChecks(list, check), {
      initialProps: { list: [{ id: 'a' }] },
    });
    expect(result.current).toEqual({});
    await waitFor(() => expect(result.current).toEqual({ a: { state: 'soldOut' } }));
    await act(async () => rerender({ list: [{ id: 'a' }, { id: 'b' }] }));
    await waitFor(() => expect(result.current.b).toEqual({ state: 'open', choice: null }));
    expect(check).toHaveBeenCalledTimes(2);
  });
});
