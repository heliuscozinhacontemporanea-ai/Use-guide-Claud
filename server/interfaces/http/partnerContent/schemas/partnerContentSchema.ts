import { z } from 'zod';
import { GUIDE_DECLINED_LINKS } from '../../../../domain/guide';
import { EVENT_CANCELLATION_POLICIES } from '../../../../shared/kernel/cancellationPolicy';
import { E164_MESSAGE, E164_PATTERN } from '../../../../shared/kernel/phone';
import { SERVICE_FEE_MODES } from '../../../../shared/kernel/platformFees';
import { BR_STATES } from '../../../../shared/kernel/timeZones';

// Política de venda do evento (D14); o admin usa as mesmas rotas do parceiro (escolhas da F4).
const eventSalesPolicySchema = z
  .object({
    cancellationPolicy: z.enum(EVENT_CANCELLATION_POLICIES),
    serviceFeeMode: z.enum(SERVICE_FEE_MODES),
    allowTicketTransfer: z.boolean(),
  })
  .strict();

const optionalUrl = z.string().url().or(z.literal('')).optional();

const stringArraySchema = z.array(z.string().trim().min(1));

const operationalInfoSchema = z
  .object({
    tags: stringArraySchema.optional(),
    cuisineType: z.string().trim().max(200).optional(),
    subcategory: z.string().trim().max(200).optional(),
    amenities: z.union([stringArraySchema, z.string().trim().max(5000)]).optional(),
    amenitiesRestaurant: z.union([stringArraySchema, z.string().trim().max(5000)]).optional(),
    additionalServices: z.union([stringArraySchema, z.string().trim().max(5000)]).optional(),
    mealTypes: z.union([stringArraySchema, z.string().trim().max(5000)]).optional(),
    activities: z.union([stringArraySchema, z.string().trim().max(5000)]).optional(),
    services: z.union([stringArraySchema, z.string().trim().max(5000)]).optional(),
    languages: z.union([stringArraySchema, z.string().trim().max(1000)]).optional(),
    menuLink: optionalUrl,
    access: z.string().trim().max(500).optional(),
    breakfast: z
      .object({
        serves: z.boolean().optional(),
        types: stringArraySchema.optional(),
        included: z.boolean().optional(),
        price: z.string().trim().max(200).optional(),
      })
      .strict()
      .optional(),
    checkIn: z
      .object({
        from: z.string().trim().min(1),
        to: z.string().trim().min(1),
      })
      .strict()
      .optional(),
    checkOut: z
      .object({
        from: z.string().trim().min(1),
        to: z.string().trim().min(1),
      })
      .strict()
      .optional(),
    // Passeio, translado e aluguel (decisão D9).
    itinerary: z.string().trim().max(2000).optional(),
    includes: stringArraySchema.max(30).optional(),
    transferRoutes: z
      .array(
        z
          .object({
            from: z.string().trim().min(1).max(100),
            to: z.string().trim().min(1).max(100),
          })
          .strict()
      )
      .max(30)
      .optional(),
    vehicleTypes: stringArraySchema.max(20).optional(),
    luggageInfo: z.string().trim().max(500).optional(),
    childrenAllowed: z.boolean().optional(),
    petsPolicy: z.string().trim().max(1000).optional(),
    petsExtraCost: z.string().trim().max(200).optional(),
    operatingHours: z
      .record(
        z.string(),
        z
          .object({
            open: z.string(),
            close: z.string(),
            closed: z.boolean(),
          })
          .strict()
      )
      .optional(),
  })
  .strict();

const commonFields = {
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(10000),
  image: z.string().url().or(z.literal('')),
  images: z.array(z.string().url()).max(5),
  // Vazio no rascunho criado pelo Seja parceiro: a região entra no passo "Onde fica" (D34).
  location: z.string().trim().max(100),
  googleMapsType: z.string().trim().max(100).optional(),
  mapLink: optionalUrl,
  instagramLink: optionalUrl,
  websiteLink: optionalUrl,
  bookingLink: optionalUrl,
  googleMapsLink: optionalUrl,
  phone: z.string().trim().regex(E164_PATTERN, E164_MESSAGE).optional(),
  address: z.string().trim().max(500).optional(),
  // Estado e cidade dão o fuso (D28), calculado no servidor; o cliente nunca manda o fuso.
  state: z.enum(BR_STATES).optional(),
  city: z.string().trim().min(2).max(100).optional(),
  tags: z.array(z.string().trim().min(1).max(100)).max(50).optional(),
  operationalInfo: operationalInfoSchema.optional(),
  declinedLinks: z.array(z.enum(GUIDE_DECLINED_LINKS)).max(GUIDE_DECLINED_LINKS.length).optional(),
  isActive: z.boolean().optional(),
};

export const createPartnerItemSchema = z
  .object({
    ...commonFields,
    category: z.enum([
      'restaurant',
      'sight',
      'tour',
      'tips',
      'hotel',
      'transfer',
      'rental',
      'producer',
    ]),
  })
  .strict();

export const updatePartnerItemSchema = createPartnerItemSchema.partial().strict();

export const eventEntryTypeSchema = z.enum(['pago', 'gratuito']);
export type EventEntryType = z.infer<typeof eventEntryTypeSchema>;

const eventFields = {
  ...commonFields,
  date: z.string().datetime({
    offset: true,
  }),
  endDate: z.string().datetime({
    offset: true,
  }),
  eventCategory: z.string().trim().min(1).max(100),
  customCategory: z.string().trim().max(200).optional(),
  entryType: eventEntryTypeSchema.optional(),
  salesPolicy: eventSalesPolicySchema.optional(),
  maxTicketsPerUserPerOccurrence: z.number().int().min(1).max(100).optional(),
};

export const createPartnerEventOccurrenceSchema = z
  .object({
    startsAt: z.string().datetime({ offset: true }),
    endsAt: z.string().datetime({ offset: true }),
    capacity: z.coerce.number().int().min(1).max(100000).default(100),
    salesStartsAt: z.string().datetime({ offset: true }).optional(),
    salesEndsAt: z.string().datetime({ offset: true }).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (new Date(data.endsAt).getTime() <= new Date(data.startsAt).getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'A data de término deve ser posterior à data de início',
        path: ['endsAt'],
      });
    }
  });

export const updatePartnerEventOccurrenceSchema = z
  .object({
    startsAt: z.string().datetime({ offset: true }).optional(),
    endsAt: z.string().datetime({ offset: true }).optional(),
    capacity: z.coerce.number().int().min(1).max(100000).optional(),
    salesStartsAt: z.string().datetime({ offset: true }).optional(),
    salesEndsAt: z.string().datetime({ offset: true }).optional(),
  })
  .strict();

export const createPartnerEventSchema = z
  .object({
    ...eventFields,
    establishmentId: z.string().trim().min(1).optional(),
    occurrences: z.array(createPartnerEventOccurrenceSchema).min(1).max(100).optional(),
  })
  .strict()
  .superRefine((data, context) => {
    if (new Date(data.endDate).getTime() < new Date(data.date).getTime()) {
      context.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: 'A data de término deve ser igual ou posterior à data de início',
      });
    }
    if (data.eventCategory.toLowerCase() === 'outro' && !data.customCategory?.trim()) {
      context.addIssue({
        code: 'custom',
        path: ['customCategory'],
        message: 'A categoria personalizada é obrigatória',
      });
    }
  });

export const updatePartnerEventSchema = z.object(eventFields).partial().strict();
