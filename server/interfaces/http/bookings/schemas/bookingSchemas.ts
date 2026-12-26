import { z } from 'zod';
import {
  BOOKING_CANCELLATION_POLICIES,
  TRANSFER_CANCELLATION_POLICIES,
} from '../../../../shared/kernel/cancellationPolicy';
import { SERVICE_FEE_MODES } from '../../../../shared/kernel/platformFees';
import { writtenTextSchema } from '../../../../shared/kernel/schemas/writtenTextSchema';

const isoDateTime = z.string().datetime({ offset: true });
const documentId = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const idempotencyKey = z.string().min(8).max(150);
const locale = z.enum(['pt-BR', 'en', 'fr']);

const localizedText = (max: number) =>
  z
    .object({
      'pt-BR': z.string().trim().min(1).max(max),
      en: z.string().trim().max(max).optional(),
      fr: z.string().trim().max(max).optional(),
    })
    .strict();

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

// Aluguel e translado privativo (F3b): períodos ou saídas e o horário escolhido pelo cliente.
const fleetSchedule = z
  .object({
    fixed: z
      .array(
        z
          .object({
            id: z.string().regex(/^[a-z0-9_-]{1,40}$/),
            start: hhmm,
            minutes: z
              .number()
              .int()
              .min(15)
              .max(24 * 60),
          })
          .strict()
      )
      .max(12),
    custom: z
      .discriminatedUnion('mode', [
        z.object({ mode: z.literal('hours'), minHours: z.number().int().min(1).max(24) }).strict(),
        z
          .object({
            mode: z.literal('time'),
            from: hhmm,
            to: hhmm,
            minNoticeHours: z.number().int().min(0).max(72),
          })
          .strict(),
      ])
      .optional(),
  })
  .strict();

const priceOption = z
  .object({
    id: z.string().regex(/^[a-z0-9_-]{1,40}$/),
    label: localizedText(60),
    unitAmountMinor: z.number().int().positive().max(10_000_000),
    minQuantity: z.number().int().min(1).max(50).optional(),
    maxQuantity: z.number().int().min(1).max(50).optional(),
  })
  .strict();

const offerFields = {
  title: localizedText(120),
  // O que a oferta inclui, no idioma da tela de quem escreveu; texto vazio tira a descrição.
  description: writtenTextSchema(500).optional(),
  pricing: z
    .object({ currency: z.literal('BRL'), priceOptions: z.array(priceOption).min(1).max(10) })
    .strict(),
  // Quem paga a taxa de serviço (D57); o serviço confere o preço mínimo para o parceiro assumir.
  serviceFeeMode: z.enum(SERVICE_FEE_MODES),
  durationMinutes: z
    .number()
    .int()
    .min(15)
    .max(24 * 60)
    .optional(),
  meetingPoint: z
    .object({
      address: z.string().trim().min(3).max(300),
      lat: z.number().min(-90).max(90).optional(),
      lng: z.number().min(-180).max(180).optional(),
      instructions: localizedText(500).optional(),
    })
    .strict()
    .optional(),
  pickupMode: z.enum(['meeting_point', 'buyer_address']).optional(),
  sellingUnit: z.enum(['person', 'group']).optional(),
  // Aluguel: pessoas por veículo, a partir de 1 (bicicleta); grupo do passeio, a partir de 2 no app.
  groupMaxPeople: z.number().int().min(1).max(50).optional(),
  // Opções da plataforma (D14); o serviço confere se a opção vale para o tipo da oferta.
  cancellationPolicy: z.enum([...BOOKING_CANCELLATION_POLICIES, ...TRANSFER_CANCELLATION_POLICIES]),
  maxParticipantsPerBooking: z.number().int().min(1).max(50),
  requiresParticipantNames: z.boolean(),
  // O serviço confere veículo e trecho com o anúncio (F3b).
  vehicle: z.string().trim().min(1).max(60).optional(),
  route: z
    .object({ from: z.string().trim().min(1).max(100), to: z.string().trim().min(1).max(100) })
    .strict()
    .optional(),
  requiresDriverLicense: z.boolean().optional(),
  fleet: fleetSchedule.optional(),
};

export const CreateOfferSchema = z
  .object({
    guideItemId: documentId,
    kind: z.enum(['tour', 'private_entry', 'rental', 'transfer']),
    ...offerFields,
  })
  .strict();

export const UpdateOfferSchema = z.object(offerFields).partial().strict();

export const OfferStatusSchema = z
  .object({ status: z.enum(['published', 'paused', 'archived']) })
  .strict();

export const CreateSlotsSchema = z.discriminatedUnion('mode', [
  z
    .object({
      mode: z.literal('list'),
      capacity: z.number().int().min(1).max(500),
      slots: z
        .array(z.object({ startsAt: isoDateTime, endsAt: isoDateTime.optional() }).strict())
        .min(1)
        .max(200),
    })
    .strict(),
  z
    .object({
      mode: z.literal('recurrence'),
      capacity: z.number().int().min(1).max(500),
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      weekdays: z.array(z.number().int().min(0).max(6)).min(1).max(7),
      times: z
        .array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/))
        .min(1)
        .max(12),
    })
    .strict(),
]);

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

