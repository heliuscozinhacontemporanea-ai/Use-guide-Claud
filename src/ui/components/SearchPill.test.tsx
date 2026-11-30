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

  it('ao abrir a tela, avisa antes da primeira pintura, sem esperar o observador', () => {
    class SilentObserver {
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal('IntersectionObserver', SilentObserver);
    // Pílula logo abaixo do topo de 64 px; depois, já passada por baixo dele. Só o botão: a medida da
    // área segura do topo continua a do jsdom (zero).
    let pill = { top: 80, bottom: 128 };
    const measure = HTMLElement.prototype.getBoundingClientRect;
    const rect = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        return this instanceof HTMLButtonElement ? (pill as DOMRect) : measure.call(this);
      });
    const report = vi.fn();
    const view = (
      <SearchPillVisibilityContext.Provider value={report}>
        <SearchPill label="Abrir busca" phrases={['a']} onClick={vi.fn()} />
      </SearchPillVisibilityContext.Provider>
    );
    const first = render(view);
    expect(report).toHaveBeenLastCalledWith(true);
    first.unmount();

    pill = { top: 10, bottom: 58 };
    render(view);
    expect(report).toHaveBeenLastCalledWith(false);
    rect.mockRestore();
    vi.unstubAllGlobals();
  });
});
