import type { BookingCancellationPolicy } from '../../../shared/kernel/cancellationPolicy';
import type { TermsAcceptance } from '../../../shared/kernel/legalTerms';
import type { Locale } from '../../../shared/kernel/locale';
import type { FeeFamily, ServiceFeeMode } from '../../../shared/kernel/platformFees';
import type { PurchasePaymentMethod } from '../../../shared/kernel/purchasePaymentMethod';
import type { TranslatedText, TranslationQueueState } from '../../translation';
import type { FleetSchedule } from './fleetTypes';

/** Texto cadastrado pelo parceiro; pt-BR é obrigatório (AGENTS.md §12.6). */
export type LocalizedText = { 'pt-BR': string; en?: string; fr?: string };

/** Os quatro tipos vendem pelo app desde a F3 da D34 (aluguel e translado, fases 2 e 3 da D3). */
export type BookableOfferKind = 'tour' | 'private_entry' | 'rental' | 'transfer';
export const AVAILABLE_OFFER_KINDS: readonly BookableOfferKind[] = [
  'tour',
  'private_entry',
  'rental',
  'transfer',
];

export type BookableOfferStatus = 'draft' | 'published' | 'paused' | 'archived';

/** Tipos com check-in por código de 6 caracteres (D20); a entrada de atração privada usa QR Code. */
export const CHECK_IN_CODE_KINDS: readonly BookableOfferKind[] = ['tour', 'rental', 'transfer'];

/** Onde o serviço começa: no ponto de encontro da oferta ou no endereço que o comprador informa (D20). */
export type PickupMode = 'meeting_point' | 'buyer_address';

/**
 * Unidade de venda (D20): por pessoa, cada pessoa tem o próprio código ou QR; por grupo, um código vale
 * para o grupo inteiro, até `groupMaxPeople`. Entrada de atração é sempre por pessoa.
 */
export type SellingUnit = 'person' | 'group';

export interface PriceOption {
  id: string;
  label: LocalizedText;
  unitAmountMinor: number;
  minQuantity?: number;
  maxQuantity?: number;
}

/** Translado tem opções próprias (Código Civil art. 740); os outros tipos usam as de reserva (D14). */
export function cancellationFamilyOf(kind: BookableOfferKind): 'booking' | 'transfer' {
  return kind === 'transfer' ? 'transfer' : 'booking';
}

/** Entrada de atração paga a mesma taxa do ingresso; os serviços têm outro percentual (D57). */
export function feeFamilyOf(kind: BookableOfferKind): FeeFamily {
  return kind === 'private_entry' ? 'tickets' : 'services';
}

export interface MeetingPoint {
  address: string;
  lat?: number;
  lng?: number;
  instructions?: LocalizedText;
}

export interface BookableOffer extends TranslationQueueState {
  id: string;
  guideItemId: string;
  ownerId: string;
  partnerId: string;
  kind: BookableOfferKind;
  title: LocalizedText;
  /** O que a oferta inclui, traduzido pelo app (D57). */
  description?: TranslatedText;
  status: BookableOfferStatus;
  /** Quem paga a taxa de serviço das vendas desta oferta (D57). */
  serviceFeeMode: ServiceFeeMode;
  pricing: { currency: 'BRL'; priceOptions: PriceOption[] };
  durationMinutes?: number;
  meetingPoint?: MeetingPoint;
  pickupMode?: PickupMode;
  sellingUnit?: SellingUnit;
  /** Só na venda por grupo: quantas pessoas cabem em cada unidade (ex.: buggy até 4). */
  groupMaxPeople?: number;
  /** Nome do estabelecimento, copiado do item do guia: é como o cliente reconhece quem presta (D20). */
  businessName?: string;
  /** Fuso do estabelecimento (D28), copiado ao criar e ao editar a oferta. */
  timeZone?: string;
  /** Cidade do estabelecimento, mostrada ao lado da hora para quem está em outro fuso. */
  city?: string;
  cancellationPolicy: BookingCancellationPolicy;
  maxParticipantsPerBooking: number;
  requiresParticipantNames: boolean;
  /** Aluguel: o que é alugado, um dos veículos do anúncio (F3b). */
  vehicle?: string;
  /** Translado: o trecho, um dos do anúncio, num sentido só (F3b). */
  route?: { from: string; to: string };
  /** Aluguel: quem dirige precisa de CNH; o comprador declara na reserva e o parceiro confere. */
  requiresDriverLicense?: boolean;
  /** Aluguel e translado privativo: venda por veículo em dias abertos (F3b). */
  fleet?: FleetSchedule;
  createdAt: string;
  updatedAt: string;
}

