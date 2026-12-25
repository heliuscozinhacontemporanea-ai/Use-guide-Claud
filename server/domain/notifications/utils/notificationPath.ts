import type { NotificationLink } from '../types/notificationTypes';

// O menu do app abre pela URL (`?menu=<tela>`) e o painel do parceiro por `?partner=1`.
const FIXED_PATHS: Partial<Record<NotificationLink['screen'], string>> = {
  tickets: '/?menu=tickets',
  bookings: '/?menu=bookings',
  purchases: '/?menu=purchases',
  reviews: '/?menu=reviews',
  account: '/?menu=username',
  partner: '/?partner=1',
  item: '/?partner=1',
  event: '/?partner=1',
  promotions: '/?menu=promotions',
  gate: '/?menu=gate',
  terms: '/?menu=terms',
  partner_terms: '/?menu=partner-terms',
};

/**
 * Caminho que o toque no push abre. Os avisos do dia do parceiro (D41) levam o painel direto ao dia
 * da Agenda (`agenda`), ao horário ou à sessão (`item`), à portaria (`gate`) ou às reservas da oferta
 * (`offer`); o da venda contestada abre a venda (`sale`, D56), o da conta de recebimento, a conta (`account`), e o da
 * compra que espera, o pagamento (`pay`). O app lê os mesmos nomes em src/app/panelDeepLink.ts.
 */
export function notificationPath(link: NotificationLink | null | undefined): string {
  if (!link) return '/';
  if (link.screen === 'purchases' && link.id) {
    return `/?${new URLSearchParams({ menu: 'purchases', pay: link.id })}`;
  }
  const fixed = FIXED_PATHS[link.screen];
  if (fixed) return fixed;
  if (link.screen === 'support_case') {
    return `/?${new URLSearchParams({ menu: 'support-cases', ...(link.id ? { sub: link.id } : {}) })}`;
  }
  const query = new URLSearchParams({ partner: '1' });
  if (link.screen === 'partner_offer_bookings') {
    if (link.id) query.set('offer', link.id);
    return `/?${query}`;
  }
  if (link.screen === 'partner_sale') {
    if (link.id) query.set('sale', link.id);
    return `/?${query}`;
  }
  if (link.screen === 'partner_account') {
    if (link.id) query.set('account', link.id);
    return `/?${query}`;
  }
  if (link.date) query.set('agenda', link.date);
  if (link.screen === 'partner_slot' && link.id) query.set('item', `slot:${link.id}`);
  if (link.screen === 'partner_gate' && link.id) {
    query.set('item', link.id);
    query.set('gate', '1');
  }
  return `/?${query}`;
}
