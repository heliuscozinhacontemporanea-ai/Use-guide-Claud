import type { PurchaseCheckout } from '../../../shared/utils/purchaseCheckout';
import type { BookingCancellationPolicy } from '../../../shared/utils/cancellationPolicy';
import type { TranslatedTextView, WrittenTextPayload } from '../../../shared/utils/localizedText';
import type { ServiceFeeMode } from '../../../shared/utils/platformFees';

/** Espelho neutro dos DTOs de saída da API de reservas (server/interfaces/http/bookings). */
export type LocalizedText = { 'pt-BR': string; en?: string; fr?: string };

export type OfferKind = 'tour' | 'private_entry' | 'rental' | 'transfer';
export type OfferStatus = 'draft' | 'published' | 'paused' | 'archived';

export interface PriceOption {
  id: string;
  label: LocalizedText;
  unitAmountMinor: number;
  minQuantity?: number;
  maxQuantity?: number;
}

/** O que o parceiro escreve e o que o app mostra; a descrição muda de forma ao ser salva (D57). */
export interface OfferFields {
  title: LocalizedText;
  /** Quem paga a taxa de serviço das vendas da oferta. */
  serviceFeeMode: ServiceFeeMode;
  pricing: { currency: 'BRL'; priceOptions: PriceOption[] };
  durationMinutes?: number;
  meetingPoint?: { address: string; instructions?: LocalizedText };
  /** Onde o serviço começa: no ponto de encontro ou onde o comprador está (D20). */
  pickupMode?: 'meeting_point' | 'buyer_address';
  cancellationPolicy: BookingCancellationPolicy;
  maxParticipantsPerBooking: number;
  requiresParticipantNames: boolean;
  /** Um código por pessoa ou um por grupo (D20); grupo diz quantas pessoas cabem. */
  sellingUnit?: SellingUnit;
  groupMaxPeople?: number;
  /** Nome do estabelecimento mostrado ao cliente (D20). */
  businessName?: string;
  /** Aluguel: o veículo, um dos do anúncio (F3b). */
  vehicle?: string;
  /** Translado: o trecho, num sentido. */
  route?: { from: string; to: string };
  /** Aluguel: quem dirige precisa de CNH (o comprador declara na reserva). */
  requiresDriverLicense?: boolean;
  /** Aluguel e translado privativo: períodos ou saídas e o horário personalizado. */
  fleet?: FleetSchedule;
}

/** Período fixo do aluguel ou saída do translado, na hora do lugar (F3b). */
export interface FleetPeriod {
  id: string;
  /** "HH:MM". */
  start: string;
  minutes: number;
}

export type FleetCustom =
  | { mode: 'hours'; minHours: number }
  | { mode: 'time'; from: string; to: string; minNoticeHours: number };

export interface FleetSchedule {
  fixed: FleetPeriod[];
  custom?: FleetCustom;
}

/** Ocupação de um intervalo, sem quem reservou. */
export interface FleetBusy {
  startsAt: string;
  endsAt: string;
  units: number;
}

/** Dia aberto visto pelo parceiro. */
export interface PartnerFleetDay {
  date: string;
  vehicles: number;
  opensAt?: string;
  closesAt?: string;
  busy: FleetBusy[];
}

export interface OpenFleetDaysPayload {
  startDate: string;
  endDate: string;
  weekdays: number[];
  vehicles: number;
}

/** Dia visto pelo comprador: períodos ou saídas com veículos livres e o horário personalizado. */
export interface PublicFleetDay {
  date: string;
  vehicles: number;
  opensAt?: string;
  closesAt?: string;
  busy: FleetBusy[];
  fixed: Array<{ id: string; startsAt: string; endsAt: string; available: number }>;
  custom?: FleetCustom & { earliestStartsAt: string };
}

/** Escolha do comprador numa oferta por veículo. */
export interface FleetBookingRequest {
  date: string;
  periodId?: string;
  startsAt?: string;
  hours?: number;
}

export type SellingUnit = 'person' | 'group';

export interface PartnerOffer extends OfferFields {
  /** O que a oferta inclui, com as traduções do app. */
  description?: TranslatedTextView;
  id: string;
  guideItemId: string;
  kind: OfferKind;
  status: OfferStatus;
  /** Fuso e cidade do estabelecimento (D28), postos pelo servidor. */
  timeZone?: string;
  city?: string;
  createdAt: string;
  updatedAt: string;
}

/** Corpo da criação e da edição; texto vazio tira a descrição. */
export interface OfferPayload extends OfferFields {
  description?: WrittenTextPayload;
}

export interface CreateOfferPayload extends OfferPayload {
  guideItemId: string;
  kind: OfferKind;
}

