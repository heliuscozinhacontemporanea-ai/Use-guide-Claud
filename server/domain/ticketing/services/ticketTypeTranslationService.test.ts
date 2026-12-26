import { beforeEach, describe, expect, it, vi } from 'vitest';

const translate = vi.hoisted(() => vi.fn());
vi.mock('../../translation', () => ({ translatePendingTextUseCase: translate }));

import type { TicketingPort } from '../ports/ticketingPort';
import { TicketTypeTranslationService } from './ticketTypeTranslationService';

const NOW = '2026-12-26T12:00:00.000Z';
const description = {
  source: { locale: 'pt-BR', text: 'Inclui drink', hash: 'h1' },
  translations: {},
};

describe('TicketTypeTranslationService (AGENTS.md §12.6)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('traduz os lotes da fila e pula o que ficou sem texto', async () => {
    const result = { status: 'translated', sourceHash: 'h1', translations: {} };
    translate.mockResolvedValue(result);
    const port = {
      listTicketTypesToTranslate: vi
        .fn()
        .mockResolvedValue([{ id: 't1', description, translationAttempts: 2 }, { id: 't2' }]),
      settleTicketTypeTranslation: vi.fn(),
    };
    const service = new TicketTypeTranslationService(
      port as unknown as TicketingPort,
      () => new Date(NOW)
    );
    await expect(service.translatePending()).resolves.toBe(2);
    expect(port.listTicketTypesToTranslate).toHaveBeenCalledWith(NOW, 20);
    expect(translate).toHaveBeenCalledExactlyOnceWith({ text: description, attempts: 2 });
    expect(port.settleTicketTypeTranslation).toHaveBeenCalledExactlyOnceWith('t1', result);
  });
});
