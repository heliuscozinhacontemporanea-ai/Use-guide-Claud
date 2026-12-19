import { describe, expect, it } from 'vitest';
import { ApiRequestError, readApiBody, readApiData } from './apiResponse';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const failure = async (response: Response) => {
  try {
    await readApiBody(response);
  } catch (error) {
    return error as ApiRequestError;
  }
  throw new Error('deveria falhar');
};

describe('readApiBody', () => {
  it('erro no formato único vira ApiRequestError com o código e a frase do servidor', async () => {
    const error = await failure(
      json(409, { error: { code: 'CONFLICT', message: 'Os últimos ingressos acabaram.' } })
    );
    expect(error).toBeInstanceOf(ApiRequestError);
    expect(error.code).toBe('CONFLICT');
    expect(error.message).toBe('CONFLICT');
    expect(error.serverMessage).toBe('Os últimos ingressos acabaram.');
  });

  it('sem código estável, sem corpo ou com corpo que não é JSON, vira INTERNAL_ERROR sem frase', async () => {
    for (const response of [
      json(500, { error: { code: 'lower_case' } }),
      json(502, null),
      new Response('<html>Bad gateway</html>', { status: 502 }),
    ]) {
      const error = await failure(response);
      expect(error.code).toBe('INTERNAL_ERROR');
      expect(error.serverMessage).toBeUndefined();
    }
  });

  it('erro só com texto guarda o texto como frase do servidor', async () => {
    const error = await failure(json(400, { error: 'Pedido inválido.' }));
    expect(error.code).toBe('INTERNAL_ERROR');
    expect(error.serverMessage).toBe('Pedido inválido.');
  });

  it('204 e corpo vazio devolvem objeto vazio', async () => {
    await expect(readApiBody(new Response(null, { status: 204 }))).resolves.toEqual({});
    await expect(readApiBody(new Response('', { status: 200 }))).resolves.toEqual({});
  });
});

describe('readApiData', () => {
  it('devolve o data do envelope ou o corpo sem envelope', async () => {
    await expect(readApiData(json(200, { data: [1, 2] }))).resolves.toEqual([1, 2]);
    await expect(readApiData(json(200, { ticketId: 't1' }))).resolves.toEqual({ ticketId: 't1' });
    await expect(readApiData(json(200, { data: null }))).resolves.toBeNull();
  });
});