export type SlotStatus = 'open' | 'closed' | 'canceled';

export interface PartnerSlot {
  id: string;
  startsAt: string;
  endsAt: string | null;
  capacityTotal: number;
  capacityReserved: number;
  capacitySold: number;
  status: SlotStatus;
  /** "Iniciar serviço" já tocado (C4); só vem na folha do horário. */
  startedAt?: string | null;
}

export interface PublicSlot {
  id: string;
  startsAt: string;
  endsAt?: string;
  available: number;
}

export type CreateSlotsPayload =
  | { mode: 'list'; capacity: number; slots: Array<{ startsAt: string }> }
  | {
      mode: 'recurrence';
      capacity: number;
      startDate: string;
      endDate: string;
      weekdays: number[];
      times: string[];
    };

export type BookingStatus =
  | 'pending_payment'
  | 'confirmed'
  | 'completed'
  | 'canceled'
  | 'refunded'
  | 'expired'
  | 'no_show'
  | 'disputed';

export interface BookingSummary {
  id: string;
  /** Número da compra (AGENTS.md §9.6). */
  code: string;
  offerId: string;
  slotId: string;
  guideItemId: string;
  kind: OfferKind;
  status: BookingStatus;
  lines: Array<{ priceOptionId: string; quantity: number; unitAmountMinor: number }>;
  participantsCount: number;
  /** Antes do cupom e das taxas. */
  subtotalMinor: number;
  discountMinor: number;
  /** Taxa de serviço do comprador; zero quando o parceiro a absorve (D57). */
  serviceFeeMinor: number;
  /** Taxa de transação da forma usada; zero até pagar. */
  paymentFeeMinor: number;
  paymentMethod: 'pix' | 'card' | 'other' | null;
  /** O que o comprador pagou, com as taxas. */
  totalMinor: number;
  expiresAt: string | null;
  offer: {
    title: string;
    startsAt: string;
    durationMinutes: number | null;
    meetingPoint: string | null;
    /** O que a oferta incluía na compra (D57). */
    description?: TranslatedTextView | null;
    cancellationPolicy: BookingCancellationPolicy;
    /** Fuso e cidade da oferta na compra (D28). */
    timeZone?: string | null;
    city?: string | null;
  };
  cancellation: {
    by: 'buyer' | 'partner' | 'system';
    refundPercent: number;
    refundAmountMinor: number;
    at: string;
  } | null;
  /** Aviso de nova data (D16, 4A): até 7 dias depois, o cancelamento devolve tudo. */
  rescheduledAt: string | null;
  /** Onde o comprador está, quando a oferta busca no endereço (D20). */
  pickupAddress: string | null;
  /** Check-in por unidade (pessoa ou grupo) (D20). */
  checkIns: Array<{ unit: number; at: string; method: CheckInMethod }>;
  businessName: string | null;
  sellingUnit: SellingUnit;
  groupMaxPeople: number | null;
  requiresParticipantNames: boolean;
  /** "Cheguei" do prestador (D20). */
  arrivedAt: string | null;
  /** "Iniciar serviço" do prestador (C4): o serviço está em andamento. */
  serviceStartedAt: string | null;
  /** Resposta do cliente ao aviso "chegou" (D27). */
  arrivalResponse: { response: ArrivalResponse; at: string } | null;
  providerAbsence: {
    reportedAt: string;
    respondBy: string;
    answer: 'was_there' | 'admitted' | null;
    resolution: 'refunded' | 'withdrawn' | 'admin' | null;
  } | null;
  serviceConfirmation: {
    askedAt: string;
    answerBy: string;
    answer: 'yes' | 'no' | null;
    resolution: 'confirmed' | 'admin' | 'refunded' | null;
  } | null;
  createdAt: string;
  /** Só na visão do parceiro vendedor. */
  buyerId?: string;
  platformFeeMinor?: number;
}

export interface Page<T> {
  data: T[];
  nextCursor: string | null;
}

/** Item do guia do parceiro que pode virar oferta. */
export interface BookableGuideItem {
  id: string;
  name: string;
  category: string;
  /** Aluguel e translado: veículos do anúncio (a oferta escolhe um, F3b). */
  vehicles?: string[];
  /** Translado: trechos do anúncio. */
  routes?: Array<{ from: string; to: string }>;
}

/** Oferta publicada lida da projeção pública `publicBookableOffers` (sem dono nem parceiro). */
export interface PublicOffer extends OfferFields {
  /** O que a oferta inclui, com as traduções do app. */
  description?: TranslatedTextView;
  id: string;
  guideItemId: string;
  kind: OfferKind;
  status: 'published';
  timeZone?: string;
  city?: string;
  updatedAt: string;
}

