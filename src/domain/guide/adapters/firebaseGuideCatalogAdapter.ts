import { subscribeToCollectionUseCase } from '../../database';
import { GuideCatalogPort, GuideCatalogSnapshot } from '../ports/guideCatalogPort';
import { parseCardSummary } from '../types/cardSummary';
import { type FeaturedListings, NO_FEATURED } from '../types/featuredListing';
import type { GuideDeclinedLink, GuideItem } from '../types/guide';

export function mapGuideItem(record: Record<string, unknown>): GuideItem {
  const category =
    record.category === 'event' ? 'event' : (record.category as GuideItem['category']);

  return {
    id: String(record.id ?? ''),
    contentType: category === 'event' ? 'event' : 'item',
    name: typeof record.name === 'string' ? record.name : '',
    description: typeof record.description === 'string' ? record.description : '',
    category,
    image: typeof record.image === 'string' ? record.image : '',
    images: Array.isArray(record.images)
      ? record.images.filter((value): value is string => typeof value === 'string')
      : [],
    location: typeof record.location === 'string' ? record.location : '',
    rating: typeof record.rating === 'number' ? record.rating : undefined,
    reviewCount: typeof record.reviewCount === 'number' ? record.reviewCount : undefined,
    cardSummary: parseCardSummary(record.cardSummary),
    googleMapsType: typeof record.googleMapsType === 'string' ? record.googleMapsType : undefined,
    mapLink: typeof record.mapLink === 'string' ? record.mapLink : undefined,
    instagramLink: typeof record.instagramLink === 'string' ? record.instagramLink : undefined,
    websiteLink: typeof record.websiteLink === 'string' ? record.websiteLink : undefined,
    bookingLink: typeof record.bookingLink === 'string' ? record.bookingLink : undefined,
    phone: typeof record.phone === 'string' ? record.phone : undefined,
    googleMapsLink: typeof record.googleMapsLink === 'string' ? record.googleMapsLink : undefined,
    address: typeof record.address === 'string' ? record.address : undefined,
    tags: Array.isArray(record.tags)
      ? record.tags.filter((value): value is string => typeof value === 'string')
      : undefined,
    partnerId: typeof record.partnerId === 'string' ? record.partnerId : undefined,
    ownerId: typeof record.ownerId === 'string' ? record.ownerId : undefined,
    establishmentId:
      typeof record.establishmentId === 'string' ? record.establishmentId : undefined,
    timeZone: typeof record.timeZone === 'string' ? record.timeZone : undefined,
    state: typeof record.state === 'string' ? record.state : undefined,
    city: typeof record.city === 'string' ? record.city : undefined,
    declinedLinks: Array.isArray(record.declinedLinks)
      ? record.declinedLinks.filter(
          (link): link is GuideDeclinedLink =>
            link === 'instagram' || link === 'website' || link === 'menu'
        )
      : undefined,
    publication:
      record.publication === 'draft' || record.publication === 'published'
        ? record.publication
        : undefined,
    publishedAt: typeof record.publishedAt === 'string' ? record.publishedAt : undefined,
    isVerified: typeof record.isVerified === 'boolean' ? record.isVerified : undefined,
    verifiedUntil:
      typeof record.verifiedUntil === 'string'
        ? record.verifiedUntil
        : record.verifiedUntil === null
          ? null
          : undefined,
    verificationType:
      record.verificationType === 'trial' ||
      record.verificationType === 'monthly' ||
      record.verificationType === 'semi-annual' ||
      record.verificationType === 'annual' ||
      record.verificationType === 'admin'
        ? record.verificationType
        : null,
    isVerificationSuspended:
      typeof record.isVerificationSuspended === 'boolean'
        ? record.isVerificationSuspended
        : undefined,
    operationalInfo:
      typeof record.operationalInfo === 'object' && record.operationalInfo !== null
        ? (record.operationalInfo as GuideItem['operationalInfo'])
        : undefined,
    isActive: record.isActive !== false,
    date: typeof record.date === 'string' ? record.date : undefined,
    endDate: typeof record.endDate === 'string' ? record.endDate : undefined,
    eventCategory: typeof record.eventCategory === 'string' ? record.eventCategory : undefined,
    customCategory: typeof record.customCategory === 'string' ? record.customCategory : undefined,
  };
}

export function isActiveEvent(event: GuideItem): boolean {
  if (event.isActive === false) {
    return false;
  }
  if (!event.date) {
    return false;
  }
  const start = new Date(event.date).getTime();
  if (Number.isNaN(start)) {
    return false;
  }
  if (!event.endDate) {
    return start >= Date.now();
  }
  const end = new Date(event.endDate).getTime();
  if (Number.isNaN(end)) {
    return false;
  }
  return end >= Date.now();
}

// Uma projeção por lista (7 hoje); o limite só protege a escuta (AGENTS.md §6.4).
const FEATURED_LISTS_LIMIT = 20;

// Teto igual ao do servidor (FEATURED_SLOTS_PER_LIST): valor fora disso é ignorado.
const MAX_SLOTS = 12;