/** Venda por veículo em dias abertos: aluguel e translado privativo (F3b). */
export function isFleetOffer(offer: Pick<BookableOffer, 'kind' | 'sellingUnit'>): boolean {
  return offer.kind === 'rental' || (offer.kind === 'transfer' && offer.sellingUnit === 'group');
}

/** Projeção pública lida pelo cliente em `publicBookableOffers` (sem dono nem parceiro). */
export type PublicBookableOffer = Omit<
  BookableOffer,
  'ownerId' | 'partnerId' | 'createdAt' | keyof TranslationQueueState
>;

export type AvailabilitySlotStatus = 'open' | 'closed' | 'canceled';

export interface AvailabilitySlot {
  id: string;
  offerId: string;
  startsAt: string;
  endsAt?: string;
  capacityTotal: number;
  capacityReserved: number;
  capacitySold: number;
  status: AvailabilitySlotStatus;
  /** Quem cancelou o horário: só o cancelamento pelo proprietário tem multa (D14). Classe interna. */
  canceledBy?: 'partner' | 'admin';
  /** "Iniciar serviço" do prestador (C4): o primeiro toque vale, em qualquer aparelho. */
  startedAt?: string;
  startedByUid?: string;
  /** Horário de uma oferta por veículo: criado pela primeira reserva naquele início e fim (F3b). */
  fleetDayId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicSlot {
  id: string;
  startsAt: string;
  endsAt?: string;
  available: number;
}

export type BookingStatus =
  | 'pending_payment'
  | 'confirmed'
  | 'completed'
  | 'canceled'
  | 'refunded'
  | 'expired'
  | 'no_show'
  | 'disputed';

export interface BookingLine {
  priceOptionId: string;
  /** Nome da opção na hora da compra ("Adulto"): o resumo não muda se o parceiro editar a oferta. */
  label?: LocalizedText;
  quantity: number;
  unitAmountMinor: number;
}

export interface BookingCancellation {
  by: 'buyer' | 'partner' | 'system';
  refundPercent: number;
  refundAmountMinor: number;
  /** Parte do reembolso que é taxa de serviço e de transação; o resto sai do valor do proprietário. */
  refundFeesMinor: number;
  reason: string;
  at: string;
}

/** Check-in de uma unidade da reserva (D20): prova de que o serviço começou para ela. */
export interface BookingCheckIn {
  /** Unidade usada: a pessoa (venda por pessoa) ou o grupo, de 0 até `participantsCount - 1`. */
  unit: number;
  /** Hora em que o prestador fez o check-in (a do aparelho, quando foi feito sem internet). */
  at: string;
  byUid: string;
  /**
   * `qr`: QR da entrada de atração. `no_code`: "Cliente sem código", por conta e risco do prestador
   * até o comprador confirmar.
   */
  method: 'code' | 'qr' | 'no_code';
  /** Só no check-in feito sem internet: quando o servidor recebeu e validou o código. */
  syncedAt?: string;
  noCodeReason?: NoCodeReason;
}

export const NO_CODE_REASONS = ['no_phone', 'refused', 'other'] as const;
export type NoCodeReason = (typeof NO_CODE_REASONS)[number];

/** "Cheguei": hora e localização do prestador no ponto de encontro ou no endereço (D20). */
export interface BookingArrival {
  at: string;
  byUid: string;
  /** Prova para o admin; nunca vai para log (AGENTS.md §10.3). */
  location?: { lat: number; lng: number; accuracyM?: number };
}

/** "O prestador não veio": o comprador relata e o prestador tem 2 h para responder (D20). */
export interface BookingProviderAbsence {
  reportedAt: string;
  respondBy: string;
  /** Reclamação aberta junto, que retém o repasse e leva o caso ao admin. */
  claimId: string;
  answer?: 'was_there' | 'admitted';
  answeredAt?: string;
  /** refunded: sem resposta ou admitida; withdrawn: o prestador fez o check-in; admin: disse que foi. */
  resolution?: 'refunded' | 'withdrawn' | 'admin';
  resolvedAt?: string;
}

/** "O serviço aconteceu?": pergunta ao comprador quando falta a prova do código (D20). */
export interface BookingServiceConfirmation {
  askedAt: string;
  answerBy: string;
  reason: 'no_code' | 'no_record';
  answer?: 'yes' | 'no';
  answeredAt?: string;
  claimId?: string;
  /** confirmed: respondeu sim; admin: respondeu não; refunded: não respondeu em 72 h. */
  resolution?: 'confirmed' | 'admin' | 'refunded';
}

/** Próximo prazo da reserva, num campo só para o job buscar por data (D20). */
export interface BookingDeadline {
  kind: 'provider_absence_response' | 'service_confirmation';
  at: string;
}

export interface Booking {
  id: string;
  /** Número da compra (§9.6), o único mostrado às pessoas. Quem grava a reserva sorteia. */
  code: string;
  offerId: string;
  slotId: string;
  guideItemId: string;
  buyerId: string;
  sellerPartnerId: string;
  kind: BookableOfferKind;
  status: BookingStatus;
  lines: BookingLine[];
  participantsCount: number;
  subtotalMinor: number;
  /** Desconto do cupom (B1c); `totalMinor` já vem com ele. */
  discountMinor: number;
  promoCodeId?: string;
  /** Uso do cupom guardado para a reserva; devolvido se ela expirar sem pagamento. */
  promoRedemptionId?: string;
  /** Taxa de serviço paga pelo comprador (D57); zero quando o parceiro a absorve. */
  serviceFeeMinor: number;
  /** Taxa de serviço absorvida pelo parceiro: sai do repasse. */
  platformFeeMinor: number;
  /** Taxa de transação da forma de pagar usada; zero até a compra ser paga. */
  paymentFeeMinor: number;
  /** Até pagar, preço e taxa de serviço; depois, o valor recebido. */
  totalMinor: number;
  paymentMethod?: PurchasePaymentMethod;
  expiresAt: string | null;
  paymentIntentId?: string;
  offerSnapshot: {
    title: string;
    /** O que a oferta incluía na compra: vale este texto, mesmo que ela mude depois (D57). */
    description?: TranslatedText;
    startsAt: string;
    durationMinutes?: number;
    meetingPoint?: string;
    cancellationPolicy: BookingCancellationPolicy;
    businessName?: string;
    sellingUnit?: SellingUnit;
    groupMaxPeople?: number;
    /** Entrada nominal: o cliente informa o nome de cada pessoa (D20). */
    requiresParticipantNames?: boolean;
    /** Fuso e cidade da oferta na compra (D28): recibo, carteira e avisos na hora do lugar. */
    timeZone?: string;
    city?: string;
  };
  /** Aviso de nova data pelo parceiro: até 7 dias depois, o comprador cancela com reembolso integral (D16, 4A). */
  rescheduledAt?: string;
  /** Gravado ao cancelar: torna o cancelamento repetível sem recalcular o reembolso. */
  cancellation?: BookingCancellation;
  /** Versão dos termos aceita na compra (D15). */
  termsAcceptance?: TermsAcceptance;
  /** Onde o comprador está (hospedagem ou endereço), quando a oferta busca no endereço. PII (§7.6). */
  pickupAddress?: string;
  /**
   * Telefone do cliente (E.164), pedido na compra de passeio, aluguel e translado (D27). Confidencial
   * (§7.6): o parceiro abre no "Cheguei" ou pelo WhatsApp da ficha da reserva (C2/B37), só com a
   * reserva confirmada e até o fim do serviço, sempre com auditoria; nunca aparece escrito na tela.
   */
  contactPhone?: string;
  /** Quando endereço de busca e telefone são apagados: 7 dias depois do fim do serviço (D20, D27, §7.5). */
  personalDataEraseAt?: string;
  /** Reserva por veículo (F3b): o dia e o intervalo que ela ocupa (no translado, ida e volta). */
  fleet?: { dayId: string; startsAt: string; endsAt: string };
  /** Aluguel com CNH: quando o comprador declarou que quem dirige tem CNH válida (Interna). */
  driverLicenseDeclaredAt?: string;
  /** Resposta do cliente ao aviso "chegou" (D27): "Estou chegando" ou "Não vou mais". */
  arrivalResponse?: { response: 'coming' | 'not_going'; at: string };
  /** Uma entrada por unidade usada; repetir o check-in da mesma unidade não cria outra. */
  checkIns?: BookingCheckIn[];
  arrival?: BookingArrival;
  providerAbsence?: BookingProviderAbsence;
  serviceConfirmation?: BookingServiceConfirmation;
  deadline?: BookingDeadline;
  /** Situação antes da contestação, para voltar a ela se o banco decidir a favor (B136; Interna). */
  disputedFrom?: DisputableBookingStatus;
  locale: Locale;
  idempotencyKey: string;
  createdAt: string;
  updatedAt: string;
}

/** Reserva ainda sem número: ele sai na mesma transação que ocupa a vaga. */
export type NewBooking = Omit<Booking, 'code'>;

/**
 * Pessoa de uma unidade, só quando a oferta pede nomes (entrada nominal, D20). O nome pode ser dado na
 * compra ou depois, e trocado uma vez até 24 h antes.
 */
export interface BookingParticipant {
  name: string;
  isLeadContact: boolean;
  /** Quando o nome já informado foi trocado: depois disso não muda mais. */
  nameChangedAt?: string;
}

/** Quem age na operação. Neutro de propósito: o domínio não conhece a camada application. */
export interface BookingActor {
  uid: string;
  admin: boolean;
}

export interface Page<T> {
  data: T[];
  nextCursor: string | null;
}

export const BOOKING_TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  pending_payment: ['confirmed', 'expired', 'canceled'],
  confirmed: ['completed', 'canceled', 'no_show', 'disputed'],
  canceled: ['refunded'],
  completed: ['disputed'],
  refunded: [],
  expired: [],
  no_show: ['disputed'],
  disputed: ['confirmed', 'completed', 'no_show', 'refunded'],
};