export interface CreateBookingPayload {
  offerId: string;
  /** Horário com vagas; na venda por veículo, `fleet` no lugar (F3b). */
  slotId?: string;
  fleet?: FleetBookingRequest;
  /** Aluguel com CNH: quem dirige tem CNH válida. */
  driverLicenseDeclared?: boolean;
  lines: Array<{ priceOptionId: string; quantity: number }>;
  participants: Array<{ name: string }>;
  pickupAddress?: string;
  /** Telefone em E.164; o servidor exige em passeio, aluguel e translado (D27). */
  contactPhone?: string;
  /** Cupom digitado pelo comprador; o servidor confere e calcula (B1c). */
  promoCode?: string;
  idempotencyKey: string;
  locale: 'pt-BR' | 'en' | 'fr';
  acceptedTermsVersion: string;
}

/** Escolha que vai ser cobrada: horário ou veículos, quantidades e o cupom. */
export type BookingQuotePayload = Pick<
  CreateBookingPayload,
  'offerId' | 'slotId' | 'fleet' | 'lines' | 'promoCode'
>;

export interface CreateBookingResponse {
  bookingId: string;
  status: BookingStatus;
  totalMinor: number;
  expiresAt: string | null;
  checkout: PurchaseCheckout;
}

export interface CancelBookingResponse {
  status: BookingStatus;
  refundPercent: number;
  refundAmountMinor: number;
}

export type CheckInMethod = 'code' | 'qr' | 'no_code';
export type NoCodeReason = 'no_phone' | 'refused' | 'other';

/** Código de uma unidade (pessoa ou grupo); `code` só no dia do serviço e antes do check-in (D20). */
export interface UnitCode {
  unit: number;
  code: string | null;
  name: string | null;
  nameChanged: boolean;
  checkedInAt: string | null;
}

export interface CheckInCodeView {
  codes: UnitCode[];
  visibleFrom: string;
  validUntil: string;
}

/** QR e código de 8 caracteres de uma entrada de atração (D20). */
export interface EntryPass {
  unit: number;
  qrToken: string | null;
  code: string | null;
  name: string | null;
  nameChanged: boolean;
  checkedInAt: string | null;
}

export interface EntryPassView {
  passes: EntryPass[];
  visibleFrom: string;
  validUntil: string;
}

export interface CodeCheckInPayload {
  code: string;
  /** Hora do aparelho quando o código foi digitado sem internet. */
  capturedAt?: string;
}

export interface EntryCheckInPayload {
  qrToken?: string;
  code?: string;
  capturedAt?: string;
}

/** Resultado do check-in de uma unidade: o nome confere a entrada nominal; repetida não entra de novo. */
export interface UnitCheckInResult {
  booking: BookingSummary;
  unit: number;
  name: string | null;
  alreadyCheckedIn: boolean;
  checkedInAt: string;
}

/** Código do cartão "Inserir código" (D27, p41): o servidor procura em todos os horários abertos. */
export interface EstablishmentCheckInResult extends UnitCheckInResult {
  buyerName: string | null;
  offer: { id: string; title: string; kind: string };
  slot: { id: string; startsAt: string };
  delivered: { checkedIn: number; total: number };
}

/** Cliente que ainda não chegou, com o telefone liberado depois do "Cheguei" (D27, p42). */
export interface SlotContact {
  bookingId: string;
  /** Número da compra (AGENTS.md §9.6). */
  code: string;
  buyerName: string | null;
  /** @ público do cliente, sem o "@": o nome da mensagem pronta (C2). */
  buyerUsername: string | null;
  units: number;
  /** E.164. */
  phone: string;
  response: { response: ArrivalResponse; at: string } | null;
  arrivedAt: string | null;
}

export type ArrivalResponse = 'coming' | 'not_going';

export interface ArrivalLocation {
  lat: number;
  lng: number;
  accuracyM?: number;
}

/** Folha do horário no painel (p06): reservas com o nome público do cliente. */
export interface PartnerSlotDetail {
  slot: PartnerSlot;
  offer: { id: string; title: string; kind: OfferKind; meetingPoint: string | null };
  bookings: Array<{
    id: string;
    code: string;
    buyerName: string | null;
    /** @ público do cliente, sem o "@": o nome da mensagem pronta (C2). */
    buyerUsername: string | null;
    units: number;
    checkedInUnits: number;
    checkedInAt: string | null;
    status: BookingStatus;
    /** Sem as taxas pagas pelo comprador. */
    priceMinor: number;
    sellingUnit: SellingUnit;
  }>;
}

/** Contato depois da compra (C2/B37): o telefone do outro lado, para o WhatsApp com mensagem pronta. */
export interface BookingContactView {
  counterpart: 'partner' | 'buyer';
  phone: string | null;
}
