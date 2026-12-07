import { act, render, waitFor } from '@testing-library/react';
import { motionValue } from 'motion/react';
import { describe, expect, it } from 'vitest';
import { PullRefreshIndicator } from './PullRefreshIndicator';

const setup = () => {
  const pull = motionValue(0);
  const progress = motionValue(0);
  const { container } = render(<PullRefreshIndicator pull={pull} progress={progress} />);
  const root = container.firstElementChild as HTMLElement;
  const arc = container.querySelectorAll('circle')[1] as SVGCircleElement;
  return { pull, progress, root, arc };
};

describe('PullRefreshIndicator', () => {
  it('fica escondido do leitor de tela e invisível sem puxão', () => {
    const { root } = setup();
    expect(root).toHaveAttribute('aria-hidden', 'true');
    expect(root.style.opacity).toBe('0');
  });

  it('o anel é cinza até o limite e fica na cor de destaque quando completa', async () => {
    const { pull, progress, root, arc } = setup();
    act(() => {
      pull.set(40);
      progress.set(0.5);
    });
    // O motion escreve o estilo no quadro seguinte.
    await waitFor(() => expect(Number(root.style.opacity)).toBeGreaterThan(0));
    expect(arc).toHaveClass('stroke-ink-subtle');
    act(() => {
      pull.set(80);
      progress.set(1);
    });
    expect(arc).toHaveClass('stroke-accent');
  });

  it('só usa cores do tema (DESIGN.md P1)', () => {
    const { root } = setup();
    expect(root.innerHTML).not.toMatch(/white|indigo|rgba|shadow-\[/);
  });
});
