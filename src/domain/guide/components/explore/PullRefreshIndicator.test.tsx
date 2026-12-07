import { act, render, waitFor } from '@testing-library/react';
import { motionValue } from 'motion/react';
import { describe, expect, it } from 'vitest';
import { PullRefreshIndicator } from './PullRefreshIndicator';

const setup = () => {
  const pull = motionValue(0);
  const progress = motionValue(0);
  const { container } = render(<PullRefreshIndicator pull={pull} progress={progress} />);
  const root = container.firstElementChild as HTMLElement;
  const ring = (state: 'idle' | 'ready') =>
    container.querySelector(`[data-ring="${state}"]`) as HTMLElement;
  return { pull, progress, root, idle: ring('idle'), ready: ring('ready') };
};

describe('PullRefreshIndicator', () => {
  it('fica escondido do leitor de tela e invisível sem puxão', () => {
    const { root } = setup();
    expect(root).toHaveAttribute('aria-hidden', 'true');
    expect(root.style.opacity).toBe('0');
  });

  it('o anel é cinza até o limite e fica verde quando soltar recarrega', async () => {
    const { pull, progress, root, idle, ready } = setup();
    act(() => {
      pull.set(40);
      progress.set(0.5);
    });
    // O motion escreve o estilo no quadro seguinte.
    await waitFor(() => expect(Number(root.style.opacity)).toBeGreaterThan(0));
    expect(idle).toHaveClass('bg-line', 'border-line');
    expect(idle.style.opacity).toBe('1');
    expect(ready).toHaveClass('bg-accent-line', 'border-accent');
    expect(ready.style.opacity).toBe('0');
    act(() => {
      pull.set(80);
      progress.set(1);
    });
    await waitFor(() => {
      expect(ready.style.opacity).toBe('1');
      expect(idle.style.opacity).toBe('0');
    });
  });

  it('só usa tokens de cor com nome e não desfoca o fundo (DESIGN.md P1 e §5.1)', () => {
    const { root } = setup();
    // Opacidade solta (`bg-ink/10`) também fica de fora: a cor vem inteira do token.
    expect(root.innerHTML).not.toMatch(
      /white|indigo|rgba|shadow-\[|backdrop-blur|(bg|border)-[a-z-]+\/\d/
    );
  });
});
