import { beforeAll, describe, expect, it } from 'vitest';
import {
  CASE_CAUSE_CODES,
  STAFF_CAUSE_CODES,
} from '../../../../server/domain/casework/types/caseCauses';
import { CASE_TOPICS } from '../../../../server/domain/casework/types/supportCase';
import { i18n } from '../../../shared/i18n';
import type { SupportCause } from '../types/supportCase';
import { causeText, solvedAtDoor, solvedByTransfer } from './causeText';
import { supportErrorKey } from './supportErrorKey';
import { topicLabelKey, topicsFor } from './topicLabel';

const FACTS = {
  position: 2,
  username: 'bia.souza',
  amountMinor: 36900,
  date: '2026-12-12T23:00:00.000Z',
};
const ticket = { id: 't2', position: 2, holderName: 'Rafael Costa' };

describe('textos do atendimento no app (D54)', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('pt-BR');
  });

  const text = (cause: SupportCause, timeZone?: string) =>
    causeText(i18n.t, 'pt-BR', cause, { ticket, timeZone });

  it('toda causa que o servidor encontra tem título e texto, sem campo por preencher', () => {
    const staffOnly = new Set<string>(STAFF_CAUSE_CODES);
    for (const code of CASE_CAUSE_CODES) {
      if (staffOnly.has(code)) continue;
      const found = text({ code, facts: FACTS });
      expect(found?.title, code).toBeTruthy();
      expect(found?.text, code).toBeTruthy();
      expect(`${found?.title} ${found?.text}`, code).not.toMatch(/\{\{|supportCases\./);
    }
  });

  it('prazo do ingresso na hora do evento; dinheiro no horário de Brasília', () => {
    const cause = { code: 'ticket_with_you', facts: FACTS };
    // Manaus está em UTC−4; Brasília, em UTC−3.
    expect(text(cause, 'America/Manaus')?.text).toContain('19:00');
    expect(text({ code: 'payout_waiting', facts: FACTS }, 'America/Manaus')?.title).toContain(
      '20:00'
    );
  });

  it('sem o @ de quem está com o ingresso, não deixa a frase com um vazio', () => {
    const found = text({ code: 'ticket_with_other', facts: { position: 2 } });
    expect(found).toEqual({
      title: i18n.t('supportCases.causes.ticket_with_other_hidden.title', { position: 2 }),
      text: i18n.t('supportCases.causes.ticket_with_other_hidden.text', { position: 2 }),
    });
  });

  it('causa que esta versão não conhece segue para a mensagem', () => {
    expect(text({ code: 'causa_nova', facts: {} })).toBeNull();
  });

  it('o que cada causa pede da pessoa', () => {
    const at = (code: string) => ({ code, facts: {} });
    expect(solvedByTransfer(at('ticket_link_expired'))).toBe(true);
    expect(solvedByTransfer(at('ticket_used'))).toBe(false);
    expect(solvedAtDoor(at('ticket_transfer_closed'))).toBe(true);
    expect(solvedAtDoor(at('ticket_with_you'))).toBe(false);
  });

  it('assuntos de cada lado da venda, todos com texto', () => {
    expect(topicsFor('seller', 'ticket_order')).toEqual(['payout', 'other']);
    expect(topicsFor('buyer', 'booking')).not.toContain('ticket_missing');
    expect(topicLabelKey('partner_problem', 'ticket_order')).toBe(
      'supportCases.topics.partner_problem_event'
    );
    // Internos da equipe: ninguém os pediu, e o app nunca mostra estes assuntos (D56).
    const staffOnly = (code: (typeof CASE_TOPICS)[number]) =>
      code === 'refund_rejected' ||
      code === 'refund_outside_app' ||
      code === 'payment_unmatched' ||
      code === 'stripe_events' ||
      code === 'stripe_fees' ||
      code === 'partner_pix';
    for (const topic of CASE_TOPICS) {
      if (staffOnly(topic)) continue;
      for (const type of ['ticket_order', 'booking'] as const) {
        expect(i18n.exists(topicLabelKey(topic, type)), topic).toBe(true);
      }
    }
  });

  it('código sem texto próprio vira a mensagem geral', () => {
    expect(supportErrorKey({ code: 'RATE_LIMITED' })).toBe('supportCases.errors.RATE_LIMITED');
    expect(supportErrorKey(new Error('x'))).toBe('supportCases.errors.failed');
    expect(i18n.exists('supportCases.errors.failed')).toBe(true);
  });
});
