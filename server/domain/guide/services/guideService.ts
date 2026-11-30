import { destinationBySlug } from '../../../shared/kernel/destinations';
import { isAppStorageUrl } from '../utils/appStorageUrl';
import {
  isValidCardSummary,
  type ListingCardSummary,
} from '../../../shared/kernel/listingCardSummary';
import { AuthenticatedUserContext } from '../../../shared/kernel/authenticatedUserContext';
import { findContactsInText } from '../../../shared/kernel/contactInText';
import { type BrState, timeZoneForBrazilianCity } from '../../../shared/kernel/timeZones';
import { isUseGuideOwner, USE_GUIDE_OWNER_ID } from '../../../shared/kernel/useGuideOwner';
import { mentionsUseGuide } from '../../../shared/kernel/reservedNames';
import { GuideDomainError } from '../errors/guideDomainError';
import { GuideItemContact, GuidePort, GuideVerificationUpdate } from '../ports/guidePort';
import { GuideCreateItemInput, GuidePublication, GuideUpdateItemInput } from '../types/guideTypes';
import {
  type ListingStep,
  listingSetupSteps,
  stepsLost,
  minimumPublishSteps,
} from '../utils/listingSetupSteps';
import { sellsThroughApp } from '../utils/sellsThroughApp';

// O admin cadastra lugares de todas as categorias e as dicas (escolhas da F4); o perfil de produtor é
// do parceiro (D9).
const ADMIN_CREATABLE_ITEM_CATEGORIES = [
  'sight',
  'hotel',
  'restaurant',
  'tour',
  'transfer',
  'rental',
  'tips',
] as const;

const PARTNER_CREATABLE_ITEM_CATEGORIES = [
  'sight',
  'hotel',
  'restaurant',
  'tour',
  'transfer',
  'rental',
  'producer',
] as const;

function canManageGuide(user: AuthenticatedUserContext): boolean {
  return user.admin || user.role === 'partner';
}

function ensureCanManageGuide(user: AuthenticatedUserContext): void {
  if (!canManageGuide(user)) {
    throw new GuideDomainError(
      'FORBIDDEN',
      'Apenas parceiros ou administradores podem gerenciar conteúdo do guia'
    );
  }
}

function ensureCreateItemCategory(
  user: AuthenticatedUserContext,
  category: GuideCreateItemInput['category']
): void {
  if (user.admin) {
    if (!ADMIN_CREATABLE_ITEM_CATEGORIES.includes(category as never)) {
      throw new GuideDomainError(
        'FORBIDDEN',
        'Administradores não podem criar esta categoria de conteúdo'
      );
    }
    return;
  }
  if (user.role === 'partner') {
    if (!PARTNER_CREATABLE_ITEM_CATEGORIES.includes(category as never)) {
      throw new GuideDomainError(
        'FORBIDDEN',
        'Parceiros não podem criar esta categoria de conteúdo'
      );
    }
    return;
  }
  throw new GuideDomainError('FORBIDDEN', 'Usuário sem permissão para criar conteúdo');
}

function ensureValidId(id: string): void {
  if (!id.trim()) {
    throw new GuideDomainError('INVALID_ID', 'ID do conteúdo é obrigatório');
  }
}

function ensureOwnership(user: AuthenticatedUserContext, ownerId: string): void {
  if (!user.admin && ownerId !== user.uid) {
    throw new GuideDomainError(
      'FORBIDDEN',
      'Você não possui permissão para modificar este conteúdo'
    );
  }
}

type ContactFields = Pick<
  GuideCreateItemInput,
  'phone' | 'instagramLink' | 'websiteLink' | 'bookingLink'
>;

/** Separa o que vai para o anúncio público do que fica no contato privado. */
function splitContact<T extends ContactFields>(data: T): { item: T; contact: GuideItemContact } {
  const { phone, instagramLink: _i, websiteLink: _w, bookingLink: _b, ...item } = data;
  return { item: item as T, contact: phone === undefined ? {} : { phone } };
}

function ensureNoContactInText(data: {
  description?: string;
  operationalInfo?: GuideCreateItemInput['operationalInfo'];
}): void {
  const fields: Array<[string, string | undefined]> = [
    ['description', data.description],
    ['itinerary', data.operationalInfo?.itinerary],
    ['luggageInfo', data.operationalInfo?.luggageInfo],
  ];
  for (const [field, text] of fields) {
    const found = findContactsInText(text ?? '');
    if (found.length > 0) {
      throw new GuideDomainError(
        'CONTACT_IN_TEXT',
        'Tire telefone, e-mail, links, @ e chave Pix do texto.',
        { field, found }
      );
    }
  }
}

