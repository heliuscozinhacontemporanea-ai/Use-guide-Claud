import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import { useDestinationContextStore } from '../../stores/destinationContextStore';
import { useTripAnswerStore } from '../../stores/tripAnswerStore';
import type { GuideItem } from '../../types/guide';
import { DestinationView } from './DestinationView';

const item = (id: string, category: GuideItem['category'], location: string) =>
  ({ id, name: id, description: '', category, image: '', location }) as GuideItem;

vi.mock('../../hooks/useGuideCatalog', () => ({
  useGuideCatalog: () => ({
    items: [
      item('Pousada Sol', 'hotel', 'Jericoacoara'),
      item('Cozinha Mar', 'restaurant', 'Jericoacoara'),
      item('Buggy Preá', 'tour', 'Praia do Preá'),
    ],
    events: [],
    featured: {},
    destinationPhotos: {},
    loading: false,
    error: null,
    retry: vi.fn(),
  }),
}));

function Where() {
  return <span data-testid="where">{useLocation().pathname}</span>;
}

function renderPage(slug: string) {
  return render(
    <MemoryRouter initialEntries={[`/destinos/${slug}`]}>
      <Routes>
        <Route
          path="/destinos/:slug"
          element={<DestinationView slug={slug} onSelectItem={vi.fn()} />}
        />
        <Route path="*" element={<Where />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('DestinationView (D37 item 6)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
    useTripAnswerStore.setState({ answers: {} });
    useDestinationContextStore.setState({ slug: null });
  });

  it('na primeira visita pergunta quando a pessoa vem; "Só estou olhando" guarda e fecha', async () => {
    renderPage('jericoacoara');
    // A folha (modal) esconde o fundo do leitor de tela enquanto está aberta.
    expect(
      screen.getByRole('heading', { level: 1, name: 'Jericoacoara', hidden: true })
    ).toBeInTheDocument();
    await screen.findByRole('dialog', { name: 'Quando você vem a Jericoacoara?' });
    fireEvent.click(screen.getByRole('button', { name: 'Só estou olhando' }));
    expect(useTripAnswerStore.getState().answers.jericoacoara).toEqual({ kind: 'looking' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('"Sua viagem completa" conta o que há no destino e abre a pílula com o destino escolhido', () => {
    useTripAnswerStore.setState({ answers: { jericoacoara: { kind: 'looking' } } });
    renderPage('jericoacoara');
    const stay = screen.getByRole('button', { name: /Onde ficar\s*1 hospedagem/ });
    expect(
      screen.getByRole('button', { name: /O que fazer\s*Nenhuma experiência/ })
    ).toBeInTheDocument();
    fireEvent.click(stay);
    expect(useDestinationContextStore.getState().slug).toBe('jericoacoara');
    expect(screen.getByTestId('where').textContent).toBe('/pousadas');
  });

  it('destino fora da curadoria mostra a página de não encontrado', () => {
    renderPage('outro-lugar');
    expect(screen.getByText('Destino não encontrado.')).toBeInTheDocument();
  });
});
