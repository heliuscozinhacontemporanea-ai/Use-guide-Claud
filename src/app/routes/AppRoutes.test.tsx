import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { useSyncLocaleWithUrl } from '../../shared/hooks/useLocalizedRouting';
import { i18n } from '../../shared/i18n';
import { AppRoutes } from './AppRoutes';

vi.mock('../../domain/guide/components/ExploreView', () => ({
  ExploreView: () => <div>explore-view</div>,
}));
vi.mock('../../domain/guide/components/GridView', () => ({
  GridView: ({ category }: { category: string }) => <div>grid-{category}</div>,
}));
vi.mock('../../domain/guide/components/TabListView', () => ({
  TabListView: ({ tab, routeKey }: { tab: string; routeKey: string }) => (
    <div>
      tab-{tab}-{routeKey}
    </div>
  ),
}));
vi.mock('../../domain/ticketing', () => ({
  TicketPaymentOutcome: ({ orderId }: { orderId: string }) => <div>checkout-{orderId}</div>,
}));
vi.mock('../../domain/auth', () => ({
  useAuthContext: () => ({ user: { uid: 'ana' }, loading: false }),
}));
vi.mock('../../domain/bookings', () => ({
  BookingPaymentOutcome: ({ bookingId }: { bookingId: string }) => <div>reserva-{bookingId}</div>,
}));
vi.mock('../compositions/AdminPanelComposition', () => ({
  AdminPanelComposition: () => <div>admin</div>,
}));
vi.mock('../../domain/auth/components/ResetPassword', () => ({
  ResetPassword: () => <div>reset</div>,
}));

function Harness() {
  const location = useLocation();
  useSyncLocaleWithUrl();
  return <AppRoutes location={location} onSelectItem={vi.fn()} onOpenSearch={vi.fn()} />;
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Harness />
    </MemoryRouter>
  );
}

describe('AppRoutes', () => {
  // Páginas sob demanda: carregadas antes, como faz o pré-carregamento do app, para o teste não
  // depender de quanto a máquina demora para preparar o módulo na primeira vez.
  beforeAll(async () => {
    await Promise.all([
      import('../compositions/CheckoutResultComposition'),
      import('../compositions/AdminPanelComposition'),
      import('../lazy/entries/accountActionPage'),
    ]);
  });

  afterEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('rota em inglês abre a pílula da aba e troca o idioma para en', async () => {
    renderAt('/en/tours');
    expect(await screen.findByText('tab-experiences-tours')).toBeTruthy();
    await waitFor(() => expect(i18n.language).toBe('en'));
  });

  it('slug traduzido em francês leva à mesma pílula', async () => {
    renderAt('/fr/hebergements');
    expect(await screen.findByText('tab-services-stays')).toBeTruthy();
  });

  it('abas Experiências e Serviços têm URL própria (D37)', async () => {
    renderAt('/experiencias');
    expect(await screen.findByText('tab-experiences-experiences')).toBeTruthy();
  });

  it('dicas continuam na grade, dentro da Explorar', async () => {
    renderAt('/info');
    expect(await screen.findByText('grid-tips')).toBeTruthy();
  });

  it('/favoritos não é página: favoritos ficam no menu lateral', async () => {
    renderAt('/favoritos');
    expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy();
    expect(screen.queryByText(/grid-|explore-view/)).toBeNull();
  });

  it('/checkout/result com orderId mostra o resultado do pedido', async () => {
    renderAt('/checkout/result?orderId=order-1');
    expect(await screen.findByText('checkout-order-1')).toBeTruthy();
  });

  it('/checkout/result de plano orienta a abrir a área do parceiro', async () => {
    renderAt('/checkout/result?kind=plan');
    expect(await screen.findByText('Pagamento do plano em processamento')).toBeTruthy();
  });

  it('rota inexistente renderiza a página não encontrada sem mudar o idioma', async () => {
    await i18n.changeLanguage('fr');
    renderAt('/rota-inexistente');
    expect(await screen.findByText('Page introuvable')).toBeTruthy();
    expect(i18n.language).toBe('fr');
  });
});
