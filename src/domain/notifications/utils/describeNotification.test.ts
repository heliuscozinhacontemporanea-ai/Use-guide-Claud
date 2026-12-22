import { beforeEach, describe, expect, it } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { describeNotification } from './describeNotification';

const base = { id: 'n1', recipientUid: 'u1', read: false, createdAt: '2026-11-03T12:00:00Z' };

describe('describeNotification', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  it('traduz pelo tipo com os dados e o plural do idioma', () => {
    const t = i18n.t.bind(i18n);
    expect(
      describeNotification({ ...base, type: 'sale_ticket', params: { count: 2 } }, t, 'pt-BR').body
    ).toBe('2 ingressos vendidos.');
    expect(
      describeNotification(
        { ...base, type: 'ticket_received', params: { event: 'Luau na Duna' } },
        t,
        'pt-BR'
      ).body
    ).toBe('Um ingresso para Luau na Duna está na sua carteira.');
  });

  it('sem o nome, usa o texto que não depende dele', () => {
    const t = i18n.t.bind(i18n);
    const item = describeNotification(
      { ...base, type: 'booking_provider_arrived', params: { business: '' } },
      t,
      'pt-BR'
    );
    expect(item.title).toBe('Seu guia chegou');
  });

  it('data da nova sessão sai no idioma e no fuso de Fortaleza', async () => {
    await i18n.changeLanguage('en');
    const item = describeNotification(
      {
        ...base,
        type: 'event_postponed',
        params: { event: 'Luau', startsAt: '2026-12-20T23:00:00.000Z' },
      },
      i18n.t.bind(i18n),
      'en'
    );
    expect(item.body).toContain('December 20, 2026');
    expect(item.body).toContain('8:00');
  });

  it('avisos do dia do parceiro (D41): resumo, horário e portaria nos idiomas', async () => {
    const t = i18n.t.bind(i18n);
    const summary = describeNotification(
      {
        ...base,
        type: 'partner_day_summary',
        params: { business: '', tours: 3, tourPeople: 14, rentals: 1, events: 0, tickets: 0 },
      },
      t,
      'pt-BR'
    );
    expect(summary).toMatchObject({
      title: 'Agenda de amanhã',
      body: '3 passeios (14 pessoas) e 1 aluguel. Toque para ver a agenda de amanhã.',
    });
    const slot = describeNotification(
      {
        ...base,
        type: 'partner_slot_soon',
        params: {
          offer: 'Buggy',
          startsAt: '2026-12-06T11:00:00.000Z',
          timeZone: 'America/Fortaleza',
          count: 1,
          meetingPoint: '',
        },
      },
      t,
      'pt-BR'
    );
    expect(slot.title).toContain('Buggy às 08:00');
    expect(slot.body).toBe('1 pessoa confirmada. Toque para o check-in.');

    await i18n.changeLanguage('fr');
    const gate = describeNotification(
      {
        ...base,
        type: 'partner_gate_soon',
        params: {
          event: 'Festa do Branco',
          startsAt: '2026-12-07T02:00:00.000Z',
          gateOpensAt: '2026-12-07T00:00:00.000Z',
          timeZone: 'America/Fortaleza',
          count: 2,
        },
      },
      i18n.t.bind(i18n),
      'fr'
    );
    expect(gate.title).toContain('Festa do Branco à 23:00');
    expect(gate.body).toContain('L’accueil ouvre à 21:00');
  });

  it('devolução de um pagamento fora do prazo mostra o valor no idioma da pessoa', async () => {
    const late = {
      ...base,
      type: 'purchase_late_refund',
      params: { offer: 'Luau', amountMinor: 10600 },
    };
    const describeIn = async (locale: 'pt-BR' | 'en') => {
      await i18n.changeLanguage(locale);
      return describeNotification(late, i18n.t.bind(i18n), locale).body;
    };
    expect(await describeIn('en')).toMatch(/R\$\s?106\.00/);
    expect(await describeIn('pt-BR')).toMatch(/R\$\s?106,00/);
  });

  it('tipo desconhecido não quebra a lista', () => {
    const item = describeNotification({ ...base, type: 'novo_tipo' }, i18n.t.bind(i18n), 'pt-BR');
    expect(item).toMatchObject({ title: 'Notificações', body: '' });
  });
});
