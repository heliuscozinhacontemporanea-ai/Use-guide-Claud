import { createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { MotionValue } from 'motion/react';
import { useRef } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FADE, PULL_REFRESH_THRESHOLD_PX, SPRING } from '../../../ui/motion/tokens';
import { usePullToRefresh } from './usePullToRefresh';

const motionSpy = vi.hoisted(() => ({ reduced: false, animate: vi.fn() }));

vi.mock('motion/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('motion/react')>();
  motionSpy.animate.mockImplementation(actual.animate as never);
  return { ...actual, animate: motionSpy.animate, useReducedMotion: () => motionSpy.reduced };
});

let pull: MotionValue<number>;
let progress: MotionValue<number>;

function Probe({ onRefresh }: { onRefresh: () => void }) {
  const content = useRef<HTMLDivElement>(null);
  ({ pull, progress } = usePullToRefresh(content, onRefresh));
  return (
    <div data-testid="scroller" style={{ overflowY: 'auto' }}>
      <div ref={content}>
        <p>conteúdo</p>
      </div>
    </div>
  );
}

const at = (event: Event, time: number) => {
  Object.defineProperty(event, 'timeStamp', { value: time });
  return event;
};
const pointer = (type: 'pointerDown' | 'pointerMove' | 'pointerUp', y: number, time: number) => {
  const target = type === 'pointerDown' ? screen.getByText('conteúdo') : window;
  fireEvent(
    target,
    at(
      createEvent[type](target, { pointerType: 'mouse', button: 0, clientX: 50, clientY: y }),
      time
    )
  );
};

/** Arrasta do y 50 até `50 + dy` em passos de 16 ms; `pauseMs` é a parada antes de soltar. */
function drag(dy: number, { release = true, pauseMs = 200 } = {}) {
  pointer('pointerDown', 50, 0);
  const steps = 10;
  for (let i = 1; i <= steps; i++) pointer('pointerMove', 50 + (dy * i) / steps, i * 16);
  if (release) pointer('pointerUp', 50 + dy, steps * 16 + pauseMs);
}

const lastTransition = () => motionSpy.animate.mock.calls.at(-1)?.[2];

describe('usePullToRefresh (DESIGN.md P20)', () => {
  beforeEach(() => {
    motionSpy.reduced = false;
    motionSpy.animate.mockClear();
  });

  it('o conteúdo desce 42% do que o dedo anda, até 120 px, e o anel segue o dedo', () => {
    render(<Probe onRefresh={vi.fn()} />);
    drag(100, { release: false });
    expect(pull.get()).toBeCloseTo(42);
    expect(progress.get()).toBeCloseTo(42 / PULL_REFRESH_THRESHOLD_PX);
    pointer('pointerMove', 50 + 400, 200);
    expect(pull.get()).toBe(120);
    expect(progress.get()).toBe(1);
  });

  it('soltar antes do limite volta ao lugar com a mola padrão, sem recarregar', async () => {
    const onRefresh = vi.fn();
    render(<Probe onRefresh={onRefresh} />);
    drag(100);
    expect(lastTransition()).toMatchObject({ ...SPRING, velocity: 0 });
    await waitFor(() => expect(pull.get()).toBe(0), { timeout: 2000 });
    expect(progress.get()).toBe(0);
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it('soltar em movimento herda a velocidade do dedo; parado antes de soltar, não', () => {
    render(<Probe onRefresh={vi.fn()} />);
    // 100 px em 160 ms: ~625 px/s no dedo, ~260 px/s no conteúdo.
    drag(100, { pauseMs: 1 });
    expect(lastTransition()?.velocity).toBeGreaterThan(200);
    drag(100, { pauseMs: 200 });
    expect(lastTransition()?.velocity).toBe(0);
  });

  it('soltar depois do limite recarrega a página', async () => {
    const onRefresh = vi.fn();
    render(<Probe onRefresh={onRefresh} />);
    drag(200);
    await waitFor(() => expect(onRefresh).toHaveBeenCalledOnce());
    await waitFor(() => expect(pull.get()).toBe(0), { timeout: 2000 });
  });

  it('tocar de novo segura o conteúdo onde está; soltar sem arrastar deixa voltar', async () => {
    render(<Probe onRefresh={vi.fn()} />);
    drag(150);
    await waitFor(() => expect(pull.get()).toBeLessThan(55));
    pointer('pointerDown', 50, 1000);
    const held = pull.get();
    expect(held).toBeGreaterThan(0);
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(pull.get()).toBe(held);
    pointer('pointerUp', 50, 1200);
    await waitFor(() => expect(pull.get()).toBe(0), { timeout: 2000 });
  });

  it('com a página rolada para baixo, arrastar para baixo rola a página e não puxa', () => {
    render(<Probe onRefresh={vi.fn()} />);
    Object.defineProperty(screen.getByTestId('scroller'), 'scrollTop', { value: 300 });
    drag(150, { release: false });
    expect(pull.get()).toBe(0);
  });

  it('com "reduzir movimento", volta em 150 ms, sem mola', async () => {
    motionSpy.reduced = true;
    render(<Probe onRefresh={vi.fn()} />);
    drag(100, { pauseMs: 1 });
    expect(lastTransition()).toEqual(FADE);
    await waitFor(() => expect(pull.get()).toBe(0), { timeout: 1000 });
  });
});
