import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryCaseStore } from '../adapters/inMemoryCaseStore';
import { readyRepliesOf, returnRequestTextOf } from '../i18n/readyReplies';
import type { CaseAgent } from '../types/caseAgent';
import { CaseDeskService } from './caseDeskService';
import { CaseRefundService } from './caseRefundService';
import { CaseReturnService } from './caseReturnService';
import { CaseService, type OpenCaseInput } from './caseService';

const START = '2026-12-31T23:00:00.000Z';
let now = new Date('2026-12-23T12:00:00.000Z');
const clock = () => now;

const agent = (overrides: Partial<CaseAgent> = {}): CaseAgent => ({
  uid: 'staff_1',
  name: 'Lia',
  queues: ['support1'],
  readQueues: [],
  declaredUids: [],
  ...overrides,
});
const lead = agent({ uid: 'lead', name: 'Rui', queues: ['support1', 'support2', 'supportLead'] });

const input = (overrides: Partial<OpenCaseInput> = {}): OpenCaseInput => ({
  topic: 'ticket_missing',
  subject: {
    type: 'ticket_order',
    id: 'order_1',
    code: 'UG-7K4M-9XWR',
    title: 'Réveillon na Praia',
    startsAt: START,
    timeZone: 'America/Fortaleza',
    city: 'Jijoca de Jericoacoara',
  },
  requesterUid: 'ana',
  relatedUids: ['partner'],
  locale: 'pt-BR',
  queue: 'support1',
  cause: { code: 'ticket_with_you', facts: { position: 2 } },
  message: 'Meu amigo não recebeu o ingresso.',
  ...overrides,
});

