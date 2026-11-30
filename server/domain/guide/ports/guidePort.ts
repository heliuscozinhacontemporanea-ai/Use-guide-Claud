import type { ListingCardSummary } from '../../../shared/kernel/listingCardSummary';
import {
  GuideCreateItemInput,
  GuideItemRecord,
  GuidePublication,
  GuideUpdateItemInput,
  GuideVerificationType,
} from '../types/guideTypes';

export interface GuideVerificationUpdate {
  isVerified: boolean;
  verifiedUntil: string | null;
  verificationType: GuideVerificationType;
  isVerificationSuspended: boolean;
}

/** Contato privado do anúncio que vende pelo app (C2/B37): só o servidor lê. */
export interface GuideItemContact {
  phone?: string;
}

export interface GuidePort {
  createItem(
    data: GuideCreateItemInput & {
      ownerId: string;
      id?: string;
      publication: GuidePublication;
      publishedAt?: string;
    }
  ): Promise<string>;
  getItemById(id: string): Promise<GuideItemRecord | null>;
  updateItem(id: string, data: GuideUpdateItemInput): Promise<void>;
  /** `publishedAt` só vai na primeira publicação; pausar e reativar não mexem nele. */
  setPublication(id: string, publication: GuidePublication, publishedAt?: string): Promise<void>;
  deleteItem(id: string): Promise<void>;
  /** Cópia pública do selo do estabelecimento (D11); o plano fica em `listingPlans`. */
  updateItemVerification(itemId: string, verification: GuideVerificationUpdate): Promise<void>;
  updateReviewAggregate(
    resourceType: 'items',
    resourceId: string,
    rating: number,
    reviewCount: number
  ): Promise<void>;
  /** "A partir de" do cartão de vitrine (D37 item 10); `null` tira o resumo do anúncio. */
  setItemCardSummary(itemId: string, summary: ListingCardSummary | null): Promise<void>;
  /** Foto de um destino trocada pelo admin (D37 item 16); `null` volta para a foto padrão. */
  setDestinationPhoto(
    slug: string,
    photo: { imageUrl: string; updatedBy: string; updatedAt: string } | null
  ): Promise<void>;
  deleteResourcesByOwner(ownerId: string): Promise<void>;
  getAllItems(): Promise<GuideItemRecord[]>;
  /** Estabelecimentos e itens de um dono (painel do parceiro, D27). */
  listItemsByOwner(ownerId: string): Promise<GuideItemRecord[]>;
  getItemContact(itemId: string): Promise<GuideItemContact | null>;
  setItemContact(itemId: string, contact: GuideItemContact): Promise<void>;
  deleteItemContact(itemId: string): Promise<void>;
  /**
   * Troca o dono do anúncio só se o dono atual for `expectedOwnerId` (D35 "Sou o dono"): devolve
   * `false` se outro dono já estiver gravado. Já com o novo dono, não muda nada e devolve `true`.
   */
  transferOwner(itemId: string, expectedOwnerId: string, ownerId: string): Promise<boolean>;
}
