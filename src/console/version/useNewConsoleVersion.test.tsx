import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNewConsoleVersion } from './useNewConsoleVersion';

const EVERY = 10 * 60 * 1000;
let visibility: DocumentVisibilityState = 'visible';

function setVisibility(next: DocumentVisibilityState) {
  visibility = next;
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('aviso de versão nova (D47)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    visibility = 'visible';
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const watch = (published: string | null, loaded: string | null = '/assets/console-old.js') => {
    const fetchPublished = vi.fn(async () => published);
    const hook = renderHook(() => useNewConsoleVersion({ loaded, fetchPublished }));
    return { fetchPublished, hook };
  };

  it('não confere ao abrir; confere a cada 10 minutos', async () => {
    const { fetchPublished, hook } = watch('/assets/console-new.js');
    expect(fetchPublished).not.toHaveBeenCalled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(EVERY - 1);
    });
    expect(fetchPublished).not.toHaveBeenCalled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(fetchPublished).toHaveBeenCalledTimes(1);
    expect(hook.result.current).toBe(true);
  });

  it('confere quando a aba volta a ficar visível; escondida, não confere', async () => {
    const { fetchPublished, hook } = watch('/assets/console-new.js');
    await act(async () => {
      setVisibility('hidden');
      await vi.advanceTimersByTimeAsync(EVERY);
    });
    expect(fetchPublished).not.toHaveBeenCalled();
    await act(async () => {
      setVisibility('visible');
    });
    expect(fetchPublished).toHaveBeenCalledTimes(1);
    expect(hook.result.current).toBe(true);
  });

  it('mesma versão: continua sem aviso e segue conferindo', async () => {
    const { fetchPublished, hook } = watch('/assets/console-old.js');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(EVERY * 2);
    });
    expect(fetchPublished).toHaveBeenCalledTimes(2);
    expect(hook.result.current).toBe(false);
  });

  it('achou: o aviso fica e para de conferir', async () => {
    const { fetchPublished, hook } = watch('/assets/console-new.js');
    await act(async () => {
      setVisibility('hidden');
      setVisibility('visible');
    });
    expect(hook.result.current).toBe(true);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(EVERY * 3);
      setVisibility('hidden');
      setVisibility('visible');
    });
    expect(fetchPublished).toHaveBeenCalledTimes(1);
    expect(hook.result.current).toBe(true);
  });

  it('sem saber a versão carregada (desenvolvimento local), nem confere', async () => {
    const { fetchPublished, hook } = watch('/assets/console-new.js', null);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(EVERY);
      setVisibility('visible');
    });
    expect(fetchPublished).not.toHaveBeenCalled();
    expect(hook.result.current).toBe(false);
  });

  it('sem saber a publicada (sem rede), não avisa', async () => {
    const { hook } = watch(null);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(EVERY);
    });
    expect(hook.result.current).toBe(false);
  });

  it('ao sair da tela, para de conferir', async () => {
    const { fetchPublished, hook } = watch('/assets/console-new.js');
    hook.unmount();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(EVERY);
      setVisibility('visible');
    });
    expect(fetchPublished).not.toHaveBeenCalled();
  });
});
