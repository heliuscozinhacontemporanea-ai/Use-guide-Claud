import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { InMemoryStaffConsoleApi } from '../adapters/inMemoryStaffConsoleApi';

const fakes = vi.hoisted(() => ({ api: null as unknown as InMemoryStaffConsoleApi }));
vi.mock('../factory', () => ({ getStaffConsoleApi: () => fakes.api }));

const { InMemoryStaffConsoleApi: Api } = await import('../adapters/inMemoryStaffConsoleApi');

/** O gancho guarda os papéis até a página recarregar: cada teste começa com o módulo novo. */
async function freshHook() {
  vi.resetModules();
  return (await import('./useStaffRoles')).useStaffRoles;
}

describe('useStaffRoles', () => {
  beforeEach(() => {
    fakes.api = new Api();
  });

  it('carrega os papéis uma vez, mesmo com duas telas pedindo ao mesmo tempo', async () => {
    const useStaffRoles = await freshHook();
    const list = vi.spyOn(fakes.api, 'listRoles');
    const first = renderHook(() => useStaffRoles());
    const second = renderHook(() => useStaffRoles());
    expect(first.result.current.loading).toBe(true);
    await waitFor(() => expect(first.result.current.data?.[0]?.id).toBe('support1'));
    await waitFor(() => expect(second.result.current.data).not.toBeNull());
    expect(list).toHaveBeenCalledTimes(1);

    const later = renderHook(() => useStaffRoles());
    expect(later.result.current.data?.[0]?.id).toBe('support1');
    expect(list).toHaveBeenCalledTimes(1);
  });

  it('erro mostra o código, e tentar de novo pede outra vez', async () => {
    const useStaffRoles = await freshHook();
    fakes.api.failNext('listRoles', 'NETWORK');
    const { result } = renderHook(() => useStaffRoles());
    await waitFor(() => expect(result.current.error).toBe('NETWORK'));
    expect(result.current.loading).toBe(false);
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.data).not.toBeNull());
    expect(result.current.error).toBeNull();
  });
});
