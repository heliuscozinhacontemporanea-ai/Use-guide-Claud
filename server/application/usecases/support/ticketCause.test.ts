import { describe, expect, it } from 'vitest';
import type { Ticket } from '../../../domain/ticketing';
import { causeOfTicket, likelyTicket } from './ticketCause';

const NOW = new Date('2026-12-06T12:00:00.000Z');
const LATER = '2026-12-06T20:00:00.000Z';
const BEFORE = '2026-12-06T10:00:00.000Z';

const ticket = (over: Partial<Ticket> = {}): Ticket =>
  ({
    id: 't2',
    position: 2,
    status: 'issued',
    ownerUserId: 'buyer',
    holderName: 'Bia Souza',
    issuedAt: BEFORE,
    ...over,
  }) as Ticket;

const causeFor = (
  over: Partial<Ticket>,
  window = { allowed: true, until: LATER as string | null }
) =>
  causeOfTicket(ticket(over), {
    buyerUid: 'buyer',
    window,
    usernames: new Map([['bia', 'bia.souza']]),
    now: NOW,
  });

describe('causa de "o ingresso não aparece" (D54)', () => {
  it('nunca transferido: ainda com quem comprou, com o prazo para transferir', () => {
    expect(causeFor({})).toEqual({ code: 'ticket_with_you', facts: { position: 2, date: LATER } });
  });

  it('link no prazo espera a outra pessoa; link vencido pede outro', () => {
    expect(causeFor({ transferLinkExpiresAt: LATER }).code).toBe('ticket_link_pending');
    expect(causeFor({ transferLinkExpiresAt: BEFORE }).code).toBe('ticket_link_expired');
  });

  it('transferência encerrada ou proibida vem antes do link vencido', () => {
    const link = { transferLinkExpiresAt: BEFORE };
    expect(causeFor(link, { allowed: true, until: BEFORE }).code).toBe('ticket_transfer_closed');
    expect(causeFor(link, { allowed: false, until: null }).code).toBe(
      'ticket_transfer_not_allowed'
    );
  });

  it('com outra pessoa mostra só o @, nunca o nome', () => {
    const cause = causeFor({ ownerUserId: 'bia' });
    expect(cause).toEqual({
      code: 'ticket_with_other',
      facts: { position: 2, username: 'bia.souza', date: BEFORE },
    });
    expect(JSON.stringify(cause)).not.toContain('Bia Souza');
  });

  it('já usado na entrada vem antes de tudo', () => {
    expect(causeFor({ status: 'checked_in', checkedInAt: BEFORE, ownerUserId: 'bia' }).code).toBe(
      'ticket_used'
    );
  });
});

describe('de qual ingresso a pessoa fala', () => {
  const buyer = { uid: 'buyer', name: 'Ana Souza' };
  const mine = ticket({ id: 't1', position: 1, holderName: 'ana souza' });

  it('o único ainda com quem comprou e no nome de outra pessoa', () => {
    const gone = ticket({ id: 't3', position: 3, ownerUserId: 'caio', holderName: 'Caio' });
    expect(likelyTicket([mine, ticket(), gone], buyer)?.id).toBe('t2');
  });

  it('com dois possíveis, ou nenhum, a tela pergunta', () => {
    const other = ticket({ id: 't3', position: 3, holderName: 'Caio Lima' });
    expect(likelyTicket([mine, ticket(), other], buyer)).toBeNull();
    expect(likelyTicket([mine, { ...mine, id: 't4', position: 4 }], buyer)).toBeNull();
  });
});
