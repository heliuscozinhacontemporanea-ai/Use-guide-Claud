import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { EventsPort } from '../ports/eventsPort';
import type { EventListing, EventOccurrence } from '../types/eventTypes';
import { EventOccurrencesService } from './eventOccurrencesService';
import { EventsService } from './eventsService';

function createMockPort(): EventsPort {
  return {
    createListing: vi.fn(),
    getListingById: vi.fn(),
    listPublicListings: vi.fn(),
    listAllListings: vi.fn(),
    listListingsByOwner: vi.fn(),
    updateListing: vi.fn(),
    deleteListing: vi.fn(),
    updateRatingSummary: vi.fn(),
    updateVerificationByEstablishment: vi.fn(),
    updatePlaceByEstablishment: vi.fn(),
    countOpenListingsByEstablishment: vi.fn(),
    createOccurrence: vi.fn(),
    getOccurrenceById: vi.fn(),
    listOccurrencesByListingId: vi.fn(),
    updateOccurrence: vi.fn(),
    deleteOccurrence: vi.fn(),
    createAuditLog: vi.fn().mockResolvedValue({
      id: 'log-1',
      actorId: 'u1',
      actorType: 'partner',
      resourceType: 'event',
      resourceId: 'ev-1',
      action: 'test',
      timestamp: '2026-06-01T12:00:00.000Z',
    }),
  };
}

const sampleListing: EventListing = {
  id: 'ev-1',
  ownerId: 'partner-1',
  partnerId: 'partner-1',
  title: 'Show Pôr do Sol',
  name: 'Show Pôr do Sol',
  description: 'Evento musical na duna',
  category: 'shows',
  eventCategory: 'shows',
  coverImage: 'https://example.com/cover.jpg',
  image: 'https://example.com/cover.jpg',
  images: ['https://example.com/cover.jpg'],
  visibility: 'public',
  status: 'published',
  isActive: true,
  organizerId: 'partner-1',
  location: { name: 'Jericoacoara' },
  salesPolicy: {
    cancellationPolicy: 'flexible',
    serviceFeeMode: 'pass_to_buyer',
    allowTicketTransfer: true,
  },
  entryType: 'gratuito',
  pricingMode: 'free',
  date: '2026-08-10T18:00:00.000Z',
  endDate: '2026-08-10T22:00:00.000Z',
  createdAt: '2026-06-01T12:00:00.000Z',
  updatedAt: '2026-06-01T12:00:00.000Z',
};

const sampleOccurrence: EventOccurrence = {
  id: 'occ-1',
  eventListingId: 'ev-1',
  startsAt: '2026-08-10T18:00:00.000Z',
  endsAt: '2026-08-10T22:00:00.000Z',
  status: 'scheduled',
  capacity: 150,
  createdAt: '2026-06-01T12:00:00.000Z',
  updatedAt: '2026-06-01T12:00:00.000Z',
};

