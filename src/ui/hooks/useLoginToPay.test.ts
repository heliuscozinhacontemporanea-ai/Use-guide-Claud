import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useUIStore } from '../../shared/stores/useUIStore';
import { keepChoice } from '../../shared/utils/keptChoice';
import { finishPurchase, useLoginToPay } from './useLoginToPay';

const CHOICE = { kind: 'booking' as const, title: 'Passeio', details: '' };

describe('useLoginToPay', () => {
  const resume = vi.fn();
  const mount = () =>
    renderHook(
      ({ isAuthenticated }) =>
        useLoginToPay<{ people: number }>({ scope: 'oferta-1', isAuthenticated, resume }),
      { initialProps: { isAuthenticated: false } }
    );
  const ask = (hook: ReturnType<typeof mount>) =>
    act(() =>
      hook.result.current.ask('pay', { people: 3 }, () =>
        useUIStore.getState().openLoginForChoice(CHOICE)
      )
    );
  const close = () => act(() => useUIStore.getState().closeLoginModal());

  beforeEach(() => {
    vi.useFakeTimers();
    resume.mockReset();
    sessionStorage.clear();
    useUIStore.getState().closeLoginModal();
    useUIStore.getState().setUsernameWaits(false);
  });
  afterEach(() => vi.useRealTimers());

  it('entrou: segue sozinho depois de a folha fechar, uma vez', () => {
    const hook = mount();
    ask(hook);
    hook.rerender({ isAuthenticated: true });
    act(() => vi.advanceTimersByTime(2_000));
    expect(resume).not.toHaveBeenCalled();
    close();
    act(() => vi.advanceTimersByTime(2_000));
    expect(resume.mock.calls).toEqual([['pay']]);
    expect(sessionStorage).toHaveLength(0);
  });

  it('conta nova: espera a confirmação do e-mail antes de seguir', () => {
    const hook = mount();
    ask(hook);
    hook.rerender({ isAuthenticated: true });
    close();
    act(() => useUIStore.getState().setAccountStepOpen(true));
    act(() => vi.advanceTimersByTime(5_000));
    expect(resume).not.toHaveBeenCalled();
    act(() => useUIStore.getState().setAccountStepOpen(false));
    act(() => vi.advanceTimersByTime(2_000));
    expect(resume).toHaveBeenCalledTimes(1);
  });

  it('o @ espera a compra terminar, e desistir dela não o pede na hora (D57)', () => {
    const waits = () => useUIStore.getState().usernameWaits;
    const hook = mount();
    expect(waits()).toBe(false);
    ask(hook);
    expect(waits()).toBe(true);
    hook.unmount();
    act(() => vi.advanceTimersByTime(5_000));
    expect(waits()).toBe(true);
    act(() => finishPurchase());
    expect(waits()).toBe(true);
    act(() => vi.advanceTimersByTime(2_000));
    expect(waits()).toBe(false);
  });

  it('escolha guardada de antes de recarregar: o @ também espera (D57)', () => {
    keepChoice('oferta-1', { people: 3 });
    mount();
    expect(useUIStore.getState().usernameWaits).toBe(true);
  });

  it('desistiu de entrar: não segue, nem quando entrar depois pelo menu', () => {
    const hook = mount();
    ask(hook);
    close();
    act(() => vi.advanceTimersByTime(2_000));
    hook.rerender({ isAuthenticated: true });
    act(() => vi.advanceTimersByTime(2_000));
    expect(resume).not.toHaveBeenCalled();
  });

  it('escolha guardada: com a pessoa dentro, volta uma vez e sai do aparelho (D56)', () => {
    keepChoice('oferta-1', { people: 3 });
    const hook = mount();
    act(() => vi.advanceTimersByTime(2_000));
    expect(resume).not.toHaveBeenCalled();
    hook.rerender({ isAuthenticated: true });
    act(() => vi.advanceTimersByTime(2_000));
    ask(hook);
    close();
    act(() => vi.advanceTimersByTime(2_000));
    expect(resume.mock.calls).toEqual([['restore'], ['pay']]);
  });

  it('app recarregado no meio: a escolha volta, por 30 minutos', () => {
    const first = mount();
    ask(first);
    first.unmount();
    expect(mount().result.current.kept).toEqual({ people: 3 });
    vi.setSystemTime(Date.now() + 31 * 60_000);
    expect(mount().result.current.kept).toBeNull();
  });
});
