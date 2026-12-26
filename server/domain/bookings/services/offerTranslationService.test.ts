import { beforeEach, describe, expect, it, vi } from 'vitest';

const translate = vi.hoisted(() => vi.fn());
vi.mock('../../translation', async () => ({
  ...(await import('../../translation/utils/translatedText')),
  translatePendingTextUseCase: translate,
}));

import { InMemoryBookingsAdapter } from '../adapters/inMemoryBookingsAdapter';
import type { BookableOffer } from '../types/bookingTypes';
import { OfferTranslationService } from './offerTranslationService';

const NOW = '2026-12-26T12:00:00.000Z';
const FR = { fr: { text: 'Eau comprise', sourceHash: 'h1', updatedAt: NOW } };

function setup(over: Partial<BookableOffer> = {}) {
  const port = new InMemoryBookingsAdapter();
  port.offers.set('o1', {
    id: 'o1',
    guideItemId: 'item-1',
    ownerId: 'p1',
    partnerId: 'p1',
    kind: 'tour',
    title: { 'pt-BR': 'Passeio' },
    serviceFeeMode: 'pass_to_buyer',
    status: 'published',
    pricing: { currency: 'BRL', priceOptions: [] },
    cancellationPolicy: 'moderate',
    maxParticipantsPerBooking: 6,
    requiresParticipantNames: false,
    description: { source: { locale: 'pt-BR', text: 'Inclui água', hash: 'h1' }, translations: {} },
    translationDueAt: '2026-12-26T11:59:00.000Z',
    translationAttempts: 0,
    createdAt: NOW,
    updatedAt: NOW,
    ...over,
  });
  return { port, service: new OfferTranslationService(port, () => new Date(NOW)) };
}

describe('OfferTranslationService (AGENTS.md §12.6)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('oferta à venda: grava a tradução, sai da fila e atualiza o que o comprador lê', async () => {
    translate.mockResolvedValue({ status: 'translated', sourceHash: 'h1', translations: FR });
    const { port, service } = setup();
    const publish = vi.spyOn(port, 'upsertPublicOfferProjection');
    await expect(service.translatePending()).resolves.toBe(1);
    expect(port.offers.get('o1')).toMatchObject({
      description: { translations: FR },
      translationDueAt: null,
    });
    expect(publish).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'o1',
        description: expect.objectContaining({ translations: FR }),
      })
    );
    await expect(service.translatePending()).resolves.toBe(0);
  });

  it('rascunho não aparece para o comprador; falha volta mais tarde', async () => {
    translate.mockResolvedValue({ status: 'translated', sourceHash: 'h1', translations: FR });
    const draft = setup({ status: 'draft' });
    const publish = vi.spyOn(draft.port, 'upsertPublicOfferProjection');
    await draft.service.translatePending();
    expect(publish).not.toHaveBeenCalled();

    const retryAt = '2026-12-26T12:05:00.000Z';
    translate.mockResolvedValue({ status: 'failed', retryAt, attempts: 1 });
    const failed = setup();
    await failed.service.translatePending();
    expect(failed.port.offers.get('o1')).toMatchObject({
      description: { translations: {} },
      translationDueAt: retryAt,
      translationAttempts: 1,
    });
  });
});
