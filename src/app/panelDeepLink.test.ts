import { describe, expect, it } from 'vitest';
import { panelLinkParams, readPanelTarget } from './panelDeepLink';

const read = (query: string) => readPanelTarget(new URLSearchParams(query));

describe('destino do painel pela URL (D41)', () => {
  it('lê o dia, o horário ou a sessão, a portaria e as reservas da oferta', () => {
    expect(read('partner=1&agenda=2026-12-06')).toEqual({ date: '2026-12-06' });
    expect(read('agenda=2026-12-06&item=slot:s1')).toEqual({
      date: '2026-12-06',
      item: { kind: 'slot', id: 's1' },
    });
    expect(read('item=session:occ-1&gate=1')).toEqual({
      item: { kind: 'session', id: 'occ-1' },
      gate: true,
    });
    expect(read('offer=o1&agenda=2026-12-06')).toEqual({ offerId: 'o1' });
  });

  it('ignora valores fora do formato (a URL vem de fora do app)', () => {
    expect(read('partner=1')).toBeNull();
    expect(read('agenda=06/12/2026')).toBeNull();
    expect(read('item=booking:b1&gate=1')).toBeNull();
    expect(read('item=slot:../x')).toBeNull();
    expect(read('account=../x')).toBeNull();
    expect(read('sale=plan:p1')).toBeNull();
    expect(read('sale=booking:a/b')).toBeNull();
    expect(read(`offer=${'a'.repeat(129)}`)).toBeNull();
    // Portaria sem item não abre nada além do dia.
    expect(read('agenda=2026-12-06&gate=1')).toEqual({ date: '2026-12-06' });
  });

  it('parâmetros de cada aviso para o toque na central', () => {
    expect(panelLinkParams({ screen: 'partner_agenda', date: '2026-12-06' })).toEqual({
      agenda: '2026-12-06',
    });
    expect(panelLinkParams({ screen: 'partner_gate', id: 'slot:s1', date: '2026-12-06' })).toEqual({
      agenda: '2026-12-06',
      item: 'slot:s1',
      gate: '1',
    });
    expect(panelLinkParams({ screen: 'partner_offer_bookings', id: 'o1' })).toEqual({
      offer: 'o1',
    });
    expect(panelLinkParams({ screen: 'partner_sale', id: 'booking:bk-1' })).toEqual({
      sale: 'booking:bk-1',
    });
    expect(panelLinkParams({ screen: 'partner_account', id: 'k1' })).toEqual({ account: 'k1' });
    expect(panelLinkParams({ screen: 'partner_account' })).toEqual({});
    expect(panelLinkParams({ screen: 'partner' })).toEqual({});
  });
});
