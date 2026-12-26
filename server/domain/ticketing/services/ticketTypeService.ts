import {
  createEventAuditLogUseCase,
  getEventListingByIdUseCase,
  getEventOccurrenceByIdUseCase,
  listEventOccurrencesUseCase,
  updateEventListingPricingSummaryUseCase,
} from '../../events';
import { translationQueueFor, type WrittenText, writeTranslatedText } from '../../translation';
import { TicketingDomainError } from '../errors/ticketingDomainError';
import type { TicketingPort } from '../ports/ticketingPort';
import { isCourtesyTicketTypeId } from '../types/courtesyTypes';
import {
  assertMoneyMinor,
  deriveTicketTypeSaleStatus,
  type PublicTicketTypeProjection,
  type TicketType,
} from '../types/ticketingTypes';
import {
  assertCanManageOccurrence,
  getAuditActorType,
  type TicketingActorContext,
} from './ticketingAccess';
import { isUseGuideOwner } from '../../../shared/kernel/useGuideOwner';
import type { ServiceFeeMode } from '../../../shared/kernel/platformFees';
import { eventCardSummary } from '../utils/eventCardSummary';
import { assertLotsCanAbsorb, assertNoContactInLot } from '../utils/lotRules';
import { loadTicketFeeConfig } from './orders/ticketFeeConfig';

/** Lotes de ingresso, cupons e o resumo de preço do evento. */
export class TicketTypeService {
  constructor(private readonly port: TicketingPort) {}

  /**
   * Grátis ou pago e o "a partir de" do cartão do evento (D37 item 10), por todas as sessões que vêm.
   */
  async refreshListingPricingSummary(eventListingId: string): Promise<void> {
    const listing = await getEventListingByIdUseCase(eventListingId);
    if (!listing) return;
    const occurrences = await listEventOccurrencesUseCase(eventListingId);
    const typesByOccurrence = new Map<string, TicketType[]>();
    for (const occurrence of occurrences) {
      typesByOccurrence.set(
        occurrence.id,
        await this.port.listTicketTypesByOccurrenceId(occurrence.id)
      );
    }
    const activeTypes = [...typesByOccurrence.values()]
      .flat()
      .filter((type) => type.status !== 'archived');
    if (activeTypes.length === 0) return;
    await updateEventListingPricingSummaryUseCase(eventListingId, {
      pricingMode: activeTypes.some((type) => type.priceMinor > 0) ? 'paid' : 'free',
      cardSummary: eventCardSummary({
        occurrences,
        typesByOccurrence,
        serviceFeeMode: listing.salesPolicy.serviceFeeMode,
        cancellationPolicy: listing.salesPolicy.cancellationPolicy,
        nowMs: Date.now(),
      }),
    });
  }

  /** Antes de o parceiro passar a assumir a taxa: os lotes pagos já criados precisam caber na regra (D57). */
  async assertEventLotsAccept(eventListingId: string, mode: ServiceFeeMode): Promise<void> {
    if (mode !== 'absorb') return;
    const occurrences = await listEventOccurrencesUseCase(eventListingId);
    const lots = await Promise.all(
      occurrences.map((occurrence) => this.port.listTicketTypesByOccurrenceId(occurrence.id))
    );
    const active = lots.flat().filter((lot) => lot.status !== 'archived');
    assertLotsCanAbsorb(
      mode,
      active.map((lot) => lot.priceMinor),
      loadTicketFeeConfig
    );
  }

  /** A mudança no lote já valeu: falha no resumo do cartão só vai para o log. */
  private async refreshCardQuietly(eventListingId: string): Promise<void> {
    try {
      await this.refreshListingPricingSummary(eventListingId);
    } catch (error) {
      console.error(
        { domain: 'ticketing', operation: 'ticketTypes.refreshCardSummary' },
        'resumo do cartão não atualizado',
        { eventListingId, name: error instanceof Error ? error.name : 'UnknownError' }
      );
    }
  }

