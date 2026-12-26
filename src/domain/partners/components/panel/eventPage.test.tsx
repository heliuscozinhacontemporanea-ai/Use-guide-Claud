import { act, fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../../shared/i18n';
import type { PartnerContentEditorState } from '../../types/partnerContent';
import type { PartnerEventOrder, PartnerEventSales } from '../../types/partnerHome';

const m = vi.hoisted(() => ({ sales: vi.fn(), orders: vi.fn() }));
vi.mock('../../application/usecases/getPartnerEventSalesUseCase', () => ({
  getPartnerEventSalesUseCase: m.sales,
}));
vi.mock('../../application/usecases/listPartnerEventOrdersUseCase', () => ({
  listPartnerEventOrdersUseCase: m.orders,
}));

import { PushStack } from '../../../../ui/layouts/stack/PushStack';
import { PartnerEventEditor } from '../PartnerEventEditor';
import { PartnerEventPage } from './PartnerEventPage';

const SALES: PartnerEventSales = {
  event: { id: 'ev1', title: 'Luau na Duna', status: 'published', sessions: 2 },
  soldMinor: 1280000,
  ticketsSold: 128,
  receiveMinor: 1152000,
  breakdown: {
    ticketsMinor: 1330000,
    discountMinor: 30000,
    refundedMinor: 20000,
    platformFeeMinor: 128000,
    adjustmentsMinor: 0,
    buyerFeesMinor: 38400,
  },
  payoutDocument: '**.***.***/0001-12',
  timeZone: 'America/Fortaleza',
  lots: [
    {
      id: 'l1',
      occurrenceId: 's1',
      name: '2º lote',
      priceMinor: 10000,
      quantity: 140,
      sold: 56,
      soldMinor: 560000,
      status: 'on_sale',
      salesStartsAt: null,
      salesEndsAt: null,
      days: [{ day: '2020-01-01', count: 56 }],
    },
    {
      id: 'l2',
      occurrenceId: 's2',
      name: 'Camarote',
      priceMinor: 20000,
      quantity: 40,
      sold: 0,
      soldMinor: 0,
      status: 'not_started',
      salesStartsAt: '2026-12-10T12:00:00.000Z',
      salesEndsAt: null,
      days: [],
    },
  ],
  sessions: [
    { id: 's1', startsAt: '2026-12-20T23:00:00.000Z', sold: 128, capacity: 300, courtesies: 12 },
    { id: 's2', startsAt: '2026-12-21T23:00:00.000Z', sold: 40, capacity: 300, courtesies: 0 },
  ],
  ordersTotal: 1,
};

const ORDER: PartnerEventOrder = {
  id: 'o2Kq81xyz',
  code: 'o2Kq81',
  buyerName: 'Carlos Melo',
  promoterUsername: null,
  occurrenceId: 's1',
  tickets: 1,
  createdAt: '2026-11-03T21:42:00.000Z',
  status: 'refund_requested',
  lines: [{ name: 'Pista', unitPriceMinor: 10000, quantity: 1 }],
  buyerFeesMinor: 1331,
  paymentMethod: 'pix',
  refund: {
    state: 'in_progress',
    amountMinor: 10300,
    full: true,
    at: '2026-11-04T12:00:00.000Z',
  },
};

describe('Página do evento (p10–p12) e Editar evento (p18)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
    vi.clearAllMocks();
    m.sales.mockResolvedValue(SALES);
    m.orders.mockResolvedValue({ data: [ORDER], nextCursor: null, total: 1 });
  });

  it('na pilha do painel, "Editar" é a ação da barra e sai em Convidados (evento em operação)', async () => {
    const onEdit = vi.fn();
    render(
      <PushStack
        backLabel="Voltar"
        onBack={vi.fn()}
        entries={[
          { key: 'panel', navBar: false, bare: true, render: () => <p>painel</p> },
          {
            key: 'event',
            title: 'Luau na Duna',
            navBar: true,
            render: () => (
              <PartnerEventPage
                eventId="ev1"
                reloadKey={0}
                timeZone="America/Fortaleza"
                onEdit={onEdit}
                onOpenSession={vi.fn()}
                renderGuests={() => <p>convidados</p>}
              />
            ),
          },
        ]}
      />
    );
    expect(await screen.findByText(/^R\$\s12\.800$/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    expect(onEdit).toHaveBeenCalledWith(true);
    fireEvent.click(screen.getByRole('button', { name: i18n.t('courtesy.tabs.guests') }));
    expect(screen.getByText('convidados')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Editar' })).toBeNull();
  });

  it('mostra vendido, a receber, datas e pedidos; a data abre a folha', async () => {
    const onOpenSession = vi.fn();
    render(
      <PartnerEventPage
        eventId="ev1"
        reloadKey={0}
        timeZone="America/Fortaleza"
        onEdit={vi.fn()}
        onOpenSession={onOpenSession}
      />
    );
    expect(await screen.findByText(/^R\$\s12\.800$/)).toBeTruthy();
    expect(screen.getByText('128 ingressos')).toBeTruthy();
    expect(screen.getByText(/^R\$\s11\.520$/)).toBeTruthy();
    expect(screen.getByText('Publicado · 2 datas')).toBeTruthy();
    expect(await screen.findByText('Pediu reembolso')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Dom\., 20 de dez\./ }));
    expect(onOpenSession).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'session', id: 's1', parentId: 'ev1', sold: 128 })
    );
  });

  it('"Você recebe" abre a conta, sem a linha de multas quando não há valor (A4)', async () => {
    const onOpenEarnings = vi.fn();
    render(
      <PartnerEventPage
        eventId="ev1"
        reloadKey={0}
        timeZone="America/Fortaleza"
        onEdit={vi.fn()}
        onOpenSession={vi.fn()}
        onOpenEarnings={onOpenEarnings}
      />
    );
    fireEvent.click(await screen.findByRole('button', { name: /Como chegamos a esse valor/ }));
    expect(await screen.findByText('Ingressos')).toBeTruthy();
    expect(screen.getByText(/^R\$\s13\.300,00$/)).toBeTruthy();
    expect(screen.getByText('Taxa de serviço, paga por você')).toBeTruthy();
    expect(screen.getByText(/^−\sR\$\s1\.280,00$/)).toBeTruthy();
    expect(screen.queryByText('Multas e ajustes')).toBeNull();
    expect(screen.getByText(/R\$\s384,00\. Não saem do seu valor/)).toBeTruthy();
    expect(screen.getByText(/CNPJ \*\*\.\*\*\*\.\*\*\*\/0001-12/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ver repasses em Ganhos' }));
    // A folha sai antes: abrir por cima dela faria os dois voltares se cruzarem no histórico.
    await waitFor(() => expect(onOpenEarnings).toHaveBeenCalled());
    expect(screen.queryByText('Taxa de serviço, paga por você')).toBeNull();
  });

  it('vendas por lote: filtro por sessão e folha do lote com as janelas de 14 dias (A5)', async () => {
    render(
      <PartnerEventPage
        eventId="ev1"
        reloadKey={0}
        timeZone="America/Fortaleza"
        onEdit={vi.fn()}
        onOpenSession={vi.fn()}
      />
    );
    expect(await screen.findByText('Vendas por lote')).toBeTruthy();
    expect(screen.getByText(/56 de 140/)).toBeTruthy();
    expect(screen.getByText('Abre em 10 de dez.')).toBeTruthy();
    expect(screen.getByText(/Cupons de desconto: −\sR\$\s300,00/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^seg\., 21$/i }));
    expect(screen.queryByText(/56 de 140/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Todas' }));
    fireEvent.click(screen.getByRole('button', { name: /2º lote/ }));
    expect(await screen.findByText('Ingressos por dia')).toBeTruthy();
    expect(screen.getByText('Nenhum ingresso vendido neste período.')).toBeTruthy();
    const newer = screen.getByRole('button', { name: '14 dias seguintes' });
    expect(newer).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByRole('button', { name: '14 dias anteriores' }));
    expect(newer).toHaveProperty('disabled', false);
  });

  it('"Editar ingressos e lotes" fecha a folha do lote antes de abrir o editor', async () => {
    const onEdit = vi.fn(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    render(
      <PartnerEventPage
        eventId="ev1"
        reloadKey={0}
        timeZone="America/Fortaleza"
        onEdit={onEdit}
        onOpenSession={vi.fn()}
      />
    );
    fireEvent.click((await screen.findAllByRole('button', { name: /À venda/ }))[0] as HTMLElement);
    const sheet = await screen.findByRole('dialog');
    fireEvent.click(within(sheet).getByRole('button', { name: 'Editar ingressos e lotes' }));
    await waitFor(() => expect(onEdit).toHaveBeenCalledWith(true));
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onEdit.mock.results[0]?.type).toBe('return');
  });

  it('atalho Cupons leva à área Cupons do evento', async () => {
    const onOpenCoupons = vi.fn();
    render(
      <PartnerEventPage
        eventId="ev1"
        reloadKey={0}
        timeZone="America/Fortaleza"
        onEdit={vi.fn()}
        onOpenSession={vi.fn()}
        onOpenCoupons={onOpenCoupons}
      />
    );
    fireEvent.click(await screen.findByRole('button', { name: /Cupons/ }));
    expect(onOpenCoupons).toHaveBeenCalled();
  });

  it('o pedido abre a folha com ingresso, taxa, sessão e o reembolso integral em andamento', async () => {
    render(
      <PartnerEventPage
        eventId="ev1"
        reloadKey={0}
        timeZone="America/Fortaleza"
        onEdit={vi.fn()}
        onOpenSession={vi.fn()}
      />
    );
    fireEvent.click(await screen.findByRole('button', { name: /Carlos Melo · 1 ingresso/ }));
    const sheet = await screen.findByRole('dialog');
    expect(within(sheet).getByText(/^Pista · R\$\s100,00$/)).toBeTruthy();
    expect(within(sheet).getByText(/^R\$\s13,31$/)).toBeTruthy();
    expect(within(sheet).getByText('Pix')).toBeTruthy();
    expect(within(sheet).getByText(/Reembolso integral de R\$\s103,00, com as taxas/)).toBeTruthy();
  });

  it('busca, filtro "Com reembolso" e "Ver mais" pedem a página certa ao servidor', async () => {
    const other = { ...ORDER, id: 'Zz99aaa', code: 'Zz99aa', buyerName: 'Ana Souza' };
    m.orders.mockResolvedValueOnce({ data: [ORDER], nextCursor: 'c1', total: 2 });
    render(
      <PartnerEventPage
        eventId="ev1"
        reloadKey={0}
        timeZone="America/Fortaleza"
        onEdit={vi.fn()}
        onOpenSession={vi.fn()}
      />
    );
    m.orders.mockResolvedValueOnce({ data: [other], nextCursor: null, total: 2 });
    fireEvent.click(await screen.findByRole('button', { name: 'Ver mais 1 pedido' }));
    expect(await screen.findByRole('button', { name: /Ana Souza/ })).toBeTruthy();
    expect(m.orders).toHaveBeenLastCalledWith('ev1', { q: '', filter: 'all', cursor: 'c1' });
    expect(screen.queryByRole('button', { name: /Ver mais/ })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Com reembolso' }));
    expect(await screen.findByText('1 pedido encontrado')).toBeTruthy();
    expect(m.orders).toHaveBeenLastCalledWith('ev1', { q: '', filter: 'refunds' });

    vi.useFakeTimers();
    m.orders.mockResolvedValueOnce({ data: [], nextCursor: null, total: 0 });
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar por nome ou número' }), {
      target: { value: ' joao ' },
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    vi.useRealTimers();
    expect(m.orders).toHaveBeenLastCalledWith('ev1', { q: 'joao', filter: 'refunds' });
    expect(await screen.findByText('Nenhum pedido encontrado.')).toBeTruthy();
  });

  it('busca pelo número da compra: dica do que vale e "não encontrado" com o número (D54)', async () => {
    render(
      <PartnerEventPage
        eventId="ev1"
        reloadKey={0}
        timeZone="America/Fortaleza"
        onEdit={vi.fn()}
        onOpenSession={vi.fn()}
      />
    );
    const field = await screen.findByRole('searchbox', {
      name: 'Buscar por nome ou número',
    });
    expect(field).not.toHaveAccessibleDescription();
    // Sem isto, com a máquina ocupada, a primeira carga consome a resposta vazia da busca.
    await waitFor(() => expect(m.orders).toHaveBeenCalled());
    vi.useFakeTimers();
    m.orders.mockResolvedValueOnce({ data: [], nextCursor: null, total: 0 });
    fireEvent.change(field, { target: { value: 'ug 7k4m 9xwr' } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    vi.useRealTimers();
    expect(m.orders).toHaveBeenLastCalledWith('ev1', { q: 'ug 7k4m 9xwr', filter: 'all' });
    expect(
      await screen.findByText(
        i18n.t('partnerCatalog.event.ordersNoNumber', { number: 'UG-7K4M-9XWR' })
      )
    ).toBeTruthy();
    expect(field).toHaveAccessibleDescription(i18n.t('partnerCatalog.event.ordersHint'));
  });

  it('Editar evento lista só o cadastro e cada parte abre como página (item 4 da D33)', () => {
    const item = {
      id: 'ev1',
      name: 'Luau na Duna',
      category: 'event',
      entryType: 'pago',
      sessions: [{}, {}],
      images: ['a', 'b'],
      phone: '+5588999999999',
      instagramLink: '@luau',
    } as unknown as PartnerContentEditorState;
    const onOpenSection = vi.fn();
    const view = render(
      <PartnerEventEditor
        item={item}
        onChange={vi.fn()}
        section={null}
        onOpenSection={onOpenSection}
        isUploading={false}
        onImageUpload={vi.fn()}
        sessionsLoadState={{ status: 'loaded' } as never}
        showDeleteConfirm={false}
        onRequestDelete={vi.fn()}
        onConfirmDelete={vi.fn()}
      />
    );
    for (const row of [
      'Informações',
      'Datas e horários',
      'Local',
      'Ingressos e lotes',
      'Regras de venda',
      'Fotos',
      'Contato',
    ]) {
      expect(screen.getByRole('button', { name: new RegExp(row) })).toBeTruthy();
    }
    expect(screen.getByText('2 datas')).toBeTruthy();
    expect(screen.getByText('2 fotos')).toBeTruthy();
    expect(screen.getByText('WhatsApp, Instagram')).toBeTruthy();
    expect(screen.queryByText(/Vendas|Portaria|Check-in/)).toBeNull();
    // Sem barra de salvar própria: o "Salvar" fica na barra da página (painel).
    expect(screen.queryByRole('button', { name: 'Salvar' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Contato/ }));
    expect(onOpenSection).toHaveBeenCalledWith('contact', 'Contato');

    view.rerender(
      <PartnerEventEditor
        item={item}
        onChange={vi.fn()}
        section="contact"
        onOpenSection={onOpenSection}
        isUploading={false}
        onImageUpload={vi.fn()}
        sessionsLoadState={{ status: 'loaded' } as never}
        showDeleteConfirm={false}
        onRequestDelete={vi.fn()}
        onConfirmDelete={vi.fn()}
      />
    );
    expect(screen.queryByRole('button', { name: /Datas e horários/ })).toBeNull();
    expect(screen.queryByText('Região do evento')).toBeNull();
  });

  it('evento com vendas não oferece excluir e explica como cancelar', () => {
    render(
      <PartnerEventEditor
        item={
          { id: 'ev1', name: 'Luau', category: 'event' } as unknown as PartnerContentEditorState
        }
        onChange={vi.fn()}
        section={null}
        onOpenSection={vi.fn()}
        isUploading={false}
        onImageUpload={vi.fn()}
        sessionsLoadState={{ status: 'loaded' } as never}
        hasSales
        showDeleteConfirm={false}
        onRequestDelete={vi.fn()}
        onConfirmDelete={vi.fn()}
      />
    );
    expect(screen.queryByRole('button', { name: 'Excluir evento' })).toBeNull();
    expect(screen.getByText(/Este evento tem vendas e não pode ser excluído/)).toBeTruthy();
  });
});
