import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { useSearchSheet } from './useSearchSheet';

function Probe() {
  const search = useSearchSheet();
  const { pathname, search: query, key } = useLocation();
  return (
    <div>
      <span data-testid="where">{`${pathname}${query}`}</span>
      <span data-testid="key">{key}</span>
      <span data-testid="open">{String(search.isOpen)}</span>
      <button type="button" onClick={search.open}>
        lupa
      </button>
      <button type="button" onClick={search.close}>
        fechar
      </button>
    </div>
  );
}

describe('useSearchSheet (P19)', () => {
  it('aberta por um toque: fechar volta pelo histórico para a tela de antes', () => {
    render(
      <MemoryRouter initialEntries={['/passeios']}>
        <Probe />
      </MemoryRouter>
    );
    const before = screen.getByTestId('key').textContent;
    fireEvent.click(screen.getByRole('button', { name: 'lupa' }));
    expect(screen.getByTestId('where').textContent).toBe('/passeios?search=1');
    expect(screen.getByTestId('open').textContent).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'fechar' }));
    expect(screen.getByTestId('where').textContent).toBe('/passeios');
    expect(screen.getByTestId('key').textContent).toBe(before);
  });

  it('aberta por link: fechar tira a busca da URL no lugar', () => {
    render(
      <MemoryRouter initialEntries={['/passeios?search=1']}>
        <Probe />
      </MemoryRouter>
    );
    expect(screen.getByTestId('open').textContent).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'fechar' }));
    expect(screen.getByTestId('where').textContent).toBe('/passeios');
  });
});
