import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { NotificationLink } from '../domain/notifications';
import type { MenuView } from './menu/menuViews';
import { PANEL_LINK_PARAMS, panelLinkParams } from './panelDeepLink';

const MENU_TARGET: Partial<Record<NotificationLink['screen'], MenuView>> = {
  tickets: 'tickets',
  bookings: 'bookings',
  purchases: 'purchases',
  reviews: 'reviews',
  account: 'username',
  promotions: 'promotions',
  gate: 'gate',
  terms: 'terms',
  partner_terms: 'partner-terms',
  support_case: 'support-cases',
};

/**
 * Leva cada aviso para a tela certa (D25): ingressos, reservas e compras abrem no menu; avisos do
 * parceiro (venda, reclamação, plano, avaliação de um item dele) abrem o painel do parceiro, e os
 * avisos do dia (D41) abrem o painel no dia da Agenda, no horário, na portaria ou nas reservas.
 */
export function useNotificationNavigation(
  openMenu: (view: MenuView, options?: { sub?: string; pay?: string }) => void
) {
  const [, setSearchParams] = useSearchParams();

  return useCallback(
    (link: NotificationLink) => {
      const menuView = MENU_TARGET[link.screen];
      if (menuView) {
        // O aviso abre direto a conversa do atendimento (D54) ou a compra que espera (D56).
        if (link.screen === 'support_case') openMenu(menuView, { sub: link.id });
        else if (link.screen === 'purchases') openMenu(menuView, { pay: link.id });
        else openMenu(menuView);
        return;
      }
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete('admin');
          for (const name of PANEL_LINK_PARAMS) next.delete(name);
          next.set('partner', '1');
          for (const [name, value] of Object.entries(panelLinkParams(link))) next.set(name, value);
          return next;
        },
        { replace: false }
      );
    },
    [openMenu, setSearchParams]
  );
}
