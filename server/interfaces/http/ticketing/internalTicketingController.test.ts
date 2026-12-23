import type { Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ expire: vi.fn(), escalate: vi.fn() }));
vi.mock(
  '../../../application/usecases/notifications/expireUnpaidTicketOrdersApplicationUseCase',
  () => ({ expireUnpaidTicketOrdersApplicationUseCase: m.expire })
);
vi.mock('../../../domain/casework', () => ({ escalateOverdueReturnsUseCase: m.escalate }));

import { InternalTicketingController } from './internalTicketingController';

function response() {
  const res = { status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  return res;
}

describe('job de 5 minutos (D54, decisão 4)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.expire.mockResolvedValue({ expired: 2 });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('expira pedidos e sobe as devoluções que passaram do prazo', async () => {
    m.escalate.mockResolvedValue(1);
    const res = response();
    await InternalTicketingController.expireOrders({} as never, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ status: 'success', expired: 2, escalatedReturns: 1 });
  });

  it('falha ao subir as devoluções não refaz a expiração: a próxima rodada tenta de novo', async () => {
    m.escalate.mockRejectedValue(new Error('indisponível'));
    const res = response();
    await InternalTicketingController.expireOrders({} as never, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ status: 'success', expired: 2, escalatedReturns: 0 });
  });

  it('falha na expiração responde 500, sem detalhe interno', async () => {
    m.expire.mockRejectedValue(new Error('segredo do banco'));
    const res = response();
    await InternalTicketingController.expireOrders({} as never, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(JSON.stringify(res.json.mock.calls)).not.toContain('segredo');
  });
});
