import type { Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthenticatedRequest } from '../../../infrastructure/auth/authenticatedRequest';

const m = vi.hoisted(() => ({ receive: vi.fn(), mine: vi.fn(), caseReceived: vi.fn() }));

vi.mock('../../../domain/casework', async () => {
  const { CaseworkError } = await import('../../../domain/casework/errors/caseworkError');
  return { CaseworkError, recordCasePixKeyReceivedUseCase: m.caseReceived };
});
vi.mock('../../../domain/payment', async () => {
  const { PaymentDomainError } = await import('../../../domain/payment/errors/paymentDomainError');
  const { toBuyerRecoveryView } = await import('../../../domain/payment/utils/refundRecoveryRules');
  return {
    PaymentDomainError,
    toBuyerRecoveryView,
    receiveRefundPixKeyUseCase: m.receive,
    listMyRefundRecoveriesUseCase: m.mine,
  };
});

import { recoveryNotFound } from '../../../domain/payment/errors/refundRecoveryErrors';
import { PIX_KEY_KINDS, type RefundRecovery } from '../../../domain/payment/types/refundRecovery';
import { RefundRecoveryController } from './refundRecoveryController';
import { PIX_KEY_KIND_VALUES } from './schemas/refundRecoverySchemas';

function response() {
  const res = { status: vi.fn(), json: vi.fn(), setHeader: vi.fn(), locals: {}, req: {} };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  return res;
}
const request = (overrides: Partial<AuthenticatedRequest>) =>
  ({ body: {}, params: {}, headers: {}, user: { uid: 'buyer-1' }, ...overrides }) as never;
const send = async (overrides: Partial<AuthenticatedRequest>) => {
  const res = response();
  await RefundRecoveryController.informPixKey(request(overrides), res as unknown as Response);
  return res;
};

const RECOVERY = {
  id: 'rr_ticket_rf-1',
  source: { kind: 'ticket', id: 'rf-1' },
  referenceType: 'ticket_order',
  referenceId: 'ord-1',
  paymentIntentId: 'pi_1',
  buyerUid: 'buyer-1',
  title: 'Festival das Dunas',
  amountMinor: 15_000,
  status: 'key_received',
  cause: 'bank',
  failedRefundIds: ['re_1'],
  requestedAt: '2027-01-02T12:00:00.000Z',
  failedAt: '2027-01-04T19:20:00.000Z',
  caseId: 'case-1',
  pixKey: {
    kind: 'email',
    value: { v: 1, kid: 'k', iv: 'i', tag: 't', ct: 'cifrado' },
    masked: 'a***@exemplo.com',
    receivedAt: '2027-01-04T21:02:00.000Z',
  },
  approval: null,
  payment: null,
} as unknown as RefundRecovery;

const VALID = { params: { id: RECOVERY.id }, body: { kind: 'email', value: 'ana@exemplo.com' } };

describe('RefundRecoveryController (D56)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.receive.mockResolvedValue(RECOVERY);
  });

  it('tipos de chave iguais aos do domínio, sem CPF', () => {
    expect([...PIX_KEY_KIND_VALUES]).toEqual([...PIX_KEY_KINDS]);
  });

  it('sem login 401; tipo fora da lista, vazio, campo extra ou id estranho 400', async () => {
    expect((await send({ ...VALID, user: undefined })).status).toHaveBeenCalledWith(401);
    for (const bad of [
      { ...VALID, body: { kind: 'cpf', value: '52998224725' } },
      { ...VALID, body: { kind: 'email', value: ' ' } },
      { ...VALID, body: { ...VALID.body, buyerUid: 'buyer-2' } },
      { ...VALID, body: { ...VALID.body, amountMinor: 1 } },
      { ...VALID, params: { id: '../orders/1' } },
    ]) {
      const res = await send(bad as never);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        error: expect.objectContaining({ code: 'VALIDATION_ERROR' }),
      });
    }
    expect(m.receive).not.toHaveBeenCalled();
  });

  it('reembolso de outra pessoa: 404, e o caso não muda (IDOR)', async () => {
    m.receive.mockRejectedValue(recoveryNotFound());
    const res = await send({ ...VALID, user: { uid: 'intruso' } as never });
    expect(m.receive).toHaveBeenCalledWith(RECOVERY.id, 'intruso', VALID.body);
    expect(res.status).toHaveBeenCalledWith(404);
    expect(m.caseReceived).not.toHaveBeenCalled();
  });

  it('com a chave, o caso volta para a equipe; a resposta traz só o que o comprador pode ver', async () => {
    const res = await send(VALID);
    expect(m.caseReceived).toHaveBeenCalledWith('case-1');
    expect(res.status).toHaveBeenCalledWith(200);
    const body = JSON.stringify(res.json.mock.calls[0]?.[0]);
    expect(body).toContain('a***@exemplo.com');
    for (const secret of ['cifrado', 'pi_1', 're_1', 'case-1', 'buyer-1', 'ana@exemplo.com']) {
      expect(body).not.toContain(secret);
    }
  });

  it('lista só os da própria pessoa, sem cache; falha inesperada não vaza detalhe', async () => {
    m.mine.mockResolvedValue([]);
    const res = response();
    await RefundRecoveryController.listMine(request({}), res as unknown as Response);
    expect(m.mine).toHaveBeenCalledWith('buyer-1');
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'private, no-store');

    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    m.mine.mockRejectedValue(new Error('firestore: índice ausente'));
    const failed = response();
    await RefundRecoveryController.listMine(request({}), failed as unknown as Response);
    expect(failed.status).toHaveBeenCalledWith(500);
    expect(JSON.stringify(failed.json.mock.calls)).not.toContain('índice');
  });
});
