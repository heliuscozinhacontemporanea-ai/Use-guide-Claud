import { elapsedText } from '../../../shared/utils/consoleTime';
import { beforeAll, describe, expect, it } from 'vitest';
import { consoleI18n, consoleI18nReady } from '../../../shared/i18n/consoleI18n';
import { caseDetail, caseSummary } from '../adapters/inMemoryCaseworkFixtures';
import type { CaseEvent } from '../types/casework';
import { caseHistory } from './caseHistory';
import {
  caseCauseText,
  caseHolderText,
  caseStatus,
  caseTopicText,
  deskPersonName,
  transferDeadlineText,
} from './caseText';

const NOW = new Date('2026-12-10T12:00:00.000Z');
const PT = 'pt-BR';
const t = consoleI18n.t;

beforeAll(async () => {
  await consoleI18nReady;
  await consoleI18n.changeLanguage(PT);
});

describe('textos do atendimento', () => {
  it('pessoa: o @, senão o nome curto; conta apagada não inventa nome', () => {
    expect(deskPersonName({ uid: 'u', username: 'ana.souza', shortName: 'Ana S.' }, t)).toBe(
      '@ana.souza'
    );
    expect(deskPersonName({ uid: 'u', username: null, shortName: 'Ana S.' }, t)).toBe('Ana S.');
    expect(deskPersonName(null, t)).toBe(t('casework.who.deleted'));
  });

  it('assunto: em evento o parceiro é o organizador', () => {
    expect(caseTopicText('partner_problem', 'ticket_order', t)).not.toBe(
      caseTopicText('partner_problem', 'booking', t)
    );
  });

  it('com quem está: comigo, com outra pessoa ou só na fila', () => {
    expect(caseHolderText(caseDetail(), t)).toBe('Atendimento 1 · com você');
    expect(caseHolderText(caseDetail({ mine: false }), t)).toContain('Lia S.');
    expect(caseHolderText(caseDetail({ mine: false, assigneeUid: null }), t)).toContain(
      'Atendimento 1'
    );
  });

  it('situação: prazo de hoje em destaque, vencido em vermelho, resto discreto', () => {
    expect(caseStatus(caseSummary(), t, PT, NOW)).toEqual({
      tone: 'warn',
      text: expect.stringMatching(/^responder até hoje, 18:00/),
    });
    expect(caseStatus(caseSummary({ dueAt: '2026-12-10T10:00:00.000Z' }), t, PT, NOW).tone).toBe(
      'danger'
    );
    expect(caseStatus(caseSummary({ dueAt: '2026-12-13T10:00:00.000Z' }), t, PT, NOW).tone).toBe(
      'muted'
    );
    expect(caseStatus(caseSummary({ state: 'resolved' }), t, PT, NOW).tone).toBe('success');
    expect(
      caseStatus(caseSummary({ state: 'waiting', waitingFor: 'receiver' }), t, PT, NOW)
    ).toEqual({ tone: 'muted', text: t('casework.status.receiver') });
  });

  it('duração: minutos, horas e dias, com plural', () => {
    const from = '2026-12-10T12:00:00.000Z';
    expect(elapsedText(from, '2026-12-10T12:18:00.000Z', t)).toBe('18 min');
    expect(elapsedText(from, '2026-12-10T12:00:05.000Z', t)).toBe('1 min');
    expect(elapsedText(from, '2026-12-10T15:00:00.000Z', t)).toBe('3 h');
    expect(elapsedText(from, '2026-12-11T12:00:00.000Z', t)).toBe('1 dia');
    expect(elapsedText(from, '2026-12-12T12:00:00.000Z', t)).toBe('2 dias');
  });

  it('causa: o ingresso ainda com quem comprou, com o prazo na hora do lugar', () => {
    const cause = caseCauseText(caseSummary(), caseDetail().purchase?.buyer ?? null, t, PT);
    expect(cause?.title).toContain('2');
    expect(cause?.text).toContain('@ana.souza');
    // 21:00 UTC são 18:00 em Fortaleza.
    expect(transferDeadlineText(caseSummary(), t, PT)).toContain('18:00');
    expect(caseCauseText(caseSummary({ cause: null }), null, t, PT)).toBeNull();
  });

  it('causa que a tela não conhece não mostra a chave', () => {
    const cause = caseCauseText(caseSummary({ cause: { code: 'nova', facts: {} } }), null, t, PT);
    expect(cause).toEqual({ title: t('casework.page.foundNone'), text: '' });
  });
});

describe('caseHistory', () => {
  const at = '2026-12-10T11:00:00.000Z';
  const event = (type: string, extra: Partial<CaseEvent> = {}): CaseEvent => ({
    id: type,
    type,
    at,
    staffUid: null,
    params: {},
    ...extra,
  });
  const lines = (events: CaseEvent[]) => caseHistory(caseDetail({ events }), t, PT, NOW);

  it('diz quem fez: quem pediu, o sistema ou a pessoa da equipe', () => {
    expect(
      lines([event('opened'), event('cause'), event('claimed', { staffUid: 'staff-lia' })])
    ).toEqual([
      expect.objectContaining({ by: expect.stringMatching(/^@ana\.souza · hoje, 08:00/) }),
      expect.objectContaining({ by: expect.stringMatching(/^sistema · hoje, 08:00/) }),
      expect.objectContaining({ by: expect.stringMatching(/^Lia S\. · hoje, 08:00/) }),
    ]);
  });

  it('decisão mostra o motivo e a nota', () => {
    const [line] = lines([
      event('forwarded', {
        staffUid: 'staff-lia',
        params: { from: 'support1', to: 'support2', reason: 'money', note: 'Valor alto' },
      }),
    ]);
    expect(line?.title).toContain('Atendimento 2');
    expect(line?.detail).toBe(`${t('casework.forwardReasons.money')} · Valor alto`);
  });

  it('valor devolvido sai em reais', () => {
    const [line] = lines([event('refunded', { params: { amountMinor: 36_900 } })]);
    expect(line?.title).toMatch(/R\$\s369,00/);
  });

  it('evento novo do servidor não mostra a chave', () => {
    expect(lines([event('algo_novo')])[0]?.title).toBe(t('casework.events.unknown'));
  });
});