describe('EventsService', () => {
  let port: EventsPort;
  let service: EventsService;
  let occurrences: EventOccurrencesService;

  beforeEach(() => {
    port = createMockPort();
    service = new EventsService(port);
    occurrences = new EventOccurrencesService(port);
  });

  it('creates an EventListing and its initial EventOccurrences with audit log', async () => {
    vi.mocked(port.createListing).mockResolvedValue(sampleListing);
    vi.mocked(port.createOccurrence).mockResolvedValue(sampleOccurrence);

    const result = await service.createListing(
      { uid: 'partner-1', admin: false },
      {
        title: 'Show Pôr do Sol',
        name: 'Show Pôr do Sol',
        description: 'Evento musical na duna',
        category: 'shows',
        eventCategory: 'shows',
        coverImage: 'https://example.com/cover.jpg',
        image: 'https://example.com/cover.jpg',
        images: ['https://example.com/cover.jpg'],
        visibility: 'public',
        status: 'published',
        isActive: true,
        organizerId: 'partner-1',
        location: { name: 'Jericoacoara' },
        salesPolicy: {
          cancellationPolicy: 'flexible',
          serviceFeeMode: 'pass_to_buyer',
          allowTicketTransfer: true,
        },
        occurrences: [
          {
            startsAt: '2026-08-10T18:00:00.000Z',
            endsAt: '2026-08-10T22:00:00.000Z',
            capacity: 150,
          },
        ],
      }
    );

    expect(result.listing.id).toBe('ev-1');
    expect(result.occurrences).toHaveLength(1);
    expect(port.createOccurrence).toHaveBeenCalledWith(
      expect.objectContaining({
        eventListingId: 'ev-1',
        capacity: 150,
      })
    );
    expect(port.createAuditLog).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'event.created',
        resourceId: 'ev-1',
      })
    );
  });

  it('blocks non-owner partner from updating another partner listing', async () => {
    vi.mocked(port.getListingById).mockResolvedValue(sampleListing);

    await expect(
      service.updateListing({ uid: 'partner-other', admin: false }, 'ev-1', {
        title: 'Tentativa Inválida',
      })
    ).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });

  it('archives listing instead of physical delete when commercial history exists', async () => {
    vi.mocked(port.getListingById).mockResolvedValue(sampleListing);
    vi.mocked(port.updateListing).mockResolvedValue({
      ...sampleListing,
      status: 'archived',
      isActive: false,
    });

    const result = await service.deleteOrArchiveListing(
      { uid: 'partner-1', admin: false },
      'ev-1',
      true
    );

    expect(result.mode).toBe('archived');
    expect(port.deleteListing).not.toHaveBeenCalled();
    expect(port.updateListing).toHaveBeenCalledWith('ev-1', {
      status: 'archived',
      isActive: false,
    });
  });

  it('prevents reducing occurrence capacity below committed tickets count', async () => {
    vi.mocked(port.getOccurrenceById).mockResolvedValue(sampleOccurrence);
    vi.mocked(port.getListingById).mockResolvedValue(sampleListing);

    await expect(
      occurrences.updateOccurrence(
        { uid: 'partner-1', admin: false },
        'occ-1',
        { capacity: 20 },
        50
      )
    ).rejects.toMatchObject({
      code: 'UNPROCESSABLE_ENTITY',
      reason: 'CAPACITY_BELOW_SOLD',
    });
  });

  it('sessão com vendas não muda de data pela edição: o código manda adiar (D27)', async () => {
    vi.mocked(port.getOccurrenceById).mockResolvedValue(sampleOccurrence);
    vi.mocked(port.getListingById).mockResolvedValue(sampleListing);

    await expect(
      occurrences.updateOccurrence(
        { uid: 'partner-1', admin: false },
        'occ-1',
        { startsAt: '2030-01-01T20:00:00.000Z', endsAt: '2030-01-01T23:00:00.000Z' },
        5
      )
    ).rejects.toMatchObject({ code: 'UNPROCESSABLE_ENTITY', reason: 'SESSION_DATE_LOCKED' });
    expect(port.updateOccurrence).not.toHaveBeenCalled();
  });

  it('conta só os eventos não arquivados do estabelecimento', async () => {
    vi.mocked(port.countOpenListingsByEstablishment).mockResolvedValue(2);
    await expect(service.countOpenEstablishmentEvents('item-1')).resolves.toBe(2);
    await expect(service.countOpenEstablishmentEvents(' ')).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
    });
  });

  it('postpones an occurrence by creating a linked replacement occurrence', async () => {
    vi.mocked(port.getOccurrenceById).mockResolvedValue(sampleOccurrence);
    vi.mocked(port.getListingById).mockResolvedValue(sampleListing);
    vi.mocked(port.createOccurrence).mockResolvedValue({
      ...sampleOccurrence,
      id: 'occ-2',
      startsAt: '2026-08-17T18:00:00.000Z',
      endsAt: '2026-08-17T22:00:00.000Z',
      rescheduledFromOccurrenceId: 'occ-1',
    });
    vi.mocked(port.updateOccurrence).mockResolvedValue({
      ...sampleOccurrence,
      status: 'postponed',
      rescheduledToOccurrenceId: 'occ-2',
      postponementReason: 'Chuva forte',
    });

    const result = await occurrences.postponeOccurrence(
      { uid: 'partner-1', admin: false },
      'occ-1',
      {
        startsAt: '2026-08-17T18:00:00.000Z',
        endsAt: '2026-08-17T22:00:00.000Z',
        reason: 'Chuva forte',
      }
    );

    expect(result.newOccurrence.id).toBe('occ-2');
    expect(result.postponedOccurrence.status).toBe('postponed');
    expect(result.postponedOccurrence.rescheduledToOccurrenceId).toBe('occ-2');
  });

  it.each([
    [false, 'partner'],
    [true, 'admin'],
  ])('cancelar a data grava quem cancelou (B145): equipe=%s → %s', async (admin, canceledBy) => {
    vi.mocked(port.getOccurrenceById).mockResolvedValue(sampleOccurrence);
    vi.mocked(port.getListingById).mockResolvedValue(sampleListing);
    vi.mocked(port.updateOccurrence).mockResolvedValue({ ...sampleOccurrence, status: 'canceled' });

    await occurrences.cancelOccurrence(
      { uid: admin ? 'admin-1' : 'partner-1', admin },
      sampleOccurrence.id
    );

    expect(port.updateOccurrence).toHaveBeenCalledWith(
      sampleOccurrence.id,
      expect.objectContaining({ status: 'canceled', canceledBy })
    );
  });

  it('preserves original ownerId when Admin updates an EventListing', async () => {
    vi.mocked(port.getListingById).mockResolvedValue(sampleListing);
    vi.mocked(port.updateListing).mockResolvedValue({
      ...sampleListing,
      title: 'Show Atualizado pelo Admin',
      ownerId: sampleListing.ownerId,
    });

    const updated = await service.updateListing(
      { uid: 'admin-master', admin: true, role: 'admin' },
      'ev-1',
      {
        title: 'Show Atualizado pelo Admin',
        ownerId: 'hijacked-owner',
      } as unknown as Parameters<typeof service.updateListing>[2]
    );

    expect(port.updateListing).toHaveBeenCalledWith(
      'ev-1',
      expect.not.objectContaining({
        ownerId: 'hijacked-owner',
      })
    );
    expect(updated.ownerId).toBe('partner-1');
  });

  it('publicar grava a data só na primeira vez; o cliente não escolhe a data', async () => {
    const owner = { uid: 'partner-1', admin: false };
    vi.mocked(port.updateListing).mockResolvedValue(sampleListing);
    vi.mocked(port.getListingById).mockResolvedValue({ ...sampleListing, status: 'draft' });
    await service.publishListing(owner, 'ev-1');
    expect(port.updateListing).toHaveBeenLastCalledWith(
      'ev-1',
      expect.objectContaining({
        status: 'published',
        publishedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.*Z$/),
      })
    );

    // Pausado e publicado de novo: continua com a data da primeira publicação.
    vi.mocked(port.getListingById).mockResolvedValue({
      ...sampleListing,
      status: 'paused',
      publishedAt: '2026-09-01T12:00:00.000Z',
    });
    await service.publishListing(owner, 'ev-1');
    expect(vi.mocked(port.updateListing).mock.lastCall?.[1]).not.toHaveProperty('publishedAt');

    await service.updateListing(owner, 'ev-1', {
      title: 'Show',
      publishedAt: '2020-01-01T00:00:00.000Z',
    });
    expect(vi.mocked(port.updateListing).mock.lastCall?.[1]).not.toHaveProperty('publishedAt');
  });

  it('prevents changing establishmentId when event has commercial history', async () => {
    vi.mocked(port.getListingById).mockResolvedValue({
      ...sampleListing,
      establishmentId: 'est-original',
    });
    vi.mocked(port.updateListing).mockResolvedValue({
      ...sampleListing,
      establishmentId: 'est-original',
      title: 'Novo Nome',
    });

    await service.updateListing(
      { uid: 'partner-1', admin: false },
      'ev-1',
      {
        title: 'Novo Nome',
        establishmentId: 'est-hacked',
      } as unknown as Parameters<typeof service.updateListing>[2],
      { hasCommercialHistory: true }
    );

    expect(port.updateListing).toHaveBeenCalledWith(
      'ev-1',
      expect.not.objectContaining({
        establishmentId: 'est-hacked',
      })
    );
  });
});
