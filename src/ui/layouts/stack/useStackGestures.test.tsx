import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { type StackGestureHandlers, useStackGestures } from './useStackGestures';

function Sheet({ handlers }: { handlers: StackGestureHandlers }) {
  const ref = useRef<HTMLDivElement>(null);
  useStackGestures(
    ref,
    { enabled: true, sheet: true, canGoBack: true, getScroller: () => null },
    handlers
  );
  return (
    <div ref={ref}>
      <p>título</p>
      <div data-gesture-ignore="">mapa</div>
    </div>
  );
}

const handlers = (): StackGestureHandlers => ({
  onSheetDrag: vi.fn(),
  onSheetRelease: vi.fn(),
  onPageDragStart: vi.fn(),
  onPageDrag: vi.fn(),
  onPageRelease: vi.fn(),
});

function drag(target: Element, dx: number, dy: number) {
  fireEvent.pointerDown(target, { pointerType: 'mouse', button: 0, clientX: 50, clientY: 50 });
  fireEvent.pointerMove(window, { pointerType: 'mouse', clientX: 50 + dx, clientY: 50 + dy });
  fireEvent.pointerUp(window, { pointerType: 'mouse', clientX: 50 + dx, clientY: 50 + dy });
}

describe('useStackGestures', () => {
  it('arrastar para baixo fora da área ignorada mexe na folha', () => {
    const h = handlers();
    render(<Sheet handlers={h} />);
    drag(screen.getByText('título'), 0, 200);
    expect(h.onSheetDrag).toHaveBeenCalled();
    expect(h.onSheetRelease).toHaveBeenCalled();
  });

  it('dentro de mapa (data-gesture-ignore) nem fecha a folha nem volta a tela', () => {
    const h = handlers();
    render(<Sheet handlers={h} />);
    drag(screen.getByText('mapa'), 0, 200);
    drag(screen.getByText('mapa'), 200, 0);
    expect(h.onSheetDrag).not.toHaveBeenCalled();
    expect(h.onPageDragStart).not.toHaveBeenCalled();
  });

  it('arrastar, parar e soltar não conta como arraste rápido; soltar em movimento conta', () => {
    const at = (event: Event, time: number) => {
      Object.defineProperty(event, 'timeStamp', { value: time });
      return event;
    };
    const swipe = (pauseMs: number) => {
      const h = handlers();
      const { unmount } = render(<Sheet handlers={h} />);
      const start = screen.getByText('título');
      const pointer = { pointerType: 'mouse', button: 0, clientY: 50 };
      fireEvent(start, at(createEvent.pointerDown(start, { ...pointer, clientX: 50 }), 1000));
      fireEvent(window, at(createEvent.pointerMove(window, { ...pointer, clientX: 80 }), 1030));
      fireEvent(window, at(createEvent.pointerMove(window, { ...pointer, clientX: 110 }), 1060));
      fireEvent(
        window,
        at(createEvent.pointerUp(window, { ...pointer, clientX: 110 }), 1060 + pauseMs)
      );
      unmount();
      return vi.mocked(h.onPageRelease);
    };
    expect(swipe(400)).toHaveBeenCalledWith(60, 0);
    const [dx, vx] = (swipe(10).mock.calls[0] ?? []) as number[];
    expect(dx).toBe(60);
    expect(vx).toBeGreaterThan(500);
  });
});
