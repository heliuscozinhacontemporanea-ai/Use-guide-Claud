import { useEffect, useRef } from 'react';
import { findPartnerAgendaItemUseCase } from '../application/usecases/findPartnerAgendaItemUseCase';
import type { PartnerTodayItem } from '../types/partnerHome';
import type { PanelOpenTarget } from '../types/panelOpenTarget';

/**
 * Leva o painel ao destino de um aviso (D41, D56): a Agenda no dia, a folha do horário ou da sessão
 * (já na portaria, quando pedido), as reservas da oferta, uma venda contestada ou uma conta de recebimento.
 * Roda uma vez por destino, só depois de as abas do parceiro serem conhecidas, e avisa a composição para
 * limpar a URL.
 */
export function usePanelOpenTarget({
  target,
  ready,
  hasAgenda,
  onDone,
  openAgenda,
  openItem,
  openOfferBookings,
  openSale,
  openAccount,
}: {
  target: PanelOpenTarget | null | undefined;
  ready: boolean;
  hasAgenda: boolean;
  onDone?: () => void;
  openAgenda: (date: string) => void;
  openItem: (item: PartnerTodayItem, gate: boolean) => void;
  openOfferBookings: (offerId: string) => void;
  openSale: (sale: NonNullable<PanelOpenTarget['sale']>) => void;
  openAccount: (accountKey: string) => void;
}) {
  const handled = useRef<string | null>(null);
  const actions = useRef({
    onDone,
    openAgenda,
    openItem,
    openOfferBookings,
    openSale,
    openAccount,
  });
  actions.current = { onDone, openAgenda, openItem, openOfferBookings, openSale, openAccount };
  // A composição limpa a URL logo depois (o destino vira null): isso não cancela a busca do item.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!target) {
      // Limpo da URL: o mesmo aviso tocado de novo volta a abrir.
      handled.current = null;
      return;
    }
    if (!ready) return;
    const key = JSON.stringify(target);
    if (handled.current === key) return;
    handled.current = key;
    const run = actions.current;
    run.onDone?.();
    if (target.sale) {
      run.openSale(target.sale);
      return;
    }
    if (target.accountKey) {
      run.openAccount(target.accountKey);
      return;
    }
    if (target.offerId) {
      run.openOfferBookings(target.offerId);
      return;
    }
    if (target.date && hasAgenda) run.openAgenda(target.date);
    const { item } = target;
    if (!item) return;
    findPartnerAgendaItemUseCase(item, target.date)
      .then((found) => {
        if (mounted.current && found) actions.current.openItem(found, Boolean(target.gate));
      })
      // Sem o item (cancelado ou sem rede), o painel fica na Agenda do dia.
      .catch(() => undefined);
  }, [target, ready, hasAgenda]);
}
