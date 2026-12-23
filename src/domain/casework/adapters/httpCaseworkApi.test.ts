import { beforeEach, describe, expect, it, vi } from 'vitest';

const request = vi.hoisted(() => vi.fn(async (_path: string, _init?: RequestInit) => ({})));
vi.mock('../../../shared/infrastructure/firebase/staffApiFetch', () => ({
  staffApiRequest: request,
  jsonBody: (method: string, body: unknown) => ({ method, body: JSON.stringify(body) }),
}));

const { HttpCaseworkApi } = await import('./httpCaseworkApi');

const order = { type: 'ticket_order', id: 'order-1', code: 'UG-7K4M-9XWR' } as const;
type Api = InstanceType<typeof HttpCaseworkApi>;

describe('HttpCaseworkApi', () => {
  beforeEach(() => request.mockClear());

  it('a busca vai no corpo: nome e telefone nunca entram no endereço (§7.5)', async () => {
    await new HttpCaseworkApi().search('ana@exemplo.com');
    expect(request).toHaveBeenCalledWith('/searches', {
      method: 'POST',
      body: '{"text":"ana@exemplo.com"}',
    });
  });

  it('lista e abre com GET, com o cursor e o id escapados', async () => {
    const api = new HttpCaseworkApi();
    await api.listCases('mine', { limit: 20 });
    await api.listCases('queue', { limit: 20, cursor: 'c/2' });
    await api.getCase('a/b');
    expect(request.mock.calls).toEqual([
      ['/cases?view=mine&limit=20'],
      ['/cases?view=queue&limit=20&cursor=c%2F2'],
      ['/cases/a%2Fb'],
    ]);
  });

  it.each<[string, (api: Api) => Promise<unknown>, string, unknown]>([
    ['claim', (api) => api.claim('c1'), '/cases/c1/claim', {}],
    ['release', (api) => api.release('c1'), '/cases/c1/release', {}],
    ['reopen', (api) => api.reopen('c1', 'requested'), '/cases/c1/reopen', { reason: 'requested' }],
    [
      'reply',
      (api) => api.reply('c1', { text: 'Oi', thread: 'requester', after: 'resolve' }),
      '/cases/c1/replies',
      { text: 'Oi', thread: 'requester', after: 'resolve' },
    ],
    [
      'forward',
      (api) => api.forward('c1', { to: 'support2', reason: 'money', note: '' }),
      '/cases/c1/forward',
      { to: 'support2', reason: 'money', note: '' },
    ],
    [
      'askReturn',
      (api) => api.askReturn('c1', { position: 3, hours: 24, reason: 'wrong_person' }),
      '/cases/c1/return-requests',
      { position: 3, hours: 24, reason: 'wrong_person' },
    ],
    [
      'returnByTeam',
      (api) => api.returnByTeam('c1', { reason: 'no_answer', note: '' }),
      '/cases/c1/manual-return',
      { reason: 'no_answer', note: '' },
    ],
    [
      'reportFailure',
      (api) => api.reportFailure('c1', 'QR em branco'),
      '/cases/c1/incidents',
      { note: 'QR em branco' },
    ],
    ['fixIncident', (api) => api.fixIncident('c1', 'Feito'), '/cases/c1/fix', { note: 'Feito' }],
    [
      'refundAppFailure',
      (api) => api.refundAppFailure('c1', { reason: 'other', note: 'QR em branco' }),
      '/cases/c1/app-failure-refunds',
      { reason: 'other', note: 'QR em branco' },
    ],
    [
      'openRecord com motivo',
      (api) => api.openRecord(order, 'fraud_check'),
      '/record-openings',
      { type: 'ticket_order', id: 'order-1', reason: 'fraud_check' },
    ],
    [
      'openRecord sem motivo',
      (api) => api.openRecord(order),
      '/record-openings',
      { type: 'ticket_order', id: 'order-1' },
    ],
    [
      'recordContact',
      (api) => api.recordContact(order, { topic: 'refund', channel: 'phone', note: 'Ligou' }),
      '/cases',
      { type: 'ticket_order', id: 'order-1', topic: 'refund', channel: 'phone', note: 'Ligou' },
    ],
  ])('%s envia só o que o servidor aceita', async (_name, run, path, body) => {
    await run(new HttpCaseworkApi());
    const [sentPath, init] = request.mock.calls[0] ?? [];
    expect(sentPath).toBe(path);
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual(body);
  });
});
