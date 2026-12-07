import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BOTTOM_NAV_CLEARANCE } from '../../../../shared/constants/bottomNav';
import { i18n } from '../../../../shared/i18n';
import { useDestinationContextStore } from '../../stores/destinationContextStore';
import { useTripAnswerStore } from '../../stores/tripAnswerStore';
import type { GuideItem } from '../../types/guide';
import type { CatalogAvailability } from '../../utils/catalogAvailability';
import { DestinationView } from './DestinationView';

const item = (id: string, category: GuideItem['category'], location: string) =>
  ({ id, name: id, description: '', category, image: '', location }) as GuideItem;

const catalogItems = [
  item('Pousada Sol', 'hotel', 'Jericoacoara'),
  item('Cozinha Mar', 'restaurant', 'Jericoacoara'),
  item('Buggy Preá', 'tour', 'Praia do Preá'),
  item('Peixe do Preá', 'restaurant', 'Praia do Preá'),
  item('Barco Barrinha', 'tour', 'Barrinha de Baixo'),
  item('Melhor hora do kite', 'tips', 'Praia do Preá'),
];
const retry = vi.fn();
let catalog: {
  items: GuideItem[];
  loading: boolean;
  error: string | null;
  availability: CatalogAvailability;
};

vi.mock('../../hooks/useGuideCatalog', () => ({
  useGuideCatalog: () => ({
    ...catalog,
    events: [],
    featured: { pools: {}, slots: 0 },
    destinationPhotos: {},
    retry,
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
    catalog = { items: catalogItems, loading: false, error: null, availability: 'ready' };
    retry.mockClear();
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

  it('o fim da página fica acima da barra de abas, contando a área segura do iPhone', () => {
    useTripAnswerStore.setState({ answers: { jericoacoara: { kind: 'looking' } } });
    renderPage('jericoacoara');
    const page = screen.getByRole('heading', { level: 1, name: 'Jericoacoara' }).closest('[style]');
    expect((page as HTMLElement | null)?.style.paddingBottom).toBe(BOTTOM_NAV_CLEARANCE);
  });

  it('destino fora da curadoria mostra a página de não encontrado', () => {
    renderPage('outro-lugar');
    expect(screen.getByText('Destino não encontrado.')).toBeInTheDocument();
  });

  it('a preposição segue o lugar: "ao Preá" e "no Preá", "à" e "na Barrinha de Baixo"', async () => {
    renderPage('prea');
    await screen.findByRole('dialog', { name: 'Quando você vem ao Preá?' });
    expect(screen.getByRole('button', { name: /Já estou no Preá/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Só estou olhando' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByRole('heading', { name: 'Experiências no Preá' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Serviços no Preá' })).toBeInTheDocument();
    // "Experiências" e "Dicas" pedem "Ver todas"; "Serviços", "Ver todos".
    expect(screen.getAllByRole('button', { name: /Ver todas/ })).toHaveLength(2);
    expect(screen.getByRole('button', { name: /Ver todos/ })).toBeInTheDocument();
  });

  it('as dicas do lugar ficam na página do destino e "Ver todas" abre a página de dicas (D37 item 7)', () => {
    useTripAnswerStore.setState({ answers: { prea: { kind: 'looking' } } });
    renderPage('prea');
    expect(screen.getByRole('heading', { name: 'Dicas para o Preá' })).toBeInTheDocument();
    expect(screen.getByText('Melhor hora do kite')).toBeInTheDocument();
    const buttons = screen.getAllByRole('button', { name: /Ver todas/ });
    fireEvent.click(buttons[buttons.length - 1] as HTMLElement);
    expect(screen.getByTestId('where').textContent).toBe('/info');
  });

  it('Barrinha de Baixo: "à" na pergunta e "na" no restante', async () => {
    useTripAnswerStore.setState({ answers: { 'barrinha-de-baixo': { kind: 'here' } } });
    renderPage('barrinha-de-baixo');
    expect(screen.getByText('Você está na Barrinha de Baixo')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Experiências na Barrinha de Baixo' })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Alterar' }));
    await screen.findByRole('dialog', { name: 'Quando você vem à Barrinha de Baixo?' });
  });

  it('sem internet e nada carregado: um aviso no lugar das três seções e sem os totais (B94)', () => {
    useTripAnswerStore.setState({ answers: { prea: { kind: 'looking' } } });
    catalog = { items: [], loading: true, error: null, availability: 'offline' };
    renderPage('prea');
    expect(screen.getByRole('status')).toHaveTextContent(
      'Sem internetAs opções aparecem assim que a conexão voltar.'
    );
    expect(screen.queryByRole('heading', { name: 'Experiências no Preá' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Onde ficar' })).toBeInTheDocument();
    expect(screen.queryByText(/Nenhuma/)).toBeNull();
  });

  it('erro do catálogo: um aviso só, com "Tentar novamente"', () => {
    useTripAnswerStore.setState({ answers: { prea: { kind: 'looking' } } });
    catalog = { items: [], loading: false, error: 'explore.loadError', availability: 'error' };
    renderPage('prea');
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(retry).toHaveBeenCalledOnce();
    expect(screen.queryByText(/Nenhuma/)).toBeNull();
  });

  it('sem internet com o que já carregou: a faixa no alto e as seções continuam (B94)', () => {
    useTripAnswerStore.setState({ answers: { prea: { kind: 'looking' } } });
    catalog = { items: catalogItems, loading: false, error: null, availability: 'stale' };
    renderPage('prea');
    expect(screen.getByRole('status')).toHaveTextContent(
      'Sem internet. Você está vendo o que já foi carregado.'
    );
    expect(screen.getByRole('heading', { name: 'Experiências no Preá' })).toBeInTheDocument();
    expect(screen.getByText('Melhor hora do kite')).toBeInTheDocument();
  });
});