  async createTicketType(
    actor: TicketingActorContext,
    input: {
      occurrenceId: string;
      name: string;
      description?: WrittenText;
      kind: TicketType['kind'];
      priceMinor: number;
      currency?: 'BRL';
      quantity: number;
      minPerOrder?: number;
      maxPerOrder?: number;
      salesStartsAt?: string;
      salesEndsAt?: string;
      status?: TicketType['status'];
      visibility?: TicketType['visibility'];
      requiresEligibilityProof?: boolean;
      sortOrder?: number;
    }
  ): Promise<TicketType> {
    assertMoneyMinor(input.priceMinor);
    const { occurrence, listing } = await assertCanManageOccurrence(actor, input.occurrenceId);
    // Evento do Use Guide não vende ingresso pelo app (escolhas da F4): gratuito ou pago no local.
    if (isUseGuideOwner(listing.ownerId)) {
      throw new TicketingDomainError(
        'USE_GUIDE_EVENT_NOT_SOLD',
        'Evento do Use Guide não vende ingresso pelo app.'
      );
    }

    assertNoContactInLot([input.name, input.description?.text]);
    const priceMinor = input.kind === 'free' || input.kind === 'courtesy' ? 0 : input.priceMinor;
    assertLotsCanAbsorb(listing.salesPolicy.serviceFeeMode, [priceMinor], loadTicketFeeConfig);

    if (input.quantity > occurrence.capacity) {
      throw new TicketingDomainError(
        'LOT_ABOVE_CAPACITY',
        `A quantidade do lote não pode passar da capacidade da data (${occurrence.capacity}).`
      );
    }

    const description = input.description && writeTranslatedText(undefined, input.description);
    const created = await this.port.createTicketType({
      occurrenceId: input.occurrenceId,
      eventListingId: listing.id,
      name: input.name.trim(),
      ...(description ? { description } : {}),
      ...translationQueueFor(description, new Date().toISOString()),
      kind: input.kind,
      priceMinor,
      currency: 'BRL',
      quantity: input.quantity,
      minPerOrder: input.minPerOrder ?? 1,
      maxPerOrder: input.maxPerOrder ?? 10,
      salesStartsAt: input.salesStartsAt,
      salesEndsAt: input.salesEndsAt,
      status: input.status ?? 'on_sale',
      visibility: input.visibility ?? 'public',
      requiresEligibilityProof: input.requiresEligibilityProof,
      sortOrder: input.sortOrder ?? 0,
    });

    await this.refreshCardQuietly(listing.id);

    await createEventAuditLogUseCase({
      actorId: actor.uid,
      actorType: getAuditActorType(actor, listing.ownerId),
      resourceType: 'ticketType',
      resourceId: created.id,
      action: 'ticket_type.created',
      after: {
        name: created.name,
        kind: created.kind,
        priceMinor: created.priceMinor,
        quantity: created.quantity,
      },
    });

    return created;
  }

  async updateTicketType(
    actor: TicketingActorContext,
    ticketTypeId: string,
    patch: Partial<
      Pick<
        TicketType,
        | 'name'
        | 'priceMinor'
        | 'quantity'
        | 'minPerOrder'
        | 'maxPerOrder'
        | 'status'
        | 'visibility'
        | 'requiresEligibilityProof'
        | 'sortOrder'
      >
    > & {
      description?: WrittenText;
      /** `null` tira a data de início ou de fim das vendas. */
      salesStartsAt?: string | null;
      salesEndsAt?: string | null;
    }
  ): Promise<TicketType> {
    const existing = await this.port.getTicketTypeById(ticketTypeId);
    // O lote das cortesias é do sistema (D27): o organizador não edita nem arquiva.
    if (!existing || isCourtesyTicketTypeId(existing.id)) {
      throw new TicketingDomainError('LOT_NOT_FOUND', 'Lote de ingresso não encontrado.');
    }

    const { occurrence, listing } = await assertCanManageOccurrence(actor, existing.occurrenceId);

    assertNoContactInLot([patch.name, patch.description?.text]);
    if (patch.priceMinor !== undefined) {
      const { serviceFeeMode } = listing.salesPolicy;
      assertLotsCanAbsorb(serviceFeeMode, [patch.priceMinor], loadTicketFeeConfig);
    }

    const committed = existing.soldCount + existing.reservedCount;
    if (patch.quantity !== undefined) {
      if (patch.quantity < committed) {
        throw new TicketingDomainError(
          'LOT_BELOW_SOLD',
          `A quantidade não pode ser menor que os ingressos já vendidos ou reservados (${committed}).`
        );
      }
      if (patch.quantity > occurrence.capacity) {
        throw new TicketingDomainError(
          'LOT_ABOVE_CAPACITY',
          `A quantidade do lote não pode passar da capacidade da data (${occurrence.capacity}).`
        );
      }
    }

    if (
      patch.priceMinor !== undefined &&
      patch.priceMinor !== existing.priceMinor &&
      existing.soldCount > 0
    ) {
      throw new TicketingDomainError(
        'LOT_PRICE_LOCKED',
        'Este lote já tem vendas, e o preço não muda mais. Crie um novo lote.'
      );
    }

    const startsAt =
      patch.salesStartsAt === undefined ? existing.salesStartsAt : patch.salesStartsAt;
    const endsAt = patch.salesEndsAt === undefined ? existing.salesEndsAt : patch.salesEndsAt;
    if (startsAt && endsAt && new Date(endsAt).getTime() <= new Date(startsAt).getTime()) {
      throw new TicketingDomainError(
        'LOT_SALES_PERIOD_INVALID',
        'O fim das vendas precisa ser depois do início.'
      );
    }

    const { description: written, ...fields } = patch;
    const description = written && writeTranslatedText(existing.description, written);
    // O `null` vai gravado: a leitura só aceita o formato certo, então a data ou a descrição some do lote.
    const updated = await this.port.updateTicketType(ticketTypeId, {
      ...fields,
      ...(written
        ? {
            description: description ?? null,
            ...translationQueueFor(description, new Date().toISOString()),
          }
        : {}),
    } as Partial<TicketType>);
    await this.refreshCardQuietly(listing.id);

    await createEventAuditLogUseCase({
      actorId: actor.uid,
      actorType: getAuditActorType(actor, listing.ownerId),
      resourceType: 'ticketType',
      resourceId: updated.id,
      action: 'ticket_type.updated',
      before: {
        priceMinor: existing.priceMinor,
        quantity: existing.quantity,
        status: existing.status,
      },
      after: {
        priceMinor: updated.priceMinor,
        quantity: updated.quantity,
        status: updated.status,
      },
    });

    return updated;
  }

