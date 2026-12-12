import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useKeyboardInset } from './useKeyboardInset';

class FakeViewport extends EventTarget {
  height = 800;
  offsetTop = 0;
}

const original = Object.getOwnPropertyDescriptor(window, 'visualViewport');

function installViewport(): FakeViewport {
  const viewport = new FakeViewport();
  Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
  return viewport;
}

describe('useKeyboardInset (P21)', () => {
  afterEach(() => {
    if (original) Object.defineProperty(window, 'visualViewport', original);
    else Reflect.deleteProperty(window, 'visualViewport');
  });

  it('sem teclado, 0; com o teclado cobrindo o pé da tela, a altura coberta', () => {
    const viewport = installViewport();
    const { result } = renderHook(() => useKeyboardInset());
    expect(result.current).toBe(0);
    act(() => {
      viewport.height = 460;
      viewport.dispatchEvent(new Event('resize'));
    });
    expect(result.current).toBe(340);
    act(() => {
      viewport.offsetTop = 40;
      viewport.dispatchEvent(new Event('scroll'));
    });
    expect(result.current).toBe(300);
  });

  it('nunca negativo, e para de ouvir ao desmontar', () => {
    const viewport = installViewport();
    const { result, unmount } = renderHook(() => useKeyboardInset());
    act(() => {
      viewport.height = 900;
      viewport.dispatchEvent(new Event('resize'));
    });
    expect(result.current).toBe(0);
    unmount();
    viewport.height = 300;
    viewport.dispatchEvent(new Event('resize'));
    expect(result.current).toBe(0);
  });

  it('navegador sem visualViewport: 0', () => {
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: null });
    const { result } = renderHook(() => useKeyboardInset());
    expect(result.current).toBe(0);
  });
});