// Aluguel e translado privativo (F3b): período ou saída, ou o horário escolhido (e as horas do aluguel).
const fleetBookingRequest = z
  .object({
    date: dateOnly,
    periodId: z
      .string()
      .regex(/^[a-z0-9_-]{1,40}$/)
      .optional(),
    startsAt: isoDateTime.optional(),
    hours: z.number().int().min(1).max(24).optional(),
  })
  .strict()
  .refine((value) => Boolean(value.periodId) !== Boolean(value.startsAt), {
    message: 'Escolha um período ou um horário.',
  });

export const OpenFleetDaysSchema = z
  .object({
    startDate: dateOnly,
    endDate: dateOnly,
    weekdays: z.array(z.number().int().min(0).max(6)).min(1).max(7),
    // 0 fecha os dias para novas reservas.
    vehicles: z.number().int().min(0).max(200),
  })
  .strict();

export const FleetDaysQuerySchema = z.object({ from: dateOnly, to: dateOnly }).strict();
export const FleetDateParamSchema = dateOnly;

const bookingSelection = {
  offerId: documentId,
  slotId: documentId.optional(),
  fleet: fleetBookingRequest.optional(),
  lines: z
    .array(
      z
        .object({
          priceOptionId: z.string().min(1).max(40),
          quantity: z.number().int().min(1).max(50),
        })
        .strict()
    )
    .min(1)
    .max(10),
  // Cupom (B1c): o servidor confere e calcula o desconto; aqui só o formato.
  promoCode: z.string().trim().min(3).max(20).optional(),
};
const slotOrFleet = (value: { slotId?: string; fleet?: unknown }) =>
  Boolean(value.slotId) !== Boolean(value.fleet);
const SLOT_OR_FLEET = { message: 'Escolha um horário ou um dia.' };

/** Preço da escolha, com o cupom conferido, antes de reservar (D56). */
export const QuoteBookingSchema = z
  .object(bookingSelection)
  .strict()
  .refine(slotOrFleet, SLOT_OR_FLEET);

export const CreateBookingSchema = z
  .object({
    ...bookingSelection,
    driverLicenseDeclared: z.boolean().optional(),
    participants: z
      .array(z.object({ name: z.string().max(80) }).strict())
      .max(50)
      .default([]),
    idempotencyKey: idempotencyKey.optional(),
    locale,
    acceptedTermsVersion: z.string().trim().min(1).max(40),
    pickupAddress: z.string().trim().min(3).max(300).optional(),
    // O serviço exige em passeio, aluguel e translado (D27); aqui só o formato E.164.
    contactPhone: z
      .string()
      .trim()
      .regex(/^\+[1-9]\d{7,14}$/)
      .optional(),
  })
  .strict()
  .refine(slotOrFleet, SLOT_OR_FLEET);

export const RescheduleSlotSchema = z
  .object({
    startsAt: z.string().datetime(),
    endsAt: z.string().datetime().optional(),
    reason: z.string().trim().min(3).max(300),
  })
  .strict();

export const CheckInByCodeSchema = z
  .object({
    // Aceita minúsculas, espaço e hífen; o serviço normaliza e confere o alfabeto.
    code: z.string().trim().min(6).max(12),
    capturedAt: isoDateTime.optional(),
  })
  .strict();

export const ProviderArrivalSchema = z
  .object({
    // Opcional: o navegador pode negar a localização, e o "Cheguei" vale mesmo assim (D20).
    location: z
      .object({
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
        accuracyM: z.number().min(0).max(100_000).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

export const CheckInWithoutCodeSchema = z
  .object({
    // Mesma lista de NO_CODE_REASONS no domínio de reservas.
    reason: z.enum(['no_phone', 'refused', 'other']),
  })
  .strict();

export const ProviderAbsenceAnswerSchema = z
  .object({ answer: z.enum(['was_there', 'admitted']) })
  .strict();

export const ServiceConfirmationAnswerSchema = z.object({ answer: z.enum(['yes', 'no']) }).strict();

export const EntryCheckInSchema = z
  .object({
    qrToken: z.string().trim().min(20).max(1000).optional(),
    // Aceita o prefixo `ENTR:`, minúsculas, espaço e hífen; o serviço normaliza.
    code: z.string().trim().min(8).max(16).optional(),
    capturedAt: isoDateTime.optional(),
  })
  .strict()
  .refine((body) => Boolean(body.qrToken) !== Boolean(body.code), {
    message: 'Envie o QR Code ou o código, não os dois.',
  });

export const ParticipantNameSchema = z.object({ name: z.string().trim().min(2).max(80) }).strict();

export const CancelBookingSchema = z.object({ reason: z.string().max(300).optional() }).strict();

export const SlotWindowQuerySchema = z
  .object({ from: isoDateTime, to: isoDateTime })
  .strict()
  .refine((value) => new Date(value.to).getTime() > new Date(value.from).getTime(), {
    message: 'to deve ser depois de from',
  })
  .refine(
    (value) => new Date(value.to).getTime() - new Date(value.from).getTime() <= 62 * 86_400_000,
    { message: 'janela máxima de 62 dias' }
  );

export const PageQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(50).default(20),
    cursor: documentId.optional(),
  })
  .strict();

export const IdempotencyKeyHeaderSchema = idempotencyKey;
export const DocumentIdSchema = documentId;

/** Resposta do cliente ao aviso "chegou" (D27). */
export const ArrivalResponseSchema = z
  .object({ response: z.enum(['coming', 'not_going']) })
  .strict();
