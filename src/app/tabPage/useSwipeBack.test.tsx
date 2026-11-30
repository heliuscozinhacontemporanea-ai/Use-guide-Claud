import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useEffect, useRef } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { useSwipeBack } from './useSwipeBack';

function Probe({ onLeave, onOffset }: { onLeave: () => void; onOffset: (offset: number) => void }) {
  const scroller = useRef<HTMLDivElement>(null);
  const swipe = useSwipeBack({ scrollerRef: scroller, enabled: true, onLeave });
  useEffect(() => swipe.offset.on('change', onOffset), [swipe.offset, onOffset]);
  return (
    <div ref={scroller}>
      <button type="button" onClick={swipe.back}>
        voltar
      </button>
      <output>{swipe.phase}</output>
    </div>
  );
}

describe('useSwipeBack (P18)', () => {
  it('troca o endereço no quadro em que a página sai da tela, sem esperar a mola parar', async () => {
    let outAt = 0;
    let lastOffset = 0;
    const onOffset = (offset: number) => {
      lastOffset = offset;
      // Menos de 1 px da página à vista.
      if (offset >= 0.998 && outAt === 0) outAt = performance.now();
    };
    let leftAt = 0;
    const onLeave = vi.fn(() => {
      leftAt = performance.now();
    });
    render(
      <MemoryRouter>
        <Probe onLeave={onLeave} onOffset={onOffset} />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: 'voltar' }));
    expect(screen.getByRole('status')).toHaveTextContent('leaving');
    await waitFor(() => expect(onLeave).toHaveBeenCalledTimes(1), { timeout: 2000 });
    // Esperando a mola parar, o endereço só trocava ~65 ms (4 quadros) depois, e bem mais num arraste
    // rápido, em que a mola passa do ponto fora da tela.
    expect(leftAt - outAt).toBeLessThan(20);
    expect(lastOffset).toBe(1);
  });
});
