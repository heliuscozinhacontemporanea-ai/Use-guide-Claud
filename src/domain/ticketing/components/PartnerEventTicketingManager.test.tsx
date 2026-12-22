import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';

vi.mock('../../events', () => ({
  useEventOccurrences: () => ({
    occurrences: [
      { id: 'occ-1', startsAt: '2026-12-20T22:00:00.000Z', capacity: 100, status: 'scheduled' },
    ],
    loading: false,
  }),
}));
vi.mock('../hooks/useTicketTypes', () => ({
  useManagementTicketTypes: () => ({ ticketTypes: [], loading: false, reload: vi.fn() }),
}));
vi.mock('../hooks/usePartnerEventSales', () => ({
  usePartnerEventSales: () => ({
    analytics: null,
    orders: [],
    checkIns: [],
    refunds: [],
    loading: false,
    reload: vi.fn(),
    performCheckIn: vi.fn(),
  }),
}));
vi.mock('../utils/offlineCheckInStorage', () => ({
  getOfflineManifestBundle: vi.fn().mockResolvedValue(null),
  listPendingOfflineCheckInEvents: vi.fn().mockResolvedValue([]),
  removeSyncedOfflineCheckInEvents: vi.fn(),
  saveOfflineManifestBundle: vi.fn(),
  verifyAndConsumeOfflineQrToken: vi.fn(),
}));

import { PartnerEventTicketingManager } from './PartnerEventTicketingManager';

describe('PartnerEventTicketingManager (divisão em abas, sem mudar comportamento)', () => {
  beforeAll(() => i18n.changeLanguage('pt-BR'));

  it('cada aba mostra o próprio conteúdo', async () => {
    render(<PartnerEventTicketingManager eventListingId="ev-1" financePanel={<div>portal</div>} />);
    expect(await screen.findByText(/Novo lote|New tier/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Vendas/ }));
    expect(screen.getByText('Ainda não há vendas nesta data.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Pedidos/ }));
    expect(screen.getByText('Nenhum pedido neste evento ainda.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Check-in/ }));
    expect(
      screen.getByRole('button', { name: /Preparar sem internet|Prepare offline/ })
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Reembolsos/ }));
    expect(screen.getByText('Nenhum reembolso neste evento.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Financeiro/ }));
    expect(screen.getByText('portal')).toBeTruthy();
  });

  it('sem painel financeiro (admin), sem a aba Financeiro', () => {
    render(<PartnerEventTicketingManager eventListingId="ev-1" asAdmin />);
    expect(screen.queryByRole('button', { name: /Financeiro/ })).toBeNull();
  });
});