  async archiveOrDeleteTicketType(
    actor: TicketingActorContext,
    ticketTypeId: string
  ): Promise<{ mode: 'deleted' | 'archived' }> {
    const existing = await this.port.getTicketTypeById(ticketTypeId);
    // O lote das cortesias é do sistema (D27): o organizador não edita nem arquiva.
    if (!existing || isCourtesyTicketTypeId(existing.id)) {
      throw new TicketingDomainError('LOT_NOT_FOUND', 'Lote de ingresso não encontrado.');
    }
    const { listing } = await assertCanManageOccurrence(actor, existing.occurrenceId);

    if (existing.soldCount > 0 || existing.reservedCount > 0) {
      await this.port.updateTicketType(ticketTypeId, { status: 'archived' });
      await this.refreshCardQuietly(listing.id);
      return { mode: 'archived' };
    }

    await this.port.deleteTicketType(ticketTypeId);
    await this.refreshCardQuietly(listing.id);
    return { mode: 'deleted' };
  }

  async listPublicTicketTypesByOccurrence(
    occurrenceId: string
  ): Promise<PublicTicketTypeProjection[]> {
    const occurrence = await getEventOccurrenceByIdUseCase(occurrenceId);
    if (!occurrence) {
      throw new TicketingDomainError('NOT_FOUND', 'Ocorrência do evento não encontrada.');
    }
    const listing = await getEventListingByIdUseCase(occurrence.eventListingId);
    if (listing?.status !== 'published' || listing.visibility === 'private') {
      throw new TicketingDomainError('NOT_FOUND', 'Evento indisponível para consulta pública.');
    }

    const types = await this.port.listTicketTypesByOccurrenceId(occurrenceId);
    const totalCommitted = types.reduce((sum, t) => sum + t.soldCount + t.reservedCount, 0);
    const publicTypes = types.filter(
      (t) => t.visibility === 'public' && t.status !== 'archived' && t.status !== 'draft'
    );
    return publicTypes.map((t) => {
      const { saleStatus, status, availableQuantity } = deriveTicketTypeSaleStatus({
        ticketType: t,
        occurrenceCapacity: occurrence.capacity,
        occurrenceCommittedCount: totalCommitted,
      });
      return {
        id: t.id,
        occurrenceId: t.occurrenceId,
        name: t.name,
        description: t.description,
        kind: t.priceMinor === 0 ? ('free' as const) : ('paid' as const),
        priceMinor: t.priceMinor,
        serviceFeeMode: listing.salesPolicy.serviceFeeMode,
        currency: 'BRL' as const,
        availableQuantity,
        minPerOrder: t.minPerOrder,
        maxPerOrder: t.maxPerOrder,
        salesStartsAt: t.salesStartsAt,
        salesEndsAt: t.salesEndsAt,
        requiresEligibilityProof: t.requiresEligibilityProof,
        sortOrder: t.sortOrder,
        status,
        saleStatus,
      };
    });
  }

  async listTicketTypesForManagement(
    actor: TicketingActorContext,
    occurrenceId: string
  ): Promise<TicketType[]> {
    await assertCanManageOccurrence(actor, occurrenceId);
    const types = await this.port.listTicketTypesByOccurrenceId(occurrenceId);
    return types.filter((type) => !isCourtesyTicketTypeId(type.id));
  }
}
