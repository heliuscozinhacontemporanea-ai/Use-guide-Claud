import { describe, expect, it } from 'vitest';
import { panelLinkParams, readPanelTarget } from '../../../../src/app/panelDeepLink';
import type { NotificationLink } from '../types/notificationTypes';
import { notificationPath } from './notificationPath';

const DAY_LINKS: NotificationLink[] = [
  { screen: 'partner_agenda', date: '2026-12-06' },
  { screen: 'partner_slot', id: 'slot-1', date: '2026-12-06' },
  { screen: 'partner_gate', id: 'session:occ-1', date: '2026-12-06' },
  { screen: 'partner_gate', id: 'slot:slot-2', date: '2026-12-06' },
  { screen: 'partner_offer_bookings', id: 'offer-1' },
  { screen: 'partner_sale', id: 'booking:bk-1' },
  { screen: 'partner_account', id: 'key-1' },
];

function query(link: NotificationLink): URLSearchParams {
  return new URLSearchParams(notificationPath(link).slice(2));
}

describe('caminho do push (D41)', () => {
  it('telas fixas e aviso sem link', () => {
    expect(notificationPath({ screen: 'tickets' })).toBe('/?menu=tickets');
    expect(notificationPath({ screen: 'partner' })).toBe('/?partner=1');
    expect(notificationPath(null)).toBe('/');
  });

  it('avisos do dia abrem o painel no dia, no horário, na portaria ou nas reservas', () => {
    expect(notificationPath(DAY_LINKS[1])).toBe('/?partner=1&agenda=2026-12-06&item=slot%3Aslot-1');
    expect(readPanelTarget(query(DAY_LINKS[2] as NotificationLink))).toEqual({
      date: '2026-12-06',
      item: { kind: 'session', id: 'occ-1' },
      gate: true,
    });
    expect(readPanelTarget(query(DAY_LINKS[4] as NotificationLink))).toEqual({
      offerId: 'offer-1',
    });
  });

  it('a compra que espera abre direto no pagamento (D56)', () => {
    expect(notificationPath({ screen: 'purchases' })).toBe('/?menu=purchases');
    expect(notificationPath({ screen: 'purchases', id: 'booking:bk-1' })).toBe(
      '/?menu=purchases&pay=booking%3Abk-1'
    );
  });

  it('a venda contestada abre a própria venda (D56)', () => {
    const link: NotificationLink = { screen: 'partner_sale', id: 'ticket_order:ord-1' };
    expect(notificationPath(link)).toBe('/?partner=1&sale=ticket_order%3Aord-1');
    expect(readPanelTarget(query(link))).toEqual({
      sale: { referenceType: 'ticket_order', referenceId: 'ord-1' },
    });
  });

  it('a conta de recebimento com pendência abre a própria conta (D56)', () => {
    const link: NotificationLink = { screen: 'partner_account', id: 'key-1' };
    expect(notificationPath(link)).toBe('/?partner=1&account=key-1');
    expect(readPanelTarget(query(link))).toEqual({ accountKey: 'key-1' });
  });

  it('paridade: o push e o toque na central levam aos mesmos parâmetros', () => {
    for (const link of DAY_LINKS) {
      const fromPush = Object.fromEntries(query(link));
      expect(fromPush).toEqual({ partner: '1', ...panelLinkParams(link) });
    }
  });
});
