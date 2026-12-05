import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({ buyers: vi.fn(), partners: vi.fn() }));

vi.mock(
  '../../../application/usecases/notifications/sendServiceRemindersApplicationUseCase',
  () => ({ sendServiceRemindersApplicationUseCase: m.buyers })
);
vi.mock(
  '../../../application/usecases/notifications/sendPartnerDayRemindersApplicationUseCase',
  () => ({ sendPartnerDayRemindersApplicationUseCase: m.partners })
);
vi.mock('../../../domain/notifications', () => ({
  dispatchPushNotificationsUseCase: vi.fn(),
  enqueueDailySalesDigestUseCase: vi.fn(),
}));

import { runWithLogContext } from '../../../infrastructure/logging/structuredLog';
import { InternalNotificationsController } from './internalNotificationsController';

function response() {
  const res = { status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  return res;
}

describe('InternalNotificationsController.reminders', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('roda os lembretes do comprador e os avisos do dia do parceiro (D41)', async () => {
    m.buyers.mockResolvedValue({ sent: 2 });
    m.partners.mockResolvedValue({ slots: 1, rentals: 0, gates: 2, summaries: 0 });
    const res = response();
    await InternalNotificationsController.reminders({} as Request, res as unknown as Response);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      data: { sent: 2, partners: { slots: 1, rentals: 0, gates: 2, summaries: 0 } },
    });
  });

  it('falha: 500 no formato padrão, com requestId e sem detalhe interno', async () => {
    m.buyers.mockResolvedValue({ sent: 0 });
    m.partners.mockRejectedValue(new Error('Firestore: índice ausente em bookings'));
    const res = response();
    await runWithLogContext({ requestId: 'req-1' }, () =>
      InternalNotificationsController.reminders({} as Request, res as unknown as Response)
    );
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'PUSH_JOB_FAILED',
        message: 'Falha ao enviar notificações.',
        requestId: 'req-1',
      },
    });
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain('índice ausente');
  });
});
