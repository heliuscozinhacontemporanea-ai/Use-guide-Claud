import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EmailRejectedError, EmailUnavailableError } from '../errors/emailErrors';
import type { EmailOutboxPort, EmailSenderPort } from '../ports/emailPorts';
import type { PurchaseEmailEntry } from '../types/emailTypes';
import { EmailDispatchService } from './emailDispatchService';

const NOW = new Date('2026-12-24T12:00:00.000Z');
const ENTRY: PurchaseEmailEntry = {
  id: 'purchase_confirmed_booking_b1',
  recipientUid: 'ana',
  kind: 'purchase_confirmed',
  purchase: { type: 'booking', id: 'b1' },
  createdAt: '2026-12-24T11:59:00.000Z',
  attempts: 0,
};
const MESSAGE = {
  sender: 'purchases' as const,
  to: 'x@example.com',
  subject: 's',
  html: 'h',
  text: 't',
};

describe('EmailDispatchService', () => {
  let outbox: { [K in keyof EmailOutboxPort]: ReturnType<typeof vi.fn> };
  let sender: { [K in keyof EmailSenderPort]: ReturnType<typeof vi.fn> };
  let service: EmailDispatchService;
  const compose = vi.fn();

  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    compose.mockReset().mockResolvedValue(MESSAGE);
    outbox = {
      enqueue: vi.fn(),
      claimDue: vi.fn().mockResolvedValue([ENTRY]),
      finish: vi.fn(),
      retryLater: vi.fn(),
      sentAt: vi.fn(),
      deleteAllForUser: vi.fn(),
    };
    sender = { isConfigured: vi.fn().mockReturnValue(true), send: vi.fn() };
    service = new EmailDispatchService(outbox as EmailOutboxPort, sender as EmailSenderPort);
  });

  it('envia com a chave da entrada e marca como enviado', async () => {
    expect(await service.dispatch(NOW, compose)).toEqual({ sent: 1, skipped: 0, failed: 0 });
    expect(sender.send).toHaveBeenCalledWith({ ...MESSAGE, idempotencyKey: ENTRY.id });
    expect(outbox.finish).toHaveBeenCalledWith(ENTRY.id, 'sent', NOW);
  });

  it('sem envio configurado, a fila espera', async () => {
    sender.isConfigured.mockReturnValue(false);
    expect(await service.dispatch(NOW, compose)).toEqual({ sent: 0, skipped: 0, failed: 0 });
    expect(outbox.claimDue).not.toHaveBeenCalled();
  });

  it('compra que mudou ou entrada parada há dias: não envia', async () => {
    compose.mockResolvedValueOnce(null);
    expect(await service.dispatch(NOW, compose)).toMatchObject({ skipped: 1 });
    outbox.claimDue.mockResolvedValue([{ ...ENTRY, createdAt: '2026-12-20T00:00:00.000Z' }]);
    expect(await service.dispatch(NOW, compose)).toMatchObject({ skipped: 1 });
    expect(sender.send).not.toHaveBeenCalled();
  });

  it('provedor fora do ar: tenta de novo mais tarde, até o limite', async () => {
    sender.send.mockRejectedValue(new EmailUnavailableError('status 503'));
    expect(await service.dispatch(NOW, compose)).toMatchObject({ failed: 1 });
    expect(outbox.retryLater).toHaveBeenCalledWith(
      ENTRY.id,
      1,
      new Date('2026-12-24T12:02:00.000Z')
    );
    outbox.claimDue.mockResolvedValue([{ ...ENTRY, attempts: 8 }]);
    await service.dispatch(NOW, compose);
    expect(outbox.finish).toHaveBeenCalledWith(ENTRY.id, 'failed', NOW);
  });

  it('mensagem recusada pelo provedor não é repetida', async () => {
    sender.send.mockRejectedValue(new EmailRejectedError(422));
    await service.dispatch(NOW, compose);
    expect(outbox.finish).toHaveBeenCalledWith(ENTRY.id, 'failed', NOW);
    expect(outbox.retryLater).not.toHaveBeenCalled();
  });
});