describe('atendimento', () => {
  let store: InMemoryCaseStore;
  let cases: CaseService;
  let desk: CaseDeskService;
  let returns: CaseReturnService;
  let refunds: CaseRefundService;

  beforeEach(() => {
    now = new Date('2026-12-23T12:00:00.000Z');
    store = new InMemoryCaseStore();
    cases = new CaseService(store, clock);
    desk = new CaseDeskService(store, clock);
    returns = new CaseReturnService(store, clock);
    refunds = new CaseRefundService(store, clock);
  });

  const claimed = async (who = agent(), overrides: Partial<OpenCaseInput> = {}) => {
    const { supportCase } = await cases.open(input(overrides));
    return desk.claim(who, supportCase.id);
  };
  const askedReturn = async () => {
    const item = await claimed();
    return returns.ask(agent(), item.id, {
      ticketId: 'ticket_bia',
      position: 2,
      receiverUid: 'bia',
      hours: 24,
      reason: 'wrong_person',
      receiverLocale: 'fr',
    });
  };

  describe('de quem pede ajuda', () => {
    it('abre com protocolo, prazo de 24 h e a causa no histórico', async () => {
      const { supportCase, created } = await cases.open(input());
      expect(created).toBe(true);
      expect(supportCase.code).toMatch(/^AT-/);
      expect(supportCase.dueAt).toBe('2026-12-24T12:00:00.000Z');
      expect((await store.listEvents(supportCase.id, 10)).map((event) => event.type)).toEqual([
        'opened',
        'cause',
      ]);
    });

    it('usa o início do serviço como prazo quando ele vem antes das 24 h', async () => {
      now = new Date('2026-12-31T20:00:00.000Z');
      const { supportCase } = await cases.open(input());
      expect(supportCase.dueAt).toBe(START);
    });

    it('pedir de novo pelo mesmo assunto continua a mesma conversa', async () => {
      const first = await cases.open(input());
      const second = await cases.open(input({ message: 'Alguma novidade?' }));
      expect(second.created).toBe(false);
      expect(second.supportCase.id).toBe(first.supportCase.id);
      const { messages } = await cases.conversation(first.supportCase.id, 'ana');
      expect(messages.map((message) => message.text)).toEqual([
        'Meu amigo não recebeu o ingresso.',
        'Alguma novidade?',
      ]);
    });

    it('transferir pelo app fica no histórico do atendimento aberto', async () => {
      const { supportCase } = await cases.open(input());
      const other = await cases.open(input({ topic: 'payment', requesterUid: 'ana' }));
      const transfer = { orderId: 'order_1', position: 2, toUid: 'rafa', username: 'rafa.c' };
      await cases.ticketTransferred(transfer);
      const last = (await store.listEvents(supportCase.id, 10)).at(-1);
      expect(last).toMatchObject({
        type: 'transferred',
        staffUid: null,
        params: { position: 2, username: 'rafa.c' },
      });
      // Quem recebeu passa a contar no conflito de interesse (§7.11).
      expect((await desk.get(supportCase.id)).relatedUids).toContain('rafa');
      const events = await store.listEvents(other.supportCase.id, 10);
      expect(events.some((event) => event.type === 'transferred')).toBe(false);
    });

    it('conversa de outra pessoa responde como se não existisse', async () => {
      const { supportCase } = await cases.open(input());
      await expect(cases.conversation(supportCase.id, 'intruso')).rejects.toMatchObject({
        code: 'CASE_NOT_FOUND',
        status: 404,
      });
      await expect(cases.write(supportCase.id, 'intruso', 'oi')).rejects.toMatchObject({
        code: 'CASE_NOT_FOUND',
      });
      await expect(cases.conversation('nao_existe', 'ana')).rejects.toMatchObject({
        code: 'CASE_NOT_FOUND',
      });
    });

    it('a mensagem devolve o caso a quem aguardava e reabre até 7 dias depois', async () => {
      const item = await claimed();
      await desk.reply(agent(), item.id, { text: 'Oi', thread: 'requester', after: 'wait' });
      const back = await cases.write(item.id, 'ana', 'Consegui!');
      expect(back.supportCase).toMatchObject({ state: 'claimed', assigneeUid: 'staff_1' });

      await desk.reply(agent(), item.id, {
        text: 'Que bom',
        thread: 'requester',
        after: 'resolve',
      });
      now = new Date('2026-12-30T11:59:00.000Z');
      const reopened = await cases.write(item.id, 'ana', 'Sumiu de novo');
      expect(reopened.supportCase).toMatchObject({
        state: 'queued',
        assigneeUid: null,
        outcome: null,
        firstReplyAt: null,
      });
    });

    it('depois de 7 dias pede para abrir outro', async () => {
      const item = await claimed();
      await desk.reply(agent(), item.id, { text: 'Oi', thread: 'requester', after: 'resolve' });
      now = new Date('2026-12-30T12:00:01.000Z');
      await expect(cases.write(item.id, 'ana', 'oi')).rejects.toMatchObject({
        code: 'CASE_REOPEN_ENDED',
      });
    });
  });

  describe('da equipe', () => {
    it('só age quem assumiu, e só da própria fila', async () => {
      const { supportCase } = await cases.open(input());
      const reply = { text: 'Oi', thread: 'requester' as const, after: 'wait' as const };
      await expect(desk.reply(agent(), supportCase.id, reply)).rejects.toMatchObject({
        code: 'CASE_NOT_YOURS',
      });
      const finance = agent({ uid: 'fin', queues: ['finance'] });
      await expect(desk.claim(finance, supportCase.id)).rejects.toMatchObject({
        code: 'CASE_FORBIDDEN',
        status: 403,
      });
      await desk.claim(agent(), supportCase.id);
      await expect(desk.claim(lead, supportCase.id)).rejects.toMatchObject({
        code: 'CASE_ALREADY_CLAIMED',
      });
    });

    it('contato por fora nasce na fila de quem registrou; quem não atende não registra', async () => {
      const { topic, subject, requesterUid, relatedUids, locale } = input();
      const contact = { topic, subject, requesterUid, relatedUids, locale, note: 'Ligou' };
      const partners = agent({ uid: 'parc', queues: ['partnerships'] });
      const opened = await desk.openByTeam(partners, {
        ...contact,
        channel: 'phone',
      });
      expect(opened).toMatchObject({ queue: 'partnerships', assigneeUid: 'parc' });
      // O mesmo assunto da mesma pessoa continua o caso aberto.
      const again = await desk.openByTeam(partners, { ...contact, channel: 'email' });
      expect(again.id).toBe(opened.id);
      await expect(
        desk.openByTeam(agent({ queues: ['finance'] }), {
          ...contact,
          channel: 'phone',
        })
      ).rejects.toMatchObject({ code: 'CASE_FORBIDDEN' });
    });

    it('quem só lê vê o caso, mas não assume', async () => {
      const { supportCase } = await cases.open(input());
      const auditor = agent({ uid: 'aud', queues: [], readQueues: ['support1'] });
      expect((await desk.detail(auditor, supportCase.id)).supportCase.id).toBe(supportCase.id);
      await expect(desk.claim(auditor, supportCase.id)).rejects.toMatchObject({
        code: 'CASE_FORBIDDEN',
      });
    });

    it('conta declarada bloqueia o caso e o tira da lista (§7.11)', async () => {
      const { supportCase } = await cases.open(input());
      const partnerOwner = agent({ declaredUids: ['partner'] });
      await expect(desk.detail(partnerOwner, supportCase.id)).rejects.toMatchObject({
        code: 'CONFLICT_OF_INTEREST',
        status: 403,
      });
      expect((await desk.list(partnerOwner, 'queue', { limit: 10 })).cases).toEqual([]);
      expect((await desk.list(agent(), 'queue', { limit: 10 })).cases).toHaveLength(1);
    });

    it('encaminha só para onde o papel permite e solta o caso', async () => {
      const item = await claimed();
      const move = { to: 'trust' as const, reason: 'fraud_suspected' as const, note: 'Ver conta' };
      await expect(desk.forward(agent(), item.id, move, ['support2'])).rejects.toMatchObject({
        code: 'CASE_QUEUE_INVALID',
      });
      const moved = await desk.forward(agent(), item.id, move, ['support2', 'trust']);
      expect(moved).toMatchObject({ queue: 'trust', state: 'queued', assigneeUid: null });
      await expect(desk.detail(agent(), item.id)).rejects.toMatchObject({ code: 'CASE_FORBIDDEN' });
    });

    it('o prazo do caso não muda ao aguardar nem ao encaminhar', async () => {
      const item = await claimed();
      const waiting = await desk.reply(agent(), item.id, {
        text: 'Oi',
        thread: 'requester',
        after: 'wait',
      });
      expect(waiting.dueAt).toBe(item.dueAt);
      expect(waiting.firstReplyAt).toBe('2026-12-23T12:00:00.000Z');
    });

    it('abre um incidente só por caso, e a correção volta para ele', async () => {
      const item = await claimed();
      const incident = await desk.openIncident(item, { staffUid: 'staff_1', note: 'Não emitiu' });
      const current = await desk.get(item.id);
      expect(incident).toMatchObject({ queue: 'ops', topic: 'app_failure', requesterUid: null });
      expect((await desk.openIncident(current, { staffUid: null, note: '' })).id).toBe(incident.id);
      const ops = agent({ uid: 'ops', queues: ['ops'] });
      await desk.claim(ops, incident.id);
      expect((await desk.fixIncident(ops, incident.id, 'Reemitido')).outcome).toBe('fixed');
      const types = (await store.listEvents(item.id, 20)).map((event) => event.type);
      expect(types.slice(-2)).toEqual(['incident_opened', 'incident_fixed']);
    });
  });

  describe('devolução contestada (decisão 4)', () => {
    it('avisa quem recebeu, com prazo, sem mostrar a conversa de quem comprou', async () => {
      const item = await askedReturn();
      expect(item).toMatchObject({ state: 'waiting', waitingFor: 'receiver' });
      expect(item.returnRequest).toMatchObject({
        status: 'asked',
        dueAt: '2026-12-24T12:00:00.000Z',
      });
      const forReceiver = await cases.conversation(item.id, 'bia');
      expect(forReceiver.thread).toBe('receiver');
      expect(forReceiver.messages).toHaveLength(1);
      expect(forReceiver.messages[0]?.text).toContain('Rendre le billet');
      const forBuyer = await cases.conversation(item.id, 'ana');
      expect(forBuyer.messages.map((message) => message.text)).toEqual([
        'Meu amigo não recebeu o ingresso.',
      ]);
    });

    it('o prazo termina 1 h antes do início e, em cima da hora, dá 30 minutos', async () => {
      now = new Date('2026-12-31T12:00:00.000Z');
      expect((await askedReturn()).returnRequest?.dueAt).toBe('2026-12-31T22:00:00.000Z');
      store.cases.clear();
      now = new Date('2026-12-31T22:10:00.000Z');
      expect((await askedReturn()).returnRequest?.dueAt).toBe('2026-12-31T22:40:00.000Z');
      store.cases.clear();
      now = new Date('2026-12-31T23:10:00.000Z');
      await expect(askedReturn()).rejects.toMatchObject({ code: 'RETURN_TOO_LATE' });
    });

    it('devolveu pelo app: o caso termina sozinho', async () => {
      const item = await askedReturn();
      expect(await returns.returned('outro_ingresso')).toBeNull();
      const done = await returns.returned('ticket_bia');
      expect(done).toMatchObject({ id: item.id, state: 'resolved', outcome: 'returned' });
    });

    it('sem devolução nem resposta, sobe para o líder no fim do prazo', async () => {
      const item = await askedReturn();
      expect(await returns.escalateOverdue()).toBe(0);
      now = new Date('2026-12-24T12:00:00.000Z');
      expect(await returns.escalateOverdue()).toBe(1);
      expect(await desk.get(item.id)).toMatchObject({
        queue: 'supportLead',
        state: 'queued',
        assigneeUid: null,
        returnRequest: { status: 'expired' },
      });
      expect(await returns.escalateOverdue()).toBe(0);
    });

    it('a resposta volta para quem pediu e não sobe sozinha', async () => {
      const item = await askedReturn();
      const { supportCase } = await cases.write(item.id, 'bia', 'Paguei por ele.');
      expect(supportCase).toMatchObject({
        state: 'claimed',
        assigneeUid: 'staff_1',
        returnRequest: { status: 'answered' },
      });
      now = new Date('2026-12-25T12:00:00.000Z');
      expect(await returns.escalateOverdue()).toBe(0);
    });

    it('a devolução pela equipe espera o prazo ou a resposta', async () => {
      const item = await askedReturn();
      await expect(returns.pendingManualReturn(agent(), item.id)).rejects.toMatchObject({
        code: 'RETURN_STILL_OPEN',
      });
      now = new Date('2026-12-24T12:00:00.000Z');
      await returns.escalateOverdue();
      await desk.claim(lead, item.id);
      const { request } = await returns.pendingManualReturn(lead, item.id);
      expect(request.askedBy).toBe('staff_1');
      const done = await returns.finishManualReturn(lead, item.id, {
        reason: 'no_answer',
        note: '',
      });
      expect(done).toMatchObject({ outcome: 'returned_by_team', state: 'resolved' });
    });

    it('sem pedido, não há devolução pela equipe', async () => {
      const item = await claimed(lead);
      await expect(returns.pendingManualReturn(lead, item.id)).rejects.toMatchObject({
        code: 'RETURN_NOT_ASKED',
      });
    });

    it('resolver sem devolver encerra o pedido: o ingresso fica com quem recebeu', async () => {
      const item = await askedReturn();
      const done = await desk.reply(agent(), item.id, {
        text: 'Ela comprou de você.',
        thread: 'requester',
        after: 'resolve',
      });
      expect(done.returnRequest?.status).toBe('kept');
      await expect(cases.write(item.id, 'bia', 'oi')).rejects.toMatchObject({
        code: 'CASE_RESOLVED',
      });
    });
  });

  describe('reembolso por falha do app (decisão 5)', () => {
    it('recusa acima da alçada', async () => {
      const item = await claimed();
      const plan = { amountMinor: 50_001, limitMinor: 50_000 };
      await expect(refunds.plan(agent(), item.id, plan)).rejects.toMatchObject({
        code: 'REFUND_ABOVE_LIMIT',
        status: 403,
      });
      expect((await refunds.plan(agent(), item.id, { ...plan, amountMinor: 50_000 })).step).toBe(
        'execute'
      );
    });

    it('a partir de R$ 20.000 espera a segunda pessoa por 24 h', async () => {
      const approver = agent({ uid: 'a1', queues: ['support1', 'financeApprover'] });
      const second = agent({ uid: 'a2', queues: ['financeApprover'] });
      const item = await claimed(approver);
      const plan = { amountMinor: 2_000_000, limitMinor: null };
      expect((await refunds.plan(approver, item.id, plan)).step).toBe('awaiting_second_person');
      await refunds.requestApproval(approver, item.id, {
        amountMinor: 2_000_000,
        reason: 'ticket_not_issued',
      });
      await desk.claim(approver, item.id);
      expect((await refunds.plan(approver, item.id, plan)).step).toBe('confirm_alone');
      await desk.release(approver, item.id);
      await desk.claim(second, item.id);
      expect((await refunds.plan(second, item.id, plan)).step).toBe('execute');
      now = new Date('2026-12-24T12:00:01.000Z');
      expect((await refunds.plan(second, item.id, plan)).step).toBe('awaiting_second_person');
    });

    it('termina o caso uma vez só', async () => {
      const item = await claimed();
      const refund = { amountMinor: 36_900, reason: 'ticket_not_issued' as const };
      await refunds.finish(agent(), item.id, refund);
      const again = await refunds.finish(agent(), item.id, refund);
      expect(again.outcome).toBe('app_failure_refund');
      const types = (await store.listEvents(item.id, 20)).map((event) => event.type);
      expect(types.filter((type) => type === 'refunded')).toHaveLength(1);
    });
  });

  it('excluir a conta apaga a conversa da pessoa e mantém o caso sem ela (§7.5)', async () => {
    const item = await askedReturn();
    await cases.write(item.id, 'bia', 'É meu.');
    expect(await cases.erasePerson('bia')).toBe(1);
    expect(await store.listMessages(item.id, 'receiver', 10)).toEqual([]);
    expect(await store.listMessages(item.id, 'requester', 10)).toHaveLength(1);
    await cases.erasePerson('ana');
    const left = await desk.get(item.id);
    expect(JSON.stringify(left)).not.toMatch(/"ana"|"bia"/);
    expect(await store.listMessages(item.id, 'requester', 10)).toEqual([]);
  });

  describe('respostas prontas', () => {
    it('saem no idioma de quem pediu, com o ingresso e a compra', async () => {
      const { supportCase } = await cases.open(input());
      const [first] = readyRepliesOf(supportCase);
      expect(first?.id).toBe('not_transferred');
      expect(first?.text).toContain('O ingresso 2 ainda está com você');
      const [english] = readyRepliesOf({ ...supportCase, locale: 'en' });
      expect(english?.text).toContain('Ticket 2 is still with you');
    });

    it('nenhuma deixa um campo sem preencher', async () => {
      const { supportCase } = await cases.open(input());
      const codes = [
        'ticket_with_other',
        'refund_done',
        'ticket_link_expired',
        'payout_claim',
      ] as const;
      for (const locale of ['pt-BR', 'en', 'fr'] as const) {
        for (const code of codes) {
          const facts = { position: 3, username: 'bia', date: START, amountMinor: 36_900 };
          for (const reply of readyRepliesOf({ ...supportCase, locale, cause: { code, facts } })) {
            expect(reply.text).not.toMatch(/\{\{|\s{2,}|undefined/);
          }
        }
        const text = returnRequestTextOf(supportCase.subject, locale, {
          position: 2,
          dueAt: START,
        });
        expect(text).toContain('Réveillon na Praia');
        expect(text).not.toContain('{{');
      }
    });
  });
});
