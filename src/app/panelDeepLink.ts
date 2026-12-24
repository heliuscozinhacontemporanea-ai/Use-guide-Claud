import type { NotificationLink } from '../domain/notifications';
import type { PanelOpenTarget } from '../domain/partners';

/** Parâmetros da URL que levam o painel do parceiro a um destino (D41). */
export const PANEL_LINK_PARAMS = ['agenda', 'item', 'gate', 'offer', 'sale', 'account'] as const;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ITEM = /^(slot|session):([\w-]{1,128})$/;
const ID = /^[\w-]{1,128}$/;
const SALE = /^(ticket_order|booking):([\w-]{1,128})$/;

/**
 * Parâmetros de cada aviso do dia, além de `partner=1`. Espelho do caminho do push no servidor
 * (server/domain/notifications/utils/notificationPath.ts), com teste de paridade.
 */
export function panelLinkParams(link: NotificationLink): Record<string, string> {
  if (link.screen === 'partner_offer_bookings') return link.id ? { offer: link.id } : {};
  if (link.screen === 'partner_sale') return link.id ? { sale: link.id } : {};
  if (link.screen === 'partner_account') return link.id ? { account: link.id } : {};
  const params: Record<string, string> = link.date ? { agenda: link.date } : {};
  if (link.screen === 'partner_slot' && link.id) params.item = `slot:${link.id}`;
  if (link.screen === 'partner_gate' && link.id) {
    params.item = link.id;
    params.gate = '1';
  }
  return params;
}

/** Destino lido da URL; valores fora do formato são ignorados (a URL vem de fora do app). */
export function readPanelTarget(params: URLSearchParams): PanelOpenTarget | null {
  const offer = params.get('offer') ?? '';
  if (ID.test(offer)) return { offerId: offer };
  const account = params.get('account') ?? '';
  if (ID.test(account)) return { accountKey: account };
  const sale = SALE.exec(params.get('sale') ?? '');
  if (sale) {
    const [, referenceType, referenceId = ''] = sale;
    return { sale: { referenceType: referenceType as 'ticket_order' | 'booking', referenceId } };
  }
  const date = params.get('agenda') ?? '';
  const match = ITEM.exec(params.get('item') ?? '');
  const target: PanelOpenTarget = {
    ...(DATE.test(date) ? { date } : {}),
    ...(match ? { item: { kind: match[1] as 'slot' | 'session', id: match[2] ?? '' } } : {}),
    ...(match && params.get('gate') === '1' ? { gate: true } : {}),
  };
  return target.date || target.item ? target : null;
}
