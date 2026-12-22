import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiRequestError } from '../../../shared/infrastructure/firebase/apiResponse';

const fetchApi = vi.hoisted(() => vi.fn());
vi.mock('../../../shared/infrastructure/firebase/firebaseApiFetch', () => ({
  firebaseApiFetch: fetchApi,
}));

const { HttpEventsAdapter } = await import('./httpEventsAdapter');

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const adapter = new HttpEventsAdapter();

describe('HttpEventsAdapter', () => {
  beforeEach(() => fetchApi.mockReset());

  it('evento ou datas inexistentes viram vazio, sem erro', async () => {
    fetchApi.mockResolvedValue(json(404, { error: { code: 'NOT_FOUND', message: 'x' } }));
    await expect(adapter.getEventListingById('ev1')).resolves.toBeNull();
    await expect(adapter.listEventOccurrences('ev1')).resolves.toEqual([]);
  });

  it('datas canceladas saem e o resto fica em ordem', async () => {
    fetchApi.mockResolvedValue(
      json(200, {
        data: [
          { id: 'b', status: 'scheduled', startsAt: '2027-01-02T10:00:00.000Z' },
          { id: 'c', status: 'canceled', startsAt: '2027-01-01T08:00:00.000Z' },
          { id: 'a', status: 'scheduled', startsAt: '2027-01-01T10:00:00.000Z' },
        ],
      })
    );
    const list = await adapter.listEventOccurrences('ev1');
    expect(list.map((occ) => occ.id)).toEqual(['a', 'b']);
  });

  it('erro ao mexer numa data vira ApiRequestError com o código, sem frase do adapter', async () => {
    fetchApi.mockResolvedValue(new Response('', { status: 503 }));
    const failure = adapter.deletePartnerEventOccurrence('ev1', 'oc1');
    await expect(failure).rejects.toBeInstanceOf(ApiRequestError);
    await expect(failure).rejects.toMatchObject({
      code: 'INTERNAL_ERROR',
      serverMessage: undefined,
    });

    fetchApi.mockResolvedValue(
      json(409, { error: { code: 'OCCURRENCE_HAS_SALES', message: 'A data já tem vendas.' } })
    );
    await expect(adapter.cancelPartnerEventOccurrence('ev1', 'oc1', 'chuva')).rejects.toMatchObject(
      { code: 'OCCURRENCE_HAS_SALES', message: 'OCCURRENCE_HAS_SALES' }
    );
  });
});
