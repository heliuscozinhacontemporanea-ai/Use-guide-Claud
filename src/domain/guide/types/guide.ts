import type { ListingCardSummary } from './cardSummary';

export interface GuideItemOperationalInfo {
  /** Passeio, translado e aluguel (decisão D9). */
  itinerary?: string;
  includes?: string[];
  transferRoutes?: Array<{ from: string; to: string }>;
  vehicleTypes?: string[];
  luggageInfo?: string;
  tags?: string[];
  cuisineType?: string;
  subcategory?: string;
  amenities?: string[] | string;
  amenitiesRestaurant?: string[] | string;
  additionalServices?: string[] | string;
  mealTypes?: string[] | string;
  activities?: string[] | string;
  services?: string[] | string;
  languages?: string[] | string;
  menuLink?: string;
  access?: string;
  breakfast?: {
    serves?: boolean;
    types?: string[];
    included?: boolean;
    price?: string;
  };
  checkIn?: {
    from: string;
    to: string;
  };
  checkOut?: {
    from: string;
    to: string;
  };
  childrenAllowed?: boolean;
  petsPolicy?: string;
  petsExtraCost?: string;
  operatingHours?: Record<
    string,
    {
      open: string;
      close: string;
      closed: boolean;
    }
  >;
}

/** `producer`: perfil de produtor de eventos; não aparece nas listagens do guia (decisão D9). */
export type GuideItemCategory =
  | 'restaurant'
  | 'sight'
  | 'tour'
  | 'tips'
  | 'hotel'
  | 'transfer'
  | 'rental'
  | 'producer';

export type GuideContentType = 'item' | 'event';

export type EventEntryType = 'pago' | 'gratuito';

export type GuideDeclinedLink = 'instagram' | 'website' | 'menu';

export interface GuideItem {
  id: string;
  contentType?: GuideContentType;
  name: string;
  description: string;
  category: GuideItemCategory | 'event';
  image: string;
  images?: string[];
  location: string;
  rating?: number;
  reviewCount?: number;
  /** "A partir de", duração e cancelamento do cartão de vitrine (D37 item 10). */
  cardSummary?: ListingCardSummary;
  googleMapsType?: string;
  mapLink?: string;
  instagramLink?: string;
  websiteLink?: string;
  bookingLink?: string;
  phone?: string;
  googleMapsLink?: string;
  address?: string;
  tags?: string[];
  partnerId?: string;
  ownerId?: string;
  establishmentId?: string;
  /** Fuso e cidade do estabelecimento (D28): a hora do evento é a do lugar. */
  timeZone?: string;
  /** Estado (UF) e cidade do estabelecimento (D28). */
  state?: string;
  city?: string;
  isVerified?: boolean;
  verifiedUntil?: string | null;
  isVerificationSuspended?: boolean;
  verificationType?: 'trial' | 'monthly' | 'semi-annual' | 'annual' | 'admin' | null;
  operationalInfo?: GuideItemOperationalInfo;
  /** Links que o dono marcou como "Não tenho" (escolhas da F1, D34). */
  declinedLinks?: GuideDeclinedLink[];
  /** Rascunho ou no guia (D34); só o dono e o admin leem o rascunho. */
  publication?: 'draft' | 'published';
  /** Primeira publicação, ISO 8601 em UTC (gravada pelo servidor): decide o "Novo no Use Guide". */
  publishedAt?: string;
  isActive?: boolean;
  date?: string;
  endDate?: string;
  eventCategory?: string;
  customCategory?: string;
  entryType?: EventEntryType;
}

export interface GuideCreateItemInput {
  name: string;
  description: string;
  category: GuideItemCategory;
  image: string;
  images: string[];
  location: string;
  googleMapsType?: string;
  mapLink?: string;
  instagramLink?: string;
  websiteLink?: string;
  bookingLink?: string;
  phone?: string;
  googleMapsLink?: string;
  address?: string;
  tags?: string[];
  operationalInfo?: GuideItemOperationalInfo;
  isActive?: boolean;
}

export type GuideUpdateItemInput = Partial<GuideCreateItemInput>;