/** `featuredListings/{lista}`: todos os assinantes de cada lista e as vagas por tela (D11). */
export function toFeaturedListings(
  records: Array<{ list?: string; listingIds?: unknown; slots?: unknown }>
): FeaturedListings {
  const pools: FeaturedListings['pools'] = {};
  let slots = 0;
  for (const record of records) {
    if (typeof record.list !== 'string' || !Array.isArray(record.listingIds)) continue;
    pools[record.list as keyof FeaturedListings['pools']] = record.listingIds.filter(
      (id): id is string => typeof id === 'string'
    );
    const recordSlots = record.slots;
    if (
      typeof recordSlots === 'number' &&
      Number.isInteger(recordSlots) &&
      recordSlots >= 0 &&
      recordSlots <= MAX_SLOTS
    ) {
      slots = recordSlots;
    }
  }
  return { pools, slots };
}

// Um documento por destino com curadoria (3 hoje); o limite só protege a escuta (AGENTS.md §6.4).
const DESTINATION_PHOTOS_LIMIT = 20;

/** `destinationPhotos/{slug}`: só fotos do Storage do app (https), nunca outro endereço. */
export function toDestinationPhotos(
  records: Array<{ id?: string; imageUrl?: unknown }>
): Record<string, string> {
  const photos: Record<string, string> = {};
  for (const record of records) {
    if (
      typeof record.id === 'string' &&
      typeof record.imageUrl === 'string' &&
      record.imageUrl.startsWith('https://')
    ) {
      photos[record.id] = record.imageUrl;
    }
  }
  return photos;
}

export class FirebaseGuideCatalogAdapter implements GuideCatalogPort {
  subscribe(
    onUpdate: (snapshot: GuideCatalogSnapshot) => void,
    onError: (error: Error) => void
  ): () => void {
    let items: GuideItem[] = [];
    let events: GuideItem[] = [];
    let featured: FeaturedListings = NO_FEATURED;
    let destinationPhotos: Record<string, string> = {};

    // Só avisa quando itens e eventos já chegaram uma vez: com a lista de eventos ainda vazia, um
    // link direto para um evento seria dado como "não encontrado" e perderia o endereço.
    let itemsReady = false;
    let eventsReady = false;
    const emit = () => {
      if (!itemsReady || !eventsReady) return;
      onUpdate({
        items,
        events,
        featured,
        destinationPhotos,
      });
    };

    const unsubscribeItems = subscribeToCollectionUseCase(
      'items',
      (records) => {
        // Perfil de produtor não é item do guia: só serve de vínculo para os eventos (decisão D9).
        // `isActive === true` no documento, como no servidor (sitemap e HTML), para os dois
        // mostrarem os mesmos anúncios (B76).
        items = records
          .filter((record) => record.isActive === true)
          .map(mapGuideItem)
          .filter((item) => item.category !== 'producer');
        itemsReady = true;
        emit();
      },
      onError,
      // Rascunho fica fora do guia (D34); a regra só libera publicados, e regra não é filtro.
      [{ field: 'publication', op: '==', value: 'published' }]
    );

    const unsubscribeEvents = subscribeToCollectionUseCase(
      'events',
      (records) => {
        events = records
          .map((record) =>
            mapGuideItem({
              ...record,
              category: 'event',
            })
          )
          .filter(isActiveEvent)
          .sort((a, b) => {
            const aTime = a.date ? new Date(a.date).getTime() : Number.MAX_SAFE_INTEGER;
            const bTime = b.date ? new Date(b.date).getTime() : Number.MAX_SAFE_INTEGER;
            return aTime - bTime;
          });
        eventsReady = true;
        emit();
      },
      onError,
      [
        { field: 'status', op: '==', value: 'published' },
        { field: 'visibility', op: '==', value: 'public' },
      ]
    );

    // Destaque é complemento da lista: se a leitura falhar, o catálogo segue sem as vagas.
    const unsubscribeFeatured = subscribeToCollectionUseCase<{
      list?: string;
      listingIds?: unknown;
      slots?: unknown;
    }>(
      'featuredListings',
      (records) => {
        featured = toFeaturedListings(records);
        emit();
      },
      (error) => {
        console.error('[FirebaseGuideCatalogAdapter.featured]', error);
        featured = NO_FEATURED;
        emit();
      },
      undefined,
      undefined,
      FEATURED_LISTS_LIMIT
    );

    // Foto trocada pelo admin é complemento: se a leitura falhar, ficam as fotos padrão.
    const unsubscribeDestinationPhotos = subscribeToCollectionUseCase<{
      id?: string;
      imageUrl?: unknown;
    }>(
      'destinationPhotos',
      (records) => {
        destinationPhotos = toDestinationPhotos(records);
        emit();
      },
      (error) => {
        console.error('[FirebaseGuideCatalogAdapter.destinationPhotos]', error);
        destinationPhotos = {};
        emit();
      },
      undefined,
      undefined,
      DESTINATION_PHOTOS_LIMIT
    );

    return () => {
      unsubscribeItems();
      unsubscribeEvents();
      unsubscribeFeatured();
      unsubscribeDestinationPhotos();
    };
  }
}