/** Fuso do lugar (D28): só com estado e cidade; o cliente nunca manda o fuso. */
function placeTimeZone(place: { state?: BrState; city?: string }): { timeZone?: string } {
  return place.state && place.city?.trim()
    ? { timeZone: timeZoneForBrazilianCity(place.state, place.city) }
    : {};
}

/**
 * Anúncio nasce como rascunho, fora do guia (D34), também o do Use Guide (escolhas da F4). A dica vai
 * para o guia ao salvar, e o perfil de produtor não aparece no guia (D9), mas os eventos leem o nome.
 */
function initialPublication(category: GuideCreateItemInput['category']): GuidePublication {
  return category === 'tips' || category === 'producer' ? 'published' : 'draft';
}

/** O conteúdo que o admin cadastra é do Use Guide, nunca da conta pessoal de quem criou (F4). */
function ownerOf(user: AuthenticatedUserContext): string {
  return user.admin ? USE_GUIDE_OWNER_ID : user.uid;
}

/** Parceiro não usa "Use Guide" no nome do negócio; o admin, sim (D35, item 10). */
function ensureNameNotReserved(user: AuthenticatedUserContext, name: unknown): void {
  if (!user.admin && typeof name === 'string' && mentionsUseGuide(name)) {
    throw new GuideDomainError(
      'LISTING_NAME_RESERVED',
      'O nome do negócio não pode usar o nome do Use Guide.'
    );
  }
}

function incomplete(message: string, steps: ListingStep[]): GuideDomainError {
  return new GuideDomainError('LISTING_INCOMPLETE', message, {
    steps: steps.map(({ id, missing }) => ({ id, missing })),
  });
}

export class GuideService {
  constructor(private readonly guidePort: GuidePort) {}

  async createItem(
    user: AuthenticatedUserContext,
    data: GuideCreateItemInput & { id?: string }
  ): Promise<string> {
    ensureCanManageGuide(user);
    ensureCreateItemCategory(user, data.category);
    ensureNameNotReserved(user, data.name);
    const publication = initialPublication(data.category);
    const publishedAt = publication === 'published' ? new Date().toISOString() : undefined;
    const ownerId = ownerOf(user);
    if (!sellsThroughApp(data.category, data.operationalInfo?.access)) {
      return this.guidePort.createItem({
        ...data,
        ...placeTimeZone(data),
        ownerId,
        isActive: data.isActive ?? true,
        publication,
        ...(publishedAt ? { publishedAt } : {}),
      });
    }
    ensureNoContactInText(data);
    const { item, contact } = splitContact(data);
    const id = await this.guidePort.createItem({
      ...item,
      ...placeTimeZone(data),
      ownerId,
      isActive: data.isActive ?? true,
      publication,
      ...(publishedAt ? { publishedAt } : {}),
    });
    if (contact.phone) await this.guidePort.setItemContact(id, contact);
    return id;
  }

  async updateItem(
    user: AuthenticatedUserContext,
    id: string,
    data: GuideUpdateItemInput
  ): Promise<void> {
    ensureCanManageGuide(user);
    ensureValidId(id);
    const existing = await this.guidePort.getItemById(id);
    if (!existing) {
      throw new GuideDomainError('NOT_FOUND', 'Item não encontrado');
    }
    ensureOwnership(user, existing.ownerId);
    ensureNameNotReserved(user, data.name);
    if (existing.publication === 'published') {
      // No guia, um passo completo não pode voltar a ficar incompleto (escolhas da F1, D34).
      const lost = stepsLost(
        listingSetupSteps(existing),
        listingSetupSteps({ ...existing, ...data })
      );
      if (lost.length > 0) {
        throw incomplete('O anúncio está no guia: complete o passo antes de salvar.', lost);
      }
    }
    const place =
      data.state !== undefined || data.city !== undefined
        ? placeTimeZone({ state: data.state ?? existing.state, city: data.city ?? existing.city })
        : {};
    const access = (data.operationalInfo ?? existing.operationalInfo)?.access;
    if (!sellsThroughApp(data.category ?? existing.category, access)) {
      await this.guidePort.updateItem(id, { ...data, ...place });
      return;
    }
    ensureNoContactInText(data);
    const { item, contact } = splitContact(data);
    await this.guidePort.updateItem(id, { ...item, ...place });
    if (data.phone !== undefined) await this.guidePort.setItemContact(id, contact);
  }

