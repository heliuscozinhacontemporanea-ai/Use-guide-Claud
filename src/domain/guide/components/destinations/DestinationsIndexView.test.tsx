import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import { DestinationsIndexView } from './DestinationsIndexView';

vi.mock('../../hooks/useGuideCatalog', () => ({
  useGuideCatalog: () => ({ destinationPhotos: { prea: 'https://example.com/prea-admin.jpg' } }),
}));

function Where() {
  return <span data-testid="where">{useLocation().pathname}</span>;
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/destinos" element={<DestinationsIndexView />} />
        <Route path="/en/destinations" element={<DestinationsIndexView />} />
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('DestinationsIndexView ("Ver todos" dos Destinos, D37)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('mostra todos os destinos da curadoria, na ordem da vitrine, com a foto do admin quando houver', () => {
    const { container } = renderAt('/destinos');
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'JericoacoaraDunas, lagoas e pôr do sol',
      'PreáCapital do kite',
      'Barrinha de BaixoRio, mangue e sossego',
    ]);
    expect(container.querySelectorAll('img')[1]?.getAttribute('src')).toBe(
      'https://example.com/prea-admin.jpg'
    );
  });

  it('tocar num destino abre a página dele no idioma da URL', async () => {
    await i18n.changeLanguage('en');
    renderAt('/en/destinations');
    fireEvent.click(screen.getByRole('button', { name: /Preá/ }));
    expect(screen.getByTestId('where').textContent).toBe('/en/destinations/prea');
  });
});
