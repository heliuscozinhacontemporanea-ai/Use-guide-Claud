import { act, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { InstantPageSwapContext, PageLayout } from './PageLayout';

/** Guarda um número sorteado ao montar: se a página fosse recriada, o número mudaria. */
function Probe() {
  const [mountId] = useState(() => Math.random().toString());
  return <p data-testid="probe">{mountId}</p>;
}

const tabPage = (
  <PageLayout>
    <Probe />
  </PageLayout>
);

describe('PageLayout', () => {
  it('trocar de pílula muda o endereço sem recriar a página (a lista não pisca)', async () => {
    const router = createMemoryRouter(
      [
        { path: '/experiencias', element: tabPage },
        { path: '/passeios', element: tabPage },
      ],
      { initialEntries: ['/experiencias'] }
    );
    render(<RouterProvider router={router} />);
    const before = screen.getByTestId('probe');
    const mountId = before.textContent;
    await act(() => router.navigate('/passeios', { replace: true }));
    expect(screen.getByTestId('probe')).toBe(before);
    expect(screen.getByTestId('probe').textContent).toBe(mountId);
  });

  it('esmaece ao entrar numa página nova', () => {
    render(tabPage);
    const frame = screen.getByTestId('probe').parentElement as HTMLElement;
    // O motion 15 escreve 0,001 no lugar de 0 ao montar; na tela é o mesmo que invisível.
    expect(Number(frame.style.opacity)).toBeLessThan(0.01);
  });

  it('na troca de aba pela barra e no voltar arrastando, entra já à vista (DESIGN.md §9.1, P18)', () => {
    render(<InstantPageSwapContext.Provider value>{tabPage}</InstantPageSwapContext.Provider>);
    const frame = screen.getByTestId('probe').parentElement as HTMLElement;
    expect(Number(frame.style.opacity || '1')).toBe(1);
  });
});
