import { render } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useScrollContainer } from './useScrollContainer';

let restore: () => void = () => undefined;

function Scroller({ pathname, pageKey }: { pathname: string; pageKey: string }) {
  const state = useScrollContainer(pathname, pageKey);
  useEffect(() => {
    restore = state.restoreScroll;
  });
  return <div ref={state.scrollContainerRef} data-testid="scroller" />;
}

/** O jsdom não faz layout: a área rola até 1000 px e `scrollTo` só grava a posição. */
function fakeLayout(el: HTMLElement) {
  Object.defineProperty(el, 'scrollHeight', { configurable: true, value: 1600 });
  Object.defineProperty(el, 'clientHeight', { configurable: true, value: 600 });
}

const originalScrollTo = HTMLElement.prototype.scrollTo;

describe('useScrollContainer', () => {
  beforeEach(() => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 0);
    HTMLElement.prototype.scrollTo = function (
      this: HTMLElement,
      options?: ScrollToOptions | number
    ) {
      this.scrollTop = typeof options === 'object' ? (options.top ?? 0) : 0;
    } as typeof HTMLElement.prototype.scrollTo;
  });
  afterEach(() => {
    vi.restoreAllMocks();
    HTMLElement.prototype.scrollTo = originalScrollTo;
  });

  it('na troca de página, não mexe na rolagem da que sai; a da nova volta quando ela monta (P23)', () => {
    const { getByTestId, rerender } = render(
      <Scroller pathname="/passeios" pageKey="experiences" />
    );
    const scroller = getByTestId('scroller');
    fakeLayout(scroller);
    scroller.scrollTop = 200;

    rerender(<Scroller pathname="/servicos" pageKey="services" />);
    expect(scroller.scrollTop).toBe(200);
    restore();
    expect(scroller.scrollTop).toBe(0);

    rerender(<Scroller pathname="/passeios" pageKey="experiences" />);
    expect(scroller.scrollTop).toBe(0);
    restore();
    expect(scroller.scrollTop).toBe(200);
  });

  it('na mesma página com outro endereço (a pílula da aba), a rolagem guardada volta na hora', () => {
    const { getByTestId, rerender } = render(
      <Scroller pathname="/experiencias" pageKey="experiences" />
    );
    const scroller = getByTestId('scroller');
    fakeLayout(scroller);
    scroller.scrollTop = 300;
    rerender(<Scroller pathname="/passeios" pageKey="experiences" />);
    expect(scroller.scrollTop).toBe(0);
    rerender(<Scroller pathname="/experiencias" pageKey="experiences" />);
    expect(scroller.scrollTop).toBe(300);
  });
});