  /**
   * Publica o rascunho no guia, depois de conferir os passos da categoria (D34). O admin publica o
   * anúncio do Use Guide com o mínimo (escolhas da F4).
   */
  async publishItem(user: AuthenticatedUserContext, id: string): Promise<void> {
    ensureCanManageGuide(user);
    ensureValidId(id);
    const existing = await this.guidePort.getItemById(id);
    if (!existing) {
      throw new GuideDomainError('NOT_FOUND', 'Item não encontrado');
    }
    ensureOwnership(user, existing.ownerId);
    if (existing.publication === 'published') return;
    const rule =
      user.admin && isUseGuideOwner(existing.ownerId) ? minimumPublishSteps : listingSetupSteps;
    const open = rule(existing).filter((step) => !step.done);
    if (open.length > 0) {
      throw incomplete('Complete os passos do guia antes de publicar.', open);
    }
    // A data da primeira publicação fica: publicar de novo não torna o anúncio "Novo" outra vez.
    await this.guidePort.setPublication(
      id,
      'published',
      existing.publishedAt ?? new Date().toISOString()
    );
  }

  /**
   * Telefone do anúncio para o próprio dono (editor) ou para quem o servidor já autorizou (pedido
   * pago, C2). Anúncio de vitrine devolve o telefone público.
   */
  async getItemContact(id: string): Promise<GuideItemContact | null> {
    ensureValidId(id);
    const item = await this.guidePort.getItemById(id);
    if (!item) return null;
    if (!sellsThroughApp(item.category, item.operationalInfo?.access)) {
      return item.phone ? { phone: item.phone } : {};
    }
    return (await this.guidePort.getItemContact(id)) ?? {};
  }

  async getOwnItemContact(user: AuthenticatedUserContext, id: string): Promise<GuideItemContact> {
    ensureValidId(id);
    const item = await this.guidePort.getItemById(id);
    if (!item) throw new GuideDomainError('NOT_FOUND', 'Item não encontrado');
    ensureOwnership(user, item.ownerId);
    return (await this.getItemContact(id)) ?? {};
  }

  async deleteItem(user: AuthenticatedUserContext, id: string): Promise<void> {
    ensureCanManageGuide(user);
    ensureValidId(id);
    const existing = await this.guidePort.getItemById(id);
    if (!existing) {
      throw new GuideDomainError('NOT_FOUND', 'Item não encontrado');
    }
    ensureOwnership(user, existing.ownerId);
    await this.guidePort.deleteItem(id);
  }

  transferOwner(itemId: string, expectedOwnerId: string, ownerId: string): Promise<boolean> {
    ensureValidId(itemId);
    return this.guidePort.transferOwner(itemId, expectedOwnerId, ownerId);
  }

  async updateItemVerification(
    itemId: string,
    verification: GuideVerificationUpdate
  ): Promise<void> {
    if (!itemId.trim()) {
      throw new GuideDomainError('INVALID_ID', 'ID do item é obrigatório');
    }
    await this.guidePort.updateItemVerification(itemId, verification);
  }

  async updateReviewAggregate(
    resourceType: 'items',
    resourceId: string,
    rating: number,
    reviewCount: number
  ): Promise<void> {
    ensureValidId(resourceId);
    await this.guidePort.updateReviewAggregate(resourceType, resourceId, rating, reviewCount);
  }

  async setItemCardSummary(itemId: string, summary: ListingCardSummary | null): Promise<void> {
    ensureValidId(itemId);
    if (summary && !isValidCardSummary(summary)) {
      throw new GuideDomainError('VALIDATION_ERROR', 'Resumo do cartão inválido.');
    }
    await this.guidePort.setItemCardSummary(itemId, summary);
  }

  /**
   * Troca a foto de um destino com curadoria (D37 item 16). Só aceita foto enviada pelo app
   * (Storage do Firebase); `null` volta para a foto padrão.
   */
  async setDestinationPhoto(
    slug: string,
    imageUrl: string | null,
    actorUid: string
  ): Promise<void> {
    if (!destinationBySlug(slug)) {
      throw new GuideDomainError('NOT_FOUND', 'Destino não encontrado.');
    }
    if (imageUrl !== null && !isAppStorageUrl(imageUrl)) {
      throw new GuideDomainError('VALIDATION_ERROR', 'Envie a foto pelo app.');
    }
    await this.guidePort.setDestinationPhoto(
      slug,
      imageUrl === null
        ? null
        : { imageUrl, updatedBy: actorUid, updatedAt: new Date().toISOString() }
    );
  }

  async deleteResourcesByOwner(ownerId: string): Promise<void> {
    if (!ownerId.trim()) return;
    await this.guidePort.deleteResourcesByOwner(ownerId);
  }

  async getItemById(id: string) {
    ensureValidId(id);
    return this.guidePort.getItemById(id);
  }

  async getAllItems() {
    return this.guidePort.getAllItems();
  }

  async listItemsByOwner(ownerId: string) {
    ensureValidId(ownerId);
    return this.guidePort.listItemsByOwner(ownerId);
  }
}
