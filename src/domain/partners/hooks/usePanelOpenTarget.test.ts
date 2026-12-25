import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PartnerTodayItem } from '../types/partnerHome';
import type { PanelOpenTarget } from '../types/panelOpenTarget';

const m = vi.hoisted(() => ({ find: vi.fn() }));
vi.mock('../application/usecases/findPartnerAgendaItemUseCase', () => ({
  findPartnerAgendaItemUseCase: m.find,
}));

import { usePanelOpenTarget } from './usePanelOpenTarget';

const SESSION = { kind: 'session', id: 'occ-1' } as PartnerTodayItem;

function setup(initial: { target: PanelOpenTarget | null; ready: boolean; hasAgenda?: boolean }) {
  const actions = {
    onDone: vi.fn(),
    openAgenda: vi.fn(),
    openItem: vi.fn(),
    openOfferBookings: vi.fn(),
    openSale: vi.fn(),
    openAccount: vi.fn(),
  };
  const hook = renderHook(
    (props: { target: PanelOpenTarget | null; ready: boolean; hasAgenda?: boolean }) =>
      usePanelOpenTarget({ ...actions, ...props, hasAgenda: props.hasAgenda ?? true }),
    { initialProps: initial }
  );
  return { ...hook, actions };
}

describe('destino do aviso no painel (D41)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.find.mockResolvedValue(SESSION);
  });

  it('espera as abas, abre a Agenda no dia e a sessão já na portaria', async () => {
    const target = {
      date: '2026-12-06',
      item: { kind: 'session', id: 'occ-1' },
      gate: true,
    } as const;
    const { rerender, actions } = setup({ target, ready: false });
    expect(actions.openAgenda).not.toHaveBeenCalled();

    rerender({ target, ready: true });
    expect(actions.onDone).toHaveBeenCalledTimes(1);
    expect(actions.openAgenda).toHaveBeenCalledWith('2026-12-06');
    expect(m.find).toHaveBeenCalledWith({ kind: 'session', id: 'occ-1' }, '2026-12-06');
    // A composição limpa a URL logo depois: a busca do item continua.
    rerender({ target: null, ready: true });
    await waitFor(() => expect(actions.openItem).toHaveBeenCalledWith(SESSION, true));
  });

  it('reservas da oferta não passam pela Agenda; sem Agenda nos segmentos, só a folha', async () => {
    const offer = setup({ target: { offerId: 'o1' }, ready: true });
    expect(offer.actions.openOfferBookings).toHaveBeenCalledWith('o1');
    expect(offer.actions.openAgenda).not.toHaveBeenCalled();

    const noAgenda = setup({
      target: { date: '2026-12-06', item: { kind: 'session', id: 'occ-1' } },
      ready: true,
      hasAgenda: false,
    });
    expect(noAgenda.actions.openAgenda).not.toHaveBeenCalled();
    await waitFor(() => expect(noAgenda.actions.openItem).toHaveBeenCalledWith(SESSION, false));
  });

  it('venda contestada abre a folha dela, sem passar pela Agenda (D56)', () => {
    const sale = { referenceType: 'ticket_order', referenceId: 'ord-1' } as const;
    const { actions } = setup({ target: { sale }, ready: true });
    expect(actions.openSale).toHaveBeenCalledWith(sale);
    expect(actions.onDone).toHaveBeenCalledTimes(1);
    expect(actions.openAgenda).not.toHaveBeenCalled();
    expect(m.find).not.toHaveBeenCalled();
  });

  it('conta de recebimento abre a página dela, mesmo sem Agenda (D56)', () => {
    const { actions } = setup({ target: { accountKey: 'k1' }, ready: true, hasAgenda: false });
    expect(actions.openAccount).toHaveBeenCalledWith('k1');
    expect(m.find).not.toHaveBeenCalled();
  });

  it('o mesmo aviso tocado de novo volta a abrir; item que sumiu deixa o dia aberto', async () => {
    m.find.mockResolvedValue(null);
    const target = { date: '2026-12-06', item: { kind: 'slot', id: 's1' } } as const;
    const { rerender, actions } = setup({ target, ready: true });
    rerender({ target: { ...target }, ready: true });
    expect(actions.openAgenda).toHaveBeenCalledTimes(1);

    rerender({ target: null, ready: true });
    rerender({ target: { ...target }, ready: true });
    expect(actions.openAgenda).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(m.find).toHaveBeenCalledTimes(2));
    expect(actions.openItem).not.toHaveBeenCalled();
  });
});
