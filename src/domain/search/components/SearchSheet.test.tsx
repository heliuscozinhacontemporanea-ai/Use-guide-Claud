import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { SearchSheet } from './SearchSheet';

vi.mock('../../guide', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../guide')>()),
  useGuideCatalog: () => ({ items: [], events: [], destinationPhotos: {} }),
}));

function Where() {
  return <span data-testid="where">{useLocation().pathname}</span>;
}

function renderSheet(isOpen: boolean, onClose = vi.fn()) {
  return render(
    <MemoryRouter initialEntries={['/?search=1']}>
      <Routes>
        <Route
          path="*"
          element={
            <>
              <Where />
              <SearchSheet isOpen={isOpen} onClose={onClose} onSelectItem={vi.fn()} />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

describe('SearchSheet (d23, D33 item 3)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('abre como folha "Buscar" com o campo pronto para digitar; o "<" fecha', async () => {
    const onClose = vi.fn();
    renderSheet(true, onClose);
    expect(await screen.findByRole('dialog', { name: 'Buscar' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('searchbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Fechar busca' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('fechada pela pessoa, reabre vazia; tocar num destino troca a busca pela página dele', async () => {
    const { rerender } = renderSheet(true);
    fireEvent.change(await screen.findByRole('searchbox'), { target: { value: 'pre' } });
    fireEvent.click(screen.getByRole('button', { name: 'Fechar busca' }));
    const tree = (open: boolean) => (
      <MemoryRouter initialEntries={['/?search=1']}>
        <Routes>
          <Route
            path="*"
            element={
              <>
                <Where />
                <SearchSheet isOpen={open} onClose={vi.fn()} onSelectItem={vi.fn()} />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    );
    rerender(tree(false));
    rerender(tree(true));
    await act(async () => undefined);
    expect((await screen.findByRole('searchbox')) as HTMLInputElement).toHaveValue('');

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'pre' } });
    fireEvent.click(screen.getByRole('button', { name: /Preá\s*Destino/ }));
    expect(screen.getByTestId('where').textContent).toBe('/destinos/prea');
  });
});
