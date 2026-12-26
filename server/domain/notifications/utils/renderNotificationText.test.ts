import { describe, expect, it } from 'vitest';
import { notifyTypesPtBR } from '../../../../src/shared/i18n/notifyTypesResources';
import { notifyTypesEn } from '../../../../src/shared/i18n/notifyTypesResources.en';
import { notifyTypesFr } from '../../../../src/shared/i18n/notifyTypesResources.fr';
import * as appSummary from '../../../../src/domain/notifications/utils/daySummaryParts';
import * as server from '../i18n/notificationTexts';
import { NOTIFICATION_TYPES } from '../types/notificationTypes';
import { DAY_SUMMARY_PARTS } from './daySummaryParts';
import { renderNotificationText } from './renderNotificationText';

describe('textos do push', () => {
  it('são os mesmos da central no app, nos três idiomas (paridade)', () => {
    expect(server.NOTIFICATION_TEXTS_PT_BR).toEqual(notifyTypesPtBR);
    expect(server.NOTIFICATION_TEXTS_EN).toEqual(notifyTypesEn);
    expect(server.NOTIFICATION_TEXTS_FR).toEqual(notifyTypesFr);
  });

  it('todo tipo do catálogo tem texto', () => {
    for (const type of Object.keys(NOTIFICATION_TYPES)) {
      expect(server.NOTIFICATION_TEXTS_PT_BR[type], type).toBeDefined();
    }
  });

  it('usa o idioma do aparelho, o plural e a versão sem nome', () => {
    expect(renderNotificationText('sale_ticket', { count: 1 }, 'fr')).toEqual({
      title: 'Nouvelle vente',
      body: '1 billet vendu.',
    });
    expect(renderNotificationText('sale_ticket', { count: 3 }, 'pt-BR')?.body).toBe(
      '3 ingressos vendidos.'
    );
    expect(renderNotificationText('booking_provider_arrived', { business: '' }, 'en')?.title).toBe(
      'Your guide has arrived'
    );
    expect(renderNotificationText('ticket_link_accepted', { username: 'ana' }, 'xx')?.body).toBe(
      '@ana recebeu o ingresso que você enviou.'
    );
  });

  it('compra por terminar (D56): hora do lugar, com a cidade para quem lê em outro idioma', () => {
    const waiting = {
      event: 'Luau na Duna',
      count: 2,
      payBy: '2026-12-24T14:02:00.000Z',
      timeZone: 'America/Fortaleza',
      city: 'Fortaleza',
    };
    expect(renderNotificationText('purchase_waiting_tickets', waiting, 'pt-BR')).toEqual({
      title: 'Seus ingressos esperam até 11:02',
      body: 'Luau na Duna · 2 ingressos. Toque para terminar o pagamento.',
    });
    expect(
      renderNotificationText('purchase_waiting_tickets', { ...waiting, count: 1 }, 'fr')?.title
    ).toBe('Votre billet vous attend jusqu’à 11:02 (heure de Fortaleza)');
    expect(
      renderNotificationText(
        'purchase_waiting_booking',
        { ...waiting, offer: 'Buggy', timeZone: 'America/Manaus', city: 'Manaus' },
        'pt-BR'
      )
    ).toEqual({
      title: 'Sua reserva espera até 10:02 (hora de Manaus)',
      body: 'Buggy. Toque para terminar o pagamento.',
    });
  });

  it('conta de recebimento (D56): o dia do prazo, com e sem a razão social', () => {
    const due = { sendBy: '2027-01-15T09:00:00.000Z', business: 'Duna Eventos' };
    expect(renderNotificationText('account_due_document', due, 'pt-BR')).toEqual({
      title: 'Falta um documento até 15 de jan.',
      body: 'Sem ele, Duna Eventos para de vender. Toque para enviar.',
    });
    expect(renderNotificationText('account_due_bank', { ...due, business: '' }, 'en')).toEqual({
      title: 'Add your bank account by Jan 15',
      body: 'Without it, sales stop. Tap to add it.',
    });
    expect(renderNotificationText('account_due_details', due, 'fr')?.title).toBe(
      'Compte à compléter d’ici le 15 janv.'
    );
    expect(renderNotificationText('deposit_refused', { amountMinor: 124000 }, 'pt-BR')).toEqual({
      title: 'Depósito recusado pelo banco',
      body: 'R$\u00a01.240,00. Corrija a conta bancária para receber.',
    });
  });

  it('avisos do dia do parceiro (D41): hora do lugar, sem encontro e resumo com o "e" do idioma', () => {
    const slot = {
      offer: 'Buggy do Preá',
      startsAt: '2026-12-06T11:00:00.000Z',
      timeZone: 'America/Fortaleza',
      count: 6,
      meetingPoint: 'Praça do Preá',
    };
    expect(renderNotificationText('partner_slot_soon', slot, 'pt-BR')).toEqual({
      title: 'Buggy do Preá às 08:00',
      body: '6 pessoas confirmadas · encontro: Praça do Preá. Toque para o check-in.',
    });
    expect(
      renderNotificationText('partner_slot_soon', { ...slot, count: 1, meetingPoint: '' }, 'en')
        ?.body
    ).toBe('1 person confirmed. Tap for check-in.');
    expect(
      renderNotificationText(
        'partner_gate_soon',
        {
          event: 'Festa do Branco',
          startsAt: '2026-12-07T02:00:00.000Z',
          gateOpensAt: '2026-12-07T00:00:00.000Z',
          timeZone: 'America/Fortaleza',
          count: 120,
        },
        'fr'
      )
    ).toEqual({
      title: 'Festa do Branco à 23:00',
      body: 'L’accueil ouvre à 21:00 · 120 billets. Touchez pour ouvrir l’accueil.',
    });
    const summary = {
      business: 'Buggy do Preá',
      tours: 3,
      tourPeople: 14,
      transfers: 0,
      transferPeople: 0,
      rentals: 1,
      entries: 0,
      events: 0,
      tickets: 0,
    };
    expect(renderNotificationText('partner_day_summary', summary, 'pt-BR')).toEqual({
      title: 'Agenda de amanhã · Buggy do Preá',
      body: '3 passeios (14 pessoas) e 1 aluguel. Toque para ver a agenda de amanhã.',
    });
    expect(
      renderNotificationText(
        'partner_day_summary',
        { ...summary, business: '', events: 1, tickets: 1 },
        'en'
      )
    ).toEqual({
      title: 'Tomorrow’s schedule',
      body: '3 tours (14 people), 1 rental, and 1 event (1 ticket). Tap to see tomorrow’s schedule.',
    });
  });

  it('devolução de um pagamento fora do prazo mostra o valor no idioma da pessoa', () => {
    const body = (locale: 'pt-BR' | 'en' | 'fr') =>
      renderNotificationText('purchase_late_refund', { offer: 'Luau', amountMinor: 10600 }, locale)
        ?.body;
    expect(body('pt-BR')).toMatch(/R\$\s?106,00/);
    expect(body('en')).toMatch(/R\$\s?106\.00/);
    expect(body('fr')).toMatch(/106,00\s?R\$/);
  });

  it('valor que não era da compra diz quanto voltou (B149)', () => {
    const params = { offer: 'Luau', amountMinor: 5300 };
    expect(renderNotificationText('purchase_unmatched_refund', params, 'pt-BR')).toEqual({
      title: 'Pagamento devolvido',
      body: expect.stringMatching(/não era da sua compra de Luau e devolvemos R\$\s?53,00/),
    });
    expect(
      renderNotificationText('purchase_unmatched_refund', { ...params, offer: '' }, 'pt-BR')?.body
    ).toMatch(/não era desta compra e devolvemos R\$\s?53,00/);
  });

  it('as partes do resumo são as mesmas no app', () => {
    expect(appSummary.DAY_SUMMARY_PARTS).toEqual(DAY_SUMMARY_PARTS);
  });
});
