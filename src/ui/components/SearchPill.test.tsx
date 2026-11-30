import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SearchPill } from './SearchPill';
import { SearchPillVisibilityContext } from './searchPillVisibility';

describe('SearchPill (D37 item 4)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('tem nome fixo, abre a busca e troca a frase com o tempo', () => {
    const onClick = vi.fn();
    render(
      <SearchPill
        label="Buscar"
        phrases={['Para onde você vai?', 'Buscar passeios']}
        onClick={onClick}
      />
    );
    const button = screen.getByRole('button', { name: 'Buscar' });
    expect(button.textContent).toContain('Para onde você vai?');
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(button.textContent).toContain('Buscar passeios');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('avisa se está à vista abaixo do topo, para o topo não repetir a lupa (DESIGN.md §8)', () => {
    let notify: (entries: Array<{ isIntersecting: boolean }>) => void = () => undefined;
    let margin = '';
    class FakeObserver {
      constructor(callback: typeof notify, options?: { rootMargin?: string }) {
        notify = callback;
        margin = options?.rootMargin ?? '';
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    const report = vi.fn();
    const { unmount } = render(
      <SearchPillVisibilityContext.Provider value={report}>
        <SearchPill label="Abrir busca" phrases={['a']} onClick={vi.fn()} />
      </SearchPillVisibilityContext.Provider>
    );
    expect(margin).toBe('-64px 0px 0px 0px');
    notify([{ isIntersecting: true }]);
    expect(report).toHaveBeenLastCalledWith(true);
    notify([{ isIntersecting: false }]);
    expect(report).toHaveBeenLastCalledWith(false);
    unmount();
    expect(report).toHaveBeenLastCalledWith(false);
    vi.unstubAllGlobals();
  });
});