/** Situações que uma contestação no banco pode travar. */
export type DisputableBookingStatus = Extract<BookingStatus, 'confirmed' | 'completed' | 'no_show'>;

/** Muda a situação guardando a de antes da contestação, para voltar a ela se for ganha (B136). */
export function withBookingStatus(booking: Booking, to: BookingStatus): Booking {
  const { disputedFrom: _before, ...rest } = booking;
  if (to !== 'disputed') return { ...rest, status: to };
  const from = booking.status;
  const disputable = from === 'confirmed' || from === 'completed' || from === 'no_show';
  return { ...rest, status: to, ...(disputable ? { disputedFrom: from } : {}) };
}

/** Ainda ocupa vaga no horário: muda de data com ele. A contestada vai junto, porque pode voltar a valer. */
export function followsSlotDate(booking: Booking): boolean {
  return (
    booking.status === 'confirmed' ||
    booking.status === 'pending_payment' ||
    (booking.status === 'disputed' && booking.disputedFrom === 'confirmed')
  );
}

/** Já virou venda um dia, mesmo que depois tenha sido cancelada com reembolso. */
export function wasBookingPaid(booking: Booking): boolean {
  if (booking.status === 'canceled') return (booking.cancellation?.refundAmountMinor ?? 0) > 0;
  return booking.status !== 'pending_payment' && booking.status !== 'expired';
}

export function canTransitionBooking(from: BookingStatus, to: BookingStatus): boolean {
  return BOOKING_TRANSITIONS[from].includes(to);
}
