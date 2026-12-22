import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import type { AdminPartnerSummary, SubscriptionPlan } from '../../types/admin';
import { AdminNotificationsView } from './AdminNotificationsView';
import { AdminPartnersView } from './AdminPartnersView';
import { AdminPlansView } from './AdminPlansView';

const mocks = vi.hoisted(() => ({
  getPartners: vi.fn(),
  send: vi.fn(),
  getPlans: vi.fn(),
  updatePlan: vi.fn(),
  showToast: vi.fn(),
  confirmAction: vi.fn(),
}));
vi.mock('../../../partners', () => ({ getAllPartnersUseCase: mocks.getPartners }));
vi.mock('../../../notifications', () => ({ sendAdminNotificationUseCase: mocks.send }));
vi.mock('../../application/usecases/getAllSubscriptionPlansUseCase', () => ({
  getAllSubscriptionPlansUseCase: mocks.getPlans,
}));
vi.mock('../../application/usecases/updateSubscriptionPlanUseCase', () => ({
  updateSubscriptionPlanUseCase: mocks.updatePlan,
}));
vi.mock('../../../../shared/stores/useUIStore', () => ({
  useUI: () => ({ showToast: mocks.showToast, confirmAction: mocks.confirmAction }),
}));

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(async () => {
  vi.resetAllMocks();
  await i18n.changeLanguage('pt-BR');
});

describe('Avisos', () => {
  beforeEach(() => {
    mocks.getPartners.mockResolvedValue([
      { id: 'p1', businessName: 'Barraca do Sol' },
      { id: 'p2', businessName: 'Vila Kalango' },
    ]);
    mocks.send.mockResolvedValue(undefined);
  });

  it('campo vazio mostra o erro embaixo dele e não envia', async () => {
    render(<AdminNotificationsView />);
    await screen.findByText('Barraca do Sol');
    click('Enviar aviso');
    expect(await screen.findByText('Escreva o título.')).toBeInTheDocument();
    expect(screen.getByText('Escolha pelo menos um parceiro.')).toBeInTheDocument();
    expect(mocks.send).not.toHaveBeenCalled();
  });

  it('trocar de "Vários" para "Um parceiro" limpa a escolha anterior', async () => {
    render(<AdminNotificationsView />);
    await screen.findByText('Barraca do Sol');
    click('Vários');
    fireEvent.click(screen.getByLabelText('Barraca do Sol'));
    fireEvent.click(screen.getByLabelText('Vila Kalango'));
    click('Um parceiro');
    fireEvent.click(screen.getByLabelText('Vila Kalango'));
    type('Título', 'Aviso');
    type('Mensagem', 'Texto');
    click('Enviar aviso');
    await waitFor(() =>
      expect(mocks.send).toHaveBeenCalledWith({
        recipientIds: ['p2'],
        title: 'Aviso',
        message: 'Texto',
      })
    );
  });

  it('para todos, pede confirmação com a quantidade', async () => {
    mocks.confirmAction.mockResolvedValue(false);
    render(<AdminNotificationsView />);
    await screen.findByText('Barraca do Sol');
    click('Todos');
    type('Título', 'Aviso');
    type('Mensagem', 'Texto');
    click('Enviar aviso');
    await waitFor(() =>
      expect(mocks.confirmAction).toHaveBeenCalledWith(
        'O aviso vai para 2 parceiros.',
        expect.objectContaining({ title: 'Enviar para todos?' })
      )
    );
    expect(mocks.send).not.toHaveBeenCalled();
  });
});

describe('Planos', () => {
  const plan = (id: SubscriptionPlan['id'], name: string): SubscriptionPlan => ({
    id,
    name,
    priceMinor: 4990,
    period: 'mês',
    monthlyEquivalentMinor: null,
    savingLabel: null,
    description: '',
    isActive: true,
  });
  const ALL = [
    plan('trial', 'Teste'),
    plan('monthly', 'Mensal'),
    plan('semi-annual', 'Semestral'),
    plan('annual', 'Anual'),
  ];

  it('salva o preço em centavos', async () => {
    mocks.getPlans.mockResolvedValue(ALL);
    mocks.updatePlan.mockResolvedValue(undefined);
    render(<AdminPlansView />);
    const save = await screen.findByRole('button', { name: 'Salvar o plano Mensal' });
    const price = screen.getAllByLabelText('Preço')[1] as HTMLInputElement;
    fireEvent.change(price, { target: { value: '5990' } });
    fireEvent.click(save);
    await waitFor(() =>
      expect(mocks.updatePlan).toHaveBeenCalledWith(
        'monthly',
        expect.objectContaining({ priceMinor: 5990, name: 'Mensal' })
      )
    );
    expect(mocks.showToast).toHaveBeenCalledWith('Plano salvo.', 'success');
  });

  it('plano ausente: avisa qual falta, sem citar o banco de dados', async () => {
    mocks.getPlans.mockResolvedValue(ALL.slice(0, 3));
    render(<AdminPlansView />);
    expect(await screen.findByText('Faltam planos no cadastro: annual.')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/subscriptionPlans|Firestore/);
  });
});

describe('Parceiros', () => {
  it('mostra o nome como foi cadastrado e a situação em texto', () => {
    const partner: AdminPartnerSummary = {
      id: 'p1',
      businessName: 'Barraca do Sol',
      firstName: 'Ana',
      lastName: '',
      email: 'ana@example.com',
      listingsCount: 2,
      status: 'suspended',
    };
    const onToggle = vi.fn();
    render(
      <AdminPartnersView
        partners={[partner]}
        isLoading={false}
        onToggleStatus={onToggle}
        onDeletePartner={vi.fn()}
      />
    );
    expect(screen.getByRole('heading', { name: 'Barraca do Sol' })).not.toHaveClass('uppercase');
    expect(screen.getByText('Suspenso')).toBeInTheDocument();
    click('Reativar');
    expect(onToggle).toHaveBeenCalledWith(partner);
  });
});
