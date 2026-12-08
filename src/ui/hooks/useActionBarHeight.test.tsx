import { render } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ACTION_BAR_HEIGHT_VAR, useActionBarHeight } from './useActionBarHeight';

function Bar({ height, inset = 0 }: { height: number; inset?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useActionBarHeight(ref, inset);
  return <div ref={ref} data-height={height} />;
}

const published = () => document.documentElement.style.getPropertyValue(ACTION_BAR_HEIGHT_VAR);

describe('useActionBarHeight', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const measureByData = () =>
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement
    ) {
      return { height: Number(this.dataset.height ?? 0) } as DOMRect;
    });

  it('publica a altura da barra mais o teclado e limpa ao sair', () => {
    measureByData();
    const { unmount } = render(<Bar height={80} inset={300} />);
    expect(published()).toBe('380px');
    unmount();
    expect(published()).toBe('');
  });

  it('na pilha de telas vale a maior barra montada; a de baixo continua valendo', () => {
    measureByData();
    const lower = render(<Bar height={80} />);
    const upper = render(<Bar height={136} />);
    expect(published()).toBe('136px');
    upper.unmount();
    expect(published()).toBe('80px');
    lower.unmount();
    expect(published()).toBe('');
  });
});
