import type { Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';

const m = vi.hoisted(() => ({
  invite: vi.fn(),
  listForOwner: vi.fn(),
  mine: vi.fn(),
  remove: vi.fn(),
  respond: vi.fn(),
  leave: vi.fn(),
  counts: vi.fn(),
}));

vi.mock('../../../application/usecases/gateStaff/inviteGateStaffApplicationUseCase', () => ({
  inviteGateStaffApplicationUseCase: m.invite,
}));
vi.mock('../../../application/usecases/gateStaff/listOwnerGateStaffApplicationUseCase', () => ({
  listOwnerGateStaffApplicationUseCase: m.listForOwner,
}));
vi.mock('../../../application/usecases/gateStaff/listMyGatesApplicationUseCase', () => ({
  listMyGatesApplicationUseCase: m.mine,
}));
vi.mock('../../../domain/gateStaff', async () => {
  const { GateStaffError } = await import('../../../domain/gateStaff/errors/gateStaffError');
  return {
    GateStaffError,
    removeGateStaffUseCase: m.remove,
    respondGateStaffInviteUseCase: m.respond,
    leaveGateStaffUseCase: m.leave,
  };
});
vi.mock('../../../domain/ticketing', async () => {
  const { TicketingDomainError } = await import(
    '../../../domain/ticketing/errors/ticketingDomainError'
  );
  return { TicketingDomainError, getGateCountsUseCase: m.counts };
});
vi.mock('../../../domain/users', async () => {
  const { UsernameError } = await import('../../../domain/users/errors/usernameError');
  return { UsernameError };
});
vi.mock('../../../infrastructure/logging/structuredLog', () => ({
  currentLogContext: () => ({ requestId: 'req-1' }),
}));

import { GateStaffError } from '../../../domain/gateStaff/errors/gateStaffError';
import { TicketingDomainError } from '../../../domain/ticketing/errors/ticketingDomainError';
import { GateStaffController } from './gateStaffController';

function response() {
  const res = { status: vi.fn(), json: vi.fn(), setHeader: vi.fn() };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  return res;
}

function request(
  user?: { uid: string },
  { body = {}, params = {} }: { body?: unknown; params?: unknown } = {}
): AuthenticatedRequest {
  return { body, params, user } as never;
}

const errorBody = (res: ReturnType<typeof response>) => res.json.mock.calls[0]?.[0];

describe('GateStaffController', () => {
  beforeEach(() => vi.clearAllMocks());

  it('401 sem login, no formato único com requestId', async () => {
    const res = response();
    await GateStaffController.mine(request(), res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(errorBody(res)).toEqual({
      error: { code: 'UNAUTHENTICATED', message: 'Faça login.', requestId: 'req-1' },
    });
    expect(m.mine).not.toHaveBeenCalled();
  });

  it('convite: 201 com o dono logado; campo extra no corpo vira 400 VALIDATION_ERROR', async () => {
    m.invite.mockResolvedValue({ id: 'g1' });
    const ok = response();
    await GateStaffController.invite(
      request({ uid: 'dono' }, { body: { scopeType: 'event', scopeId: 'ev1', username: 'ana' } }),
      ok as unknown as Response
    );
    expect(m.invite).toHaveBeenCalledWith('dono', { type: 'event', id: 'ev1' }, 'ana');
    expect(ok.status).toHaveBeenCalledWith(201);
    expect(ok.setHeader).toHaveBeenCalledWith('Cache-Control', 'private, no-store');

    const extra = response();
    await GateStaffController.invite(
      request(
        { uid: 'dono' },
        { body: { scopeType: 'event', scopeId: 'ev1', username: 'ana', ownerId: 'x' } }
      ),
      extra as unknown as Response
    );
    expect(extra.status).toHaveBeenCalledWith(400);
    expect(errorBody(extra).error.code).toBe('VALIDATION_ERROR');
  });

  it('erro da equipe da portaria mantém o status e o código', async () => {
    m.remove.mockRejectedValue(
      new GateStaffError('GATE_STAFF_NOT_FOUND', 'Pessoa não encontrada.')
    );
    const res = response();
    await GateStaffController.remove(
      request({ uid: 'dono' }, { params: { memberId: 'g1' } }),
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(404);
    expect(errorBody(res).error).toMatchObject({
      code: 'GATE_STAFF_NOT_FOUND',
      requestId: 'req-1',
    });
  });

  it('data de outro evento responde como inexistente (A01)', async () => {
    m.counts.mockRejectedValue(new TicketingDomainError('FORBIDDEN', 'Sem permissão.'));
    const res = response();
    await GateStaffController.counts(
      request({ uid: 'outra' }, { params: { occurrenceId: 'occ-1' } }),
      res as unknown as Response
    );
    expect(res.status).toHaveBeenCalledWith(404);
    expect(errorBody(res).error).toMatchObject({
      code: 'NOT_FOUND',
      message: 'Data não encontrada.',
    });
  });

  it('falha inesperada: 500 sem detalhe interno e log sem a mensagem do erro', async () => {
    m.mine.mockRejectedValue(new Error('firestore down at /gateStaff/x'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const res = response();
    await GateStaffController.mine(request({ uid: 'ana' }), res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(JSON.stringify(errorBody(res))).not.toContain('firestore');
    expect(log).toHaveBeenCalledWith(
      { domain: 'gateStaff', operation: 'gateStaff.mine' },
      'falhou',
      { name: 'Error' }
    );
  });
});
